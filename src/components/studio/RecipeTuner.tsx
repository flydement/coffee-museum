import type { CoffeeExhibit } from '../../types/coffee'
import {
  canTuneTemperature,
  clampTuning,
  formatGrindDelta,
  getTuningSteps,
  isNeutralTuning,
  isSameTuning,
  NEUTRAL_TUNING,
  type RecipeTuning,
} from '../../utils/dialIn'

interface RecipeTunerProps {
  coffee: CoffeeExhibit
  scaled: { doseGrams: number; waterMl: number; waterTempC: number }
  tuning: RecipeTuning
  savedTuning: RecipeTuning | undefined
  onChange: (tuning: RecipeTuning) => void
  onSave: (tuning: RecipeTuning) => void
}

/** Pro-mode steppers: fine-tune this brew, then keep the result as "my recipe". */
export function RecipeTuner({
  coffee,
  scaled,
  tuning,
  savedTuning,
  onChange,
  onSave,
}: RecipeTunerProps) {
  const steps = getTuningSteps(coffee)
  const isSaved = isSameTuning(tuning, savedTuning ?? NEUTRAL_TUNING)

  const rows: {
    key: keyof RecipeTuning
    label: string
    value: string
    step: number
    less: string
    more: string
  }[] = [
    { key: 'doseDelta', label: '粉量', value: `${scaled.doseGrams} g`, step: steps.dose, less: '减少粉量', more: '增加粉量' },
    { key: 'waterDelta', label: '水量', value: `${scaled.waterMl} ml`, step: steps.water, less: '减少水量', more: '增加水量' },
    ...(canTuneTemperature(coffee)
      ? [{ key: 'tempDelta' as const, label: '水温', value: `${scaled.waterTempC} °C`, step: 1, less: '降低水温', more: '提高水温' }]
      : []),
    { key: 'grindDelta', label: '研磨', value: formatGrindDelta(tuning.grindDelta).replace('研磨', '') || '标准', step: 1, less: '研磨调细', more: '研磨调粗' },
  ]

  return (
    <div className="tuner-steppers" role="group" aria-label="自定义我的配方">
      {rows.map((row) => {
        const nudge = (direction: -1 | 1) =>
          clampTuning(coffee, { ...tuning, [row.key]: tuning[row.key] + direction * row.step })
        const lower = nudge(-1)
        const higher = nudge(1)
        return (
          <div key={row.key} className="tuner-stepper">
            <span className="tuner-stepper-label">{row.label}</span>
            <button
              type="button"
              aria-label={row.less}
              disabled={isSameTuning(lower, tuning)}
              onClick={() => onChange(lower)}
            >
              −
            </button>
            <output data-tuned={tuning[row.key] !== 0 || undefined}>{row.value}</output>
            <button
              type="button"
              aria-label={row.more}
              disabled={isSameTuning(higher, tuning)}
              onClick={() => onChange(higher)}
            >
              +
            </button>
          </div>
        )
      })}
      <div className="tuner-stepper-actions">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={isSaved}
          onClick={() => onSave(tuning)}
        >
          {isSaved
            ? isNeutralTuning(tuning)
              ? '当前为馆藏标准'
              : '✓ 已存为我的配方'
            : isNeutralTuning(tuning)
              ? '改回馆藏标准'
              : '存为我的配方'}
        </button>
        {!isNeutralTuning(tuning) && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onChange(NEUTRAL_TUNING)}
          >
            还原
          </button>
        )}
      </div>
    </div>
  )
}
