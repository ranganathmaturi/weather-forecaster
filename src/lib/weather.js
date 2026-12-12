import {
  Sun, Moon, Cloud, CloudSun, CloudMoon, CloudDrizzle, CloudRain,
  CloudSnow, CloudFog, CloudLightning,
} from 'lucide-react'

export function iconFor(code, isDay = true) {
  if (code === null || code === undefined) return isDay ? Sun : Moon
  if (code === 0) return isDay ? Sun : Moon
  if (code <= 2) return isDay ? CloudSun : CloudMoon
  if (code === 3) return Cloud
  if (code === 45 || code === 48) return CloudFog
  if (code >= 51 && code <= 57) return CloudDrizzle
  if (code >= 61 && code <= 67) return CloudRain
  if (code >= 71 && code <= 77) return CloudSnow
  if (code >= 80 && code <= 82) return CloudRain
  if (code >= 85 && code <= 86) return CloudSnow
  if (code >= 95) return CloudLightning
  return Cloud
}

export function conditionTheme(condition = '', isDay = true) {
  const c = condition.toLowerCase()
  if (!isDay) return 'night'
  if (/thunder|storm/.test(c)) return 'storm'
  if (/snow|sleet|ice/.test(c)) return 'snow'
  if (/rain|drizzle|shower/.test(c)) return 'rain'
  if (/fog|mist|haze/.test(c)) return 'fog'
  if (/cloud|overcast/.test(c)) return 'clouds'
  return 'clear'
}

export function uvLabel(uvi) {
  if (uvi === null || uvi === undefined) return { label: 'Unavailable', color: '#94a3b8' }
  if (uvi < 3) return { label: 'Low', color: '#22c55e' }
  if (uvi < 6) return { label: 'Moderate', color: '#eab308' }
  if (uvi < 8) return { label: 'High', color: '#f97316' }
  if (uvi < 11) return { label: 'Very high', color: '#ef4444' }
  return { label: 'Extreme', color: '#a855f7' }
}

const MOON_EMOJI = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘']
export function moonEmoji(phase) {
  if (phase === null || phase === undefined) return '🌙'
  return MOON_EMOJI[Math.min(7, Math.floor(phase * 8))]
}

export function formatClock(value, withSeconds = false) {
  if (!value) return '--:--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value).slice(11, 16) || '--:--'
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    ...(withSeconds ? { second: '2-digit' } : {}),
  })
}

export function formatDay(value, index) {
  if (index === 0) return 'Today'
  if (!value) return '—'
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString([], { weekday: 'short' })
}

export function valueWithUnit(value, unit, digits = 0) {
  if (value === null || value === undefined) return '--'
  return `${Number(value).toFixed(digits)}°${unit}`
}
