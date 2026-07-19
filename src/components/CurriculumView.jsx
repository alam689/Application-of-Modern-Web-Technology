import { useMemo, useState } from 'react'
import {
  CHAPTERS,
  PARTS,
  LEVELS,
  TRACKS,
  THROUGHOUT,
  TOTAL_PAGES,
  TOTAL_DIAGRAMS,
} from '../data/curriculum'
import { TECHNOLOGIES } from '../data/technologies'
import { useProgress } from '../hooks/useProgress'

const techById = Object.fromEntries(TECHNOLOGIES.map((t) => [t.id, t]))

function ChapterRow({ chapter, index, isRead, onToggle, onOpenTech, expanded, onExpand }) {
  const tech = chapter.techId ? techById[chapter.techId] : null

  return (
    <li className={`ch${isRead ? ' is-read' : ''}${expanded ? ' is-open' : ''}`}>
      <div className="ch__head">
        <label className="ch__check">
          <input
            type="checkbox"
            checked={isRead}
            onChange={() => onToggle(chapter.id)}
            aria-label={`Mark “${chapter.title}” as read`}
          />
        </label>

        <button className="ch__title" onClick={() => onExpand(expanded ? null : chapter.id)} aria-expanded={expanded}>
          <span className="ch__num">{String(index).padStart(2, '0')}</span>
          <span className="ch__name">{chapter.title}</span>
          <span className={`ch__level ch__level--${chapter.level.toLowerCase()}`}>{chapter.level}</span>
          <span className="ch__pages">{chapter.pages} pp</span>
          <span className="ch__caret" aria-hidden="true">
            {expanded ? '−' : '+'}
          </span>
        </button>
      </div>

      {expanded && (
        <div className="ch__body">
          <p className="ch__summary">{chapter.summary}</p>
          <ul className="ch__topics">
            {chapter.topics.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className="ch__meta">
            <span>{chapter.diagrams} Mermaid diagrams</span>
            <span>·</span>
            <span>{chapter.pages} pages</span>
            {tech && (
              <>
                <span>·</span>
                <button className="ch__link" style={{ '--accent': tech.accent }} onClick={() => onOpenTech(tech.id)}>
                  Explore {tech.name} →
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  )
}

export default function CurriculumView({ onOpenTech }) {
  const { read, toggle, reset } = useProgress()
  const [trackId, setTrackId] = useState('all')
  const [partId, setPartId] = useState('all')
  const [level, setLevel] = useState('all')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(null)

  const track = TRACKS.find((t) => t.id === trackId)

  // A track imposes its own reading order; otherwise chapters stay in book order.
  const ordered = useMemo(() => {
    if (!track.chapters) return CHAPTERS
    return track.chapters.map((id) => CHAPTERS.find((c) => c.id === id)).filter(Boolean)
  }, [track])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ordered.filter((c) => {
      if (partId !== 'all' && c.part !== partId) return false
      if (level !== 'all' && c.level !== level) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.topics.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [ordered, partId, level, query])

  const trackPages = ordered.reduce((n, c) => n + c.pages, 0)
  const readInTrack = ordered.filter((c) => read.has(c.id)).length
  const pct = ordered.length ? Math.round((readInTrack / ordered.length) * 100) : 0

  // Grouped by part only in book order; a track's own sequence is the point of a track.
  const grouped = track.chapters
    ? [{ part: null, chapters: filtered }]
    : PARTS.map((p) => ({ part: p, chapters: filtered.filter((c) => c.part === p.id) })).filter(
        (g) => g.chapters.length,
      )

  let counter = 0

  return (
    <div className="curriculum">
      <header className="curriculum__hero">
        <p className="hero__eyebrow">Professional learning</p>
        <h2 className="curriculum__title">Enterprise Web Graphics — the book</h2>
        <p className="curriculum__lede">
          {CHAPTERS.length} chapters across {PARTS.length} parts, budgeted at {TOTAL_PAGES} pages and{' '}
          {TOTAL_DIAGRAMS} Mermaid diagrams. This is the table of contents and reading tracker — chapter prose is not
          written yet.
        </p>
        <ul className="curriculum__throughout">
          {THROUGHOUT.map((t) => (
            <li key={t.label}>
              <strong>{t.label}</strong>
              <span>{t.detail}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="curriculum__tracks" role="tablist" aria-label="Reading tracks">
        {TRACKS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={trackId === t.id}
            className={`track${trackId === t.id ? ' is-on' : ''}`}
            onClick={() => {
              setTrackId(t.id)
              setPartId('all')
              setExpanded(null)
            }}
          >
            <strong>{t.name}</strong>
            <span>{t.blurb}</span>
          </button>
        ))}
      </div>

      <div className="curriculum__body">
        <nav className="toc" aria-label="Parts">
          <div className="toc__progress">
            <div className="toc__progress-head">
              <span>{track.name}</span>
              <strong>{pct}%</strong>
            </div>
            <div className="meter">
              <span className="meter__fill" style={{ width: `${pct}%` }} />
            </div>
            <p className="toc__progress-note">
              {readInTrack}/{ordered.length} chapters · {trackPages} pages
            </p>
            {read.size > 0 && (
              <button className="toc__reset" onClick={reset}>
                Reset progress
              </button>
            )}
          </div>

          <button
            className={`toc__item${partId === 'all' ? ' is-on' : ''}`}
            onClick={() => setPartId('all')}
            disabled={!!track.chapters}
          >
            <span className="toc__num">·</span>
            <span className="toc__label">All parts</span>
            <span className="toc__count">{ordered.length}</span>
          </button>

          {PARTS.map((p) => {
            const inPart = ordered.filter((c) => c.part === p.id)
            const doneInPart = inPart.filter((c) => read.has(c.id)).length
            return (
              <button
                key={p.id}
                className={`toc__item${partId === p.id ? ' is-on' : ''}`}
                onClick={() => setPartId(p.id)}
                disabled={!!track.chapters || inPart.length === 0}
                title={p.blurb}
              >
                <span className="toc__num">{p.number}</span>
                <span className="toc__label">{p.title}</span>
                <span className="toc__count">
                  {doneInPart}/{inPart.length}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="curriculum__main">
          <div className="curriculum__filters">
            <input
              type="search"
              className="search"
              placeholder="Search chapters and topics…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search chapters"
            />
            <label className="select">
              <span>Level</span>
              <select value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="all">All</option>
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <span className="controls__count">{filtered.length} chapters</span>
          </div>

          {filtered.length === 0 ? (
            <p className="empty">No chapter matches that filter.</p>
          ) : (
            grouped.map((group) => (
              <section key={group.part?.id ?? 'track'} className="partblock">
                {group.part && (
                  <header className="partblock__head">
                    <span className="partblock__num">Part {group.part.number}</span>
                    <h3>{group.part.title}</h3>
                    <p>{group.part.blurb}</p>
                  </header>
                )}
                <ul className="chapters">
                  {group.chapters.map((c) => (
                    <ChapterRow
                      key={c.id}
                      chapter={c}
                      index={++counter}
                      isRead={read.has(c.id)}
                      onToggle={toggle}
                      onOpenTech={onOpenTech}
                      expanded={expanded === c.id}
                      onExpand={setExpanded}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
