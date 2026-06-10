// [COMPLETE] WhatsApp-style registration screen.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const onSubmit = async () => {
    setError(''); setLoading(true)
    try { await register(form.username, form.email, form.password); navigate('/') }
    catch (e) { setError(e.response?.data?.message || 'Registration failed') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-wa-panel px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-wa-green flex items-center justify-center text-3xl mb-3">💬</div>
          <h1 className="text-xl font-medium text-wa-text">Create your account</h1>
        </div>
        <div className="space-y-3">
          <input value={form.username} onChange={set('username')} placeholder="Username"
            className="w-full px-4 py-3 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary outline-none focus:ring-2 focus:ring-wa-green" />
          <input value={form.email} onChange={set('email')} type="email" placeholder="Email"
            className="w-full px-4 py-3 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary outline-none focus:ring-2 focus:ring-wa-green" />
          <input value={form.password} onChange={set('password')} type="password" placeholder="Password (8+ chars)"
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            className="w-full px-4 py-3 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary outline-none focus:ring-2 focus:ring-wa-green" />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button onClick={onSubmit} disabled={loading}
            className="w-full py-3 rounded-lg bg-wa-green hover:bg-wa-green-dark text-white font-medium transition disabled:opacity-60">
            {loading ? 'Creating…' : 'Sign up'}
          </button>
        </div>
        <p className="text-center text-sm text-wa-text-secondary mt-6">
          Already have an account? <Link to="/login" className="text-wa-green">Log in</Link>
        </p>
      </div>
    </div>
  )
}
