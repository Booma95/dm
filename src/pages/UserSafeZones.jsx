import { useState, useEffect, useCallback } from 'react'
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import toast from 'react-hot-toast'

const MAPS_API_KEY = import.meta.env.VITE_MAPS_API_KEY
const CITY_CENTER = { lat: 13.0827, lng: 80.2707 }

const mapContainerStyle = {
  width: '100%',
  height: '300px',
  borderRadius: '16px',
  overflow: 'hidden'
}

const mapOptions = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: true,
}

const markerIcons = {
  Open: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png',
  Full: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
  Closed: 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png',
}

const typeIcons = {
  'School Shelter': '🏫',
  'Community Hall': '🏛️',
  'Medical Camp': '🏥',
  'Relief Camp': '⛺',
}

function getDistance(lat1, lng1, lat2, lng2) {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1)
}

export default function UserSafeZones() {
  const [safezones, setSafezones] = useState([])
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('All')
  const [userLocation, setUserLocation] = useState(null)
  const [mapRef, setMapRef] = useState(null)
  const [loading, setLoading] = useState(true)

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY
  })

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'safezones'), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
      setSafezones(data)
      setLoading(false)
    })
    return unsub
  }, [])

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        }),
        () => setUserLocation(CITY_CENTER)
      )
    } else {
      setUserLocation(CITY_CENTER)
    }
  }, [])

  const onMapLoad = useCallback((map) => {
    setMapRef(map)
  }, [])

  const goToZone = (zone) => {
    if (mapRef) {
      mapRef.panTo({ lat: zone.lat, lng: zone.lng })
      mapRef.setZoom(15)
    }
    setSelected(zone)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openDirections = (zone) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${zone.lat},${zone.lng}`
    window.open(url, '_blank')
  }

  const filtered = filter === 'All'
    ? safezones
    : safezones.filter(z => z.status === filter)

  const sorted = userLocation
    ? [...filtered].sort((a, b) =>
        getDistance(userLocation.lat, userLocation.lng, a.lat, a.lng) -
        getDistance(userLocation.lat, userLocation.lng, b.lat, b.lng)
      )
    : filtered

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-3">
        <span className="text-lg">📍</span>
        <div>
          <p className="text-blue-700 font-medium text-sm">
            {safezones.filter(z => z.status === 'Open').length} safe zones open nearby
          </p>
          <p className="text-blue-600 text-xs mt-0.5">
            🟢 Open · 🔴 Full · 🟡 Closed
          </p>
        </div>
      </div>

      {loadError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 text-sm text-center">
          ⚠️ Map failed to load. Check your API key in Google Cloud Console.
        </div>
      )}

      {!isLoaded ? (
        <div className="bg-gray-100 rounded-2xl h-72 flex flex-col items-center justify-center gap-2">
          <div className="text-3xl animate-bounce">🗺️</div>
          <p className="text-gray-400 text-sm animate-pulse">Loading map...</p>
        </div>
      ) : (
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={userLocation || CITY_CENTER}
          zoom={12}
          options={mapOptions}
          onLoad={onMapLoad}
        >
          {userLocation && (
            <Marker
              position={userLocation}
              icon="http://maps.google.com/mapfiles/ms/icons/blue-dot.png"
              title="Your Location"
            />
          )}

          {safezones.map(zone => (
            <Marker
              key={zone.id}
              position={{ lat: zone.lat, lng: zone.lng }}
              icon={markerIcons[zone.status] || markerIcons.Open}
              title={zone.name}
              onClick={() => setSelected(zone)}
            />
          ))}

          {selected && (
            <InfoWindow
              position={{ lat: selected.lat, lng: selected.lng }}
              onCloseClick={() => setSelected(null)}
            >
              <div style={{ maxWidth: '200px', fontFamily: 'sans-serif' }}>
                <p style={{ fontWeight: 700, fontSize: '13px', marginBottom: '6px' }}>
                  {typeIcons[selected.type] || '🏠'} {selected.name}
                </p>
                <p style={{ fontSize: '11px', color: '#555', marginBottom: '3px' }}>
                  📍 {selected.address}
                </p>
                <p style={{ fontSize: '11px', color: '#555', marginBottom: '3px' }}>
                  👥 {selected.available} / {selected.capacity} beds available
                </p>
                <p style={{ fontSize: '11px', color: '#555', marginBottom: '8px' }}>
                  📞 {selected.contact}
                </p>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => openDirections(selected)}
                    style={{
                      flex: 1, background: '#2563eb', color: 'white',
                      border: 'none', borderRadius: '8px',
                      padding: '6px 8px', fontSize: '11px',
                      cursor: 'pointer'
                    }}>
                    🗺️ Directions
                  </button>
                  <button
                    onClick={() => toast.success(`Calling ${selected.contact}`)}
                    style={{
                      flex: 1, background: '#16a34a', color: 'white',
                      border: 'none', borderRadius: '8px',
                      padding: '6px 8px', fontSize: '11px',
                      cursor: 'pointer'
                    }}>
                    📞 Call
                  </button>
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {['All', 'Open', 'Full'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition
              ${filter === f
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {f} ({f === 'All'
              ? safezones.length
              : safezones.filter(z => z.status === f).length})
          </button>
        ))}
      </div>

      {loading && (
        <p className="text-gray-400 text-sm text-center py-4 animate-pulse">
          Loading safe zones from database...
        </p>
      )}

      {!loading && sorted.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-4">
          No safe zones found
        </p>
      )}

      <div className="flex flex-col gap-3">
        {sorted.map(zone => (
          <div key={zone.id}
            onClick={() => goToZone(zone)}
            className="bg-white border rounded-2xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-xl flex-shrink-0">
                {typeIcons[zone.type] || '🏠'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium leading-tight">{zone.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0
                    ${zone.status === 'Open'
                      ? 'bg-green-100 text-green-700'
                      : zone.status === 'Full'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-600'}`}>
                    {zone.status}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">📍 {zone.address}</p>
                <div className="flex items-center gap-3 mt-1.5">
                  <p className="text-xs text-gray-500">
                    👥 {zone.available}/{zone.capacity} beds
                  </p>
                  {userLocation && (
                    <p className="text-xs text-blue-600 font-medium">
                      📏 {getDistance(
                        userLocation.lat, userLocation.lng,
                        zone.lat, zone.lng
                      )} km away
                    </p>
                  )}
                  <p className="text-xs text-gray-400">📞 {zone.contact}</p>
                </div>
                <div className="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      (zone.available / zone.capacity) > 0.5
                        ? 'bg-green-500'
                        : (zone.available / zone.capacity) > 0.2
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{
                      width: `${Math.round((zone.available / zone.capacity) * 100)}%`
                    }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {Math.round((zone.available / zone.capacity) * 100)}% capacity available
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              <button
                onClick={(e) => { e.stopPropagation(); openDirections(zone) }}
                className="flex-1 bg-blue-600 text-white py-2 rounded-xl text-xs font-medium hover:bg-blue-700 transition">
                🗺️ Get Directions
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toast.success(`Calling ${zone.contact}`)
                }}
                className="flex-1 bg-green-600 text-white py-2 rounded-xl text-xs font-medium hover:bg-green-700 transition">
                📞 Call Shelter
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  )
}