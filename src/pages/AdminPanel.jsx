import { useState, useEffect } from 'react'
import { collection, onSnapshot, addDoc, doc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { sendAlertSms } from '../sms'
import toast from 'react-hot-toast'
import { seedSafezones } from '../seedSafezones'

const DEFAULT_RESOURCES = [
  { id: 'food', label: 'Food Packets', icon: '🍱', value: 1240, max: 1700, color: 'bg-green-500' },
  { id: 'water', label: 'Drinking Water (L)', icon: '💧', value: 4800, max: 8700, color: 'bg-blue-500' },
  { id: 'medical', label: 'Medical Kits', icon: '🏥', value: 320, max: 840, color: 'bg-purple-500' },
  { id: 'shelter', label: 'Shelter Beds', icon: '🛏️', value: 650, max: 800, color: 'bg-teal-500' },
  { id: 'boats', label: 'Rescue Boats', icon: '⛵', value: 12, max: 60, color: 'bg-blue-400' },
  { id: 'blankets', label: 'Blankets', icon: '🧣', value: 890, max: 1200, color: 'bg-orange-400' },
]

const requestStatusColors = {
  Pending: 'bg-amber-100 text-amber-700',
  Approved: 'bg-green-100 text-green-700',
  Delivered: 'bg-blue-100 text-blue-700',
  Rejected: 'bg-red-100 text-red-700',
}

const inputCls = 'border dark:border-gray-600 rounded-lg px-2 py-1.5 text-sm w-full text-center bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400'

export default function AdminPanel() {
  const [alertMsg, setAlertMsg] = useState('')
  const [alertLevel, setAlertLevel] = useState('🔴 Red Alert')
  const [broadcasting, setBroadcasting] = useState(false)
  const [seeding, setSeeding] = useState(false)
  const [seeded, setSeeded] = useState(false)
  const [stats, setStats] = useState({ users: 0, incidents: 0, sos: 0, resolved: 0 })
  const [recentAlerts, setRecentAlerts] = useState([])
  const [resources, setResources] = useState([])
  const [resourceEdits, setResourceEdits] = useState({})
  const [savingResources, setSavingResources] = useState(false)
  const [resourceRequests, setResourceRequests] = useState([])
  const [requestFilter, setRequestFilter] = useState('Pending')
  const [safezones, setSafezones] = useState([])
  const [zoneEdits, setZoneEdits] = useState({})
  const [savingZones, setSavingZones] = useState(false)
  const [systemStatus] = useState([
    { name: 'Firebase Auth', status: 'Online', color: 'text-green-600' },
    { name: 'Firestore Database', status: 'Online', color: 'text-green-600' },
    { name: 'Google Maps API', status: 'Active', color: 'text-green-600' },
    { name: 'Weather API', status: 'Active', color: 'text-green-600' },
    { name: 'Fast2SMS', status: import.meta.env.VITE_FAST2SMS_KEY ? 'Active' : 'Not configured', color: import.meta.env.VITE_FAST2SMS_KEY ? 'text-green-600' : 'text-red-600' },
  ])

  useEffect(() => {
    const unsubIncidents = onSnapshot(collection(db, 'incidents'), (snap) => {
      const all = snap.docs.map(d => d.data())
      setStats(prev => ({ ...prev, incidents: all.length, resolved: all.filter(i => i.status === 'Resolved').length }))
    })
    const unsubSOS = onSnapshot(collection(db, 'sos'), (snap) => {
      setStats(prev => ({ ...prev, sos: snap.docs.length }))
    })
    const unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
      setStats(prev => ({ ...prev, users: snap.docs.length }))
    })
    const unsubAlerts = onSnapshot(collection(db, 'alerts'), (snap) => {
      setRecentAlerts(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 5))
    })
    const unsubResources = onSnapshot(collection(db, 'resources'), (snap) => {
      setResources(snap.empty ? DEFAULT_RESOURCES : snap.docs.map(d => ({ id: d.id, ...d.data() })))
    })
    const unsubRequests = onSnapshot(collection(db, 'resourceRequests'), (snap) => {
      setResourceRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)))
    })
    const unsubZones = onSnapshot(collection(db, 'safezones'), (snap) => {
      setSafezones(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name || '').localeCompare(b.name || '')))
    })
    return () => { unsubIncidents(); unsubSOS(); unsubUsers(); unsubAlerts(); unsubResources(); unsubRequests(); unsubZones() }
  }, [])

  const broadcastAlert = async () => {
    if (!alertMsg.trim()) return toast.error('Please enter an alert message')
    setBroadcasting(true)
    try {
      await addDoc(collection(db, 'alerts'), { level: alertLevel, message: alertMsg, timestamp: new Date().toISOString(), sentTo: stats.users })
      const smsSent = await sendAlertSms(alertLevel, alertMsg)
      toast.success(`Alert broadcast${smsSent > 0 ? ` + SMS sent to ${smsSent} users` : ''}!`)
      setAlertMsg('')
    } catch { toast.error('Failed to broadcast alert') }
    finally { setBroadcasting(false) }
  }

  const saveResources = async () => {
    setSavingResources(true)
    try {
      for (const r of resources) {
        const edits = resourceEdits[r.id] || {}
        await setDoc(doc(db, 'resources', r.id), { ...r, value: Number(edits.value ?? r.value), max: Number(edits.max ?? r.max) })
      }
      setResourceEdits({})
      toast.success('Resources updated!')
    } catch { toast.error('Failed to save resources') }
    finally { setSavingResources(false) }
  }

  const updateRequestStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, 'resourceRequests', id), { status, updatedAt: new Date().toISOString() })
      toast.success(`Request ${status.toLowerCase()}`)
    } catch { toast.error('Failed to update request') }
  }

  const saveZone = async (zone) => {
    const edits = zoneEdits[zone.id] || {}
    setSavingZones(zone.id)
    try {
      await updateDoc(doc(db, 'safezones', zone.id), {
        available: Number(edits.available ?? zone.available),
        capacity: Number(edits.capacity ?? zone.capacity),
        status: edits.status ?? zone.status,
        updatedAt: new Date().toISOString()
      })
      setZoneEdits(prev => { const n = { ...prev }; delete n[zone.id]; return n })
      toast.success(`${zone.name} updated!`)
    } catch { toast.error('Failed to update safe zone') }
    finally { setSavingZones(false) }
  }

  const setZoneEdit = (id, field, value) =>
    setZoneEdits(prev => ({ ...prev, [id]: { ...prev[id], [field]: value } }))

  const handleSeedSafezones = async () => {
    setSeeding(true)
    try {
      const result = await seedSafezones()
      toast(result ? '7 safe zones added!' : 'Safe zones already exist')
      setSeeded(true)
    } catch { toast.error('Failed to add safe zones') }
    finally { setSeeding(false) }
  }

  const filteredRequests = requestFilter === 'All' ? resourceRequests : resourceRequests.filter(r => r.status === requestFilter)

  const card = 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 flex flex-col gap-3'

  return (
    <div className="flex flex-col gap-4 p-4">
      <h3 className="font-bold text-lg dark:text-white">Admin Control Panel</h3>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Total Users', value: stats.users, color: 'dark:text-white' },
          { label: 'Total Incidents', value: stats.incidents, color: 'text-red-600' },
          { label: 'SOS Sent', value: stats.sos, color: 'text-amber-600' },
          { label: 'Resolved', value: stats.resolved, color: 'text-green-600' },
        ].map(s => (
          <div key={s.label} className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
            <p className={`text-2xl font-semibold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Broadcast Alert */}
      <div className={card}>
        <h3 className="font-medium dark:text-white">📢 Broadcast Alert</h3>
        <select
          className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
          value={alertLevel} onChange={e => setAlertLevel(e.target.value)}>
          <option>🔴 Red Alert</option>
          <option>🟠 Orange Alert</option>
          <option>🟡 Yellow Alert</option>
          <option>🟢 Green / All Clear</option>
        </select>
        <textarea
          className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-400"
          rows={3} placeholder="Type your alert message here..."
          value={alertMsg} onChange={e => setAlertMsg(e.target.value)} />
        <button onClick={broadcastAlert} disabled={broadcasting}
          className="bg-red-500 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-red-600 disabled:opacity-50 transition active:scale-95">
          {broadcasting ? 'Broadcasting...' : `🚨 Broadcast to ${stats.users} Users`}
        </button>
      </div>

      {/* Recent Broadcasts */}
      {recentAlerts.length > 0 && (
        <div className={card}>
          <h3 className="font-medium dark:text-white">📋 Recent Broadcasts</h3>
          <div className="flex flex-col gap-2">
            {recentAlerts.map(alert => (
              <div key={alert.id} className="border-b dark:border-gray-700 last:border-0 pb-2 last:pb-0">
                <div className="flex justify-between items-start gap-2">
                  <p className="text-sm font-medium dark:text-white">{alert.level}</p>
                  <p className="text-xs text-gray-400 flex-shrink-0">{new Date(alert.timestamp).toLocaleString()}</p>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{alert.message}</p>
                <p className="text-xs text-gray-300 dark:text-gray-500 mt-0.5">Sent to {alert.sentTo} users</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resource Requests */}
      <div className={card}>
        <div className="flex items-center justify-between">
          <h3 className="font-medium dark:text-white">📋 Resource Requests</h3>
          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
            {resourceRequests.filter(r => r.status === 'Pending').length} pending
          </span>
        </div>
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-xl">
          {['Pending', 'Approved', 'Delivered', 'Rejected', 'All'].map(f => (
            <button key={f} onClick={() => setRequestFilter(f)}
              className={`flex-1 text-xs py-1.5 rounded-lg transition font-medium
                ${requestFilter === f ? 'bg-white dark:bg-gray-600 shadow-sm text-violet-700 dark:text-violet-400 font-semibold' : 'text-gray-500 dark:text-gray-400'}`}>
              {f}
            </button>
          ))}
        </div>
        {filteredRequests.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-4">No {requestFilter.toLowerCase()} requests</p>
        )}
        <div className="flex flex-col gap-2">
          {filteredRequests.map(r => (
            <div key={r.id} className="border dark:border-gray-700 rounded-xl p-3 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium dark:text-white">{r.type}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Qty: {r.quantity} · 📍 {r.location}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">👤 {r.userName} · {new Date(r.timestamp).toLocaleString()}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${requestStatusColors[r.status]}`}>
                  {r.status}
                </span>
              </div>
              {r.status === 'Pending' && (
                <div className="flex gap-2">
                  <button onClick={() => updateRequestStatus(r.id, 'Approved')}
                    className="flex-1 bg-green-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-green-700">✅ Approve</button>
                  <button onClick={() => updateRequestStatus(r.id, 'Rejected')}
                    className="flex-1 bg-red-500 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-red-600">✗ Reject</button>
                </div>
              )}
              {r.status === 'Approved' && (
                <button onClick={() => updateRequestStatus(r.id, 'Delivered')}
                  className="w-full bg-blue-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-blue-700">📦 Mark Delivered</button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Resource Management */}
      <div className={card}>
        <h3 className="font-medium dark:text-white">📦 Manage Resources</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">Update current availability — changes reflect live for all users.</p>
        {resources.map(r => (
          <div key={r.id} className="flex items-center gap-2">
            <span className="text-lg w-6">{r.icon}</span>
            <span className="text-sm flex-1 truncate dark:text-gray-300">{r.label}</span>
            <input type="number" className={inputCls} placeholder="Now" defaultValue={r.value}
              onChange={e => setResourceEdits(prev => ({ ...prev, [r.id]: { ...prev[r.id], value: e.target.value } }))} />
            <span className="text-gray-400 text-xs">/</span>
            <input type="number" className={inputCls} placeholder="Max" defaultValue={r.max}
              onChange={e => setResourceEdits(prev => ({ ...prev, [r.id]: { ...prev[r.id], max: e.target.value } }))} />
          </div>
        ))}
        <button onClick={saveResources} disabled={savingResources}
          className="bg-teal-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-teal-700 disabled:opacity-50 transition">
          {savingResources ? '⏳ Saving...' : '💾 Save Resource Counts'}
        </button>
      </div>

      {/* Safe Zone Editor */}
      <div className={card}>
        <div className="flex items-center justify-between">
          <h3 className="font-medium dark:text-white">🗺️ Manage Safe Zones</h3>
          <span className="text-xs text-gray-400">{safezones.length} zones</span>
        </div>
        {safezones.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-4">No safe zones yet — seed them below</p>
        )}
        <div className="flex flex-col gap-3">
          {safezones.map(zone => {
            const edits = zoneEdits[zone.id] || {}
            const isDirty = Object.keys(edits).length > 0
            return (
              <div key={zone.id} className="border dark:border-gray-700 rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-tight dark:text-white">{zone.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                    (edits.status ?? zone.status) === 'Open' ? 'bg-green-100 text-green-700' :
                    (edits.status ?? zone.status) === 'Full' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>{edits.status ?? zone.status}</span>
                </div>
                <p className="text-xs text-gray-400">📍 {zone.address}</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Available</p>
                    <input type="number" className={inputCls} defaultValue={zone.available}
                      onChange={e => setZoneEdit(zone.id, 'available', e.target.value)} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Capacity</p>
                    <input type="number" className={inputCls} defaultValue={zone.capacity}
                      onChange={e => setZoneEdit(zone.id, 'capacity', e.target.value)} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mb-1">Status</p>
                    <select className="border dark:border-gray-600 rounded-lg px-2 py-1.5 text-sm w-full bg-white dark:bg-gray-700 dark:text-white focus:outline-none"
                      defaultValue={zone.status} onChange={e => setZoneEdit(zone.id, 'status', e.target.value)}>
                      <option>Open</option>
                      <option>Full</option>
                      <option>Closed</option>
                    </select>
                  </div>
                </div>
                {isDirty && (
                  <button onClick={() => saveZone(zone)} disabled={savingZones === zone.id}
                    className="w-full bg-violet-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-violet-700 disabled:opacity-50 transition">
                    {savingZones === zone.id ? '⏳ Saving...' : '💾 Save Changes'}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Database Setup */}
      <div className={card}>
        <h3 className="font-medium dark:text-white">🗄️ Database Setup</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">Add all Chennai safe zones to Firestore. Only needs to be done once.</p>
        <button onClick={handleSeedSafezones} disabled={seeding || seeded}
          className="bg-blue-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition">
          {seeding ? '⏳ Adding...' : seeded ? '✅ Safe zones added!' : '🗺️ Add Safe Zones to Database'}
        </button>
      </div>

      {/* System Status */}
      <div className={card}>
        <h3 className="font-medium dark:text-white">🖥️ System Status</h3>
        <div className="flex flex-col gap-2">
          {systemStatus.map(item => (
            <div key={item.name} className="flex justify-between items-center py-1.5 border-b dark:border-gray-700 last:border-0">
              <span className="text-sm text-gray-600 dark:text-gray-300">{item.name}</span>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${
                  item.color === 'text-green-600' ? 'bg-green-500' :
                  item.color === 'text-amber-600' ? 'bg-amber-500' : 'bg-red-500'
                }`}></span>
                <span className={`text-xs font-medium ${item.color}`}>{item.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
