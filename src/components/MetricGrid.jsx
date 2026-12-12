import { Thermometer, Wind, Droplets, Gauge, Eye, SunMedium, Cloud, Droplet } from 'lucide-react'
import { uvLabel } from '../lib/weather'

export default function MetricGrid({ current, units }) {
  const uv = uvLabel(current.uvIndex)
  const items = [
    { icon: Thermometer, label: 'Feels like', value: `${current.feelsLike ?? '--'}°`, hint: 'Apparent temperature' },
    { icon: Wind, label: 'Wind', value: `${current.windSpeed ?? '--'} ${units.wind}`, hint: `${current.windDirection || '—'} · ${current.windDeg ?? '--'}°` },
    { icon: Droplets, label: 'Humidity', value: `${current.humidity ?? '--'}%`, hint: 'Relative humidity' },
    { icon: Gauge, label: 'Pressure', value: `${current.pressure ?? '--'}`, hint: 'hPa at station level' },
    { icon: Eye, label: 'Visibility', value: `${current.visibility ?? '--'}`, hint: units.distance },
    { icon: SunMedium, label: 'UV index', value: `${current.uvIndex ?? '--'}`, hint: uv.label, color: uv.color },
    { icon: Cloud, label: 'Cloud cover', value: `${current.clouds ?? '--'}%`, hint: 'Sky coverage' },
    { icon: Droplet, label: 'Dew point', value: `${current.dewPoint ?? '--'}°`, hint: 'Comfort indicator' },
  ]

  return (
    <section className="metrics" aria-label="Current weather details">
      {items.map(({ icon: Icon, label, value, hint, color }) => (
        <article className="metric glass" key={label}>
          <div className="metric-top">
            <Icon size={19} style={color ? { color } : undefined} />
            <span>{label}</span>
          </div>
          <strong>{value}</strong>
          <small>{hint}</small>
        </article>
      ))}
    </section>
  )
}
