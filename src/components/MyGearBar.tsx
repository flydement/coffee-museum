import { memo, useId, useState } from 'react'
import { EQUIPMENT_FILTER_GROUPS, sanitizeGear, type MyGear } from '../utils/equipment'
import { playGentleChime } from '../utils/platform'
import { CupEmblem } from './Icons'

interface MyGearBarProps {
  gear: MyGear
  onChange: (gear: MyGear) => void
  equipmentCounts: Record<string, number>
}

/** "Only what I can brew at home": one shared switch for the curator, gallery and lucky draw. */
export const MyGearBar = memo(function MyGearBar({
  gear,
  onChange,
  equipmentCounts,
}: MyGearBarProps) {
  const [editing, setEditing] = useState(false)
  const panelId = useId()
  const hasGear = gear.owned.length > 0
  const brewable = gear.owned.reduce((sum, id) => sum + (equipmentCounts[id] ?? 0), 0)

  const toggleOwned = (id: MyGear['owned'][number]) => {
    const owned = gear.owned.includes(id)
      ? gear.owned.filter((item) => item !== id)
      : [...gear.owned, id]
    // Registering the first brewer turns the filter on, since that is why people register one
    onChange(sanitizeGear({ owned, only: hasGear ? gear.only : true }))
    playGentleChime('tick')
  }

  return (
    <div className="gear-bar">
      <div className="gear-bar-row">
        {hasGear && (
          <button
            type="button"
            className={`filter-pill ${gear.only ? 'active' : ''}`}
            aria-pressed={gear.only}
            onClick={() => {
              onChange({ ...gear, only: !gear.only })
              playGentleChime('tick')
            }}
          >
            只看我能做的 ({brewable})
          </button>
        )}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-expanded={editing}
          aria-controls={panelId}
          onClick={() => setEditing((open) => !open)}
        >
          {editing ? '收起' : hasGear ? `我的器具 · ${gear.owned.length} 种` : '＋ 登记我的器具'}
        </button>
        {!hasGear && !editing && <small>登记后可以只看家里能做的咖啡</small>}
      </div>

      {editing && (
        <div id={panelId} className="gear-panel" role="group" aria-label="勾选你拥有的器具">
          {EQUIPMENT_FILTER_GROUPS.map((group) => {
            const owned = gear.owned.includes(group.id)
            return (
              <button
                key={group.id}
                type="button"
                className={`gear-option ${owned ? 'active' : ''}`}
                aria-pressed={owned}
                onClick={() => toggleOwned(group.id)}
              >
                <CupEmblem method={group.iconMethod} liquid="#6C3B1E" crema="#E6BE86" size={24} />
                <span>
                  <strong>{group.label}</strong>
                  <small>{group.subtitle}</small>
                </span>
                <span className="gear-check" aria-hidden="true">
                  {owned ? '✓' : ''}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
})
