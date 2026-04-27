import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { collection, onSnapshot, doc, updateDoc, query, orderBy, limit } from 'firebase/firestore'
import { db } from '../firebase'
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api'
import toast from 'react-hot-toast'
import RescuerIncidents from './RescuerIncidents'
import RescuerTeam from './RescuerTeam'
import AdminPanel from './AdminPanel'
import DarkModeToggle from '../components/DarkModeToggle'

function DashboardTab() {
  const [sosList, setSosList] = useState([])
  const [stats, setStats] = useState({ sos: 0, rescued: 0, teams: 5 })
  const [liveAlert, setLiveAlert] = useState(null)
  const [mapRef, setMapRef] = useState(null)

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_MAPS_API_KEY
  })

  useEffect(() => {
    const unsubSOS = onSnapshot(collection(db, 'sos'), (snapshot) => {
      const all = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
      const active = all
        .filter(s => s.status === 'Active' || s.status === 'Accepted')
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      const rescued = all.filter(s => {
        const d = new Date(s.timestamp)
        const today = new Date()
        return s.status === 'Rescued' &&
          d.getDate() === today.getDate() &&
          d.getMonth() === today.getMonth() &&
          d.getFullYear() === today.getFullYear()
      }).length
      setSosList(active)
      setStats(prev => ({ ...prev, sos: active.length, rescued }))
    })

    const q = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(1))
    const unsubAlert = onSnapshot(q, (snap) => {
      setLiveAlert(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() })
    })

    return () => { unsubSOS(); unsubAlert() }
  }, [])

  const acceptSOS = async (id) => {
    try {
      await updateDoc(doc(db, 'sos', id), { status: 'Accepted' })
      toast.success('SOS accepted.')
    } catch {
      toast.error('Failed to accept SOS')
    }
  }

  const markRescued = async (id) => {
    try {
      await updateDoc(doc(db, 'sos', id), {
        status: 'Rescued',
        rescuedAt: new Date().toISOString()
      })
      toast.success('Marked as rescued! 🎉')
    } catch {
      toast.error('Failed to update status')
    }
  }

  const onMapLoad = useCallback((map) => setMapRef(map), [])

  const sosWithCoords = sosList.filter(s => s.lat && s.lng)

  return (
    <div className="flex flex-col gap-4 p-4">
      {liveAlert ? (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-3 flex items-start gap-3">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse mt-1 flex-shrink-0"></span>
          <div>
            <p className="text-red-700 dark:text-red-400 font-medium text-sm">{liveAlert.level}</p>
            <p className="text-red-600 dark:text-red-500 text-xs mt-0.5">{liveAlert.message}</p>
          </div>
        </div>
      ) : (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-3 flex items-start gap-3">
          <span className="w-2 h-2 rounded-full bg-green-500 mt-1 flex-shrink-0"></span>
          <p className="text-green-700 dark:text-green-400 text-sm font-medium">🟢 No active alerts</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Active SOS</p>
          <p className="text-2xl font-semibold mt-1 text-red-600">{stats.sos}</p>
        </div>
        <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Rescued Today</p>
          <p className="text-2xl font-semibold mt-1 text-green-600">{stats.rescued}</p>
        </div>
        <div className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Teams Active</p>
          <p className="text-2xl font-semibold mt-1 text-blue-600">{stats.teams}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4">
        <h3 className="font-medium mb-3 dark:text-white">
          Live SOS Requests
          {sosList.length > 0 && (
            <span className="ml-2 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">
              {sosList.length} active
            </span>
          )}
        </h3>
        {sosList.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-4">No active SOS requests</p>
        )}
        {sosList.map(s => (
          <div key={s.id} className="py-3 border-b dark:border-gray-700 last:border-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-lg flex-shrink-0">🆘</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium dark:text-white">{s.type}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    s.status === 'Active' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  }`}>{s.status}</span>
                </div>
                <p className="text-xs text-gray-400">{s.location}</p>
                <p className="text-xs text-gray-300 dark:text-gray-500">
                  {new Date(s.timestamp).toLocaleTimeString()} · {s.userName}
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-2 ml-12">
              {s.status === 'Active' && (
                <button onClick={() => acceptSOS(s.id)}
                  className="flex-1 bg-amber-500 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-amber-600">
                  ✋ Accept
                </button>
              )}
              {s.status === 'Accepted' && (
                <button onClick={() => markRescued(s.id)}
                  className="flex-1 bg-green-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-green-700">
                  ✅ Mark Rescued
                </button>
              )}
              {s.lat && s.lng && (
                <button
                  onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`, '_blank')}
                  className="flex-1 bg-blue-600 text-white py-1.5 rounded-lg text-xs font-medium hover:bg-blue-700">
                  🗺️ Navigate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {isLoaded && (
        <GoogleMap
          mapContainerStyle={{ width: '100%', height: '220px', borderRadius: '16px' }}
          center={sosWithCoords[0] ? { lat: sosWithCoords[0].lat, lng: sosWithCoords[0].lng } : { lat: 13.0827, lng: 80.2707 }}
          zoom={11}
          onLoad={onMapLoad}
          options={{ disableDefaultUI: true, zoomControl: true }}
        >
          {sosWithCoords.map(s => (
            <Marker
              key={s.id}
              position={{ lat: s.lat, lng: s.lng }}
              icon="http://maps.google.com/mapfiles/ms/icons/red-dot.png"
              title={`${s.type} — ${s.userName}`}
            />
          ))}
        </GoogleMap>
      )}
      {!isLoaded && (
        <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl h-36 flex flex-col items-center justify-center gap-2 border dark:border-gray-600">
          <span className="text-4xl animate-bounce">🗺️</span>
          <p className="text-xs text-gray-400 animate-pulse">Loading map...</p>
        </div>
      )}
    </div>
  )
}

export default function RescuerDashboard() {
  const [activeTab, setActiveTab] = useState('Dashboard')
  const { role, user, logout } = useAuth()
  const navigate = useNavigate()

  const TABS = ['Dashboard', 'Incidents', 'Team', ...(role === 'admin' ? ['Admin'] : [])]

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const tabContent = {
    Dashboard: <DashboardTab />,
    Incidents: <RescuerIncidents />,
    Team: <RescuerTeam />,
    Admin: <AdminPanel />,
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950 flex flex-col">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center text-sm shadow-sm">
            🚒
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight dark:text-white">
              RescueNet · <span className="text-orange-600 capitalize">{role}</span>
            </h1>
            <p className="text-xs text-gray-400">{user?.name || user?.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DarkModeToggle />
          <button onClick={handleLogout}
            className="text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-300 font-medium transition">
            Logout
          </button>
        </div>
      </div>
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 mx-4 mt-3 p-1 rounded-xl">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`flex-1 text-xs py-1.5 rounded-lg transition font-medium
              ${activeTab === tab ? 'bg-white dark:bg-gray-700 shadow-sm text-violet-700 dark:text-violet-400 font-semibold' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}>
            {tab}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto">
        {tabContent[activeTab]}
      </div>
    </div>
  )
}