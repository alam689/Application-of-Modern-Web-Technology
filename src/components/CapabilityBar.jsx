import { CAPABILITY_LABELS } from '../hooks/useCapabilities'

const ICON = { yes: '●', partial: '◐', no: '○', pending: '◌' }

export default function CapabilityBar({ capabilities }) {
  return (
    <section className="capbar" aria-label="Browser capability detection">
      <h2 className="capbar__title">This browser, right now</h2>
      <ul className="capbar__list">
        {Object.entries(capabilities).map(([key, cap]) => (
          <li key={key} className={`cap cap--${cap.status}`} title={cap.detail}>
            <span className="cap__icon" aria-hidden="true">
              {ICON[cap.status]}
            </span>
            <span className="cap__label">{CAPABILITY_LABELS[key]}</span>
            <span className="cap__detail">{cap.detail}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
