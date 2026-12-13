import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Wallets from './pages/Wallets'
import Allocations from './pages/Allocations'
import Settings from './pages/Settings'
import Layout from './components/Layout'
import { getUser } from './lib/session'

// These read the session when they render (on every navigation), not once when App
// first renders, so logging in or out takes effect without reloading the page.
function RequireUser({ children }) {
  return getUser() ? <Layout>{children}</Layout> : <Navigate to="/login" replace />
}

function GuestOnly({ children }) {
  return getUser() ? <Navigate to="/dashboard" replace /> : children
}

function Fallback() {
  return <Navigate to={getUser() ? '/dashboard' : '/login'} replace />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/dashboard" element={<RequireUser><Dashboard /></RequireUser>} />
        <Route path="/transactions" element={<RequireUser><Transactions /></RequireUser>} />
        <Route path="/wallets" element={<RequireUser><Wallets /></RequireUser>} />
        <Route path="/allocations" element={<RequireUser><Allocations /></RequireUser>} />
        <Route path="/settings" element={<RequireUser><Settings /></RequireUser>} />
        <Route path="*" element={<Fallback />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
