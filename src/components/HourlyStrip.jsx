import { CloudSun } from 'lucide-react'
import { iconFor } from '../lib/weather'

export default function HourlyStrip({ hours }) {
  return (
    <section className="hourly glass">
      <div className="section-head">
        <CloudSun size={19} />
        <h2>Next 24 hours</h2>
      </div>
      {hours.length ? (
        <div className="hourly-scroll">
          {hours.map((hour, i) => {
            const Icon = iconFor(hour.code, hour.isDay)
            return (
              <article className="hour-card" key={`${hour.time}-${i}`}>
                <span className="hour-time">{i === 0 ? 'Now' : hour.time?.slice(11, 16)}</span>
                <Icon size={26} />
                <strong>{hour.temp ?? '--'}°</strong>
                <small>{hour.precipProbability ?? 0}% rain</small>
              </article>
            )
          })}
        </div>
      ) : (
        <p className="muted">Hourly data is unavailable for this location.</p>
      )}
    </section>
  )
}
