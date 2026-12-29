import { useEffect, useMemo, useRef, useState, type TouchEvent } from 'react'
import { useCatalog } from '../../context/catalogContext'
import type { CoffeeExhibit, TasteCustomizePreset } from '../../types/coffee'
import { buildBeginnerRecipeSummary } from '../../utils/beginnerGuide'
import {
  copyTextToClipboard,
  findSimilarExhibits,
  formatRecipeShareText,
  getAdjacentExhibit,
  playGentleChime,
  scaleRecipe,
  TASTE_PRESET_OPTIONS,
  triggerHaptic,
} from '../../utils/platform'
import { describeTuning, formatGrindDelta, type RecipeTuning } from '../../utils/dialIn'
import { buildShareUrl } from '../../utils/router'
import { useDialogFocus } from '../../utils/useDialogFocus'
import { FlavorRadar } from '../FlavorRadar'
import { CupEmblem } from '../Icons'

interface SpecimenModalProps {
  coffee: CoffeeExhibit
  browsePool: readonly CoffeeExhibit[]
  wished: boolean
  inCompare: boolean
  tuning: RecipeTuning | undefined
  onResetTuning: () => void
  onToggleWishlist: () => void
  onToggleCompare: () => void
  onSelectExhibit: (coffee: CoffeeExhibit) => void
  onClose: () => void
  onStartBrew: (
    coffee: CoffeeExhibit,
    servings: number,
    tastePreset: TasteCustomizePreset
  ) => void
}

