import React, { useEffect, useState } from 'react';
import { apiGet } from '../api';

function Reports() {
  const [reports, setReports] = useState([]);
  const [date, setDate] = useState('');
  const [route, setRoute] = useState('all');
  const [selectedSchedule, setSelectedSchedule] = useState('all');

  useEffect(() => {
    const loadReports = async () => {
      setReports(await apiGet('/reports/booked-passengers'));
    };

    loadReports();
  }, []);

  const visibleReports = reports.filter((report) => {
    const sameDate = !date || String(report.DepartureTime).slice(0, 10) === date;
    const sameRoute = route === 'all' || report.RouteName === route;
    const sameSchedule = selectedSchedule === 'all' || String(report.ScheduleID) === selectedSchedule;
    return sameDate && sameRoute && sameSchedule;
  });

  const routes = [...new Set(reports.map((report) => report.RouteName))];

  return (
    <main className="page">
      <section className="card">
        <h1>Booked Passengers Report</h1>
        <div className="form-grid">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <select value={route} onChange={(e) => setRoute(e.target.value)}>
            <option value="all">All routes</option>
            {routes.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={selectedSchedule} onChange={(e) => setSelectedSchedule(e.target.value)}>
            <option value="all">All schedules</option>
            {reports.map((report) => (
              <option key={report.ScheduleID} value={report.ScheduleID}>
                {report.RouteName} - {report.DeparturePoint} to {report.Destination}
              </option>
            ))}
          </select>
          <button onClick={() => window.print()}>Print report</button>
        </div>
      </section>

      {visibleReports.map((report) => (
        <section className="card" key={report.ScheduleID}>
          <h2>{report.RouteName}</h2>
          <p>{report.DeparturePoint} to {report.Destination}</p>
          <p>Passengers: {report.passengers.length}</p>

          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Gender</th>
                <th>Phone</th>
                <th>Seats</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {report.passengers.map((passenger, index) => (
                <tr key={index}>
                  <td>{passenger.PassengerName}</td>
                  <td>{passenger.PassengerGender}</td>
                  <td>{passenger.PassengerPhone}</td>
                  <td>{passenger.SeatNumber}</td>
                  <td>{passenger.PaymentStatus}</td>
                </tr>
              ))}
              {report.passengers.length === 0 && (
                <tr>
                  <td colSpan="5">No passengers booked for this schedule.</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}

export default Reports;
