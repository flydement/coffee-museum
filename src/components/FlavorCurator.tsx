import { type CSSProperties, memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CORE_COFFEE_EXHIBITS,
  CURATOR_SCENARIOS,
  MOOD_FLAVOR_OPTIONS,
  TOTAL_CATALOG_COUNT,
} from '../data/coffeesCore'
import { getDailyFeaturedIndex } from '../data/catalogLoader'
import { useCatalog } from '../context/catalogContext'
import type {
  CoffeeExhibit,
  DrinkCategory,
  EquipmentFilterId,
  FlavorPreference,
  TemperatureStyle,
} from '../types/coffee'
import { countNewArrivals } from '../utils/catalogIndex'
import {
  EQUIPMENT_FILTER_GROUPS,
  matchesEquipmentFilter,
  matchesMyGear,
  type MyGear,
} from '../utils/equipment'
import { playGentleChime, scoreExhibitMatch } from '../utils/platform'
import { useDialogFocus } from '../utils/useDialogFocus'
import { ExhibitionCarousel } from './ExhibitionCarousel'
import { ScenarioIcon } from './ScenarioIcon'
import { BookmarkHeartIcon, CupEmblem, KettleIcon, GalleryIcon } from './Icons'
import { MyGearBar } from './MyGearBar'

interface FlavorCuratorProps {
  exhibits?: CoffeeExhibit[]
  preference: FlavorPreference
  onChangePreference: (next: FlavorPreference) => void
  onSelectInspect: (coffee: CoffeeExhibit) => void
  onStartBrew: (coffee: CoffeeExhibit) => void
  onOpenGallery: () => void
  onOpenArrivals: () => void
  gear: MyGear
  onChangeGear: (gear: MyGear) => void
  onOpenGalleryFiltered?: (filter: {
    category: '全部' | DrinkCategory
    equipment: EquipmentFilterId
    temperature: 'all' | TemperatureStyle
  }) => void
  archiveCount: number
  wishlistIds: Set<string>
  onToggleWishlist: (coffeeId: string) => void
}

const STYLE_OPTIONS: { value: 'all' | DrinkCategory; label: string }[] = [
  { value: 'all', label: '全部风味' },
  { value: '手冲黑咖', label: '手冲黑咖' },
  { value: '意式奶咖', label: '意式奶咖' },
  { value: '冰爽特调', label: '冰爽特调' },
  { value: '复古器具', label: '复古器具' },
]

const TEMP_OPTIONS: { value: 'all' | TemperatureStyle; label: string }[] = [
  { value: 'all', label: '冷热皆可' },
  { value: '热饮', label: '热饮暖香' },
  { value: '冷饮', label: '冰爽冷饮' },
  { value: '冷热分层', label: '冷热分层' },
]

const BLINDBOX_SCOPES: ('全部' | DrinkCategory)[] = [
  '全部',
  '手冲黑咖',
  '意式奶咖',
  '冰爽特调',
  '复古器具',
]

const TOTAL_BREW_METHODS = EQUIPMENT_FILTER_GROUPS.flatMap((group) => group.methods).length