export function SpecimenModal({
  coffee,
  browsePool,
  wished,
  inCompare,
  tuning,
  onResetTuning,
  onToggleWishlist,
  onToggleCompare,
  onSelectExhibit,
  onClose,
  onStartBrew,
}: SpecimenModalProps) {
  const { exhibits, extras } = useCatalog()
  const [servings, setServings] = useState(1)
  const [tastePreset, setTastePreset] = useState<TasteCustomizePreset>('standard')
  const [copiedRecipe, setCopiedRecipe] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const copyRecipeTimerRef = useRef<number | null>(null)
  const copyLinkTimerRef = useRef<number | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const containerRef = useDialogFocus({
    open: true,
    onEscape: onClose,
    initialFocusRef: closeButtonRef,
  })

  const scaled = useMemo(
    () => scaleRecipe(coffee, servings, tastePreset, tuning),
    [coffee, servings, tastePreset, tuning]
  )
  const beginnerGuide = useMemo(
    () => buildBeginnerRecipeSummary(coffee, scaled),
    [coffee, scaled]
  )
  const extra = extras?.[coffee.id]
  const similarExhibits = useMemo(
    () => findSimilarExhibits(coffee, exhibits, 3),
    [coffee, exhibits]
  )

  const currentPoolIdx = useMemo(
    () => browsePool.findIndex((item) => item.id === coffee.id),
    [browsePool, coffee.id]
  )
  const canStepPool = browsePool.length > 1 && currentPoolIdx >= 0

  useEffect(() => {
    return () => {
      if (copyRecipeTimerRef.current) window.clearTimeout(copyRecipeTimerRef.current)
      if (copyLinkTimerRef.current) window.clearTimeout(copyLinkTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!canStepPool) return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const prev = getAdjacentExhibit(browsePool, coffee.id, -1)
        if (prev.exhibit) onSelectExhibit(prev.exhibit)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        const next = getAdjacentExhibit(browsePool, coffee.id, 1)
        if (next.exhibit) onSelectExhibit(next.exhibit)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [browsePool, canStepPool, coffee.id, onSelectExhibit])

  const handleStepExhibit = (delta: -1 | 1) => {
    const target = getAdjacentExhibit(browsePool, coffee.id, delta)
    if (target.exhibit) {
      triggerHaptic('tick')
      onSelectExhibit(target.exhibit)
    }
  }

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (!canStepPool || e.touches.length !== 1) return
    const t = e.touches[0]
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (!canStepPool || !touchStartRef.current || e.changedTouches.length !== 1) {
      touchStartRef.current = null
      return
    }
    const start = touchStartRef.current
    touchStartRef.current = null
    const end = e.changedTouches[0]
    const dx = end.clientX - start.x
    const dy = end.clientY - start.y
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      handleStepExhibit(dx < 0 ? 1 : -1)
    }
  }

  const handleCopyRecipe = async () => {
    const ok = await copyTextToClipboard(
      formatRecipeShareText(coffee, servings, tastePreset, tuning)
    )
    if (ok) {
      playGentleChime('tick')
      setCopiedRecipe(true)
      if (copyRecipeTimerRef.current) window.clearTimeout(copyRecipeTimerRef.current)
      copyRecipeTimerRef.current = window.setTimeout(() => setCopiedRecipe(false), 2200)
    }
  }

  const handleCopyExhibitLink = async () => {
    const ok = await copyTextToClipboard(
      buildShareUrl({ view: 'gallery', exhibitId: coffee.id })
    )
    if (ok) {
      playGentleChime('tick')
      setCopiedLink(true)
      if (copyLinkTimerRef.current) window.clearTimeout(copyLinkTimerRef.current)
      copyLinkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2200)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="specimen-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={containerRef}
        className="specimen-modal"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          ref={closeButtonRef}
          id="specimen-modal-close"
          type="button"
          className="modal-close"
          aria-label="关闭馆藏详情"
          onClick={onClose}
        >
          ×
        </button>

        {canStepPool && (
          <div className="specimen-pager-bar" aria-label="切换上下款馆藏展品">
            <button
              id="specimen-prev-btn"
              type="button"
              className="specimen-pager-btn"
              onClick={() => handleStepExhibit(-1)}
              title="查看上一款馆藏（键盘 ←）"
            >
              ← 上一款
            </button>
            <span className="specimen-pager-counter mono">
              馆藏导览 {currentPoolIdx + 1} / {browsePool.length}
            </span>
            <button
              id="specimen-next-btn"
              type="button"
              className="specimen-pager-btn"
              onClick={() => handleStepExhibit(1)}
              title="查看下一款馆藏（键盘 →）"
            >
              下一款 →
            </button>
          </div>
        )}

        <p className="eyebrow">
          {coffee.exhibitNo} · {coffee.origin} · {coffee.altitude}
        </p>
        <h2 id="specimen-modal-title" className="section-heading" style={{ marginBottom: 4 }}>
          {coffee.name}
        </h2>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 6,
          }}
        >
          <p className="exhibit-en" style={{ fontSize: '1.02rem', margin: 0 }}>
            {coffee.englishName} · {coffee.process} · {coffee.roast}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`mood-pill ${wished ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: '0.76rem' }}
              onClick={() => {
                onToggleWishlist()
                playGentleChime('tick')
              }}
            >
              {wished ? '♥ 已加入想喝' : '♡ 加入想喝'}
            </button>
            <button
              type="button"
              className={`mood-pill ${inCompare ? 'active' : ''}`}
              style={{ padding: '4px 11px', fontSize: '0.76rem' }}
              onClick={() => {
                onToggleCompare()
                playGentleChime('tick')
              }}
            >
              {inCompare ? '✓ 已入对比台' : '+ 加入双豆对比'}
            </button>
          </div>
        </div>

        <div className="specimen-curator-box">
          <strong>策展手记：</strong>
          {coffee.curatorNote}
          {extra && (
            <div className="specimen-extra-meta">
              <span>🍰 推荐甜点搭档：{extra.pairing}</span>
              <span>🌡 最佳赏味期：{extra.tastingWindow}</span>
            </div>
          )}
        </div>

        <div className="specimen-grid">
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <strong style={{ fontSize: '0.92rem' }}>实时粉水比计算器</strong>
              <div className="serving-switcher" role="group" aria-label="选择杯数">
                {[1, 1.5, 2, 3].map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`serving-btn ${servings === s ? 'active' : ''}`}
                    onClick={() => setServings(s)}
                  >
                    {s} 杯
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: 'var(--espresso-600)',
                  marginBottom: 6,
                }}
              >
                按你偏好的入口微调配方：
              </div>
              <div className="pill-row">
                {TASTE_PRESET_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`mood-pill ${tastePreset === opt.id ? 'active' : ''}`}
                    style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                    onClick={() => setTastePreset(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {tastePreset !== 'standard' && (
                <div style={{ fontSize: '0.76rem', color: 'var(--brass-700)', marginTop: 6 }}>
                  ✦ {scaled.coachNote}
                </div>
              )}
            </div>

            {tuning && (
              <p className="my-recipe-note">
                <span>已套用我的配方：{describeTuning(tuning)}</span>
                <button type="button" className="btn btn-ghost btn-sm" onClick={onResetTuning}>
                  改回标准
                </button>
              </p>
            )}

            <div className="spec-kpi-grid">
              <div className="spec-kpi">
                <span className="spec-kpi-label">咖啡粉量</span>
                <span className="spec-kpi-value">{scaled.doseGrams} g</span>
              </div>
              <div className="spec-kpi">
                <span className="spec-kpi-label">
                  {coffee.method === 'espresso' ||
                  coffee.method === 'milk' ||
                  coffee.method === 'dirty'
                    ? '浓缩/基底液重'
                    : '目标注水量'}
                </span>
                <span className="spec-kpi-value">{scaled.waterMl} ml</span>
              </div>
              <div className="spec-kpi">
                <span className="spec-kpi-label">建议水温</span>
                <span className="spec-kpi-value">{scaled.waterTempC} °C</span>
              </div>
              <div className="spec-kpi">
                <span className="spec-kpi-label">
                  {scaled.milkMl ? coffee.recipe.milkLabel ?? '牛奶/辅料' : '总冲煮时间'}
                </span>
                <span className="spec-kpi-value">
                  {scaled.milkMl ? `${scaled.milkMl} ml` : coffee.recipe.totalTimeLabel}
                </span>
              </div>
            </div>

            <div className="specimen-household-strip">
              <strong>🏠 家用无秤参考：</strong>
              🥄 {beginnerGuide.spoonText} · 💧 {beginnerGuide.waterText} · 🔥{' '}
              {beginnerGuide.tempText} · 🧂 {beginnerGuide.grindText}
            </div>

            <div className="spec-kpi" style={{ marginBottom: 14 }}>
              <span className="spec-kpi-label">研磨粗细刻度（1 极细 — 10 极粗）</span>
              <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                {coffee.recipe.grindDesc}
                {tuning && tuning.grindDelta !== 0 && ` · ${formatGrindDelta(tuning.grindDelta)}`}
              </div>
              <div className="grind-scale" aria-hidden="true">
                {Array.from({ length: 10 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`grind-pip ${idx + 1 === coffee.recipe.grindLevel ? 'active' : ''}`}
                  />
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}>
                所需器具与物料
              </div>
              <div className="pill-row">
                {coffee.equipment.map((eq) => (
                  <span key={eq} className="tag">
                    {eq}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              background: 'var(--paper-bg)',
              borderRadius: 'var(--radius-lg)',
              padding: 18,
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div
                style={{
                  textAlign: 'center',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--espresso-600)',
                  marginBottom: 4,
                }}
              >
                五维风味图谱
              </div>
              <FlavorRadar profile={coffee.flavorProfile} size={220} />
              <div className="pill-row" style={{ justifyContent: 'center', marginTop: 8 }}>
                {coffee.flavorNotes.map((n) => (
                  <span key={n} className="tag tag-brass">
                    {n}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
              <button
                id="modal-start-brew-btn"
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                onClick={() => onStartBrew(coffee, servings, tastePreset)}
              >
                按此参数进入冲煮工坊（{coffee.steps.length} 步）
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleCopyRecipe}
                >
                  {copiedRecipe ? '✓ 已复制配方' : '复制文字配方'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={handleCopyExhibitLink}
                >
                  {copiedLink ? '✓ 已复制直达链接' : '分享展品链接'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {similarExhibits.length > 0 && (
          <div className="similar-exhibits-shelf">
            <div className="similar-exhibits-head">
              <span className="eyebrow" style={{ margin: 0 }}>
                SIMILAR PALATE · 同好风味延展推荐
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--espresso-600)' }}>
                按五维风味距离从 {exhibits.length} 款馆藏精选
              </span>
            </div>
            <div className="similar-exhibits-grid">
              {similarExhibits.map(({ coffee: sim, similarity }) => (
                <button
                  key={sim.id}
                  type="button"
                  className="similar-exhibit-card"
                  onClick={() => onSelectExhibit(sim)}
                >
                  <CupEmblem
                    method={sim.method}
                    liquid={sim.palette.liquid}
                    crema={sim.palette.crema}
                    size={26}
                  />
                  <div style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                    <div className="similar-exhibit-name">{sim.name}</div>
                    <div className="similar-exhibit-sub">
                      {sim.exhibitNo} · {sim.roast} · {sim.flavorNotes.slice(0, 2).join(' / ')}
                    </div>
                  </div>
                  <span className="tag tag-brass mono" style={{ flexShrink: 0, fontSize: '0.7rem' }}>
                    {similarity}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
