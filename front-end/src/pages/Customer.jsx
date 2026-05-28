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
  const [form, setForm] = useState(emptyBooking);
  const [message, setMessage] = useState('');

  const loadSchedules = async () => {
    const data = await apiGet('/customer/schedules');
    setSchedules(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  const chooseSchedule = (id) => {
    setForm({ ...form, ScheduleID: id });
    setMessage('');
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const bookSeat = async (e) => {
    e.preventDefault();
    const data = await apiSend('/customer/bookings', 'POST', form);
    setMessage(data.message);
    setForm(emptyBooking);
    loadSchedules();
  };

  return (
    <main className="page">
      <section className="card">
        <h1>Ticket Bus Schedules</h1>
      </section>

      {schedules.map((schedule) => (
        <section className="card" key={schedule.ScheduleID}>
          <h2>{schedule.RouteName}</h2>
          <p>{schedule.DeparturePoint} to {schedule.Destination}</p>
          <p>Bus: {schedule.PlateNumber} - {schedule.BusType}</p>
          <p>Price: {schedule.TicketPrice} | Seats left: {schedule.AvailableSeats}</p>
          <p>Status: {schedule.IsOver || schedule.AvailableSeats < 1 ? 'Not available' : 'Available'}</p>
          <button
            disabled={schedule.IsOver || schedule.AvailableSeats < 1}
            onClick={() => chooseSchedule(schedule.ScheduleID)}
          >
            Book this bus
          </button>
        </section>
      ))}

      {schedules.length === 0 && (
        <section className="card">
          <p>No active schedules found. Ask the admin to add a future schedule.</p>
        </section>
      )}

      <section className="card">
        <h2>Make Booking</h2>
        <form onSubmit={bookSeat} className="form-grid">
          <select name="ScheduleID" value={form.ScheduleID} onChange={handleChange} required>
            <option value="">Select schedule</option>
            {schedules.map((schedule) => (
              <option
                key={schedule.ScheduleID}
                value={schedule.ScheduleID}
                disabled={schedule.IsOver || schedule.AvailableSeats < 1}
              >
                {schedule.RouteName} - {schedule.AvailableSeats} seats left
              </option>
            ))}
          </select>
          <input name="PassengerName" placeholder="Passenger name" value={form.PassengerName} onChange={handleChange} required />
          <select name="PassengerGender" value={form.PassengerGender} onChange={handleChange} required>
            <option value="">Gender</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
          </select>
          <input name="PassengerPhone" placeholder="Phone" value={form.PassengerPhone} onChange={handleChange} required />
          <input name="SeatNumber" type="number" placeholder="Seats to book" value={form.SeatNumber} onChange={handleChange} required />
          <button>Book now</button>
        </form>
        {message && <p>{message}</p>}
      </section>
    </main>
  );
}

export default Customer;
