import { useState } from 'react'
import ArPreviewDemo from './webxr/ArPreviewDemo'
import TrainingDemo from './webxr/TrainingDemo'
import ReviewDemo from './webxr/ReviewDemo'

const TABS = [
  { id: 'ar', label: 'AR product preview', mode: 'immersive-ar', Component: ArPreviewDemo },
  { id: 'training', label: 'Immersive training', mode: 'immersive-vr', Component: TrainingDemo },
  { id: 'review', label: 'Collaborative review', mode: 'immersive-vr', Component: ReviewDemo },
]

export default function WebXrDemo({ capability }) {
  const [tab, setTab] = useState('ar')
  const active = TABS.find((t) => t.id === tab)
  const Active = active.Component

  return (
    <div className="xr-demo">
      <div className="xr-demo__tabs" role="tablist" aria-label="WebXR application demos">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`xr-demo__tab${tab === t.id ? ' is-on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="xr-demo__disclaimer">
        <strong>Simulated.</strong> These run on a flat canvas with dummy scene and presence data — no headset required.
        Each mirrors the structure of the real <code>{active.mode}</code> session it stands in for.{' '}
        {capability?.status === 'yes'
          ? 'This device reports immersive session support, so the real thing would run here too.'
          : 'This browser reports no immersive device, which is exactly why the simulation exists.'}
      </p>

      <Active key={tab} />
    </div>
  )
}
