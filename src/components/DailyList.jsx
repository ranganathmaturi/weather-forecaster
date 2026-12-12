import { CalendarDays, Droplet } from 'lucide-react'
import { formatDay, iconFor, moonEmoji, uvLabel } from '../lib/weather'

export default function DailyList({ days }) {
  const allMin = Math.min(...days.map((d) => d.tempMin ?? 100))
  const allMax = Math.max(...days.map((d) => d.tempMax ?? -100))

  return (
    <section className="daily glass">
      <div className="section-head">
        <CalendarDays size={19} />
        <h2>7-day outlook</h2>
      </div>
      <div className="daily-list">
        {days.map((day, index) => {
          const Icon = iconFor(day.code, true)
          const uv = uvLabel(day.uvIndex)
          const span = allMax - allMin || 1
          const left = ((day.tempMin - allMin) / span) * 100
          const width = Math.max(6, ((day.tempMax - day.tempMin) / span) * 100)
          return (
            <article className="daily-row" key={day.date}>
              <span className="daily-day">{formatDay(day.date, index)}</span>
              <div className="daily-condition">
                <Icon size={22} />
                <span>{day.label}</span>
              </div>
              <span className="daily-rain"><Droplet size={13} /> {day.precipProbability ?? 0}%</span>
              <div className="range">
                <span className="range-bar" style={{ left: `${left}%`, width: `${width}%` }} />
              </div>
              <span className="daily-temps">{day.tempMin ?? '--'}° <em>/</em> <strong>{day.tempMax ?? '--'}°</strong></span>
              <span className="daily-uv" style={{ color: uv.color }}>UV {day.uvIndex ?? '--'}</span>
              <span className="daily-moon" title="Moon phase">{moonEmoji(day.moonPhase)}</span>
            </article>
          )
        })}
      </div>
    </section>
  )
}
