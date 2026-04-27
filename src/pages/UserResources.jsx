import { useState, useEffect } from 'react'
import { collection, onSnapshot, addDoc, setDoc, doc, getDocs } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

function ResourceBar({ label, value, max, color, icon }) {
  const pct = Math.min(Math.round((value / max) * 100), 100)
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="flex items-center gap-1">
          <span>{icon}</span>
          <span>{label}</span>
        </span>
        <span className={`font-medium ${pct < 20 ? 'text-red-600' : pct < 50 ? 'text-amber-600' : 'text-green-600'}`}>
          {value.toLocaleString()} / {max.toLocaleString()}
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            pct < 20 ? 'bg-red-500' : pct < 50 ? 'bg-amber-500' : color
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-gray-400 mt-0.5">{pct}% available</p>
    </div>
  )
}

const SEED_RESOURCES = [
  { id: 'food', label: 'Food Packets', icon: '🍱', value: 1240, max: 1700, color: 'bg-green-500' },
  { id: 'water', label: 'Drinking Water (L)', icon: '💧', value: 4800, max: 8700, color: 'bg-blue-500' },
  { id: 'medical', label: 'Medical Kits', icon: '🏥', value: 320, max: 840, color: 'bg-purple-500' },
  { id: 'shelter', label: 'Shelter Beds', icon: '🛏️', value: 650, max: 800, color: 'bg-teal-500' },
  { id: 'boats', label: 'Rescue Boats', icon: '⛵', value: 12, max: 60, color: 'bg-blue-400' },
  { id: 'blankets', label: 'Blankets', icon: '🧣', value: 890, max: 1200, color: 'bg-orange-400' },
]

export default function UserResources() {
  const [resources, setResources] = useState([])
  const [requesting, setRequesting] = useState(false)
  const [requestType, setRequestType] = useState('Food Packets')
  const [requestQty, setRequestQty] = useState('')
  const [requestLocation, setRequestLocation] = useState('')
  const [requests, setRequests] = useState([])
  const { user } = useAuth()

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'resources'), async (snap) => {
      if (!snap.empty) {
        setResources(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      } else {
        for (const r of SEED_RESOURCES) {
          await setDoc(doc(db, 'resources', r.id), r)
        }
      }
    })
    return unsub
  }, [])

  useEffect(() => {
    if (!user?.uid) return
    const unsub = onSnapshot(collection(db, 'resourceRequests'), (snap) => {
      const data = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(r => r.userId === user.uid)
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      setRequests(data)
    })
    return unsub
  }, [user])

  const submitRequest = async () => {
    if (!requestType || !requestQty || !requestLocation) {
      return toast.error('Please fill all fields')
    }
    setRequesting(true)
    try {
      const { addDoc } = await import('firebase/firestore')
      await addDoc(collection(db, 'resourceRequests'), {
        type: requestType,
        quantity: requestQty,
        location: requestLocation,
        userId: user?.uid,
        userName: user?.name || user?.email,
        status: 'Pending',
        timestamp: new Date().toISOString()
      })
      toast.success('Resource request submitted!')
      setRequestQty('')
      setRequestLocation('')
    } catch {
      toast.error('Failed to submit request')
    } finally {
      setRequesting(false)
    }
  }

  const statusColors = {
    Pending: 'bg-amber-100 text-amber-700',
    Approved: 'bg-green-100 text-green-700',
    Delivered: 'bg-blue-100 text-blue-700',
    Rejected: 'bg-red-100 text-red-700'
  }

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-2">
        <span className="text-lg">📦</span>
        <p className="text-blue-700 text-sm font-medium">
          Live relief resource availability — updated in real time
        </p>
      </div>

      <div className="bg-white border rounded-2xl p-4 flex flex-col gap-4">
        <h3 className="font-medium">Resource Availability</h3>
        {resources.map(r => (
          <ResourceBar
            key={r.id}
            label={r.label}
            icon={r.icon}
            value={r.value}
            max={r.max}
            color={r.color}
          />
        ))}
      </div>

      <div className="bg-white border rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-medium">📋 Request Resources</h3>
        <p className="text-xs text-gray-400">
          Submit a request and rescue teams will deliver to your location
        </p>
        <select
          className="border rounded-xl px-3 py-2 text-sm"
          value={requestType}
          onChange={e => setRequestType(e.target.value)}>
          <option>Food Packets</option>
          <option>Drinking Water</option>
          <option>Medical Kits</option>
          <option>Blankets</option>
          <option>Shelter</option>
          <option>Rescue Boat</option>
        </select>
        <input
          className="border rounded-xl px-3 py-2 text-sm"
          placeholder="Quantity needed (e.g. 5 packets)"
          value={requestQty}
          onChange={e => setRequestQty(e.target.value)} />
        <input
          className="border rounded-xl px-3 py-2 text-sm"
          placeholder="Your location / address"
          value={requestLocation}
          onChange={e => setRequestLocation(e.target.value)} />
        <button
          onClick={submitRequest}
          disabled={requesting}
          className="bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition">
          {requesting ? 'Submitting...' : '📤 Submit Request'}
        </button>
      </div>

      {requests.length > 0 && (
        <div className="bg-white border rounded-2xl p-4">
          <h3 className="font-medium mb-3">My Requests</h3>
          <div className="flex flex-col gap-2">
            {requests.map(r => (
              <div key={r.id} className="flex items-center gap-3 py-2 border-b last:border-0">
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.type}</p>
                  <p className="text-xs text-gray-400">
                    Qty: {r.quantity} · {r.location}
                  </p>
                  <p className="text-xs text-gray-300">
                    {new Date(r.timestamp).toLocaleString()}
                  </p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[r.status]}`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}