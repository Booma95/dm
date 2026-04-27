import { useState, useEffect } from 'react'
import { doc, updateDoc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function UserProfile() {
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [emergencyContact, setEmergencyContact] = useState('')
  const [emergencyName, setEmergencyName] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) return
      try {
        const docSnap = await getDoc(doc(db, 'users', user.uid))
        if (docSnap.exists()) {
          const data = docSnap.data()
          setName(data.name || '')
          setPhone(data.phone || '')
          setAddress(data.address || '')
          setBloodGroup(data.bloodGroup || '')
          setEmergencyContact(data.emergencyContact || '')
          setEmergencyName(data.emergencyName || '')
        }
      } catch {
        toast.error('Failed to load profile')
      } finally {
        setFetching(false)
      }
    }
    fetchProfile()
  }, [user])

  const handleSave = async () => {
    if (!name) return toast.error('Name is required')
    setLoading(true)
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        name,
        phone,
        address,
        bloodGroup,
        emergencyContact,
        emergencyName,
        updatedAt: new Date().toISOString()
      })
      toast.success('Profile updated successfully!')
    } catch {
      toast.error('Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) return (
    <div className="flex items-center justify-center p-12">
      <p className="text-gray-400 animate-pulse">Loading profile...</p>
    </div>
  )

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-white border rounded-2xl p-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center text-2xl font-semibold text-blue-600">
          {name ? name.charAt(0).toUpperCase() : '?'}
        </div>
        <div>
          <p className="font-semibold text-lg">{name || 'No name set'}</p>
          <p className="text-sm text-gray-400">{user?.email}</p>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
            Public User
          </span>
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-medium">Personal Information</h3>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Full Name *</label>
          <input
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Your full name"
            value={name}
            onChange={e => setName(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Phone Number</label>
          <input
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="+91 XXXXX XXXXX"
            value={phone}
            onChange={e => setPhone(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Home Address</label>
          <textarea
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Your home address"
            rows={2}
            value={address}
            onChange={e => setAddress(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Blood Group</label>
          <select
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
            value={bloodGroup}
            onChange={e => setBloodGroup(e.target.value)}>
            <option value="">Select blood group</option>
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-medium">🚨 Emergency Contact</h3>
        <p className="text-xs text-gray-400">
          This person will be notified if you send an SOS
        </p>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Contact Name</label>
          <input
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-red-400"
            placeholder="Emergency contact name"
            value={emergencyName}
            onChange={e => setEmergencyName(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Contact Phone</label>
          <input
            className="border rounded-xl px-3 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-red-400"
            placeholder="+91 XXXXX XXXXX"
            value={emergencyContact}
            onChange={e => setEmergencyContact(e.target.value)} />
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
        💡 Keeping your profile updated helps rescue teams identify and assist you faster during emergencies.
      </div>

      <button
        onClick={handleSave}
        disabled={loading}
        className="bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 transition">
        {loading ? 'Saving...' : '💾 Save Profile'}
      </button>

    </div>
  )
}