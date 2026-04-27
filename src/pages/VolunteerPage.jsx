import { useState, useEffect } from 'react'
import { collection, onSnapshot, doc, updateDoc, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const skills = [
  'First Aid', 'Swimming', 'Driving', 'Medical',
  'Search & Rescue', 'Communication', 'Cooking', 'Logistics'
]

export default function VolunteerPage() {
  const { user } = useAuth()
  const [volunteers, setVolunteers] = useState([])
  const [myRegistration, setMyRegistration] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selectedSkills, setSelectedSkills] = useState([])
  const [availability, setAvailability] = useState('Available')
  const [area, setArea] = useState('')
  const [experience, setExperience] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'volunteers'), (snap) => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      setVolunteers(data)
      setMyRegistration(data.find(v => v.userId === user?.uid) || null)
      setLoading(false)
    })
    return unsub
  }, [user])

  const toggleSkill = (skill) =>
    setSelectedSkills(prev => prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill])

  const handleRegister = async () => {
    if (selectedSkills.length === 0) return toast.error('Select at least one skill')
    if (!area) return toast.error('Please enter your area')
    setSubmitting(true)
    try {
      await setDoc(doc(db, 'volunteers', user.uid), {
        userId: user.uid,
        name: user?.name || user?.email,
        email: user?.email,
        skills: selectedSkills,
        availability,
        area,
        experience,
        status: 'Active',
        registeredAt: myRegistration?.registeredAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      })
      toast.success(myRegistration ? 'Registration updated!' : 'Registered as volunteer!')
      setShowForm(false)
    } catch {
      toast.error('Failed to register')
    } finally {
      setSubmitting(false)
    }
  }

  const updateAvailability = async (newStatus) => {
    if (!myRegistration) return
    try {
      await updateDoc(doc(db, 'volunteers', myRegistration.id), { availability: newStatus })
      toast.success(`Status updated to ${newStatus}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  const openEditForm = () => {
    setSelectedSkills(myRegistration.skills)
    setArea(myRegistration.area)
    setExperience(myRegistration.experience || '')
    setAvailability(myRegistration.availability)
    setShowForm(true)
  }

  const statusColors = {
    Available: 'bg-green-100 text-green-700',
    Deployed: 'bg-amber-100 text-amber-700',
    Unavailable: 'bg-gray-100 text-gray-600'
  }

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-3">
        <span className="text-lg">🤝</span>
        <div>
          <p className="text-green-700 font-medium text-sm">
            {volunteers.filter(v => v.availability === 'Available').length} volunteers available
          </p>
          <p className="text-green-600 text-xs mt-0.5">Join the team and help your community</p>
        </div>
      </div>

      {myRegistration && !showForm && (
        <div className="bg-white border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium">My Volunteer Status</h3>
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[myRegistration.availability]}`}>
              {myRegistration.availability}
            </span>
          </div>
          <div className="flex flex-col gap-2 text-sm text-gray-600 mb-4">
            <p>📍 Area: {myRegistration.area}</p>
            <p>🛠️ Skills: {myRegistration.skills.join(', ')}</p>
            <p>📅 Registered: {new Date(myRegistration.registeredAt).toLocaleDateString()}</p>
          </div>
          <p className="text-xs text-gray-400 mb-2">Update your availability:</p>
          <div className="flex gap-2 mb-3">
            {['Available', 'Deployed', 'Unavailable'].map(status => (
              <button key={status} onClick={() => updateAvailability(status)}
                className={`flex-1 py-2 rounded-xl text-xs font-medium transition
                  ${myRegistration.availability === status ? statusColors[status] : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {status}
              </button>
            ))}
          </div>
          <button onClick={openEditForm} className="w-full border py-2 rounded-xl text-xs text-gray-600 hover:bg-gray-50">
            ✏️ Edit Registration
          </button>
        </div>
      )}

      {!myRegistration && !showForm && (
        <button onClick={() => setShowForm(true)}
          className="bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 transition">
          🙋 Register as Volunteer
        </button>
      )}

      {showForm && (
        <div className="bg-white border rounded-2xl p-4 flex flex-col gap-3">
          <h3 className="font-medium">{myRegistration ? 'Edit Registration' : 'Volunteer Registration'}</h3>

          <div>
            <label className="text-xs text-gray-500 mb-2 block">Select your skills (choose all that apply)</label>
            <div className="flex flex-wrap gap-2">
              {skills.map(skill => (
                <button key={skill} onClick={() => toggleSkill(skill)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition
                    ${selectedSkills.includes(skill) ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {skill}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Your Area / Location</label>
            <input className="border rounded-xl px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-green-400"
              placeholder="e.g. T. Nagar, Chennai" value={area} onChange={e => setArea(e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Availability</label>
            <select className="border rounded-xl px-3 py-2 text-sm w-full"
              value={availability} onChange={e => setAvailability(e.target.value)}>
              <option>Available</option>
              <option>Weekends only</option>
              <option>On call</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 mb-1 block">Previous experience (optional)</label>
            <textarea className="border rounded-xl px-3 py-2 text-sm w-full" rows={2}
              placeholder="Any previous disaster response or volunteer experience..."
              value={experience} onChange={e => setExperience(e.target.value)} />
          </div>

          <div className="flex gap-2">
            <button onClick={() => setShowForm(false)}
              className="flex-1 border py-2.5 rounded-xl text-sm hover:bg-gray-50">
              Cancel
            </button>
            <button onClick={handleRegister} disabled={submitting}
              className="flex-1 bg-green-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              {submitting ? 'Saving...' : myRegistration ? 'Update' : 'Register'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border rounded-2xl p-4">
        <h3 className="font-medium mb-3">All Volunteers ({volunteers.length})</h3>
        {loading && <p className="text-gray-400 text-sm text-center py-4 animate-pulse">Loading volunteers...</p>}
        {!loading && volunteers.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No volunteers registered yet</p>}
        <div className="flex flex-col gap-0">
          {volunteers.map(v => (
            <div key={v.id} className="flex items-center gap-3 py-2.5 border-b last:border-0">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-sm font-semibold text-green-700 flex-shrink-0">
                {v.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{v.name}</p>
                <p className="text-xs text-gray-400 truncate">
                  📍 {v.area} · 🛠️ {v.skills?.slice(0, 2).join(', ')}
                  {v.skills?.length > 2 ? ` +${v.skills.length - 2}` : ''}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${statusColors[v.availability] || 'bg-gray-100 text-gray-600'}`}>
                {v.availability}
              </span>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
