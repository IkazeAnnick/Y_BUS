import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiSend } from '../api'

function Register() {
  const [form, setForm] = useState({
    UserName: '',
    Password: ''
  })

  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  const change = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const submit = async (e) => {
    e.preventDefault()
    setMessage('')

    const res = await apiSend('/auth/register', 'POST', form)

    setMessage(res.message)

    if (res.message === 'User registered') {
      setTimeout(() => navigate('/login'), 1000)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg">
      <section className="w-full max-w-md bg-surface p-6 rounded-2xl shadow-lg border border-surface-hover">

        <h1 className="text-2xl font-bold text-text text-center mb-2">
          Create Account
        </h1>

        <p className="text-sm text-text/70 text-center mb-6">
          Register to book bus tickets
        </p>

        {message && (
          <div className="bg-green-500/10 text-green-400 p-2 rounded mb-4 text-sm text-center">
            {message}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4">

          <div>
            <label className="text-sm text-text/70">Username</label>
            <input
              name="UserName"
              value={form.UserName}
              onChange={change}
              className="w-full mt-1 p-2 rounded bg-bg border border-surface-hover text-text outline-none focus:border-text"
              required
            />
          </div>

          <div>
            <label className="text-sm text-text/70">Password</label>
            <input
              type="password"
              name="Password"
              value={form.Password}
              onChange={change}
              className="w-full mt-1 p-2 rounded bg-bg border border-surface-hover text-text outline-none focus:border-text"
              required
            />
          </div>

          <button
            className="w-full bg-text text-bg py-2 rounded hover:opacity-90 transition"
          >
            Register
          </button>

        </form>

        <p className="text-center text-sm text-text/70 mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-text underline">
            Login
          </Link>
        </p>
      </section>
    </main>
  )
}

export default Register