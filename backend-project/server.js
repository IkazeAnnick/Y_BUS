const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const mysql = require('mysql2');
const session = require('express-session');

dotenv.config();

const app = express();
const port = 3000;

app.use(express.json());
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(session({
  key: 'user_id',
  secret: 'secret_key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    secure: false
  }
}));

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true
});

db.connect((err) => {
  if (err) {
    console.error('Database connection failed', err);
    return;
  }
  console.log('Database connected successfully');
  createReportArchive();
  createDefaultAdmin();
});

function createReportArchive(done = () => {}) {
  const sql = `
    CREATE TABLE IF NOT EXISTS yk_report_archive (
      ArchiveID INT PRIMARY KEY AUTO_INCREMENT,
      ScheduleID INT,
      BookingID INT,
      RouteName VARCHAR(100),
      DeparturePoint VARCHAR(100),
      Destination VARCHAR(100),
      DepartureTime DATETIME,
      PassengerName VARCHAR(100),
      PassengerGender VARCHAR(100),
      PassengerPhone VARCHAR(20),
      SeatNumber INT,
      PaymentStatus VARCHAR(50)
    )
  `;

  db.query(sql, done);
}

function createDefaultAdmin() {
  const sql = 'SELECT UserID FROM yk_users WHERE UserName = ? LIMIT 1';

  db.query(sql, [process.env.ADMIN_USERNAME], (err, result) => {
    if (err || result.length > 0) return;

    const insertSql = 'INSERT INTO yk_users (UserName, Password, UserRole) VALUES (?, ?, ?)';
    db.query(insertSql, [process.env.ADMIN_USERNAME, process.env.ADMIN_PASSWORD_HASH, 'admin']);
  });
}

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: 'You are not logged in' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.session.user || req.session.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only' });
  }
  next();
}

function sendError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'Server error' });
}

function mysqlDate(value) {
  return value ? value.replace('T', ' ') : value;
}

function cleanOldSchedules(done) {
  const archiveSql = `
    INSERT INTO yk_report_archive
    (ScheduleID, BookingID, RouteName, DeparturePoint, Destination, DepartureTime,
     PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus)
    SELECT s.ScheduleID, bk.BookingID, s.RouteName, s.DeparturePoint, s.Destination, s.DepartureTime,
           bk.PassengerName, bk.PassengerGender, bk.PassengerPhone, bk.SeatNumber, bk.PaymentStatus
    FROM yk_schedules s
    JOIN yk_buses b ON s.BusID = b.BusID
    JOIN yk_bookings bk ON s.ScheduleID = bk.ScheduleID
    LEFT JOIN (
      SELECT ScheduleID, COUNT(*) AS BookedSeats
      FROM yk_bookings
      WHERE PaymentStatus <> 'canceled'
      GROUP BY ScheduleID
    ) booked ON s.ScheduleID = booked.ScheduleID
    WHERE (s.EstimatedArrivalTime <= NOW() OR b.TotalSeats - IFNULL(booked.BookedSeats, 0) <= 0)
      AND NOT EXISTS (SELECT 1 FROM yk_report_archive a WHERE a.BookingID = bk.BookingID)
  `;

  const deleteSql = `
    DELETE s FROM yk_schedules s
    JOIN yk_buses b ON s.BusID = b.BusID
    LEFT JOIN (
      SELECT ScheduleID, COUNT(*) AS BookedSeats
      FROM yk_bookings
      WHERE PaymentStatus <> 'canceled'
      GROUP BY ScheduleID
    ) booked ON s.ScheduleID = booked.ScheduleID
    WHERE s.EstimatedArrivalTime <= NOW()
       OR b.TotalSeats - IFNULL(booked.BookedSeats, 0) <= 0
  `;

  createReportArchive((err) => {
    if (err) return done(err);
    db.query(archiveSql, (err) => {
      if (err) return done(err);
      db.query(deleteSql, done);
    });
  });
}

function checkSeats(data, editId, res, next) {
  const seat = Number(data.SeatNumber);

  const sql = `
    SELECT b.TotalSeats, s.ScheduleStatus, s.EstimatedArrivalTime <= NOW() AS IsOver
    FROM yk_schedules s
    JOIN yk_buses b ON s.BusID = b.BusID
    WHERE s.ScheduleID = ?
  `;

  db.query(sql, [data.ScheduleID], (err, rows) => {
    if (err) return sendError(res, err);
    if (!rows.length) return res.status(400).json({ message: 'Schedule not found' });

    const schedule = rows[0];

    if (schedule.ScheduleStatus === 'canceled' || schedule.IsOver) {
      return res.status(400).json({ message: 'Bus not available' });
    }

    const bookedSql = `
      SELECT SeatNumber
      FROM yk_bookings
      WHERE ScheduleID = ? AND PaymentStatus <> 'canceled'
    `;

    db.query(bookedSql, [data.ScheduleID], (err, booked) => {
      if (err) return sendError(res, err);

      const taken = booked.map(b => Number(b.SeatNumber));

      if (taken.includes(seat)) {
        return res.status(400).json({ message: `Seat ${seat} already booked` });
      }

      if (seat < 1 || seat > schedule.TotalSeats) {
        return res.status(400).json({ message: 'Invalid seat number' });
      }

      next();
    });
  });
}

