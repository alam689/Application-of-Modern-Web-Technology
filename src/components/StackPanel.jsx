import { useState } from 'react'
import { STACKS, TECHNOLOGIES } from '../data/technologies'

const byId = Object.fromEntries(TECHNOLOGIES.map((t) => [t.id, t]))

export default function StackPanel({ onSelectTech }) {
  const [activeId, setActiveId] = useState(STACKS[0].id)
  const active = STACKS.find((s) => s.id === activeId)

  return (
    <section className="stacks" aria-label="Recommended technology stacks">
      <header className="stacks__head">
        <h2>Recommended stacks by domain</h2>
        <p>Pick a domain to see the layers the guide recommends, and which technologies carry them.</p>
      </header>

      <div className="stacks__body">
        <nav className="stacks__nav" aria-label="Domains">
          {STACKS.map((s) => (
            <button
              key={s.id}
              className={`stacks__tab${activeId === s.id ? ' is-on' : ''}`}
              onClick={() => setActiveId(s.id)}
              aria-current={activeId === s.id}
            >
              <strong>{s.name}</strong>
              <span>{s.blurb}</span>
            </button>
          ))}
        </nav>

        <div className="stacks__detail">
          <ol className="layers">
            {active.layers.map((layer, i) => (
              <li key={layer} className="layer" style={{ '--i': i }}>
                <span className="layer__idx">{String(i + 1).padStart(2, '0')}</span>
                <span className="layer__name">{layer}</span>
              </li>
            ))}
          </ol>

          <div className="stacks__links">
            <h4>Explore the core pieces</h4>
            <ul className="chips">
              {active.techIds.map((id) => (
                <li key={id}>
                  <button
                    className="chip chip--button"
                    style={{ '--accent': byId[id].accent }}
                    onClick={() => onSelectTech(id)}
                  >
                    {byId[id].name} →
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
