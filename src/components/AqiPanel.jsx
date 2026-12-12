import { Wind, Info } from 'lucide-react'

const POLLUTANTS = [
  ['PM2.5', 'pm2_5', 'µg/m³'],
  ['PM10', 'pm10', 'µg/m³'],
  ['O₃', 'o3', 'µg/m³'],
  ['NO₂', 'no2', 'µg/m³'],
  ['SO₂', 'so2', 'µg/m³'],
  ['CO', 'co', 'µg/m³'],
]

export default function AqiPanel({ aqi }) {
  if (!aqi) {
    return (
      <section className="aqi glass unavailable">
        <div className="section-head"><Wind size={19} /><h2>Air quality</h2></div>
        <p>Air quality data is not available for this location right now.</p>
      </section>
    )
  }

  return (
    <section className="aqi glass" style={{ '--aqi-color': aqi.color }}>
      <div className="section-head">
        <Wind size={19} />
        <h2>Air quality</h2>
        <span className="aqi-level">{aqi.label}</span>
      </div>

      <div className="aqi-score">
        <strong>{aqi.value ?? '--'}</strong>
        <div>
          <span>US AQI · {aqi.source}</span>
          <p>{aqi.advice}</p>
        </div>
      </div>

      <div className="aqi-scale" aria-label={`Air quality category ${aqi.step} of 6`}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <span key={n} className={n === aqi.step ? 'active' : ''} />
        ))}
      </div>
      <div className="aqi-scale-labels"><span>Good (0–50)</span><span>Hazardous (300+)</span></div>

      <div className="pollutants">
        {POLLUTANTS.map(([label, key, unit]) => (
          <div className="pollutant" key={key}>
            <span>{label}</span>
            <strong>{aqi.components?.[key] ?? '—'}</strong>
            <small>{unit}</small>
          </div>
        ))}
      </div>
      <p className="aqi-note"><Info size={13} /> US EPA AQI from satellite-based CAMS model readings.</p>
    </section>
  )
}
