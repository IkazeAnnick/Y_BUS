import React, { useEffect, useState } from 'react';
import { apiGet, apiSend } from '../api';

const emptyBooking = {
  ScheduleID: '',
  PassengerName: '',
  PassengerGender: '',
  PassengerPhone: '',
  SeatNumber: ''
};

function Customer() {
  const [schedules, setSchedules] = useState([]);
  const [availableSeats, setAvailableSeats] = useState([]);
  const [form, setForm] = useState(emptyBooking);
  const [message, setMessage] = useState('');

  // Load schedules
  const loadSchedules = async () => {
    const data = await apiGet('/customer/schedules');
    setSchedules(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  // Load seats for a schedule
  const loadSeats = async (scheduleId) => {
    if (!scheduleId) {
      setAvailableSeats([]);
      return;
    }

    try {
      const data = await apiGet(`/schedules/${scheduleId}/seats`);
      setAvailableSeats(data.availableSeats || []);
    } catch {
      setAvailableSeats([]);
    }
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));

    if (name === 'ScheduleID') {
      setForm((prev) => ({
        ...prev,
        ScheduleID: value,
        SeatNumber: ''
      }));

      loadSeats(value);
    }
  };

  // Select schedule button
  const chooseSchedule = async (id) => {
    setForm({
      ...form,
      ScheduleID: id,
      SeatNumber: ''
    });

    await loadSeats(id);
    setMessage('');
  };

  // Submit booking
 const bookSeat = async (e) => {
  e.preventDefault();

  try {
    const data = await apiSend('/customer/bookings', 'POST', form);

    if (data.message) {
      setMessage(data.message);
    }

    setForm(emptyBooking);
    setAvailableSeats([]);
    loadSchedules();
  } catch (err) {
    setMessage('Booking failed');
  }
};

  return (
    <main className="page">

      <section className="card">
        <h1>Ticket Bus Schedules</h1>
      </section>

      {/* SCHEDULE LIST */}
      {schedules.map((schedule) => (
        <section className="card" key={schedule.ScheduleID}>
          <h2>{schedule.RouteName}</h2>
          <p>{schedule.DeparturePoint} → {schedule.Destination}</p>
          <p>Bus: {schedule.PlateNumber} - {schedule.BusType}</p>
          <p>Price: {schedule.TicketPrice}</p>
          <p>Seats left: {schedule.AvailableSeats}</p>

          <button
            disabled={schedule.IsOver || schedule.AvailableSeats < 1}
            onClick={() => chooseSchedule(schedule.ScheduleID)}
          >
            Book this bus
          </button>
        </section>
      ))}

      {/* BOOKING FORM */}
      <section className="card">
        <h2>Make Booking</h2>

        <form onSubmit={bookSeat} className="form-grid">

          {/* Schedule */}
          <select
            name="ScheduleID"
            value={form.ScheduleID}
            onChange={handleChange}
            required
          >
            <option value="">Select schedule</option>
            {schedules.map((s) => (
              <option key={s.ScheduleID} value={s.ScheduleID}>
                {s.RouteName} ({s.AvailableSeats} seats left)
              </option>
            ))}
          </select>

          {/* Passenger Info */}
          <input
            name="PassengerName"
            placeholder="Passenger name"
            value={form.PassengerName}
            onChange={handleChange}
            required
          />

          <select
            name="PassengerGender"
            value={form.PassengerGender}
            onChange={handleChange}
            required
          >
            <option value="">Gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>

          <input
            name="PassengerPhone"
            placeholder="Phone"
            value={form.PassengerPhone}
            onChange={handleChange}
            required
          />

          {/* SEAT SELECT (IMPORTANT PART) */}
          <select
            name="SeatNumber"
            value={form.SeatNumber}
            onChange={handleChange}
            required
          >
            <option value="">Select seat</option>
            {availableSeats.map((seat) => (
              <option key={seat} value={seat}>
                Seat {seat}
              </option>
            ))}
          </select>

          <button>Book now</button>

        </form>

        {message && <p>{message}</p>}
      </section>

    </main>
  );
}

export default Customer;