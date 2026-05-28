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
  const [availableSeats, setAvailableSeats] = useState([]);

  const [form, setForm] = useState(emptyBooking);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    const schedulesData = await apiGet('/schedules');
    const bookingsData = await apiGet('/bookings');

    setSchedules(schedulesData);
    setBookings(bookingsData);
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadSeats = async (scheduleId) => {
    if (!scheduleId) {
      setAvailableSeats([]);
      return;
    }

    try {
      const data = await apiGet(`/schedules/${scheduleId}/seats`);
      setAvailableSeats(data.availableSeats || []);
    } catch (err) {
      setAvailableSeats([]);
    }
  };

  const handleChange = async (e) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value
    });

    if (name === 'ScheduleID') {
      setForm((prev) => ({
        ...prev,
        ScheduleID: value,
        SeatNumber: ''
      }));

      await loadSeats(value);
    }
  };

  const saveBooking = async (e) => {
    e.preventDefault();

    const path = editId
      ? `/bookings/${editId}`
      : '/bookings';

    const method = editId
      ? 'PUT'
      : 'POST';

    const data = await apiSend(path, method, form);

    setMessage(data.message);

    setForm(emptyBooking);
    setEditId(null);
    setAvailableSeats([]);

    loadData();
  };

  const editBooking = async (booking) => {
    setForm({
      ScheduleID: booking.ScheduleID,
      PassengerName: booking.PassengerName,
      PassengerGender: booking.PassengerGender,
      PassengerPhone: booking.PassengerPhone,
      SeatNumber: booking.SeatNumber,
      PaymentStatus: booking.PaymentStatus
    });

    setEditId(booking.BookingID);

    await loadSeats(booking.ScheduleID);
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

          <select
            name="ScheduleID"
            value={form.ScheduleID}
            onChange={handleChange}
            required
          >
            <option value="">Select schedule</option>

            {schedules.map((schedule) => (
              <option
                key={schedule.ScheduleID}
                value={schedule.ScheduleID}
              >
                {schedule.RouteName} - {schedule.AvailableSeats} seats left
              </option>
            ))}
          </select>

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

          {/* Seat Selection */}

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

          <select
            name="PaymentStatus"
            value={form.PaymentStatus}
            onChange={handleChange}
          >
            <option value="paid">paid</option>
            <option value="pending">pending</option>
            <option value="canceled">canceled</option>
          </select>

          <button>
            {editId ? 'Update booking' : 'Add booking'}
          </button>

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
              <th>Seat</th>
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
                  <button onClick={() => editBooking(booking)}>
                    Edit
                  </button>

                  <button onClick={() => deleteBooking(booking.BookingID)}>
                    Delete
                  </button>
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