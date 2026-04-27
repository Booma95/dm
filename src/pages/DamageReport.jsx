import { useState, useRef } from 'react'
import { collection, addDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '../firebase'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const damageTypes = [
  'Building Collapse', 'Road Damage', 'Bridge Damage', 'Power Outage',
  'Water Supply Disruption', 'Flooding', 'Fire Damage', 'Tree Fallen', 'Other'
]

const severityLevels = [
  { label: 'Minor', color: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
  { label: 'Moderate', color: 'bg-orange-100 text-orange-700 border-orange-300' },
  { label: 'Severe', color: 'bg-red-100 text-red-700 border-red-300' },
  { label: 'Critical', color: 'bg-red-200 text-red-800 border-red-400' },
]

export default function DamageReport() {
  const { user } = useAuth()
  const [damageType, setDamageType] = useState('')
  const [severity, setSeverity] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [affectedPeople, setAffectedPeople] = useState('')
  const [photos, setPhotos] = useState([])
  const [uploadProgress, setUploadProgress] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const fileInputRef = useRef(null)

  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files)
    if (photos.length + files.length > 3) return toast.error('Maximum 3 photos allowed')
    const newPhotos = files.map(file => ({ file, preview: URL.createObjectURL(file) }))
    setPhotos(prev => [...prev, ...newPhotos])
    e.target.value = ''
  }

  const removePhoto = (index) => {
    setPhotos(prev => {
      URL.revokeObjectURL(prev[index].preview)
      return prev.filter((_, i) => i !== index)
    })
  }

  const handleSubmit = async () => {
    if (!damageType || !severity || !location) return toast.error('Please fill all required fields')
    setSubmitting(true)
    try {
      const photoURLs = []
      for (let i = 0; i < photos.length; i++) {
        setUploadProgress(Math.round(((i) / Math.max(photos.length, 1)) * 80))
        const storageRef = ref(storage, `damageReports/${user?.uid}_${Date.now()}_${i}`)
        await uploadBytes(storageRef, photos[i].file)
        const url = await getDownloadURL(storageRef)
        photoURLs.push(url)
      }
      setUploadProgress(90)
      await addDoc(collection(db, 'damageReports'), {
        damageType, severity, location, description, affectedPeople,
        photos: photoURLs,
        reportedBy: user?.uid,
        reporterName: user?.name || user?.email,
        timestamp: new Date().toISOString(),
        status: 'Submitted'
      })
      setUploadProgress(100)
      toast.success('Damage report submitted!')
      setSubmitted(true)
      setDamageType(''); setSeverity(''); setLocation('')
      setDescription(''); setAffectedPeople(''); setPhotos([])
      setUploadProgress(0)
    } catch {
      toast.error('Failed to submit report')
      setUploadProgress(0)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-3 flex items-start gap-3">
        <span className="text-lg">🏚️</span>
        <div>
          <p className="text-orange-700 dark:text-orange-400 font-medium text-sm">Post-Disaster Damage Report</p>
          <p className="text-orange-600 dark:text-orange-500 text-xs mt-0.5">Report infrastructure damage to help authorities prioritize recovery</p>
        </div>
      </div>

      {submitted && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl p-4 text-center">
          <div className="text-3xl mb-2">✅</div>
          <p className="text-green-700 dark:text-green-400 font-medium text-sm">Report submitted successfully!</p>
          <p className="text-green-600 dark:text-green-500 text-xs mt-1">Authorities have been notified. Thank you for helping.</p>
          <button onClick={() => setSubmitted(false)}
            className="mt-3 text-xs text-green-700 dark:text-green-400 underline hover:no-underline">
            Submit another report
          </button>
        </div>
      )}

      {!submitted && (
        <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-2xl p-4 flex flex-col gap-4">

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block font-medium">Damage Type *</label>
            <select
              className="border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm w-full bg-white dark:bg-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-400"
              value={damageType} onChange={e => setDamageType(e.target.value)}>
              <option value="">Select damage type</option>
              {damageTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-2 block font-medium">Severity Level *</label>
            <div className="grid grid-cols-2 gap-2">
              {severityLevels.map(s => (
                <button key={s.label} onClick={() => setSeverity(s.label)}
                  className={`py-2.5 rounded-xl text-sm font-medium border transition
                    ${severity === s.label ? s.color : 'bg-gray-50 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-600'}`}>
                  {severity === s.label ? '✓ ' : ''}{s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block font-medium">Location / Address *</label>
            <input
              className="border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm w-full bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
              placeholder="Street, area, landmark near damage"
              value={location} onChange={e => setLocation(e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block font-medium">Number of People Affected</label>
            <input type="number"
              className="border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm w-full bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
              placeholder="Approximate number of people affected"
              value={affectedPeople} onChange={e => setAffectedPeople(e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-1 block font-medium">Description</label>
            <textarea
              className="border dark:border-gray-600 rounded-xl px-3 py-2.5 text-sm w-full bg-white dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
              rows={3} placeholder="Describe the damage in detail..."
              value={description} onChange={e => setDescription(e.target.value)} />
          </div>

          <div>
            <label className="text-xs text-gray-500 dark:text-gray-400 mb-2 block font-medium">📷 Photos (up to 3)</label>
            <div className="flex gap-2 flex-wrap">
              {photos.map((p, i) => (
                <div key={i} className="relative w-20 h-20">
                  <img src={p.preview} className="w-20 h-20 object-cover rounded-xl border" />
                  <button onClick={() => removePhoto(i)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600">
                    ✕
                  </button>
                </div>
              ))}
              {photos.length < 3 && (
                <button onClick={() => fileInputRef.current.click()}
                  className="w-20 h-20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl flex flex-col items-center justify-center gap-1 hover:border-orange-400 transition">
                  <span className="text-xl">📷</span>
                  <span className="text-xs text-gray-400">Add</span>
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handlePhotoSelect} />
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-3">
            <p className="text-amber-700 dark:text-amber-400 text-xs">
              💡 Fields marked with * are required. Accurate reports help rescue teams respond faster.
            </p>
          </div>

          {submitting && uploadProgress > 0 && (
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>{uploadProgress < 90 ? 'Uploading photos...' : 'Saving report...'}</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-orange-500 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}

          <button onClick={handleSubmit} disabled={submitting}
            className="bg-orange-600 text-white py-3 rounded-xl font-medium hover:bg-orange-700 disabled:opacity-50 transition active:scale-95">
            {submitting ? '⏳ Submitting...' : '📋 Submit Damage Report'}
          </button>

        </div>
      )}

      <div className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-2xl p-4">
        <h3 className="font-medium dark:text-white mb-3">Why report damage?</h3>
        <div className="flex flex-col gap-2 text-xs text-gray-500 dark:text-gray-400">
          {[
            ['🚒', 'Helps rescue teams identify priority areas needing immediate attention'],
            ['📊', 'Enables government to assess total damage for relief fund allocation'],
            ['🏗️', 'Assists in planning post-disaster reconstruction and recovery'],
            ['👥', 'Ensures affected communities receive adequate support and resources'],
          ].map(([icon, text]) => (
            <div key={text} className="flex items-start gap-2">
              <span>{icon}</span><p>{text}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
