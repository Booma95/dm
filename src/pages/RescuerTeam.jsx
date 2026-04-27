import { useState, useEffect } from 'react'
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const statusColors = {
  Available: 'bg-green-100 text-green-700',
  Deployed: 'bg-amber-100 text-amber-700',
  'Off Duty': 'bg-gray-100 text-gray-600',
}

export default function RescuerTeam() {
  const { user } = useAuth()
  const [team, setTeam] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'users'), (snap) => {
      const data = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(u => u.role === 'rescuer' || u.role === 'admin')
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      setTeam(data)
      setLoading(false)
    })
    return unsub
  }, [])

  const updateStatus = async (id, status) => {
    try {
      await updateDoc(doc(db, 'users', id), { teamStatus: status })
      toast.success(`Status updated to ${status}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium dark:text-white">Rescue Team ({team.length})</h3>
        <div className="flex gap-2 text-xs text-gray-400">
          <span>🟢 Available</span>
          <span>🟡 Deployed</span>
          <span>⚫ Off Duty</span>
        </div>
      </div>

      {loading && (
        <p className="text-gray-400 text-sm text-center py-8 animate-pulse">Loading team...</p>
      )}

      {!loading && team.length === 0 && (
        <div className="bg-gray-50 dark:bg-gray-800 border dark:border-gray-700 rounded-2xl p-8 text-center">
          <p className="text-gray-400 text-sm">No rescuers registered yet</p>
          <p className="text-gray-300 dark:text-gray-500 text-xs mt-1">Rescuer accounts will appear here automatically</p>
        </div>
      )}

      {team.length > 0 && (
        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4">
          {team.map((member) => {
            const isMe = member.id === user?.uid
            const status = member.teamStatus || 'Available'
            const initials = (member.name || member.email || '?')
              .split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
            return (
              <div key={member.id} className="py-3 border-b dark:border-gray-700 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-sm font-medium text-blue-700 dark:text-blue-400 flex-shrink-0">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium dark:text-white">{member.name || member.email}</p>
                      {isMe && (
                        <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full">You</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">
                      {member.role === 'admin' ? '🛡️ Admin' : '🚒 Rescuer'}
                      {member.phone ? ` · ${member.phone}` : ''}
                    </p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${statusColors[status] || statusColors['Off Duty']}`}>
                    {status}
                  </span>
                </div>
                {isMe && (
                  <div className="flex gap-2 mt-2 ml-12">
                    {['Available', 'Deployed', 'Off Duty'].map(s => (
                      <button key={s} onClick={() => updateStatus(member.id, s)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition
                          ${status === s ? statusColors[s] : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3">
        <p className="text-blue-700 dark:text-blue-400 text-xs">
          💡 Only your own status row shows update buttons. Team members manage their own availability.
        </p>
      </div>
    </div>
  )
}