export const FlavorCurator = memo(function FlavorCurator({
  exhibits = CORE_COFFEE_EXHIBITS,
  preference,
  onChangePreference,
  onSelectInspect,
  onStartBrew,
  onOpenGallery,
  onOpenArrivals,
  gear,
  onChangeGear,
  onOpenGalleryFiltered,
  archiveCount,
  wishlistIds,
  onToggleWishlist,
}: FlavorCuratorProps) {
  const resultRef = useRef<HTMLDivElement>(null)
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null)
  const [showMoreMatches, setShowMoreMatches] = useState(false)
  const [blindBoxOpen, setBlindBoxOpen] = useState(false)
  const [blindBoxScope, setBlindBoxScope] = useState<'全部' | DrinkCategory>('全部')
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawnCoffee, setDrawnCoffee] = useState<CoffeeExhibit>(exhibits[0] ?? CORE_COFFEE_EXHIBITS[0])
  const { extras: exhibitExtras, equipmentCounts } = useCatalog()
  const drawTimerRef = useRef<number | null>(null)
  const catalogCount = Math.max(TOTAL_CATALOG_COUNT, exhibits.length)

  const dailyCoffee = useMemo(
    () => CORE_COFFEE_EXHIBITS[getDailyFeaturedIndex(CORE_COFFEE_EXHIBITS.length)],
    []
  )

  const blindBoxRef = useDialogFocus({
    open: blindBoxOpen,
    onEscape: () => setBlindBoxOpen(false),
  })

  useEffect(() => {
    if (!blindBoxOpen) return
    return () => {
      if (drawTimerRef.current !== null) window.clearTimeout(drawTimerRef.current)
    }
  }, [blindBoxOpen])

  const activeEquipment: EquipmentFilterId = preference.equipment ?? 'all'
  const deferredPreference = useDeferredValue(preference)
  const exhibitsById = useMemo(
    () => new Map<string, CoffeeExhibit>(exhibits.map((c) => [c.id, c])),
    [exhibits]
  )

  const rankedExhibits = useMemo(() => {
    const deferredEquip: EquipmentFilterId = deferredPreference.equipment ?? 'all'
    return exhibits
      .filter((c) => matchesEquipmentFilter(c, deferredEquip) && matchesMyGear(c, gear))
      .map((coffee) => ({
        coffee,
        match: scoreExhibitMatch(coffee, deferredPreference),
      }))
      .sort((a, b) => b.match - a.match)
  }, [deferredPreference, exhibits, gear])

  const updatePrefManual = (next: FlavorPreference) => {
    setActiveScenarioId(null)
    onChangePreference(next)
  }

  const toggleMood = (moodId: string) => {
    const exists = preference.selectedMoods.includes(moodId)
    const nextMoods = exists
      ? preference.selectedMoods.filter((m) => m !== moodId)
      : [...preference.selectedMoods, moodId]
    updatePrefManual({ ...preference, selectedMoods: nextMoods })
  }

  const handleReset = () => {
    setActiveScenarioId(null)
    onChangePreference({
      style: 'all',
      temperature: 'all',
      equipment: 'all',
      acidity: 55,
      sweetness: 80,
      body: 65,
      bitterness: 40,
      selectedMoods: [],
    })
  }

  const handleApplyScenario = (scenarioId: string, pref: FlavorPreference) => {
    setActiveScenarioId(scenarioId)
    resultRef.current?.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    onChangePreference({ ...pref, equipment: preference.equipment ?? 'all' })
    playGentleChime('tick')
  }

  const startBlindBoxDraw = (scopeOverride?: '全部' | DrinkCategory) => {
    const scope = scopeOverride ?? blindBoxScope
    if (scopeOverride) setBlindBoxScope(scopeOverride)
    if (drawTimerRef.current) window.clearTimeout(drawTimerRef.current)
    setBlindBoxOpen(true)
    setIsDrawing(true)

    const inScope = scope === '全部' ? exhibits : exhibits.filter((c) => c.category === scope)
    const pool = inScope.filter((c) => matchesMyGear(c, gear))
    const effectivePool = pool.length > 0 ? pool : inScope.length > 0 ? inScope : exhibits
    const target = effectivePool[Math.floor(Math.random() * effectivePool.length)]
    const totalTicks = 9
    let step = 0

    const spin = () => {
      step += 1
      if (step >= totalTicks) {
        setDrawnCoffee(target)
        setIsDrawing(false)
        playGentleChime('step')
        return
      }
      const preview = effectivePool[Math.floor(Math.random() * effectivePool.length)]
      setDrawnCoffee(preview)
      playGentleChime('tick')
      drawTimerRef.current = window.setTimeout(spin, 65 + step * 18)
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setDrawnCoffee(target)
      setIsDrawing(false)
      playGentleChime('step')
    } else {
      spin()
    }
  }

  const topMatch = rankedExhibits[0]
  const drawnExtra = exhibitExtras?.[drawnCoffee.id]

  return (
    <div className="view-enter">
      {/* Editorial Museum Hero */}
      <section className="hero-exhibition" aria-label="咖啡博物馆导览">
        <div className="hero-copy">
          <p className="eyebrow">Atelier Café Museum</p>
          <h1 className="hero-title">今天，喝点什么？</h1>
          <p className="hero-desc">
            从 {catalogCount} 款馆藏中选一杯合心意的咖啡，<br />
            跟着计时提示，一步步冲出自己的风味。
          </p>
          <div className="hero-actions">
            <button id="hero-gallery-btn" type="button" className="btn btn-primary" onClick={onOpenGallery}>
              <GalleryIcon /> 浏览馆藏
            </button>
            <button id="hero-surprise-btn" type="button" className="btn btn-outline" onClick={() => startBlindBoxDraw()}>
              <span aria-hidden="true">✦</span> 随机抽一杯
            </button>
          </div>
          <button className="daily-featured-strip" type="button" onClick={() => onSelectInspect(dailyCoffee)}>
            <span>今日精选</span>
            <span className="daily-featured-name">{dailyCoffee.name}</span>
            <span aria-hidden="true">→</span>
          </button>
          <button className="daily-featured-strip" type="button" onClick={onOpenArrivals}>
            <span>新入馆</span>
            <span className="daily-featured-name">
              {countNewArrivals(catalogCount)} 款：法兰绒、冰滴塔、陶壶咖啡
            </span>
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <ExhibitionCarousel />
      </section>

      {/* One-Tap Mood Scenarios */}
      <section aria-label="情境风味速选">
        <div className="scenario-heading">
          <h2>按心情选一杯</h2>
          <details className="beginner-starter-strip">
            <summary className="beginner-starter-label">新手第一杯</summary>
            <div className="beginner-starter-pills">
              {[
                { id: 'brazil-cerrado-mug-steep', label: '马克杯免滤纸直冲' },
                { id: 'rwanda-bourbon-clever', label: '聪明杯浸泡' },
                { id: 'yunnan-puer-wildflower-honey', label: '云南百花蜜手冲' },
                { id: 'costa-rica-french-press', label: '法压壶' },
                { id: 'saigon-ca-phe-sua-da', label: '西贡冰炼乳' },
              ].map((starter) => {
                const target = exhibitsById.get(starter.id)
                if (!target) return null
                return (
                  <button
                    key={starter.id}
                    type="button"
                    className="mood-pill"
                    onClick={() => {
                      playGentleChime('tick')
                      onStartBrew(target)
                    }}
                  >
                    {starter.label} →
                  </button>
                )
              })}
            </div>
          </details>
        </div>
        <div className="scenario-strip">
          {CURATOR_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={`scenario-card ${activeScenarioId === sc.id ? 'active' : ''}`}
              aria-pressed={activeScenarioId === sc.id}
              onClick={() => handleApplyScenario(sc.id, sc.preference)}
            >
              <ScenarioIcon id={sc.id} />
              <span>
                <span className="scenario-card-title">{sc.title}</span>
                <span className="scenario-card-sub">{sc.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
        {topMatch && (
          <div className="scenario-result" ref={resultRef}>
            <div role="status">
              <span className={`match-badge ${topMatch.match >= 85 ? 'high' : ''}`}>{topMatch.match}% 契合</span>
              <button type="button" onClick={() => onSelectInspect(topMatch.coffee)}>
                {topMatch.coffee.name} →
              </button>
            </div>
            <button
              id="hero-start-top-btn"
              type="button"
              className="btn btn-primary"
              onClick={() => onStartBrew(topMatch.coffee)}
            >
              <KettleIcon /> 开始冲煮
            </button>
          </div>
        )}
      </section>

      {/* Flavor Curator Interactive Workspace */}
      <section className="curator-layout" aria-label="风味调音台与匹配结果">
        <aside className="tuner-panel">
          <div className="tuner-header">
            <div>
              <p className="eyebrow" style={{ marginBottom: 4 }}>
                FLAVOR TUNER
              </p>
              <h2 className="tuner-title">调出你想喝的口味</h2>
            </div>
            <button
              id="tuner-reset-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleReset}
            >
              重置
            </button>
          </div>

          <div className="tuner-group">
            <div className="tuner-label">
              <span>饮品类型</span>
            </div>
            <div className="pill-row">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`filter-pill ${preference.style === opt.value ? 'active' : ''}`}
                  onClick={() => updatePrefManual({ ...preference, style: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="tuner-group">
            <div className="tuner-label">
              <span>器具（可选）</span>
              {activeEquipment !== 'all' && (
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--brass-700)' }}>
                  仅看匹配器具 ({rankedExhibits.length} 款)
                </span>
              )}
            </div>
            <div className="pill-row">
              <button
                type="button"
                className={`mood-pill ${activeEquipment === 'all' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                onClick={() => updatePrefManual({ ...preference, equipment: 'all' })}
              >
                全部器具
              </button>
              {EQUIPMENT_FILTER_GROUPS.map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  className={`mood-pill ${activeEquipment === eq.id ? 'active' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() =>
                    updatePrefManual({
                      ...preference,
                      equipment: activeEquipment === eq.id ? 'all' : eq.id,
                    })
                  }
                >
                  {eq.label}
                </button>
              ))}
            </div>
            <MyGearBar gear={gear} onChange={onChangeGear} equipmentCounts={equipmentCounts} />
          </div>

          <div className="tuner-group">
            <div className="tuner-label">
              <span>温度质感</span>
            </div>
            <div className="pill-row">
              {TEMP_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`filter-pill ${preference.temperature === opt.value ? 'active' : ''}`}
                  onClick={() =>
                    updatePrefManual({ ...preference, temperature: opt.value })
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="tuner-group">
            <div className="tuner-label">
              <span>风味维度微调</span>
              <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--espresso-400)' }}>
                0 – 100
              </span>
            </div>

            {[
              {
                key: 'acidity' as const,
                label: '明亮果酸',
                low: '柔和低酸',
                high: '清新果酸',
              },
              {
                key: 'sweetness' as const,
                label: '甘甜顺滑',
                low: '干爽利落',
                high: '饱满甜感',
              },
              {
                key: 'body' as const,
                label: '口感醇厚',
                low: '清澈茶感',
                high: '丝绒厚重',
              },
              {
                key: 'bitterness' as const,
                label: '烘焙苦韵',
                low: '几乎无苦',
                high: '深烘黑巧',
              },
            ].map((axis) => (
              <div key={axis.key} className="slider-item">
                <div className="slider-meta">
                  <span className="slider-name">{axis.label}</span>
                  <span className="slider-val">
                    {preference[axis.key]} ·{' '}
                    {preference[axis.key] < 38
                      ? axis.low
                      : preference[axis.key] > 65
                        ? axis.high
                        : '均衡适中'}
                  </span>
                </div>
                <input
                  id={`slider-${axis.key}`}
                  type="range"
                  min={0}
                  max={100}
                  value={preference[axis.key]}
                  className="museum-range"
                  style={{
                    background: `linear-gradient(to right, var(--brass-600) ${preference[axis.key]}%, var(--paper-warm) ${preference[axis.key]}%)`,
                  }}
                  onChange={(e) =>
                    updatePrefManual({
                      ...preference,
                      [axis.key]: Number(e.target.value),
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="tuner-group" style={{ marginBottom: 0 }}>
            <div className="tuner-label">
              <span>偏爱的香气联想（可多选）</span>
            </div>
            <div className="pill-row">
              {MOOD_FLAVOR_OPTIONS.map((mood) => {
                const active = preference.selectedMoods.includes(mood.id)
                return (
                  <button
                    key={mood.id}
                    type="button"
                    className={`mood-pill ${active ? 'active' : ''}`}
                    title={mood.desc}
                    onClick={() => toggleMood(mood.id)}
                  >
                    {mood.label}
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        <div>
          <div className="results-header">
            <div>
              <p className="eyebrow">CURATED MATCHES · 实时风味策展</p>
              <h2 className="section-heading" style={{ marginBottom: 4 }}>
                为你挑选的馆藏风味
              </h2>
              <p className="section-lead">
                全馆 {catalogCount} 款风味 · {TOTAL_BREW_METHODS} 种冲煮方式 · 已收藏 {archiveCount} 杯
              </p>
            </div>
            <span className="tag tag-brass mono">
              最高契合度 {topMatch?.match ?? 90}%
            </span>
          </div>

          {rankedExhibits.length === 0 && (
            <p className="section-lead">
              没有同时符合「{EQUIPMENT_FILTER_GROUPS.find((g) => g.id === activeEquipment)?.label}」和我的器具的咖啡，换个器具或关掉「只看我能做的」试试。
            </p>
          )}

          <div className="exhibit-grid">
            {rankedExhibits.slice(0, showMoreMatches ? 12 : 6).map(({ coffee, match }) => {
              const wished = wishlistIds.has(coffee.id)
              return (
                <article
                  key={coffee.id}
                  className="exhibit-card"
                  style={
                    {
                      '--card-accent': coffee.palette.accent,
                      '--card-liquid': coffee.palette.liquid,
                    } as CSSProperties
                  }
                >
                  <div className="exhibit-top-row">
                    <span className="exhibit-no">
                      {coffee.exhibitNo} · {coffee.category}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`match-badge ${match >= 85 ? 'high' : ''}`}>
                        {match}% 契合
                      </span>
                      <button
                        type="button"
                        className="wishlist-icon-btn"
                        aria-label={wished ? '移出想喝清单' : '加入想喝清单'}
                        title={wished ? '已加入想喝清单' : '加入想喝清单'}
                        onClick={() => onToggleWishlist(coffee.id)}
                      >
                        <BookmarkHeartIcon saved={wished} size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="exhibit-headline-wrap">
                    <div className="cup-medallion">
                      <CupEmblem
                        method={coffee.method}
                        liquid={coffee.palette.liquid}
                        crema={coffee.palette.crema}
                      />
                    </div>
                    <div>
                      <h3 className="exhibit-title">{coffee.name}</h3>
                      <p className="exhibit-en">{coffee.englishName}</p>
                    </div>
                  </div>

                  <p className="exhibit-subtitle">{coffee.subtitle}</p>

                  <div className="pill-row">
                    {coffee.flavorNotes.slice(0, 3).map((note) => (
                      <span key={note} className="tag">
                        {note}
                      </span>
                    ))}
                    <span className="tag tag-brass">{coffee.roast}</span>
                  </div>

                  <div className="flavor-mini-bars">
                    {[
                      { label: '酸度', val: coffee.flavorProfile.acidity },
                      { label: '甜感', val: coffee.flavorProfile.sweetness },
                      { label: '醇厚', val: coffee.flavorProfile.body },
                    ].map((item) => (
                      <div key={item.label} className="mini-bar-item">
                        <div className="mini-bar-label">
                          <span>{item.label}</span>
                          <span className="mono">{item.val}</span>
                        </div>
                        <div className="mini-bar-track">
                          <div
                            className="mini-bar-fill"
                            style={{ width: `${item.val}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="exhibit-spec-strip">
                    <span>器具：{coffee.methodLabel}</span>
                    <span>水温：{coffee.recipe.waterTempC}°C</span>
                    <span>耗时：{coffee.recipe.totalTimeLabel}</span>
                  </div>

                  <div className="exhibit-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onSelectInspect(coffee)}
                    >
                      馆藏参数
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onStartBrew(coffee)}
                    >
                      开始制作
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
            {rankedExhibits.length > 6 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowMoreMatches((prev) => !prev)}
              >
                {showMoreMatches
                  ? '收起至前 6 款高匹配 ↑'
                  : `展开更多高契合馆藏（前 ${Math.min(12, rankedExhibits.length)} 款）↓`}
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (onOpenGalleryFiltered) {
                  onOpenGalleryFiltered({
                    category: preference.style === 'all' ? '全部' : preference.style,
                    equipment: preference.equipment ?? 'all',
                    temperature: preference.temperature,
                  })
                } else {
                  onOpenGallery()
                }
              }}
            >
              前往展厅按条件精筛全部 {catalogCount} 款 →
            </button>
          </div>
        </div>
      </section>

      {/* Playful Blind-Box Fortune Drawer Modal */}
      {blindBoxOpen &&
        createPortal(
          <div
            className="modal-backdrop"
            ref={blindBoxRef}
            role="dialog"
            aria-modal="true"
            aria-label="今日风味盲盒抽签"
            onClick={(e) => {
              if (e.target === e.currentTarget) setBlindBoxOpen(false)
            }}
          >
            <div className="specimen-modal blindbox-modal">
              <button
                type="button"
                className="modal-close"
                aria-label="关闭抽签"
                onClick={() => setBlindBoxOpen(false)}
              >
                ×
              </button>

              <p className="eyebrow">CURATOR BLIND BOX · 今日风味灵感签</p>
              <h2 className="section-heading" style={{ fontSize: '1.45rem', marginBottom: 10 }}>
                {isDrawing ? '正在为你摇动馆藏豆签…' : '为你抽中今日灵感馆藏'}
              </h2>

              <div
                className="pill-row"
                style={{ justifyContent: 'center', marginBottom: 14 }}
                role="group"
                aria-label="按展区范围抽签"
              >
                {BLINDBOX_SCOPES.map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    className={`mood-pill ${blindBoxScope === sc ? 'active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    disabled={isDrawing}
                    onClick={() => startBlindBoxDraw(sc)}
                  >
                    {sc === '全部' ? (gear.only ? '我能做的' : `全部 ${exhibits.length} 款`) : sc}
                  </button>
                ))}
              </div>

              <div className={`blindbox-card ${isDrawing ? 'shuffling' : 'revealed'}`}>
                <div className="blindbox-medallion">
                  <CupEmblem
                    method={drawnCoffee.method}
                    liquid={drawnCoffee.palette.liquid}
                    crema={drawnCoffee.palette.crema}
                  />
                </div>
                <span className="tag tag-brass mono" style={{ marginBottom: 8 }}>
                  {drawnCoffee.exhibitNo} · {drawnCoffee.category} · {drawnCoffee.roast}
                </span>
                <h3 className="exhibit-title" style={{ fontSize: '1.35rem' }}>
                  {drawnCoffee.name}
                </h3>
                <p className="exhibit-en" style={{ marginBottom: 12 }}>
                  {drawnCoffee.englishName}
                </p>

                {!isDrawing && drawnExtra && (
                  <blockquote className="blindbox-fortune">
                    “{drawnExtra.fortune}”
                  </blockquote>
                )}

                <div className="pill-row" style={{ justifyContent: 'center', marginBottom: 12 }}>
                  {drawnCoffee.flavorNotes.map((note) => (
                    <span key={note} className="tag">
                      {note}
                    </span>
                  ))}
                </div>

                {!isDrawing && drawnExtra && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--espresso-600)' }}>
                    推荐搭档：{drawnExtra.pairing}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={isDrawing}
                  onClick={() => startBlindBoxDraw()}
                >
                  ↻ 再抽一签
                </button>
                <button
                  type="button"
                  className={`btn btn-outline ${wishlistIds.has(drawnCoffee.id) ? 'btn-brass' : ''}`}
                  disabled={isDrawing}
                  onClick={() => {
                    onToggleWishlist(drawnCoffee.id)
                    playGentleChime('tick')
                  }}
                >
                  {wishlistIds.has(drawnCoffee.id) ? '♥ 已加入想喝' : '♡ 收入想喝'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={isDrawing}
                  onClick={() => {
                    setBlindBoxOpen(false)
                    onSelectInspect(drawnCoffee)
                  }}
                >
                  查看完整配方
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isDrawing}
                  onClick={() => {
                    setBlindBoxOpen(false)
                    onStartBrew(drawnCoffee)
                  }}
                >
                  立即冲煮这杯 →
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
})
