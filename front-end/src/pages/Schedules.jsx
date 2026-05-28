import React, { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiSend } from '../api';

function nowDateTime() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

function laterDateTime() {
  const later = new Date();
  later.setHours(later.getHours() + 1);
  later.setMinutes(later.getMinutes() - later.getTimezoneOffset());
  return later.toISOString().slice(0, 16);
}

function emptySchedule() {
  return {
    BusID: '',
    RouteName: '',
    DeparturePoint: '',
    Destination: '',
    DepartureTime: nowDateTime(),
    EstimatedArrivalTime: laterDateTime(),
    TicketPrice: '',
    ScheduleStatus: 'arrived'
  };
}

function toInputDate(value) {
  return value ? value.slice(0, 16) : '';
}

function Schedules() {
  const [buses, setBuses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [form, setForm] = useState(emptySchedule());
  const [editId, setEditId] = useState(null);

  const loadData = async () => {
    setBuses(await apiGet('/buses'));
    setSchedules(await apiGet('/schedules'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const saveSchedule = async (e) => {
    e.preventDefault();
    const path = editId ? `/schedules/${editId}` : '/schedules';
    const method = editId ? 'PUT' : 'POST';

    await apiSend(path, method, form);
    setForm(emptySchedule());
    setEditId(null);
    loadData();
  };

  const editSchedule = (schedule) => {
    setForm({
      BusID: schedule.BusID,
      RouteName: schedule.RouteName,
      DeparturePoint: schedule.DeparturePoint,
      Destination: schedule.Destination,
      DepartureTime: toInputDate(schedule.DepartureTime),
      EstimatedArrivalTime: toInputDate(schedule.EstimatedArrivalTime),
      TicketPrice: schedule.TicketPrice,
      ScheduleStatus: schedule.ScheduleStatus
    });
    setEditId(schedule.ScheduleID);
  };

  const deleteSchedule = async (id) => {
    await apiDelete(`/schedules/${id}`);
    loadData();
  };

  return (
    <main className="page">
      <section className="card">
        <h1>Schedules</h1>
        <form onSubmit={saveSchedule} className="form-grid">
          <select name="BusID" value={form.BusID} onChange={handleChange} required>
            <option value="">Select bus</option>
            {buses.map((bus) => (
              <option key={bus.BusID} value={bus.BusID}>{bus.PlateNumber}</option>
            ))}
          </select>
          <input name="RouteName" placeholder="Route name" value={form.RouteName} onChange={handleChange} required />
          <input name="DeparturePoint" placeholder="From" value={form.DeparturePoint} onChange={handleChange} required />
          <input name="Destination" placeholder="To" value={form.Destination} onChange={handleChange} required />
          <input name="DepartureTime" type="datetime-local" value={form.DepartureTime} onChange={handleChange} required />
          <input name="EstimatedArrivalTime" type="datetime-local" value={form.EstimatedArrivalTime} onChange={handleChange} required />
          <input name="TicketPrice" type="number" placeholder="Ticket price" value={form.TicketPrice} onChange={handleChange} required />
          <select name="ScheduleStatus" value={form.ScheduleStatus} onChange={handleChange}>
            <option value="arrived">arrived</option>
            <option value="delayed">delayed</option>
            <option value="canceled">canceled</option>
          </select>
          <button>{editId ? 'Update schedule' : 'Add schedule'}</button>
        </form>
      </section>

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>Bus</th>
              <th>Route</th>
              <th>From</th>
              <th>To</th>
              <th>Price</th>
              <th>Left</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {schedules.map((schedule) => (
              <tr key={schedule.ScheduleID}>
                <td>{schedule.PlateNumber}</td>
                <td>{schedule.RouteName}</td>
                <td>{schedule.DeparturePoint}</td>
                <td>{schedule.Destination}</td>
                <td>{schedule.TicketPrice}</td>
                <td>{schedule.AvailableSeats}</td>
                <td>{schedule.ScheduleStatus}</td>
                <td>
                  <button onClick={() => editSchedule(schedule)}>Edit</button>
                  <button onClick={() => deleteSchedule(schedule.ScheduleID)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Schedules;
