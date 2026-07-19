import { CATEGORIES } from '../data/technologies'

const SORTS = [
  { id: 'rating', label: 'Rating' },
  { id: 'performance', label: 'Performance' },
  { id: 'support', label: 'Browser support' },
]

export default function Controls({ category, onCategory, sort, onSort, supportedOnly, onSupportedOnly, count }) {
  return (
    <div className="controls">
      <div className="controls__group" role="tablist" aria-label="Filter by category">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={category === c.id}
            className={`pill${category === c.id ? ' is-on' : ''}`}
            onClick={() => onCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="controls__right">
        <label className="toggle">
          <input type="checkbox" checked={supportedOnly} onChange={(e) => onSupportedOnly(e.target.checked)} />
          <span>Runs on this browser</span>
        </label>

        <label className="select">
          <span>Sort by</span>
          <select value={sort} onChange={(e) => onSort(e.target.value)}>
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <span className="controls__count">{count} shown</span>
      </div>
    </div>
  )
}
