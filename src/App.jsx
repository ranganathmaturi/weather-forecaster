import { useCallback, useEffect, useState } from 'react'
import { CloudSun, RefreshCw, AlertTriangle, Sparkles, Trash2 } from 'lucide-react'
import SearchBar from './components/SearchBar'
import Skeleton from './components/Skeleton'
import CurrentHero from './components/CurrentHero'
import MetricGrid from './components/MetricGrid'
import AqiPanel from './components/AqiPanel'
import HourlyStrip from './components/HourlyStrip'
import DailyList from './components/DailyList'
import { conditionTheme } from './lib/weather'

const RECENT_KEY = 'skycast:recent'

function loadRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
  } catch {
    return []
  }
}

export default function App() {
  const [params, setParams] = useState({ q: 'London' })
  const [units, setUnits] = useState('metric')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [recent, setRecent] = useState(loadRecent)

  const load = useCallback(async (nextParams, nextUnits) => {
    setLoading(true)
    setError('')
    try {
      const query = new URLSearchParams({ ...nextParams, units: nextUnits })
      const response = await fetch(`/api/weather?${query}`)
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Unable to load weather data.')
      setData(payload)

      const place = {
        lat: payload.location.lat,
        lon: payload.location.lon,
        label: nextParams.label || payload.location.name,
        name: nextParams.name || payload.location.name,
        country: nextParams.country || payload.location.country,
      }
      setRecent((prev) => {
        const next = [place, ...prev.filter((p) => p.label !== place.label)].slice(0, 5)
        localStorage.setItem(RECENT_KEY, JSON.stringify(next))
        return next
      })
    } catch (err) {
      setError(err.message)
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(params, units)
  }, [params, units, load])

  const locate = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.')
      return
    }
    setLoading(true)
    navigator.geolocation.getCurrentPosition(
      (position) => setParams({
        lat: position.coords.latitude,
        lon: position.coords.longitude,
        label: 'My location',
      }),
      (err) => {
        setLoading(false)
        setError(
          err.code === 1
            ? 'Location permission was denied. Enable it in your browser settings.'
            : 'Could not determine your location. Please try again.'
        )
      },
      { timeout: 10000 }
    )
  }

  const theme = data ? conditionTheme(data.current.condition, data.current.isDay) : 'clear'
  const localTime = data?.location?.localTime?.slice(11, 16) || ''

  return (
    <div className={`app theme-${theme}`}>
      <div className="aurora aurora-one" />
      <div className="aurora aurora-two" />
      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <CloudSun size={26} />
            <span>SkyCast</span>
            <small>weather, beautifully clear</small>
          </div>
          <div className="top-actions">
            <div className="unit-switch" role="group" aria-label="Temperature units">
              <button className={units === 'metric' ? 'active' : ''} onClick={() => setUnits('metric')}>°C</button>
              <button className={units === 'imperial' ? 'active' : ''} onClick={() => setUnits('imperial')}>°F</button>
            </div>
            <button className="refresh" onClick={() => load(params, units)} disabled={loading} aria-label="Refresh weather">
              <RefreshCw size={18} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </header>

        <SearchBar onSearch={setParams} onLocate={locate} loading={loading} />

        {recent.length > 0 && (
          <div className="recent-row">
            {recent.map((place) => (
              <button
                key={`${place.lat}-${place.lon}`}
                onClick={() => setParams({
                  lat: place.lat,
                  lon: place.lon,
                  label: place.label,
                  name: place.name,
                  country: place.country,
                })}
              >
                {place.label}
              </button>
            ))}
            <button
              className="recent-clear"
              onClick={() => { setRecent([]); localStorage.removeItem(RECENT_KEY) }}
              aria-label="Clear recent locations"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}

        {error && (
          <div className="error-banner" role="alert">
            <AlertTriangle size={18} />
            <span>{error}</span>
            <button onClick={() => load(params, units)}>Retry</button>
          </div>
        )}

        {data?.alerts?.length > 0 && (
          <div className="alert-banner" role="alert">
            <AlertTriangle size={20} />
            <div>
              <strong>{data.alerts[0].event}</strong>
              <span>{data.alerts[0].headline || data.alerts[0].description?.slice(0, 180)}</span>
            </div>
          </div>
        )}

        {loading && !data ? (
          <Skeleton />
        ) : data ? (
          <>
            <CurrentHero data={data} unit={data.units.temp} localTime={localTime} />
            <MetricGrid current={data.current} units={data.units} />
            <div className="wide-grid">
              <AqiPanel aqi={data.aqi} />
              <div className="info-card glass">
                <div className="section-head"><Sparkles size={19} /><h2>Today at a glance</h2></div>
                <p className="glance">
                  {data.current.description} with a high of {data.current.tempMax}°{data.units.temp}
                  and a low of {data.current.tempMin}°{data.units.temp}. Wind is {data.current.windSpeed}{' '}
                  {data.units.wind} from the {data.current.windDirection}.
                </p>
                <ul className="glance-list">
                  <li>Precipitation <strong>{data.current.precipitation || 0} mm</strong></li>
                  <li>Pressure <strong>{data.current.pressure ?? '--'} hPa</strong></li>
                  <li>Updated <strong>{data.current.updatedAt?.slice(11, 16) || 'just now'} local</strong></li>
                </ul>
              </div>
            </div>
            <HourlyStrip hours={data.hourly} />
            <DailyList days={data.daily} />
            <footer>Weather from Open-Meteo (ICON) · Air quality from CAMS · US alerts from NWS</footer>
          </>
        ) : null}
      </div>
    </div>
  )
}
