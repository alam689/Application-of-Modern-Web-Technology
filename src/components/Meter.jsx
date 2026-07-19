export default function Meter({ value }) {
  return (
    <div className="meter" role="presentation">
      <span className="meter__fill" style={{ width: `${value}%` }} />
    </div>
  )
}
