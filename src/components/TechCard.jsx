import Stars from './Stars'
import Meter from './Meter'

const STATUS_COPY = {
  yes: 'Supported here',
  partial: 'Partial support',
  no: 'Not supported here',
  pending: 'Checking…',
}

export default function TechCard({ tech, capability, selected, onSelect }) {
  return (
    <article
      className={`card${selected ? ' is-selected' : ''}`}
      style={{ '--accent': tech.accent }}
      aria-current={selected ? 'true' : undefined}
    >
      <button className="card__hit" onClick={() => onSelect(tech.id)} aria-label={`Open details for ${tech.name}`}>
        <header className="card__head">
          <div>
            <h3 className="card__name">{tech.name}</h3>
            <p className="card__tagline">{tech.tagline}</p>
          </div>
          {tech.recommended && <span className="badge">Recommended</span>}
          {tech.legacy && <span className="badge badge--legacy">Baseline</span>}
        </header>

        <Stars value={tech.rating} />

        <dl className="card__metrics">
          <div>
            <dt>Performance</dt>
            <dd>{tech.performance}</dd>
            <Meter value={tech.performanceScore} />
          </div>
          <div>
            <dt>Browser support</dt>
            <dd>{tech.browserSupport}</dd>
            <Meter value={tech.supportScore} />
          </div>
        </dl>

        <footer className="card__foot">
          <ul className="chips">
            {tech.bestFor.map((b) => (
              <li key={b} className="chip">
                {b}
              </li>
            ))}
          </ul>
          <span className={`livedot livedot--${capability?.status ?? 'pending'}`}>
            {STATUS_COPY[capability?.status ?? 'pending']}
          </span>
        </footer>
      </button>
    </article>
  )
}
