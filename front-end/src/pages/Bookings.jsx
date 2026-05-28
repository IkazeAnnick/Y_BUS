import React, { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiSend } from '../api';

const emptyBooking = {
  ScheduleID: '',
  PassengerName: '',
  PassengerGender: '',
  PassengerPhone: '',
  SeatNumber: '',
  PaymentStatus: 'paid'
};

function Bookings() {
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState(emptyBooking);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    setSchedules(await apiGet('/schedules'));
    setBookings(await apiGet('/bookings'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const saveBooking = async (e) => {
    e.preventDefault();
    const path = editId ? `/bookings/${editId}` : '/bookings';
    const method = editId ? 'PUT' : 'POST';

    const data = await apiSend(path, method, form);
    setMessage(data.message);
    setForm(emptyBooking);
    setEditId(null);
    loadData();
  };

  const editBooking = (booking) => {
    setForm({
      ScheduleID: booking.ScheduleID,
      PassengerName: booking.PassengerName,
      PassengerGender: booking.PassengerGender,
      PassengerPhone: booking.PassengerPhone,
      SeatNumber: booking.SeatNumber,
      PaymentStatus: booking.PaymentStatus
    });
    setEditId(booking.BookingID);
  };

  const deleteBooking = async (id) => {
    await apiDelete(`/bookings/${id}`);
    loadData();
  };

  return (
    <main className="page">
      <section className="card">
        <h1>Bookings</h1>
        <form onSubmit={saveBooking} className="form-grid">
          <select name="ScheduleID" value={form.ScheduleID} onChange={handleChange} required>
            <option value="">Select schedule</option>
            {schedules.map((schedule) => (
              <option key={schedule.ScheduleID} value={schedule.ScheduleID}>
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
          <input name="SeatNumber" type="number" placeholder="Seats booked" value={form.SeatNumber} onChange={handleChange} required />
          <select name="PaymentStatus" value={form.PaymentStatus} onChange={handleChange}>
            <option value="paid">paid</option>
            <option value="pending">pending</option>
            <option value="canceled">canceled</option>
          </select>
          <button>{editId ? 'Update booking' : 'Add booking'}</button>
        </form>
        {message && <p>{message}</p>}
      </section>

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>Passenger</th>
              <th>Route</th>
              <th>Phone</th>
              <th>Seats</th>
              <th>Payment</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.BookingID}>
                <td>{booking.PassengerName}</td>
                <td>{booking.RouteName}</td>
                <td>{booking.PassengerPhone}</td>
                <td>{booking.SeatNumber}</td>
                <td>{booking.PaymentStatus}</td>
                <td>
                  <button onClick={() => editBooking(booking)}>Edit</button>
                  <button onClick={() => deleteBooking(booking.BookingID)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Bookings;