app.post('/api/auth/login', (req, res) => {
  const { UserName, Password } = req.body;

  if (!UserName || !Password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const sql = 'SELECT UserID, UserName, Password, UserRole FROM yk_users WHERE UserName = ? LIMIT 1';
  db.query(sql, [UserName], async (err, result) => {
    if (err) return sendError(res, err);
    if (result.length === 0) return res.status(401).json({ message: 'Invalid username' });

    const user = result[0];
    const passwordMatches = await bcrypt.compare(Password, user.Password);
    if (!passwordMatches) return res.status(401).json({ message: 'Invalid password' });

    req.session.user = {
      id: user.UserID,
      username: user.UserName,
      role: user.UserRole
    };

    return res.json({ message: 'Login successful', user: req.session.user });
  });
});
app.post('/api/auth/register', async (req, res) => {
  const { UserName, Password } = req.body;

  if (!UserName || !Password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const checkSql = 'SELECT UserID FROM yk_users WHERE UserName = ? LIMIT 1';

  db.query(checkSql, [UserName], async (err, result) => {
    if (err) return sendError(res, err);

    if (result.length > 0) {
      return res.status(400).json({ message: 'Username already exists' });
    }

    const hash = await bcrypt.hash(Password, 10);

    const insertSql = 'INSERT INTO yk_users (UserName, Password, UserRole) VALUES (?, ?, ?)';

    db.query(insertSql, [UserName, hash, 'customer'], (err) => {
      if (err) return sendError(res, err);

      return res.json({ message: 'User registered' });
    });
  });
});
app.get('/api/auth/me', requireLogin, (req, res) => {
  return res.json(req.session.user);
});


app.post('/api/auth/logout', requireLogin, (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: 'Logout failed' });
    return res.json({ message: 'Logout successful' });
  });
});

app.get('/api/users', requireAdmin, (req, res) => {
  const sql = `
    SELECT UserID, UserName, UserRole
    FROM yk_users
    WHERE UserName IS NOT NULL AND UserName <> ''
    ORDER BY UserID DESC
  `;
  db.query(sql, (err, rows) => {
    if (err) return sendError(res, err);
    return res.json(rows);
  });
});

app.post('/api/users', requireAdmin, async (req, res) => {
  const { UserName, Password, UserRole } = req.body;
  if (!UserName || !Password) return res.status(400).json({ message: 'Username and password are required' });

  const hash = await bcrypt.hash(Password, 10);
  const sql = 'INSERT INTO yk_users (UserName, Password, UserRole) VALUES (?, ?, ?)';

  db.query(sql, [UserName, hash, UserRole], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'User saved' });
  });
});

app.put('/api/users/:id', requireAdmin, async (req, res) => {
  const { UserName, Password, UserRole } = req.body;
  if (!UserName) return res.status(400).json({ message: 'Username is required' });

  const hasPassword = Password && Password.trim() !== '';
  const sql = hasPassword
    ? 'UPDATE yk_users SET UserName = ?, Password = ?, UserRole = ? WHERE UserID = ?'
    : 'UPDATE yk_users SET UserName = ?, UserRole = ? WHERE UserID = ?';
  const values = hasPassword
    ? [UserName, await bcrypt.hash(Password, 10), UserRole, req.params.id]
    : [UserName, UserRole, req.params.id];

  db.query(sql, values, (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'User updated' });
  });
});

app.delete('/api/users/:id', requireAdmin, (req, res) => {
  if (Number(req.params.id) === req.session.user.id) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }

  db.query('DELETE FROM yk_users WHERE UserID = ?', [req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'User deleted' });
  });
});

app.get('/api/buses', requireAdmin, (req, res) => {
  db.query('SELECT * FROM yk_buses ORDER BY BusID DESC', (err, rows) => {
    if (err) return sendError(res, err);
    return res.json(rows);
  });
});

app.post('/api/buses', requireAdmin, (req, res) => {
  const { PlateNumber, TotalSeats, BusType } = req.body;
  const sql = 'INSERT INTO yk_buses (PlateNumber, TotalSeats, BusType) VALUES (?, ?, ?)';

  db.query(sql, [PlateNumber, TotalSeats, BusType], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Bus saved' });
  });
});

