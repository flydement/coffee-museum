import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCatalog } from '../context/catalogContext'
import type { CoffeeExhibit, DrinkCategory } from '../types/coffee'
import {
  createBlindRound,
  getBlindExtraClue,
  getBlindHint,
  getBlindRankLabel,
  type BlindRound,
} from '../utils/blindTasting'
import { playGentleChime, triggerHaptic } from '../utils/platform'
import { FlavorRadar } from './FlavorRadar'
import { CupEmblem } from './Icons'

type BlindScope = '全部' | DrinkCategory

const BLIND_SCOPES: BlindScope[] = ['全部', '手冲黑咖', '意式奶咖', '冰爽特调', '复古器具']
const RECENT_HISTORY_LIMIT = 8

interface BlindTastingProps {
  bestStreak: number
  onStreak: (streak: number) => void
  onInspect: (coffee: CoffeeExhibit) => void
  onStartBrew: (coffee: CoffeeExhibit) => void
}

/**
 * 「盲品猜豆」— identify an unnamed exhibit from its five-axis palate, three flavor notes and
 * brewing method. Supports category scoping, anti-repeat round dealing, and a 1-time terroir clue.
 */
export const BlindTasting = memo(function BlindTasting({
  bestStreak,
  onStreak,
  onInspect,
  onStartBrew,
}: BlindTastingProps) {
  const { exhibits, extras } = useCatalog()
  const [scope, setScope] = useState<BlindScope>('全部')
  const recentIdsRef = useRef<string[]>([])

  const scopedExhibits = useMemo(
    () => (scope === '全部' ? exhibits : exhibits.filter((c) => c.category === scope)),
    [exhibits, scope]
  )

  const dealRound = useCallback((pool: readonly CoffeeExhibit[]) => {
    const exclude = new Set(recentIdsRef.current)
    const next = createBlindRound(pool, Math.random, exclude)
    if (next) {
      recentIdsRef.current = [next.answer.id, ...recentIdsRef.current].slice(
        0,
        Math.min(RECENT_HISTORY_LIMIT, Math.max(1, pool.length - 1))
      )
    }
    return next
  }, [])

  const [round, setRound] = useState<BlindRound | null>(() => dealRound(scopedExhibits))
  const [pickedId, setPickedId] = useState<string | null>(null)
  const [clueRevealed, setClueRevealed] = useState(false)
  const [streak, setStreak] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)

  // Re-deal automatically once the expansion catalog hydrates (61 -> 154 exhibits).
  useEffect(() => {
    setRound((prev) => (prev ? prev : dealRound(scopedExhibits)))
  }, [dealRound, scopedExhibits])

  const nextRound = useCallback(() => {
    setRound(dealRound(scopedExhibits))
    setPickedId(null)
    setClueRevealed(false)
  }, [dealRound, scopedExhibits])

  const handleChangeScope = useCallback(
    (nextScope: BlindScope) => {
      if (nextScope === scope) return
      setScope(nextScope)
      recentIdsRef.current = []
      const nextPool =
        nextScope === '全部' ? exhibits : exhibits.filter((c) => c.category === nextScope)
      setRound(dealRound(nextPool))
      setPickedId(null)
      setClueRevealed(false)
      triggerHaptic('tick')
      playGentleChime('tick')
    },
    [dealRound, exhibits, scope]
  )

  const answer = round?.answer ?? null
  const isAnswered = pickedId !== null
  const isCorrect = Boolean(answer && pickedId === answer.id)
  const extra = answer ? extras?.[answer.id] : undefined

  const handlePick = useCallback(
    (coffee: CoffeeExhibit) => {
      if (!answer || pickedId !== null) return
      setPickedId(coffee.id)
      setAttempts((n) => n + 1)
      if (coffee.id === answer.id) {
        triggerHaptic('step')
        playGentleChime('step')
        setCorrectCount((n) => n + 1)
        setStreak((prev) => {
          const next = prev + 1
          onStreak(next)
          return next
        })
      } else {
        triggerHaptic('tick')
        playGentleChime('tick')
        setStreak(0)
      }
    },
    [answer, onStreak, pickedId]
  )

  // Keyboard play: 1-4 picks an option, H reveals extra clue, Enter / N deals the next round.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      if (!round) return
      if (!isAnswered && e.key >= '1' && e.key <= String(round.options.length)) {
        e.preventDefault()
        const option = round.options[Number(e.key) - 1]
        if (option) handlePick(option)
        return
      }
      if (!isAnswered && !clueRevealed && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault()
        setClueRevealed(true)
        playGentleChime('tick')
        return
      }
      if (isAnswered && (e.key === 'Enter' || e.key === 'n' || e.key === 'N')) {
        e.preventDefault()
        nextRound()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [clueRevealed, handlePick, isAnswered, nextRound, round])

  const accuracy = useMemo(
    () => (attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0),
    [attempts, correctCount]
  )

  if (!round || !answer) {
    return (
      <section className="atlas-craft-card" aria-label="盲品猜豆挑战">
        <p className="eyebrow">BLIND TASTING CHALLENGE · 盲品猜豆</p>
        <h2 className="section-heading" style={{ fontSize: '1.42rem' }}>
          馆藏豆单正在入场，稍等片刻即可开盲
        </h2>
      </section>
    )
  }

  return (
    <section className="atlas-craft-card" aria-label="盲品猜豆挑战">
      <div className="atlas-map-header" style={{ marginBottom: 12 }}>
        <div>
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            BLIND TASTING CHALLENGE · 盲品猜豆
          </p>
          <h2 className="section-heading" style={{ fontSize: '1.42rem', marginBottom: 4 }}>
            只看风味图谱与香气词，你能认出这是哪一款馆藏吗？
          </h2>
          <p className="section-lead" style={{ margin: 0 }}>
            连对越多头衔越高。按 1–4 作答，按 H 偷看产区线索，答完按 Enter 下一杯。
          </p>
        </div>
        <div className="blind-stats">
          <span className="tag tag-brass mono">当前连击 {streak}</span>
          <span className="tag mono">历史最佳 {bestStreak}</span>
          {attempts > 0 && <span className="tag mono">正确率 {accuracy}%</span>}
        </div>
      </div>

      {/* Category Scope Filter */}
      <div className="blind-scope-row" role="group" aria-label="限定盲品展区">
        <span className="blind-scope-label">盲品范围：</span>
        {BLIND_SCOPES.map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-pill ${scope === item ? 'active' : ''}`}
            style={{ padding: '4px 11px', fontSize: '0.76rem' }}
            onClick={() => handleChangeScope(item)}
          >
            {item === '全部' ? `全馆 (${exhibits.length})` : item}
          </button>
        ))}
      </div>

      <div className="blind-stage">
        <div className="blind-clue-card">
          <div className="blind-clue-title">风味线索</div>
          <FlavorRadar profile={answer.flavorProfile} size={220} />
          <div className="pill-row" style={{ justifyContent: 'center', marginTop: 10 }}>
            {answer.flavorNotes.slice(0, 3).map((note) => (
              <span key={note} className="tag tag-brass">
                {note}
              </span>
            ))}
          </div>
          <p className="blind-clue-meta mono">{getBlindHint(answer)}</p>

          {!isAnswered && (
            <div className="blind-clue-action">
              {clueRevealed ? (
                <div className="blind-extra-clue">
                  <span>🌍 风土线索：</span>
                  <strong>{getBlindExtraClue(answer)}</strong>
                </div>
              ) : (
                <button
                  id="blind-hint-btn"
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setClueRevealed(true)
                    triggerHaptic('tick')
                    playGentleChime('tick')
                  }}
                >
                  🔍 拿不准？偷看产区与处理法线索 (H)
                </button>
              )}
            </div>
          )}
        </div>

        <div className="blind-options-col">
          <div className="blind-options-grid" role="group" aria-label="候选馆藏">
            {round.options.map((option, idx) => {
              let stateClass = ''
              if (isAnswered) {
                if (option.id === answer.id) stateClass = 'correct'
                else if (option.id === pickedId) stateClass = 'wrong'
              }
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={isAnswered}
                  className={`quiz-option-btn blind-option-btn ${stateClass}`}
                  onClick={() => handlePick(option)}
                >
                  <span className="quiz-option-letter mono">{idx + 1}</span>
                  <span className="blind-option-text">
                    <strong>{option.name}</strong>
                    <small>{option.englishName}</small>
                  </span>
                </button>
              )
            })}
          </div>

          {isAnswered ? (
            <div className="quiz-explanation-box" aria-live="polite">
              <div style={{ fontWeight: 700, marginBottom: 6 }}>
                {isCorrect
                  ? `✦ 答对了！连击 +1（当前 ${streak}）`
                  : '☕ 差一点，这杯其实是：'}
              </div>
              <div className="blind-reveal">
                <CupEmblem
                  method={answer.method}
                  liquid={answer.palette.liquid}
                  crema={answer.palette.crema}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="blind-reveal-name">
                    {answer.exhibitNo} · {answer.name}
                  </div>
                  <div className="blind-reveal-sub">
                    {answer.origin} · {answer.process}
                  </div>
                </div>
              </div>
              <p style={{ margin: '10px 0 12px', fontSize: '0.88rem', lineHeight: 1.65 }}>
                {answer.curatorNote}
              </p>
              {extra && (
                <div className="specimen-extra-meta" style={{ marginBottom: 14 }}>
                  <span>🍰 推荐甜点搭档：{extra.pairing}</span>
                  <span>🌡 最佳赏味期：{extra.tastingWindow}</span>
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  id="blind-next-btn"
                  type="button"
                  className="btn btn-primary"
                  onClick={nextRound}
                >
                  下一杯盲测 →
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onInspect(answer)}
                >
                  查看展品档案
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onStartBrew(answer)}
                >
                  亲手冲这一杯
                </button>
              </div>
            </div>
          ) : (
            <p className="blind-rank-line">
              盲品头衔：<strong>{getBlindRankLabel(Math.max(streak, bestStreak))}</strong>
              {streak > 0 ? ` · 保持连击可继续晋升` : ' · 答对第一杯即可点亮头衔'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
})
