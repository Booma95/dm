import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ThemeProvider } from './context/ThemeContext'
import Landing from './pages/Landing'
import UserLogin from './pages/UserLogin'
import RescuerLogin from './pages/RescuerLogin'
import UserHome from './pages/UserHome'
import RescuerDashboard from './pages/RescuerDashboard'

function ProtectedUser({ children }) {
  const { role } = useAuth()
  return role === 'user' ? children : <Navigate to="/" />
}

function ProtectedRescuer({ children }) {
  const { role } = useAuth()
  return role === 'rescuer' || role === 'admin' ? children : <Navigate to="/" />
}

function AppRoutes() {
  return (
    <>
      <Toaster position="bottom-center" />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login/user" element={<UserLogin />} />
        <Route path="/login/rescuer" element={<RescuerLogin />} />
        <Route path="/user/*" element={<ProtectedUser><UserHome /></ProtectedUser>} />
        <Route path="/rescuer/*" element={<ProtectedRescuer><RescuerDashboard /></ProtectedRescuer>} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </ThemeProvider>
  )
}