import { useState } from 'react'
import type { CoffeeExhibit } from '../../types/coffee'
import {
  describeTuning,
  isNeutralTuning,
  isSameTuning,
  NEUTRAL_TUNING,
  TASTE_FEEDBACK_OPTIONS,
  tuneFromFeedback,
  type RecipeTuning,
  type TasteFeedbackId,
} from '../../utils/dialIn'

interface TasteFeedbackProps {
  coffee: CoffeeExhibit
  /** The recipe this cup was actually brewed with. */
  brewedTuning: RecipeTuning
  savedTuning: RecipeTuning | undefined
  onSave: (tuning: RecipeTuning) => void
}

/** Post-brew dial-in: say how it tasted, get one small change, keep it for next time. */
export function TasteFeedback({
  coffee,
  brewedTuning,
  savedTuning,
  onSave,
}: TasteFeedbackProps) {
  const [feedback, setFeedback] = useState<TasteFeedbackId | null>(null)
  const suggestion = feedback ? tuneFromFeedback(coffee, brewedTuning, feedback) : null
  const isSaved =
    suggestion !== null && isSameTuning(suggestion.tuning, savedTuning ?? NEUTRAL_TUNING)

  return (
    <div className="taste-feedback" role="group" aria-label="这杯味道如何">
      <strong>这杯味道怎么样？选一个，帮你调好下一杯</strong>
      <div className="pill-row">
        {TASTE_FEEDBACK_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`mood-pill ${feedback === option.id ? 'active' : ''}`}
            aria-pressed={feedback === option.id}
            onClick={() => setFeedback(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div role="status">
        {suggestion && (
          <div className="taste-feedback-result">
            <p>{suggestion.reason}</p>
            <p>
              下一杯：
              <strong>
                {isNeutralTuning(suggestion.tuning)
                  ? '馆藏标准配方'
                  : describeTuning(suggestion.tuning)}
              </strong>
            </p>
            {isSaved ? (
              <span className="taste-feedback-saved">
                ✓ {isNeutralTuning(suggestion.tuning) ? '下次按馆藏标准冲' : '已记住，下次冲这款会自动套用'}
              </span>
            ) : (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onSave(suggestion.tuning)}
              >
                {isNeutralTuning(suggestion.tuning) ? '下次改回标准' : '记住，下次自动套用'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
