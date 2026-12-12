import { Sunrise, Sunset, MapPin } from 'lucide-react'
import { formatClock, uvLabel } from '../lib/weather'

export default function CurrentHero({ data, unit, localTime }) {
  const { current, location } = data
  const uv = uvLabel(current.uvIndex)
  const iconUrl = current.icon
    ? `https://openweathermap.org/img/wn/${current.icon}@4x.png`
    : null

  const sunrise = Date.parse(current.sunrise)
  const sunset = Date.parse(current.sunset)
  const now = Date.parse(current.updatedAt) || Date.now()
  const progress = Number.isFinite(sunrise) && Number.isFinite(sunset) && sunset > sunrise
    ? Math.min(1, Math.max(0, (now - sunrise) / (sunset - sunrise)))
    : 0.5

  return (
    <section className="hero glass">
      <div className="hero-main">
        <div className="hero-heading">
          <h1>
            <MapPin size={22} />
            <span>{location.name}{location.country ? `, ${location.country}` : ''}</span>
          </h1>
          <p className="local-time">{localTime} · {current.description}</p>
        </div>

        <div className="hero-temp-row">
          {iconUrl && <img className="hero-icon" src={iconUrl} alt={current.description} />}
          <div>
            <div className="hero-temp">
              {current.temp ?? '--'}<span>°{unit}</span>
            </div>
            <p className="feels">Feels like {current.feelsLike ?? '--'}°{unit}</p>
          </div>
        </div>

        <div className="hero-chips">
          <span className="chip">H {current.tempMax ?? '--'}°</span>
          <span className="chip">L {current.tempMin ?? '--'}°</span>
          <span className="chip" style={{ color: uv.color }}>UV {current.uvIndex ?? '--'} · {uv.label}</span>
        </div>
      </div>

      <div className="hero-sun">
        <div className="sun-row"><Sunrise size={18} /><span>{formatClock(current.sunrise)}</span></div>
        <div className="sun-track" style={{ '--sun-progress': `${progress * 100}%` }}>
          <span className="sun-orb" />
        </div>
        <div className="sun-row"><Sunset size={18} /><span>{formatClock(current.sunset)}</span></div>
        <p className="updated">Updated {formatClock(current.updatedAt)}</p>
      </div>
    </section>
  )
}
