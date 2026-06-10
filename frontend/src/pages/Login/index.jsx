// [COMPLETE] WhatsApp-style login screen.
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async () => {
    setError(''); setLoading(true)
    try { await login(email, password); navigate('/') }
    catch (e) { setError(e.response?.data?.message || 'Login failed') }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-wa-panel px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-full bg-wa-green flex items-center justify-center text-3xl mb-3">💬</div>
          <h1 className="text-xl font-medium text-wa-text">Log in to WhatsApp</h1>
        </div>
        <div className="space-y-3">
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Email"
            className="w-full px-4 py-3 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary outline-none focus:ring-2 focus:ring-wa-green" />
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Password"
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            className="w-full px-4 py-3 rounded-lg bg-wa-panel-input text-wa-text placeholder-wa-text-secondary outline-none focus:ring-2 focus:ring-wa-green" />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button onClick={onSubmit} disabled={loading}
            className="w-full py-3 rounded-lg bg-wa-green hover:bg-wa-green-dark text-white font-medium transition disabled:opacity-60">
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </div>
        <p className="text-center text-sm text-wa-text-secondary mt-6">
          New here? <Link to="/register" className="text-wa-green">Create an account</Link>
        </p>
      </div>
    </div>
  )
}
