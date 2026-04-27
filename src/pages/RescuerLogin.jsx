import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase'
import toast from 'react-hot-toast'

export default function RescuerLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const { loginRescuer } = useAuth()
  const navigate = useNavigate()

  const handleForgotPassword = async () => {
    if (!forgotEmail) return toast.error('Enter your email address')
    setForgotLoading(true)
    try {
      await sendPasswordResetEmail(auth, forgotEmail)
      toast.success('Password reset email sent!')
      setForgotOpen(false)
      setForgotEmail('')
    } catch (err) {
      if (err.code === 'auth/user-not-found') toast.error('No account found with this email.')
      else toast.error('Failed to send reset email.')
    } finally {
      setForgotLoading(false)
    }
  }

  const handleLogin = async () => {
    if (!email || !password) return toast.error('Please fill all fields')
    setLoading(true)
    try {
      await loginRescuer(email, password)
      toast.success('Logged in successfully!')
      navigate('/rescuer')
    } catch (err) {
      if (err.message === 'Not authorized as rescuer or admin') toast.error('You are not registered as a rescuer.')
      else if (err.code === 'auth/invalid-credential') toast.error('Invalid email or password.')
      else toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputCls = 'border border-gray-200 rounded-xl px-4 py-3 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white transition'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-8" style={{ background: 'linear-gradient(160deg, #fff7ed 0%, #ffedd5 40%, #fff7ed 100%)' }}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-red-500 to-rose-500" />

      <button onClick={() => navigate('/')} className="self-start text-sm text-gray-500 hover:text-gray-800 font-medium">
        ← Back
      </button>

      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-3xl mx-auto shadow-lg shadow-orange-200 mb-3">
          🚒
        </div>
        <h1 className="text-2xl font-bold text-gray-900">RescueNet</h1>
        <p className="text-gray-400 text-xs mt-0.5 font-medium">Authorized Personnel Only</p>
      </div>

      <div className="w-full max-w-xs text-center">
        <h2 className="text-lg font-semibold text-gray-800">Rescuer / Admin Login</h2>
        <p className="text-gray-400 text-xs mt-0.5">Sign in with your official credentials</p>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <div>
          <label className="text-xs text-gray-500 mb-1 block font-medium">Official Email</label>
          <input type="email" className={inputCls} placeholder="rescuer@rescuenet.in"
            value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block font-medium">Password</label>
          <input type="password" className={inputCls} placeholder="Your password"
            value={password} onChange={e => setPassword(e.target.value)} />
        </div>

        <button onClick={handleLogin} disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white transition-all active:scale-95 shadow-md shadow-orange-100 disabled:opacity-50 mt-1"
          style={{ background: 'linear-gradient(135deg, #ea580c, #dc2626)' }}>
          {loading ? 'Please wait...' : '🚒 Login as Rescuer / Admin'}
        </button>

        <button onClick={() => setForgotOpen(true)} className="text-xs text-orange-600 hover:underline text-center">
          Forgot password?
        </button>

        <div className="bg-white/80 border border-amber-200 rounded-xl p-3 text-xs text-amber-700 text-center font-medium">
          ⚠️ Rescuer and Admin accounts are created by the system administrator only.
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xs shadow-xl flex flex-col gap-4">
            <div className="text-center">
              <div className="text-3xl mb-1">🔑</div>
              <h3 className="font-semibold">Reset Password</h3>
              <p className="text-xs text-gray-400 mt-1">We'll send a reset link to your email</p>
            </div>
            <input type="email" className={inputCls} placeholder="Your official email"
              value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} />
            <button onClick={handleForgotPassword} disabled={forgotLoading}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition active:scale-95"
              style={{ background: 'linear-gradient(135deg, #ea580c, #dc2626)' }}>
              {forgotLoading ? 'Sending...' : '📧 Send Reset Link'}
            </button>
            <button onClick={() => { setForgotOpen(false); setForgotEmail('') }}
              className="border py-2.5 rounded-xl text-sm hover:bg-gray-50 font-medium">
              Cancel
            </button>
          </div>
        </div>
      )}

    </div>
  )
}
