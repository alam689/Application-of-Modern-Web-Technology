export default function Stars({ value, max = 5 }) {
  return (
    <div className="stars" role="img" aria-label={`${value} out of ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`stars__star${i < value ? ' is-on' : ''}`} aria-hidden="true">
          ★
        </span>
      ))}
    </div>
  )
}
