import { useEffect, useState } from 'react'
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase'
import toast from 'react-hot-toast'

const statusColors = {
  Open: 'bg-red-100 text-red-700',
  'In Progress': 'bg-amber-100 text-amber-700',
  Resolved: 'bg-green-100 text-green-700'
}

const typeIcons = {
  Flood: '🌊', Cyclone: '🌀', Fire: '🔥',
  Earthquake: '🏚️', 'Medical Emergency': '🏥', 'Trapped Person': '🆘'
}

export default function RescuerIncidents() {
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'incidents'), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
      data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      setIncidents(data)
      setLoading(false)
    })
    return unsub
  }, [])

  const updateStatus = async (id, newStatus) => {
    try {
      await updateDoc(doc(db, 'incidents', id), { status: newStatus })
      toast.success(`Status updated to ${newStatus}`)
    } catch {
      toast.error('Failed to update status')
    }
  }

  const filtered = filter === 'All' ? incidents : incidents.filter(i => i.type === filter)

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex justify-between items-center">
        <h3 className="font-medium dark:text-white">All Incidents ({filtered.length})</h3>
        <select
          className="border dark:border-gray-600 rounded-xl px-3 py-1.5 text-xs bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
          value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="All">All types</option>
          <option>Flood</option>
          <option>Cyclone</option>
          <option>Fire</option>
          <option>Earthquake</option>
          <option>Medical Emergency</option>
          <option>Trapped Person</option>
        </select>
      </div>

      {loading && <p className="text-gray-400 text-sm text-center py-8">Loading incidents...</p>}
      {!loading && filtered.length === 0 && <p className="text-gray-400 text-sm text-center py-8">No incidents reported yet</p>}

      <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-4 flex flex-col gap-0">
        {filtered.map(inc => (
          <div key={inc.id} className="py-3 border-b dark:border-gray-700 last:border-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gray-50 dark:bg-gray-700 flex items-center justify-center text-lg flex-shrink-0">
                {typeIcons[inc.type] || '⚠️'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium dark:text-white">{inc.type} — {inc.location}</p>
                <p className="text-xs text-gray-400 truncate">{inc.description}</p>
                <p className="text-xs text-gray-300 dark:text-gray-500 mt-0.5">
                  {new Date(inc.timestamp).toLocaleString()}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${statusColors[inc.status] || 'bg-gray-100 text-gray-600'}`}>
                {inc.status}
              </span>
            </div>
            {inc.status !== 'Resolved' && (
              <div className="flex gap-2 mt-2 ml-12">
                {inc.status === 'Open' && (
                  <button onClick={() => updateStatus(inc.id, 'In Progress')}
                    className="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 px-3 py-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/40">
                    Mark In Progress
                  </button>
                )}
                <button onClick={() => updateStatus(inc.id, 'Resolved')}
                  className="text-xs bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 px-3 py-1 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/40">
                  Mark Resolved
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
