import React, { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiSend } from '../api';

const emptyBus = { PlateNumber: '', TotalSeats: '', BusType: '' };

function Buses() {
  const [buses, setBuses] = useState([]);
  const [form, setForm] = useState(emptyBus);
  const [editId, setEditId] = useState(null);

  const loadBuses = async () => {
    setBuses(await apiGet('/buses'));
  };

  useEffect(() => {
    loadBuses();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const saveBus = async (e) => {
    e.preventDefault();
    const path = editId ? `/buses/${editId}` : '/buses';
    const method = editId ? 'PUT' : 'POST';

    await apiSend(path, method, form);
    setForm(emptyBus);
    setEditId(null);
    loadBuses();
  };

  const editBus = (bus) => {
    setForm({
      PlateNumber: bus.PlateNumber,
      TotalSeats: bus.TotalSeats,
      BusType: bus.BusType
    });
    setEditId(bus.BusID);
  };

  const deleteBus = async (id) => {
    await apiDelete(`/buses/${id}`);
    loadBuses();
  };

  return (
    <main className="page">
      <section className="card">
        <h1>Buses</h1>
        <form onSubmit={saveBus} className="form-grid">
          <input name="PlateNumber" placeholder="Plate number" value={form.PlateNumber} onChange={handleChange} required />
          <input name="TotalSeats" type="number" placeholder="Total seats" value={form.TotalSeats} onChange={handleChange} required />
          <input name="BusType" placeholder="Bus type" value={form.BusType} onChange={handleChange} required />
          <button>{editId ? 'Update bus' : 'Add bus'}</button>
        </form>
      </section>

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>Plate</th>
              <th>Seats</th>
              <th>Type</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {buses.map((bus) => (
              <tr key={bus.BusID}>
                <td>{bus.PlateNumber}</td>
                <td>{bus.TotalSeats}</td>
                <td>{bus.BusType}</td>
                <td>
                  <button onClick={() => editBus(bus)}>Edit</button>
                  <button onClick={() => deleteBus(bus.BusID)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Buses;
