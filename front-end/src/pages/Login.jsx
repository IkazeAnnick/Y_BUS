import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'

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
      headers: { 'Content-Type': 'application/json' },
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
    <main className="min-h-screen flex items-center justify-center bg-bg">
      <section className="w-full max-w-md bg-surface p-6 rounded-2xl shadow-lg border border-surface-hover">
        
        <h1 className="text-2xl font-bold text-text text-center mb-2">
          Bus Ticket System
        </h1>

        <p className="text-sm text-text/70 text-center mb-6">
          Login to continue
        </p>

        {message && (
          <div className="bg-red-500/10 text-red-400 p-2 rounded mb-4 text-sm text-center">
            {message}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-sm text-text/70">Username</label>
            <input
              className="w-full mt-1 p-2 rounded bg-bg border border-surface-hover text-text outline-none focus:border-text"
              value={UserName}
              onChange={(e) => setUserName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-sm text-text/70">Password</label>
            <input
              type="password"
              className="w-full mt-1 p-2 rounded bg-bg border border-surface-hover text-text outline-none focus:border-text"
              value={Password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-text text-bg py-2 rounded hover:opacity-90 transition"
          >
            Login
          </button>
        </form>

        <p className="text-center text-sm text-text/70 mt-4">
          Don’t have an account?{' '}
          <Link to="/register" className="text-text underline">
            Register
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Login