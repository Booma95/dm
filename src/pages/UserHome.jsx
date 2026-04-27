import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { collection, addDoc, onSnapshot, query, orderBy, limit, getDocs, where } from 'firebase/firestore'
import { db } from '../firebase'
import { sendSMS } from '../sms'
import toast from 'react-hot-toast'
import DarkModeToggle from '../components/DarkModeToggle'
import UserWeather from './UserWeather'
import UserSafeZones from './UserSafeZones'
import UserResources from './UserResources'
import UserProfile from './UserProfile'
import VolunteerPage from './VolunteerPage'
import DamageReport from './DamageReport'

const TABS = ['Home', 'Weather', 'Safe Zones', 'Resources', 'Volunteer', 'Report', 'Profile']

function HomeTab({ user }) {
  const [sosOpen, setSosOpen] = useState(false)
  const [sosType, setSosType] = useState('Trapped — need rescue')
  const [incidentType, setIncidentType] = useState('Flood')
  const [location, setLocation] = useState('')
  const [desc, setDesc] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [liveAlert, setLiveAlert] = useState(null)
  const [gpsCoords, setGpsCoords] = useState(null)
  const [gpsStatus, setGpsStatus] = useState('Tap SOS to detect location')

  useEffect(() => {
    const q = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(1))
    return onSnapshot(q, (snap) => {
      if (!snap.empty) setLiveAlert({ id: snap.docs[0].id, ...snap.docs[0].data() })
      else setLiveAlert(null)
    })
  }, [])

  const openSOS = () => {
    setSosOpen(true)
    setGpsStatus('Detecting GPS...')
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsStatus(`${pos.coords.latitude.toFixed(5)}°N, ${pos.coords.longitude.toFixed(5)}°E`)
      },
      () => setGpsStatus('GPS unavailable — location unknown')
    )
  }

  const sendSOS = async () => {
    try {
      await addDoc(collection(db, 'sos'), {
        type: sosType,
        userId: user?.uid || 'anonymous',
        userName: user?.name || 'Unknown',
        location: gpsCoords
          ? `${gpsCoords.lat.toFixed(5)}°N, ${gpsCoords.lng.toFixed(5)}°E`
          : 'Location unavailable',
        lat: gpsCoords?.lat || null,
        lng: gpsCoords?.lng || null,
        gps: gpsStatus,
        timestamp: new Date().toISOString(),
        status: 'Active'
      })
      setSosOpen(false)
      toast.success('🆘 SOS sent! Rescue team notified')

      // SMS emergency contact
      const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', user?.uid)))
      if (!userDoc.empty) {
        const userData = userDoc.docs[0].data()
        if (userData.emergencyContact) {
          await sendSMS(
            [userData.emergencyContact],
            `ALERT: ${userData.name || 'Someone'} sent an SOS (${sosType}) from ${gpsStatus}. Automated message from RescueNet.`
          )
        }
      }

      // SMS all rescuers
      const rescuers = await getDocs(query(collection(db, 'users'), where('role', 'in', ['rescuer', 'admin'])))
      const phones = []
      rescuers.forEach(d => { if (d.data().phone) phones.push(d.data().phone) })
      if (phones.length > 0) {
        await sendSMS(
          phones,
          `NEW SOS: ${sosType} by ${user?.name || 'Unknown'} at ${gpsStatus}. Open RescueNet to respond.`
        )
      }
    } catch {
      toast.error('Failed to send SOS. Try again.')
    }
  }

  const submitIncident = async () => {
    if (!location) return toast.error('Please enter a location')
    setSubmitting(true)
    try {
      await addDoc(collection(db, 'incidents'), {
        type: incidentType,
        location,
        description: desc,
        status: 'Open',
        timestamp: new Date().toISOString(),
        reportedBy: user?.uid || 'anonymous',
        reporterName: user?.name || 'Unknown'
      })
      toast.success(`Incident reported: ${incidentType}`)
      setLocation('')
      setDesc('')
    } catch {
      toast.error('Failed to submit. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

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
          <p className="text-green-700 dark:text-green-400 text-sm font-medium">🟢 No active alerts — All clear</p>
        </div>
      )}

      <button
        onClick={openSOS}
        className="bg-red-500 text-white py-4 rounded-xl text-xl font-semibold tracking-widest hover:bg-red-600 active:scale-95 transition">
        🆘 SOS — Send Distress Signal
      </button>

      {sosOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <div className="text-center mb-4">
              <div className="text-3xl mb-1">🆘</div>
              <h3 className="font-semibold text-lg dark:text-white">Send SOS Alert</h3>
              <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">
                Your location will be sent to the nearest rescue team
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <div className="bg-gray-50 dark:bg-gray-700 rounded-xl px-3 py-2 text-xs text-gray-500 dark:text-gray-400">
                📍 {gpsStatus}
              </div>
              <select
                className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm
                  bg-white dark:bg-gray-700 dark:text-white"
                value={sosType}
                onChange={e => setSosType(e.target.value)}>
                <option>Trapped — need rescue</option>
                <option>Medical emergency</option>
                <option>Flood — need evacuation</option>
                <option>Fire nearby</option>
                <option>Other</option>
              </select>
              <button
                onClick={sendSOS}
                className="bg-red-500 text-white py-3 rounded-xl font-medium hover:bg-red-600">
                🚨 Confirm SOS
              </button>
              <button
                onClick={() => setSosOpen(false)}
                className="border dark:border-gray-600 py-3 rounded-xl text-sm
                  hover:bg-gray-50 dark:hover:bg-gray-700 dark:text-white">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-2xl p-4 flex flex-col gap-3">
        <h3 className="font-medium dark:text-white">Report an Incident</h3>
        <select
          className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm
            bg-white dark:bg-gray-700 dark:text-white"
          value={incidentType}
          onChange={e => setIncidentType(e.target.value)}>
          <option>Flood</option>
          <option>Cyclone</option>
          <option>Fire</option>
          <option>Earthquake</option>
          <option>Medical Emergency</option>
          <option>Trapped Person</option>
        </select>
        <input
          className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm
            bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400
            focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="Location / Address"
          value={location}
          onChange={e => setLocation(e.target.value)} />
        <textarea
          className="border dark:border-gray-600 rounded-xl px-3 py-2 text-sm
            bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400
            focus:outline-none focus:ring-2 focus:ring-blue-400"
          rows={2}
          placeholder="Describe the situation…"
          value={desc}
          onChange={e => setDesc(e.target.value)} />
        <button
          onClick={submitIncident}
          disabled={submitting}
          className="bg-blue-600 text-white py-2 rounded-xl text-sm hover:bg-blue-700 disabled:opacity-50 transition">
          {submitting ? 'Submitting...' : 'Submit Report'}
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-2xl p-4">
        <h3 className="font-medium mb-3 dark:text-white">Emergency Contacts</h3>
        {[
          ['🚑', 'Ambulance', '108'],
          ['🚒', 'Fire & Rescue', '101'],
          ['🏛️', 'Disaster Helpline', '1077'],
          ['👮', 'Police', '100'],
        ].map(([icon, name, num]) => (
          <div key={num} className="flex items-center gap-3 py-2 border-b dark:border-gray-700 last:border-0">
            <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-lg">
              {icon}
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium dark:text-white">{name}</p>
              <p className="text-xs text-gray-400">{num}</p>
            </div>
            <button
              onClick={() => toast.success(`Calling ${num}…`)}
              className="bg-green-600 text-white px-3 py-1 rounded-lg text-xs hover:bg-green-700">
              Call
            </button>
          </div>
        ))}
      </div>

    </div>
  )
}

export default function UserHome() {
  const [activeTab, setActiveTab] = useState('Home')
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const tabContent = {
    Home: <HomeTab user={user} />,
    Weather: <UserWeather />,
    'Safe Zones': <UserSafeZones />,
    Resources: <UserResources />,
    Volunteer: <VolunteerPage />,
    Report: <DamageReport />,
    Profile: <UserProfile />,
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950 flex flex-col">

      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700 px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-sm shadow-sm">
            🛡️
          </div>
          <div>
            <h1 className="font-bold text-base dark:text-white leading-tight">RescueNet</h1>
            <p className="text-xs text-gray-400">Hi, {user?.name?.split(' ')[0] || 'there'} 👋</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <DarkModeToggle />
          <button
            onClick={handleLogout}
            className="text-xs border border-gray-200 dark:border-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 dark:text-gray-300 transition font-medium">
            Logout
          </button>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-hide">
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 mx-4 mt-3 p-1 rounded-xl min-w-max">
          {TABS.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs transition font-medium whitespace-nowrap
                ${activeTab === tab
                  ? 'bg-white dark:bg-gray-700 shadow-sm text-violet-700 dark:text-violet-400 font-semibold'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {tabContent[activeTab]}
      </div>

    </div>
  )
}