import { createContext, useContext, useState, useEffect } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { auth, db } from '../firebase'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [role, setRole] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const docRef = doc(db, 'users', firebaseUser.uid)
          const docSnap = await getDoc(docRef)
          if (docSnap.exists()) {
            const data = docSnap.data()
            setUser({ ...firebaseUser, name: data.name, phone: data.phone })
            setRole(data.role)
          } else {
            setUser(firebaseUser)
            setRole('user')
          }
        } else {
          setUser(null)
          setRole(null)
        }
      } catch (err) {
        console.error('Auth error:', err)
        setUser(null)
        setRole(null)
      } finally {
        setLoading(false)
      }
    })
    return unsub
  }, [])

  const registerUser = async (email, password, name, phone) => {
    const result = await createUserWithEmailAndPassword(auth, email, password)
    await setDoc(doc(db, 'users', result.user.uid), {
      name,
      phone,
      email,
      role: 'user',
      createdAt: new Date().toISOString()
    })
    setUser({ ...result.user, name })
    setRole('user')
  }

  const loginUser = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password)
    const docSnap = await getDoc(doc(db, 'users', result.user.uid))
    if (docSnap.exists()) {
      const data = docSnap.data()
      setUser({ ...result.user, name: data.name })
      setRole(data.role)
    }
  }

  const loginRescuer = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password)
    const docSnap = await getDoc(doc(db, 'users', result.user.uid))
    if (docSnap.exists()) {
      const data = docSnap.data()
      if (data.role !== 'rescuer' && data.role !== 'admin') {
        await signOut(auth)
        throw new Error('Not authorized as rescuer or admin')
      }
      setUser({ ...result.user, name: data.name })
      setRole(data.role)
    } else {
      await signOut(auth)
      throw new Error('Account not found in system')
    }
  }

  const logout = async () => {
    await signOut(auth)
    setUser(null)
    setRole(null)
  }

  return (
    <AuthContext.Provider value={{
      user, role, loading,
      registerUser, loginUser, loginRescuer, logout
    }}>
      {loading ? (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4">
          <div className="text-5xl">🛡️</div>
          <p className="text-gray-800 font-bold text-xl">RescueNet</p>
          <p className="text-gray-500 text-sm animate-pulse">Please wait...</p>
        </div>
      ) : children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}