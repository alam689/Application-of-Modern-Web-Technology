import { useMemo, useState } from 'react'
import { TECHNOLOGIES } from './data/technologies'
import { useCapabilities } from './hooks/useCapabilities'
import CapabilityBar from './components/CapabilityBar'
import Controls from './components/Controls'
import TechCard from './components/TechCard'
import TechDetail from './components/TechDetail'
import StackPanel from './components/StackPanel'
import CurriculumView from './components/CurriculumView'
import { CHAPTERS, TOTAL_PAGES } from './data/curriculum'

const SORTERS = {
  rating: (a, b) => b.rating - a.rating || b.performanceScore - a.performanceScore,
  performance: (a, b) => b.performanceScore - a.performanceScore,
  support: (a, b) => b.supportScore - a.supportScore,
}

export default function App() {
  const capabilities = useCapabilities()
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('rating')
  const [supportedOnly, setSupportedOnly] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [view, setView] = useState('tech')

  const visible = useMemo(() => {
    return TECHNOLOGIES.filter((t) => category === 'all' || t.category === category)
      .filter((t) => !supportedOnly || capabilities[t.capability]?.status === 'yes')
      .sort(SORTERS[sort])
  }, [category, sort, supportedOnly, capabilities])

  const selected = TECHNOLOGIES.find((t) => t.id === selectedId) ?? null

  return (
    <div className="app">
      <nav className="topnav" aria-label="Sections">
        <span className="topnav__brand">Modern Web Graphics</span>
        <div className="topnav__links">
          <button
            className={`topnav__link${view === 'tech' ? ' is-on' : ''}`}
            onClick={() => setView('tech')}
            aria-current={view === 'tech'}
          >
            Technologies <span className="topnav__badge">{TECHNOLOGIES.length}</span>
          </button>
          <button
            className={`topnav__link${view === 'book' ? ' is-on' : ''}`}
            onClick={() => setView('book')}
            aria-current={view === 'book'}
          >
            Learning path <span className="topnav__badge">{CHAPTERS.length} ch · {TOTAL_PAGES} pp</span>
          </button>
        </div>
      </nav>

      {view === 'book' ? (
        <CurriculumView
          onOpenTech={(id) => {
            setView('tech')
            setSelectedId(id)
          }}
        />
      ) : (
        <>
      <header className="hero">
        <p className="hero__eyebrow">Modern alternatives to WebGL</p>
        <h1 className="hero__title">
          Eleven rendering technologies, and <em>where each one actually belongs</em>
        </h1>
        <p className="hero__lede">
          The same comparison table as the guide, plus WebGL as the baseline it is measured against — but every row is
          probed against the browser you are using right now, and the ones that can be demonstrated in-page run live.
        </p>
      </header>

      <CapabilityBar capabilities={capabilities} />

      <main className="main">
        <Controls
          category={category}
          onCategory={setCategory}
          sort={sort}
          onSort={setSort}
          supportedOnly={supportedOnly}
          onSupportedOnly={setSupportedOnly}
          count={visible.length}
        />

        {visible.length === 0 ? (
          <p className="empty">Nothing matches this filter on this browser. Try turning off “Runs on this browser”.</p>
        ) : (
          <div className="grid">
            {visible.map((tech) => (
              <TechCard
                key={tech.id}
                tech={tech}
                capability={capabilities[tech.capability]}
                selected={selectedId === tech.id}
                onSelect={setSelectedId}
              />
            ))}
          </div>
        )}

        <StackPanel onSelectTech={setSelectedId} />
      </main>

      <footer className="foot">
        <p>
          Rule of thumb from the guide: prefer WebGPU for new work, keep a WebGL fallback while legacy support matters,
          and reach for an engine rather than a raw API unless you need the control.
        </p>
      </footer>
        </>
      )}

      {selected && (
        <TechDetail
          tech={selected}
          capability={capabilities[selected.capability]}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  )
}
