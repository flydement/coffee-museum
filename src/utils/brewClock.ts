import type { BrewStep } from '../types/coffee'

export interface BrewClockState {
  status: 'running' | 'manual' | 'complete'
  stepIndex: number
  remainingSec: number
  /** Wall-clock deadline of the current step; `null` unless it is still counting down. */
  deadlineMs: number | null
}

/**
 * Roll an auto-advancing brew forward to `nowMs`.
 *
 * A locked phone can sleep through several steps. Each next deadline is chained from the previous
 * *deadline* (not from the moment the tab woke up), so time spent in the background is never lost.
 * Manual steps (`durationSec <= 0`) stop the roll and wait for the brewer.
 */
export function advanceBrewClock(
  steps: readonly Pick<BrewStep, 'durationSec'>[],
  stepIndex: number,
  deadlineMs: number,
  nowMs: number
): BrewClockState {
  let index = stepIndex
  let deadline = deadlineMs
  while (nowMs >= deadline) {
    index += 1
    if (index >= steps.length) {
      return {
        status: 'complete',
        stepIndex: Math.max(0, steps.length - 1),
        remainingSec: 0,
        deadlineMs: null,
      }
    }
    const { durationSec } = steps[index]
    if (durationSec <= 0) {
      return { status: 'manual', stepIndex: index, remainingSec: 0, deadlineMs: null }
    }
    deadline += durationSec * 1000
  }
  return {
    status: 'running',
    stepIndex: index,
    remainingSec: Math.ceil((deadline - nowMs) / 1000),
    deadlineMs: deadline,
  }
}