app.put('/api/buses/:id', requireAdmin, (req, res) => {
  const { PlateNumber, TotalSeats, BusType } = req.body;
  const sql = 'UPDATE yk_buses SET PlateNumber = ?, TotalSeats = ?, BusType = ? WHERE BusID = ?';

  db.query(sql, [PlateNumber, TotalSeats, BusType, req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Bus updated' });
  });
});

app.delete('/api/buses/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM yk_buses WHERE BusID = ?', [req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Bus deleted' });
  });
});

app.get('/api/schedules', requireAdmin, (req, res) => {
  const sql = `
    SELECT s.*, b.PlateNumber, b.TotalSeats,
      b.TotalSeats - IFNULL(booked.BookedSeats, 0) AS AvailableSeats
    FROM yk_schedules s
    LEFT JOIN yk_buses b ON s.BusID = b.BusID
    LEFT JOIN (
      SELECT ScheduleID, COUNT(*) AS BookedSeats
FROM yk_bookings
WHERE PaymentStatus <> 'canceled'
GROUP BY ScheduleID
    ) booked ON s.ScheduleID = booked.ScheduleID
    ORDER BY s.ScheduleID DESC
  `;

  cleanOldSchedules((err) => {
    if (err) return sendError(res, err);
    db.query(sql, (err, rows) => {
      if (err) return sendError(res, err);
      return res.json(rows);
    });
  });
});

app.get('/api/customer/schedules', requireLogin, (req, res) => {
  const sql = `
    SELECT s.*, b.PlateNumber, b.BusType, b.TotalSeats,
      b.TotalSeats - IFNULL(booked.BookedSeats, 0) AS AvailableSeats,
      s.EstimatedArrivalTime <= NOW() AS IsOver
    FROM yk_schedules s
    JOIN yk_buses b ON s.BusID = b.BusID
    LEFT JOIN (
      SELECT ScheduleID, COUNT(*) AS BookedSeats
FROM yk_bookings
WHERE PaymentStatus <> 'canceled'
GROUP BY ScheduleID
    ) booked ON s.ScheduleID = booked.ScheduleID
    WHERE s.ScheduleStatus <> 'canceled'
    ORDER BY s.DepartureTime ASC
  `;

  cleanOldSchedules((err) => {
    if (err) return sendError(res, err);
    db.query(sql, (err, rows) => {
      if (err) return sendError(res, err);
      return res.json(rows);
    });
  });
});

