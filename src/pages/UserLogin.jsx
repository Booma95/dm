import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase'
import toast from 'react-hot-toast'

export default function UserLogin() {
  const [isRegister, setIsRegister] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const { loginUser, registerUser } = useAuth()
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

  const handleSubmit = async () => {
    if (!email || !password) return toast.error('Please fill all fields')
    if (isRegister && !name) return toast.error('Please enter your name')
    setLoading(true)
    try {
      if (isRegister) {
        await registerUser(email, password, name, phone)
        toast.success(`Welcome to RescueNet, ${name}!`)
      } else {
        await loginUser(email, password)
        toast.success('Signed in to RescueNet!')
      }
      navigate('/user')
    } catch (err) {
      if (err.code === 'auth/user-not-found') toast.error('No account found. Please register.')
      else if (err.code === 'auth/wrong-password') toast.error('Incorrect password.')
      else if (err.code === 'auth/invalid-credential') toast.error('Invalid email or password.')
      else if (err.code === 'auth/email-already-in-use') toast.error('Email already registered.')
      else if (err.code === 'auth/weak-password') toast.error('Password must be at least 6 characters.')
      else toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inputCls = 'border border-gray-200 rounded-xl px-4 py-3 text-sm w-full focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent bg-white transition'

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-8" style={{ background: 'linear-gradient(160deg, #f5f3ff 0%, #ede9fe 40%, #faf5ff 100%)' }}>
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />

      <button onClick={() => navigate('/')} className="self-start text-sm text-gray-500 hover:text-gray-800 font-medium">
        ← Back
      </button>

      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-3xl mx-auto shadow-lg shadow-violet-200 mb-3">
          🛡️
        </div>
        <h1 className="text-2xl font-bold text-gray-900">RescueNet</h1>
        <p className="text-gray-400 text-xs mt-0.5 font-medium">Disaster Management System</p>
      </div>

      <div className="w-full max-w-xs text-center">
        <h2 className="text-lg font-semibold text-gray-800">
          {isRegister ? 'Create Account' : 'Welcome back'}
        </h2>
        <p className="text-gray-400 text-xs mt-0.5">
          {isRegister ? 'Register to use RescueNet services' : 'Sign in to access RescueNet'}
        </p>
      </div>

      <div className="flex gap-1 bg-white/80 backdrop-blur p-1 rounded-xl w-full max-w-xs border border-gray-100 shadow-sm">
        <button onClick={() => setIsRegister(false)}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${!isRegister ? 'bg-white shadow-sm text-violet-700 font-semibold' : 'text-gray-500 hover:text-gray-700'}`}>
          Sign In
        </button>
        <button onClick={() => setIsRegister(true)}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${isRegister ? 'bg-white shadow-sm text-violet-700 font-semibold' : 'text-gray-500 hover:text-gray-700'}`}>
          Register
        </button>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        {isRegister && (
          <>
            <div>
              <label className="text-xs text-gray-500 mb-1 block font-medium">Full Name *</label>
              <input className={inputCls} placeholder="Your full name" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block font-medium">Phone Number</label>
              <input className={inputCls} placeholder="+91 XXXXX XXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
          </>
        )}

        <div>
          <label className="text-xs text-gray-500 mb-1 block font-medium">Email Address *</label>
          <input type="email" className={inputCls} placeholder="yourname@email.com" value={email} onChange={e => setEmail(e.target.value)} />
        </div>

        <div>
          <label className="text-xs text-gray-500 mb-1 block font-medium">Password *</label>
          <input type="password" className={inputCls} placeholder="Minimum 6 characters" value={password} onChange={e => setPassword(e.target.value)} />
        </div>

        <button onClick={handleSubmit} disabled={loading}
          className="w-full py-3 rounded-xl font-semibold text-white transition-all active:scale-95 shadow-md shadow-violet-100 disabled:opacity-50 mt-1"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #9333ea)' }}>
          {loading ? 'Please wait...' : isRegister ? '🚀 Create Account' : '🔐 Sign In'}
        </button>

        {!isRegister && (
          <>
            <button onClick={() => setForgotOpen(true)} className="text-xs text-violet-600 hover:underline text-right -mt-1">
              Forgot password?
            </button>
            <p className="text-center text-xs text-gray-400">
              Don't have an account?{' '}
              <button onClick={() => setIsRegister(true)} className="text-violet-600 font-medium hover:underline">Register here</button>
            </p>
          </>
        )}

        {isRegister && (
          <p className="text-center text-xs text-gray-400">
            Already have an account?{' '}
            <button onClick={() => setIsRegister(false)} className="text-violet-600 font-medium hover:underline">Sign in</button>
          </p>
        )}
      </div>

      <div className="bg-white/70 backdrop-blur border border-violet-100 rounded-xl p-3 w-full max-w-xs shadow-sm">
        <p className="text-violet-700 text-xs text-center font-medium">
          🛡️ Your data is secured with Firebase Authentication
        </p>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-xs shadow-xl flex flex-col gap-4">
            <div className="text-center">
              <div className="text-3xl mb-1">🔑</div>
              <h3 className="font-semibold">Reset Password</h3>
              <p className="text-xs text-gray-400 mt-1">We'll send a reset link to your email</p>
            </div>
            <input type="email" className={inputCls} placeholder="Your email address"
              value={forgotEmail} onChange={e => setForgotEmail(e.target.value)} />
            <button onClick={handleForgotPassword} disabled={forgotLoading}
              className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-50 transition active:scale-95"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #9333ea)' }}>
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
