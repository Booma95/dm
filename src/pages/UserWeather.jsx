import { useState, useEffect } from 'react'

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY
const CITY = 'Chennai'

const weatherIcons = {
  Thunderstorm: '⛈️',
  Drizzle: '🌦️',
  Rain: '🌧️',
  Snow: '❄️',
  Clear: '☀️',
  Clouds: '⛅',
  Mist: '🌫️',
  Fog: '🌫️',
  Haze: '🌫️',
  Smoke: '🌫️',
  Dust: '🌫️',
  Sand: '🌫️',
  Squall: '🌬️',
  Tornado: '🌪️'
}

const alertColors = {
  red: {
    bg: 'bg-red-50', border: 'border-red-200',
    text: 'text-red-700', label: '🔴 Red Alert',
    msg: 'Severe weather. Stay indoors and avoid coastal areas.'
  },
  orange: {
    bg: 'bg-orange-50', border: 'border-orange-200',
    text: 'text-orange-700', label: '🟠 Orange Alert',
    msg: 'Moderate risk. Avoid unnecessary travel.'
  },
  yellow: {
    bg: 'bg-yellow-50', border: 'border-yellow-200',
    text: 'text-yellow-700', label: '🟡 Yellow Alert',
    msg: 'Minor weather disruptions expected. Stay updated.'
  },
  green: {
    bg: 'bg-green-50', border: 'border-green-200',
    text: 'text-green-700', label: '🟢 All Clear',
    msg: 'Weather conditions are normal. No alerts at this time.'
  },
}

function getAlertLevel(weather) {
  if (!weather) return 'green'
  const id = weather.weather[0].id
  const wind = weather.wind.speed
  const rain = weather.rain ? weather.rain['1h'] || 0 : 0
  if (id >= 200 && id < 300) return 'red'
  if (id >= 900) return 'red'
  if (rain > 20 || wind > 20) return 'red'
  if (id >= 300 && id < 600) return wind > 10 ? 'orange' : 'yellow'
  if (wind > 15 || rain > 10) return 'orange'
  if (id >= 700 && id < 800) return 'yellow'
  return 'green'
}

export default function UserWeather() {
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchWeather = () => {
    setLoading(true)
    fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=${CITY}&appid=${API_KEY}&units=metric`
    )
      .then(r => r.json())
      .then(data => {
        if (data.cod === 200) {
          setWeather(data)
          setLastUpdated(new Date().toLocaleTimeString())
          setError(false)
        } else {
          setError(true)
        }
        setLoading(false)
      })
      .catch(() => {
        setError(true)
        setLoading(false)
      })
  }

  useEffect(() => {
    fetchWeather()
    const interval = setInterval(fetchWeather, 10 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-12 gap-3">
      <div className="text-4xl animate-bounce">⛅</div>
      <p className="text-gray-400 text-sm animate-pulse">Fetching Chennai weather...</p>
    </div>
  )

  if (error || !weather) return (
    <div className="flex flex-col gap-4 p-4">
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
        <p className="text-red-700 font-medium">Failed to load weather</p>
        <p className="text-red-600 text-xs mt-1">Check your internet connection</p>
        <button onClick={fetchWeather}
          className="mt-3 bg-red-500 text-white px-4 py-2 rounded-xl text-sm hover:bg-red-600">
          Try Again
        </button>
      </div>
    </div>
  )

  const alertLevel = getAlertLevel(weather)
  const alert = alertColors[alertLevel]
  const icon = weatherIcons[weather.weather[0].main] || '🌡️'
  const temp = Math.round(weather.main.temp)
  const feelsLike = Math.round(weather.main.feels_like)
  const tempMin = Math.round(weather.main.temp_min)
  const tempMax = Math.round(weather.main.temp_max)
  const desc = weather.weather[0].description
  const humidity = weather.main.humidity
  const windSpeed = Math.round(weather.wind.speed * 3.6)
  const visibility = weather.visibility
    ? (weather.visibility / 1000).toFixed(1) + ' km'
    : 'N/A'
  const pressure = weather.main.pressure
  const sunrise = new Date(weather.sys.sunrise * 1000).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit'
  })
  const sunset = new Date(weather.sys.sunset * 1000).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit'
  })

  return (
    <div className="flex flex-col gap-4 p-4">

      <div className="bg-white border rounded-2xl p-4 flex justify-between items-start">
        <div>
          <p className="text-gray-400 text-sm">📍 Chennai, Tamil Nadu</p>
          <p className="text-5xl font-semibold mt-1">{temp}°C</p>
          <p className="text-sm mt-1 capitalize text-gray-600">{desc}</p>
          <p className="text-xs text-gray-400 mt-1">Feels like {feelsLike}°C</p>
          <p className="text-xs text-gray-400">
            ↓ {tempMin}° &nbsp; ↑ {tempMax}°
          </p>
        </div>
        <div className="text-6xl">{icon}</div>
      </div>

      <div className={`${alert.bg} border ${alert.border} rounded-xl p-3 flex items-start gap-3`}>
        <span className="w-2 h-2 rounded-full bg-current mt-1 flex-shrink-0 animate-pulse"></span>
        <div>
          <p className={`${alert.text} font-medium text-sm`}>{alert.label}</p>
          <p className={`${alert.text} text-xs mt-0.5`}>{alert.msg}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">💧 Humidity</p>
          <p className="text-xl font-semibold mt-1">{humidity}%</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">💨 Wind Speed</p>
          <p className="text-xl font-semibold mt-1">{windSpeed} km/h</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">👁️ Visibility</p>
          <p className="text-xl font-semibold mt-1">{visibility}</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">🔵 Pressure</p>
          <p className="text-xl font-semibold mt-1">{pressure} hPa</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">🌅 Sunrise</p>
          <p className="text-xl font-semibold mt-1">{sunrise}</p>
        </div>
        <div className="bg-gray-100 rounded-xl p-3 text-center">
          <p className="text-xs text-gray-500">🌇 Sunset</p>
          <p className="text-xl font-semibold mt-1">{sunset}</p>
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-4">
        <h3 className="font-medium mb-3">Safety Guidelines</h3>
        <div className="flex flex-col gap-2 text-sm text-gray-600">
          {alertLevel === 'red' && (
            <>
              <p>🚫 Do not venture into flooded areas</p>
              <p>🏠 Stay indoors and away from windows</p>
              <p>📞 Keep emergency numbers ready: 108, 101, 1077</p>
              <p>🔋 Keep your phone charged</p>
            </>
          )}
          {alertLevel === 'orange' && (
            <>
              <p>⚠️ Avoid unnecessary outdoor activities</p>
              <p>🚗 Drive carefully on waterlogged roads</p>
              <p>📻 Stay tuned to weather updates</p>
            </>
          )}
          {alertLevel === 'yellow' && (
            <>
              <p>🌂 Carry an umbrella if going out</p>
              <p>📱 Stay updated with weather alerts</p>
            </>
          )}
          {alertLevel === 'green' && (
            <>
              <p>✅ Safe to go outdoors</p>
              <p>📱 Keep Sahaya app notifications on</p>
            </>
          )}
        </div>
      </div>

      {lastUpdated && (
        <div className="flex justify-between items-center">
          <p className="text-xs text-gray-400">Last updated: {lastUpdated}</p>
          <button onClick={fetchWeather}
            className="text-xs text-blue-600 hover:text-blue-700">
            🔄 Refresh
          </button>
        </div>
      )}

    </div>
  )
}