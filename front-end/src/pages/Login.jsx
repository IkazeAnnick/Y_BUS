import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'

function Login({ setUser }) {
  const [UserName, setUserName] = useState('')
  const [Password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const handleLogin = async (e) => {
    e.preventDefault()
    setMessage('')

    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ UserName, Password })
    })

    const data = await response.json()

    if (!response.ok) {
      setMessage(data.message)
      return
    }

    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)

    if (data.user.role === 'admin') {
      navigate('/buses')
    } else {
      navigate('/customer')
    }
  }

  return (
    <main className="page login-page">
      <section className="card login-card">
        <h1>Ticket Bus System Login</h1>
        <p>Customers must use the username and password created by the admin.</p>

        <form onSubmit={handleLogin} className="form-grid">
          <div>
            <label>Username</label>
            <input
              value={UserName}
              onChange={(e) => setUserName(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Password</label>
            <input
              type="password"
              value={Password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit">Login</button>
        </form>

        {message && <p>{message}</p>}
      </section>
    </main>
  )
}

export default Login
