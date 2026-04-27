import { useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore'
import { db } from '../firebase'

export default function Landing() {
  const navigate = useNavigate()
  const [liveAlert, setLiveAlert] = useState(null)

  useEffect(() => {
    const q = query(collection(db, 'alerts'), orderBy('timestamp', 'desc'), limit(1))
    return onSnapshot(q, (snap) => {
      setLiveAlert(snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() })
    })
  }, [])

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(160deg, #f5f3ff 0%, #ede9fe 40%, #faf5ff 100%)' }}>

      {/* Top decoration */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500" />

      <div className="flex-1 flex flex-col items-center justify-center gap-7 p-8 pt-16">

        {/* Logo */}
        <div className="text-center">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-4xl mx-auto shadow-lg shadow-violet-200 mb-4">
            🛡️
          </div>
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight">RescueNet</h1>
          <p className="text-gray-500 mt-1.5 text-sm font-medium">Disaster Management System · Chennai</p>
        </div>

        {/* Live alert banner */}
        {liveAlert ? (
          <div className="w-full max-w-xs bg-red-50 border border-red-200 rounded-2xl px-4 py-3 flex items-start gap-3 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse flex-shrink-0 mt-1" />
            <div>
              <p className="text-red-700 text-xs font-semibold">{liveAlert.level}</p>
              <p className="text-red-600 text-xs mt-0.5">{liveAlert.message}</p>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-xs bg-green-50 border border-green-200 rounded-2xl px-4 py-3 flex items-center gap-3 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
            <p className="text-green-700 text-xs font-medium">🟢 No active alerts — All clear</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex flex-col gap-3 w-full max-w-xs">
          <button
            onClick={() => navigate('/login/user')}
            className="w-full py-4 rounded-2xl font-semibold text-white text-base transition-all duration-150 active:scale-95 shadow-lg shadow-violet-200"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #9333ea)' }}>
            🧑 I need help
            <span className="block text-xs font-normal opacity-80 mt-0.5">Public access · Citizens</span>
          </button>

          <button
            onClick={() => navigate('/login/rescuer')}
            className="w-full py-4 rounded-2xl font-semibold text-white text-base transition-all duration-150 active:scale-95 shadow-lg shadow-orange-100"
            style={{ background: 'linear-gradient(135deg, #ea580c, #dc2626)' }}>
            🚒 Rescuer / Admin
            <span className="block text-xs font-normal opacity-80 mt-0.5">Authorized personnel only</span>
          </button>
        </div>

        {/* Stats strip */}
        <div className="flex gap-4 w-full max-w-xs">
          {[['🏥', 'Medical'], ['⛺', 'Shelters'], ['🤝', 'Volunteers']].map(([icon, label]) => (
            <div key={label} className="flex-1 bg-white rounded-2xl p-3 text-center shadow-sm border border-gray-100">
              <div className="text-xl">{icon}</div>
              <p className="text-xs text-gray-500 mt-1 font-medium">{label}</p>
            </div>
          ))}
        </div>

      </div>

      {/* Footer */}
      <p className="text-center text-xs text-gray-400 pb-6">
        Secured by Firebase · Built for Chennai
      </p>

    </div>
  )
}
