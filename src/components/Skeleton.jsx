export default function Skeleton() {
  return (
    <div className="skeleton" aria-label="Loading weather" role="status">
      <div className="sk-line sk-title" />
      <div className="sk-hero">
        <div className="sk-circle" />
        <div className="sk-lines">
          <div className="sk-line sk-temp" />
          <div className="sk-line" />
          <div className="sk-line sk-short" />
        </div>
      </div>
      <div className="sk-grid">
        {Array.from({ length: 6 }).map((_, i) => <div className="sk-card" key={i} />)}
      </div>
      <p className="sk-text">Gathering the skies for you…</p>
    </div>
  )
}
