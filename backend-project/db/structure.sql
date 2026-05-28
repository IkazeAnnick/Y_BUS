CREATE TABLE yk_buses (
    BusID INT PRIMARY KEY AUTO_INCREMENT,
    PlateNumber VARCHAR(150),
    TotalSeats INT,
    BusType VARCHAR(100)
);
CREATE TABLE yk_schedules (
    ScheduleID INT PRIMARY KEY AUTO_INCREMENT,
    BusID INT,
    RouteName VARCHAR(100),
    DeparturePoint VARCHAR(100),
    Destination VARCHAR(100),
    DepartureTime DATETIME,
    EstimatedArrivalTime DATETIME,
    TicketPrice INT,
    ScheduleStatus ENUM("delayed","canceled","arrived") DEFAULT "arrived",
    FOREIGN KEY (BusID) REFERENCES yk_buses (BusID) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE yk_users(
    UserID INT PRIMARY KEY AUTO_INCREMENT,
    UserName VARCHAR(100),
    Password VARCHAR(255),
    UserRole ENUM ("admin","customer") DEFAULT "customer"
);
CREATE TABLE yk_bookings (
    BookingID INT PRIMARY KEY AUTO_INCREMENT,
    ScheduleID INT,
    UserID INT,
    PassengerName VARCHAR(100),
    PassengerGender VARCHAR(100),
    PassengerPhone VARCHAR(20),
    SeatNumber INT,
    PaymentStatus ENUM("pending","canceled","paid") DEFAULT "paid",
    FOREIGN KEY (ScheduleID) REFERENCES yk_schedules(ScheduleID) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (UserID) REFERENCES yk_users (UserID) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE yk_report_archive (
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
);
