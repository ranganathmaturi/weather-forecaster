import { useEffect, useRef, useState } from 'react'
import { Search, MapPin, X, LoaderCircle } from 'lucide-react'

export default function SearchBar({ onSearch, onLocate, loading }) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const boxRef = useRef(null)

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions([])
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(
          `/api/weather?q=${encodeURIComponent(query.trim())}&geocode=1`,
          { signal: controller.signal },
        )
        const data = await res.json()
        setSuggestions(data.places || [])
        setOpen(true)
      } catch (err) {
        if (err.name !== 'AbortError') setSuggestions([])
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  useEffect(() => {
    const close = (event) => {
      if (!boxRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const choose = (place) => {
    setQuery('')
    setSuggestions([])
    setOpen(false)
    onSearch({
      lat: place.lat,
      lon: place.lon,
      label: place.label,
      name: place.name,
      country: place.country,
    })
  }

  return (
    <div className="search-wrap" ref={boxRef}>
      <form
        className="search-bar"
        onSubmit={(event) => {
          event.preventDefault()
          if (query.trim()) onSearch({ q: query.trim() })
          setOpen(false)
        }}
      >
        <Search size={20} className="search-icon" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => suggestions.length && setOpen(true)}
          placeholder="Search any city, town or place…"
          aria-label="Search for a location"
          autoComplete="off"
        />
        {searching && <LoaderCircle size={18} className="spin" />}
        {query && (
          <button type="button" className="clear-btn" aria-label="Clear search" onClick={() => { setQuery(''); setSuggestions([]) }}>
            <X size={18} />
          </button>
        )}
        <button type="submit" className="search-submit">Search</button>
        <button type="button" className="locate-btn" onClick={onLocate} disabled={loading} aria-label="Use my current location">
          <MapPin size={19} />
          <span>My location</span>
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="suggestions" role="listbox">
          {suggestions.map((place) => (
            <li key={`${place.lat}-${place.lon}`}>
              <button type="button" onClick={() => choose(place)}>
                <MapPin size={16} />
                <span>{place.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
