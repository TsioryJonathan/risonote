'use client'

import { useState, type ReactNode } from 'react'

export function Tabs({ tabs }: { tabs: { id: string; label: ReactNode; panel: ReactNode }[] }) {
  const [current, setCurrent] = useState(0)
  return (
    <div className="code tabs">
      <div className="ctop">
        {tabs.map((tab, i) => <button key={tab.id} type="button" className="tab" aria-pressed={i === current} onClick={() => setCurrent(i)}>{tab.label}</button>)}
      </div>
      {tabs.map((tab, i) => <div key={tab.id} className="tabpanel" hidden={i !== current}>{tab.panel}</div>)}
    </div>
  )
}
