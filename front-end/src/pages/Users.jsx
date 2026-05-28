import React, { useEffect, useState } from 'react';
import { apiDelete, apiGet, apiSend } from '../api';

const emptyUser = { UserName: '', Password: '', UserRole: 'customer' };

function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyUser);
  const [editId, setEditId] = useState(null);
  const [message, setMessage] = useState('');

  const loadUsers = async () => {
    const data = await apiGet('/users');
    setUsers(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const saveUser = async (e) => {
    e.preventDefault();
    const path = editId ? `/users/${editId}` : '/users';
    const method = editId ? 'PUT' : 'POST';
    const data = await apiSend(path, method, form);

    setMessage(data.message);
    setForm(emptyUser);
    setEditId(null);
    loadUsers();
  };

  const editUser = (user) => {
    setForm({ UserName: user.UserName, Password: '', UserRole: user.UserRole });
    setEditId(user.UserID);
    setMessage('Editing user. Leave password empty to keep the old one.');
  };

  const deleteUser = async (id) => {
    const data = await apiDelete(`/users/${id}`);
    setMessage(data.message);
    loadUsers();
  };

  return (
    <main className="page">
      <section className="card">
        <h1>Users</h1>
        <form onSubmit={saveUser} className="form-grid">
          <input name="UserName" placeholder="Username" value={form.UserName} onChange={change} required />
          <input name="Password" placeholder="Password" value={form.Password} onChange={change} required={!editId} />
          <select name="UserRole" value={form.UserRole} onChange={change}>
            <option value="customer">customer</option>
            <option value="admin">admin</option>
          </select>
          <button>{editId ? 'Update user' : 'Add user'}</button>
        </form>
        {message && <p>{message}</p>}
      </section>

      <section className="card">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Role</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.UserID}>
                <td>{user.UserName}</td>
                <td>{user.UserRole}</td>
                <td>
                  <button onClick={() => editUser(user)}>Edit</button>
                  <button onClick={() => deleteUser(user.UserID)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default Users;
