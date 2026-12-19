import { Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { Landing } from './pages/Landing'
import { Dashboard } from './pages/Dashboard'
import { Headshot } from './pages/Headshot'
import { AdCreative } from './pages/AdCreative'
import { Ugc } from './pages/Ugc'
import { Chat } from './pages/Chat'
import { Billing } from './pages/Billing'
import { Login } from './pages/Login'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route path="/headshot" element={<Headshot />} />
      <Route path="/ad" element={<AdCreative />} />
      <Route path="/ugc" element={<Ugc />} />
      <Route path="/chat" element={<Chat />} />
      <Route
        path="/billing"
        element={
          <ProtectedRoute>
            <Billing />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}
