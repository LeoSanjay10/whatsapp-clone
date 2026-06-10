// [COMPLETE] Route table with guarded routes.
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import LoginPage from '../pages/Login'
import RegisterPage from '../pages/Register'
import HomePage from '../pages/Home'

function ProtectedRoute({ children }) {
  const token = useSelector((s) => s.auth.accessToken)
  return token ? children : <Navigate to="/login" replace />
}

function PublicOnly({ children }) {
  const token = useSelector((s) => s.auth.accessToken)
  return token ? <Navigate to="/" replace /> : children
}

export const router = createBrowserRouter([
  { path: '/login', element: <PublicOnly><LoginPage /></PublicOnly> },
  { path: '/register', element: <PublicOnly><RegisterPage /></PublicOnly> },
  { path: '/', element: <ProtectedRoute><HomePage /></ProtectedRoute> },
  { path: '*', element: <Navigate to="/" replace /> },
])
