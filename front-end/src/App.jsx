import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Buses from './pages/Buses';
import Schedules from './pages/Schedules';
import Bookings from './pages/Bookings';
import Reports from './pages/Reports';
import Customer from './pages/Customer';
import Users from './pages/Users';
import './App.css';

function getSavedUser() {
  const savedUser = localStorage.getItem('user');
  return savedUser ? JSON.parse(savedUser) : null;
}

function Navbar({ setUser }) {
  const navigate = useNavigate();

  const logout = async () => {
    await fetch('http://localhost:3000/api/auth/logout', {
      method: 'POST',
      credentials: 'include'
    });
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <h2>Ticket Bus Admin</h2>
      <div>
        <Link to="/buses">Buses</Link>
        <Link to="/schedules">Schedules</Link>
        <Link to="/bookings">Bookings</Link>
        <Link to="/reports">Reports</Link>
        <Link to="/users">Users</Link>
        <button onClick={logout}>Logout</button>
      </div>
    </nav>
  );
}

function AdminLayout({ user, setUser }) {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/login" replace />;

  return (
    <>
      <Navbar setUser={setUser} />
      <Outlet />
    </>
  );
}

function CustomerLayout({ user, setUser }) {
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'customer') return <Navigate to="/buses" replace />;

  const logout = async () => {
    await fetch('http://localhost:3000/api/auth/logout', {
      method: 'POST',
      credentials: 'include'
    });
    localStorage.removeItem('user');
    setUser(null);
    navigate('/login');
  };

  return (
    <>
      <nav className="navbar">
        <h2>Ticket Bus System</h2>
        <button onClick={logout}>Logout</button>
      </nav>
      <Outlet />
    </>
  );
}

function App() {
  const [user, setUser] = useState(getSavedUser);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch('http://localhost:3000/api/auth/me', {
          credentials: 'include'
        });

        if (!response.ok) {
          localStorage.removeItem('user');
          setUser(null);
          return;
        }

        const loggedInUser = await response.json();
        localStorage.setItem('user', JSON.stringify(loggedInUser));
        setUser(loggedInUser);
      } catch (error) {
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  if (loading) return <p className="page">Loading...</p>;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login setUser={setUser} />} />

        <Route element={<CustomerLayout user={user} setUser={setUser} />}>
          <Route path="/customer" element={<Customer />} />
        </Route>

        <Route element={<AdminLayout user={user} setUser={setUser} />}>
          <Route path="/buses" element={<Buses />} />
          <Route path="/schedules" element={<Schedules />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/users" element={<Users />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