app.post('/api/schedules', requireAdmin, (req, res) => {
  const { BusID, RouteName, DeparturePoint, Destination, DepartureTime, EstimatedArrivalTime, TicketPrice, ScheduleStatus } = req.body;
  const sql = `
    INSERT INTO yk_schedules
    (BusID, RouteName, DeparturePoint, Destination, DepartureTime, EstimatedArrivalTime, TicketPrice, ScheduleStatus)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(sql, [BusID, RouteName, DeparturePoint, Destination, mysqlDate(DepartureTime), mysqlDate(EstimatedArrivalTime), TicketPrice, ScheduleStatus], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Schedule saved' });
  });
});

app.put('/api/schedules/:id', requireAdmin, (req, res) => {
  const { BusID, RouteName, DeparturePoint, Destination, DepartureTime, EstimatedArrivalTime, TicketPrice, ScheduleStatus } = req.body;
  const sql = `
    UPDATE yk_schedules
    SET BusID = ?, RouteName = ?, DeparturePoint = ?, Destination = ?, DepartureTime = ?,
        EstimatedArrivalTime = ?, TicketPrice = ?, ScheduleStatus = ?
    WHERE ScheduleID = ?
  `;

  db.query(sql, [BusID, RouteName, DeparturePoint, Destination, mysqlDate(DepartureTime), mysqlDate(EstimatedArrivalTime), TicketPrice, ScheduleStatus, req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Schedule updated' });
  });
});

app.delete('/api/schedules/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM yk_schedules WHERE ScheduleID = ?', [req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Schedule deleted' });
  });
});
app.get('/api/schedules/:id/seats', requireLogin, (req, res) => {
  const scheduleId = req.params.id;

  const scheduleSql = `
    SELECT b.TotalSeats
    FROM yk_schedules s
    JOIN yk_buses b ON s.BusID = b.BusID
    WHERE s.ScheduleID = ?
  `;

  db.query(scheduleSql, [scheduleId], (err, schedule) => {
    if (err) return res.status(500).json({ message: 'Server error' });

    if (!schedule.length) {
      return res.status(404).json({ message: 'Schedule not found' });
    }

    const totalSeats = schedule[0].TotalSeats;

    const bookedSql = `
      SELECT SeatNumber
      FROM yk_bookings
      WHERE ScheduleID = ? AND PaymentStatus <> 'canceled'
    `;

    db.query(bookedSql, [scheduleId], (err, booked) => {
      if (err) return res.status(500).json({ message: 'Server error' });

      const bookedSeats = booked.map(s => Number(s.SeatNumber));

      const availableSeats = [];
      for (let i = 1; i <= totalSeats; i++) {
        if (!bookedSeats.includes(i)) {
          availableSeats.push(i);
        }
      }

      res.json({ availableSeats });
    });
  });
});

app.get('/api/bookings', requireAdmin, (req, res) => {
  const sql = `
    SELECT bk.*, s.RouteName, s.DeparturePoint, s.Destination, s.DepartureTime
    FROM yk_bookings bk
    LEFT JOIN yk_schedules s ON bk.ScheduleID = s.ScheduleID
    ORDER BY bk.BookingID DESC
  `;

  db.query(sql, (err, rows) => {
    if (err) return sendError(res, err);
    return res.json(rows);
  });
});

app.post('/api/bookings', requireAdmin, (req, res) => {
  const { ScheduleID, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus } = req.body;
  const sql = `
    INSERT INTO yk_bookings
    (ScheduleID, UserID, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  checkSeats(req.body, null, res, () => {
    db.query(sql, [ScheduleID, null, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus], (err) => {
      if (err) return sendError(res, err);
      return res.json({ message: 'Booking saved' });
    });
  });
});

app.post('/api/customer/bookings', requireLogin, (req, res) => {
  const { ScheduleID, PassengerName, PassengerGender, PassengerPhone, SeatNumber } = req.body;
  const sql = `
    INSERT INTO yk_bookings
    (ScheduleID, UserID, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  checkSeats(req.body, null, res, () => {
    db.query(sql, [ScheduleID, req.session.user.id, PassengerName, PassengerGender, PassengerPhone, SeatNumber, 'paid'], (err) => {
      if (err) return sendError(res, err);
      return res.json({ message: 'Booking saved' });
    });
  });
});

app.put('/api/bookings/:id', requireAdmin, (req, res) => {
  const { ScheduleID, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus } = req.body;
  const sql = `
    UPDATE yk_bookings
    SET ScheduleID = ?, PassengerName = ?, PassengerGender = ?, PassengerPhone = ?, SeatNumber = ?, PaymentStatus = ?
    WHERE BookingID = ?
  `;

  checkSeats(req.body, req.params.id, res, () => {
    db.query(sql, [ScheduleID, PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus, req.params.id], (err) => {
      if (err) return sendError(res, err);
      cleanOldSchedules(() => res.json({ message: 'Booking updated' }));
    });
  });
});

app.delete('/api/bookings/:id', requireAdmin, (req, res) => {
  db.query('DELETE FROM yk_bookings WHERE BookingID = ?', [req.params.id], (err) => {
    if (err) return sendError(res, err);
    return res.json({ message: 'Booking deleted' });
  });
});

app.get('/api/reports/booked-passengers', requireAdmin, (req, res) => {
  const sql = `
    SELECT s.ScheduleID, s.RouteName, s.DeparturePoint, s.Destination, s.DepartureTime,
           bk.PassengerName, bk.PassengerGender, bk.PassengerPhone, bk.SeatNumber, bk.PaymentStatus
    FROM yk_schedules s
    LEFT JOIN yk_bookings bk ON s.ScheduleID = bk.ScheduleID
    UNION ALL
    SELECT ScheduleID, RouteName, DeparturePoint, Destination, DepartureTime,
           PassengerName, PassengerGender, PassengerPhone, SeatNumber, PaymentStatus
    FROM yk_report_archive
    ORDER BY DepartureTime DESC, SeatNumber ASC
  `;

  cleanOldSchedules((err) => {
    if (err) return sendError(res, err);

    db.query(sql, (err, rows) => {
      if (err) return sendError(res, err);

      const report = [];
      rows.forEach((row) => {
        let schedule = report.find((item) => item.ScheduleID === row.ScheduleID);

        if (!schedule) {
          schedule = {
            ScheduleID: row.ScheduleID,
            RouteName: row.RouteName,
            DeparturePoint: row.DeparturePoint,
            Destination: row.Destination,
            DepartureTime: row.DepartureTime,
            passengers: []
          };
          report.push(schedule);
        }

        if (row.PassengerName) {
          schedule.passengers.push({
            PassengerName: row.PassengerName,
            PassengerGender: row.PassengerGender,
            PassengerPhone: row.PassengerPhone,
            SeatNumber: row.SeatNumber,
            PaymentStatus: row.PaymentStatus
          });
        }
      });

      return res.json(report);
    });
  });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
