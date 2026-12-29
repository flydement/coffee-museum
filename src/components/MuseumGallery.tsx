import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCatalog } from '../context/catalogContext'
import type {
  CoffeeExhibit,
  DrinkCategory,
  TasteCustomizePreset,
  TemperatureStyle,
} from '../types/coffee'
import { countNewArrivals, isNewArrival } from '../utils/catalogIndex'
import type { RecipeTunings } from '../utils/dialIn'
import {
  EQUIPMENT_FILTER_GROUPS,
  matchesMyGear,
  type EquipmentFilterId,
  type MyGear,
} from '../utils/equipment'
import { playGentleChime } from '../utils/platform'
import { matchesCatalogQuery } from '../utils/search'
import { CupEmblem } from './Icons'
import { MyGearBar } from './MyGearBar'
import { CompareExhibitsModal } from './gallery/CompareExhibitsModal'
import { ExhibitCard } from './gallery/ExhibitCard'
import { SpecimenModal } from './gallery/SpecimenModal'

interface MuseumGalleryProps {
  inspectedCoffee: CoffeeExhibit | null
  onInspect: (coffee: CoffeeExhibit | null) => void
  onStartBrew: (
    coffee: CoffeeExhibit,
    servings?: number,
    tastePreset?: TasteCustomizePreset
  ) => void
  unlockedIds: Set<string>
  wishlistIds: Set<string>
  onToggleWishlist: (coffeeId: string) => void
  initialCategory?: '全部' | DrinkCategory
  initialEquipment?: EquipmentFilterId
  initialTemperature?: 'all' | TemperatureStyle
  initialArrivalsOnly?: boolean
  gear: MyGear
  onChangeGear: (gear: MyGear) => void
  tunings: RecipeTunings
  onResetTuning: (coffeeId: string) => void
}

const CATEGORIES: ('全部' | DrinkCategory)[] = [
  '全部',
  '手冲黑咖',
  '意式奶咖',
  '冰爽特调',
  '复古器具',
]

type RoastFilter = 'all' | 'light' | 'medium' | 'dark'
type DifficultyFilter = 'all' | CoffeeExhibit['recipe']['difficulty']
type SortOption = 'default' | 'acidity' | 'sweetness' | 'body' | 'aroma'

const GALLERY_PAGE_SIZE = 24

function scrollPageToTop() {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}

export const MuseumGallery = memo(function MuseumGallery({
  inspectedCoffee,
  onInspect,
  onStartBrew,
  unlockedIds,
  wishlistIds,
  onToggleWishlist,
  initialCategory = '全部',
  initialEquipment = 'all',
  initialTemperature = 'all',
  initialArrivalsOnly = false,
  gear,
  onChangeGear,
  tunings,
  onResetTuning,
}: MuseumGalleryProps) {
  const { exhibits, indexed, byId, categoryCounts, equipmentCounts } = useCatalog()
  const [category, setCategory] = useState<'全部' | DrinkCategory>(initialCategory)
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentFilterId>(initialEquipment)
  const [roastFilter, setRoastFilter] = useState<RoastFilter>('all')
  const [tempFilter, setTempFilter] = useState<'all' | TemperatureStyle>(initialTemperature)
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('default')
  const [onlyWishlist, setOnlyWishlist] = useState(false)
  const [onlyArrivals, setOnlyArrivals] = useState(initialArrivalsOnly)
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(GALLERY_PAGE_SIZE)
  const [showBackToTop, setShowBackToTop] = useState(false)
  const deferredSearch = useDeferredValue(search)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  // Dual-coffee comparison state (up to 2 IDs)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [showCompareModal, setShowCompareModal] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 720)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase()
    const list: CoffeeExhibit[] = []
    for (const entry of indexed) {
      const c = entry.coffee
      if (category !== '全部' && c.category !== category) continue
      if (equipmentFilter !== 'all' && entry.equipGroup.id !== equipmentFilter) continue
      if (onlyWishlist && !wishlistIds.has(c.id)) continue
      if (onlyArrivals && !isNewArrival(c)) continue
      if (!matchesMyGear(c, gear)) continue
      if (tempFilter !== 'all' && c.temperature !== tempFilter) continue
      if (difficultyFilter !== 'all' && c.recipe.difficulty !== difficultyFilter) continue
      if (roastFilter === 'light' && c.roastValue > 2) continue
      if (roastFilter === 'medium' && c.roastValue !== 3) continue
      if (roastFilter === 'dark' && c.roastValue < 4) continue
      if (q && !matchesCatalogQuery(entry.haystack, q)) continue
      list.push(c)
    }

    if (sortBy === 'default') return list
    return list.sort((a, b) => b.flavorProfile[sortBy] - a.flavorProfile[sortBy])
  }, [
    category,
    deferredSearch,
    difficultyFilter,
    equipmentFilter,
    gear,
    indexed,
    onlyArrivals,
    onlyWishlist,
    roastFilter,
    sortBy,
    tempFilter,
    wishlistIds,
  ])

  const hasActiveFilter =
    category !== '全部' ||
    equipmentFilter !== 'all' ||
    roastFilter !== 'all' ||
    tempFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    onlyWishlist ||
    onlyArrivals ||
    gear.only ||
    search.trim().length > 0

  const resetAllFilters = () => {
    setCategory('全部')
    setEquipmentFilter('all')
    setRoastFilter('all')
    setTempFilter('all')
    setDifficultyFilter('all')
    setSortBy('default')
    setOnlyWishlist(false)
    setOnlyArrivals(false)
    if (gear.only) onChangeGear({ ...gear, only: false })
    setSearch('')
    setVisibleCount(GALLERY_PAGE_SIZE)
  }

  const visibleExhibits = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  )
  const equipLabelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const entry of indexed) map.set(entry.coffee.id, entry.equipGroup.label)
    return map
  }, [indexed])
  const remainingCount = Math.max(0, filtered.length - visibleExhibits.length)
  const nextBatchSize = Math.min(GALLERY_PAGE_SIZE, remainingCount)

  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }, [])

  const comparePair = useMemo(
    () =>
      compareIds
        .map((id) => byId.get(id))
        .filter((c): c is CoffeeExhibit => Boolean(c)),
    [byId, compareIds]
  )

  const pickRandomFiltered = useCallback(() => {
    if (filtered.length === 0) return
    const pick = filtered[Math.floor(Math.random() * filtered.length)]
    playGentleChime('tick')
    onInspect(pick)
  }, [filtered, onInspect])

  // Close open modals on Escape + gallery keyboard ergonomics (/ search, R random pick)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showCompareModal) setShowCompareModal(false)
        else if (inspectedCoffee) onInspect(null)
        return
      }
      if (inspectedCoffee || showCompareModal) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      if (e.key === '/') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        pickRandomFiltered()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [inspectedCoffee, onInspect, pickRandomFiltered, showCompareModal])

  const handleStartBrewStandard = useCallback(
    (coffee: CoffeeExhibit) => onStartBrew(coffee, 1, 'standard'),
    [onStartBrew]
  )

  return (
    <div className="view-enter">
      <div className="results-header" style={{ marginBottom: 22 }}>
        <div>
          <p className="eyebrow">PERMANENT COLLECTION · 永久馆藏名录</p>
          <h1 className="section-heading">世界咖啡风味展厅</h1>
          <p className="section-lead">
            收录 {exhibits.length} 款经典与创意馆藏，支持按器具类型、烘焙度与想喝清单检索，或任选两款开启「双豆风味雷达对比」。
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {filtered.length > 0 && (
            <button
              id="gallery-random-pick-btn"
              type="button"
              className="filter-pill"
              onClick={pickRandomFiltered}
              title={
                hasActiveFilter
                  ? `从当前匹配的 ${filtered.length} 款馆藏中随机推荐 1 款`
                  : `从全馆 ${exhibits.length} 款中随机抽选 1 款探索`
              }
            >
              ✦ {hasActiveFilter ? `当前 ${filtered.length} 款随机抽 1 杯` : '随机邂逅 1 款'}
            </button>
          )}
          <button
            id="gallery-arrivals-btn"
            type="button"
            className={`filter-pill ${onlyArrivals ? 'active' : ''}`}
            aria-pressed={onlyArrivals}
            onClick={() => {
              setOnlyArrivals((on) => !on)
              setVisibleCount(GALLERY_PAGE_SIZE)
            }}
          >
            新入馆 ({countNewArrivals(exhibits.length)})
          </button>
          {wishlistIds.size > 0 && (
            <button
              type="button"
              className={`filter-pill ${onlyWishlist ? 'active' : ''}`}
              onClick={() => {
                setOnlyWishlist((w) => !w)
                setVisibleCount(GALLERY_PAGE_SIZE)
              }}
            >
              ♥ 想喝清单 ({wishlistIds.size})
            </button>
          )}
          <span className="tag tag-sage mono">
            已点亮 {unlockedIds.size} / {exhibits.length} 款藏品
          </span>
        </div>
      </div>

      <div className="gallery-toolbar">
        {/* Tier 1: Primary Categories + Sort & Search */}
        <div className="gallery-toolbar-top">
          <div className="pill-row">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => {
                  setCategory(cat)
                  setVisibleCount(GALLERY_PAGE_SIZE)
                  playGentleChime('tick')
                }}
              >
                {cat} ({categoryCounts[cat]})
              </button>
            ))}
          </div>

          <div className="gallery-search-controls">
            <select
              id="gallery-sort-select"
              aria-label="展品排序方式"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption)
                setVisibleCount(GALLERY_PAGE_SIZE)
              }}
              className="gallery-sort-select"
            >
              <option value="default">按馆藏编号排序</option>
              <option value="aroma">花果香气由高到低</option>
              <option value="sweetness">甘甜度由高到低</option>
              <option value="acidity">明亮果酸由高到低</option>
              <option value="body">醇厚度由高到低</option>
            </select>

            <input
              ref={searchInputRef}
              id="gallery-search-input"
              type="search"
              className="search-input"
              placeholder="搜豆名、产区或器具（免滤纸 / 雪莉桶 / 越南壶）"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setVisibleCount(GALLERY_PAGE_SIZE)
              }}
            />
          </div>
        </div>

        {/* Tier 2: Curated Equipment Type Filter Shelf */}
        <div className="equipment-filter-shelf" role="group" aria-label="按萃取器具类型检索">
          <div className="equipment-shelf-header">
            <span className="equipment-shelf-label">
              按萃取器具检索{' '}
              <span className="mono" style={{ opacity: 0.6 }}>
                · EQUIPMENT
              </span>
            </span>
            {equipmentFilter !== 'all' && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                onClick={() => {
                  setEquipmentFilter('all')
                  setVisibleCount(GALLERY_PAGE_SIZE)
                }}
              >
                显示全部器具
              </button>
            )}
          </div>

          <div className="equipment-chip-rail">
            <button
              type="button"
              className={`equipment-chip ${equipmentFilter === 'all' ? 'active' : ''}`}
              onClick={() => {
                setEquipmentFilter('all')
                setVisibleCount(GALLERY_PAGE_SIZE)
                playGentleChime('tick')
              }}
            >
              <span className="equipment-chip-all-dot" aria-hidden="true">
                ✦
              </span>
              <span className="equipment-chip-name">全部器具</span>
              <span className="equipment-chip-count mono">{equipmentCounts.all}</span>
            </button>

            {EQUIPMENT_FILTER_GROUPS.map((eq) => {
              const active = equipmentFilter === eq.id
              return (
                <button
                  key={eq.id}
                  type="button"
                  title={eq.subtitle}
                  className={`equipment-chip ${active ? 'active' : ''}`}
                  onClick={() => {
                    setEquipmentFilter(active ? 'all' : eq.id)
                    setVisibleCount(GALLERY_PAGE_SIZE)
                    playGentleChime('tick')
                  }}
                >
                  <span className="equipment-chip-icon">
                    <CupEmblem
                      method={eq.iconMethod}
                      liquid="#6C3B1E"
                      crema="#E6BE86"
                      size={20}
                    />
                  </span>
                  <span className="equipment-chip-name">{eq.label}</span>
                  <span className="equipment-chip-count mono">{equipmentCounts[eq.id]}</span>
                </button>
              )
            })}
          </div>
        </div>

        <MyGearBar gear={gear} onChange={onChangeGear} equipmentCounts={equipmentCounts} />

        {/* Tier 3: Compact Roast, Temperature & Difficulty Sub-Filters */}
        <div className="gallery-subfilter-row">
          <div className="gallery-subfilter-group">
            <span className="subfilter-tag">烘焙</span>
            {[
              { id: 'all' as const, label: '全部' },
              { id: 'light' as const, label: '浅烘花果' },
              { id: 'medium' as const, label: '中烘平衡' },
              { id: 'dark' as const, label: '深烘黑巧' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                className={`mood-pill ${roastFilter === r.id ? 'active' : ''}`}
                style={{ padding: '3px 10px', fontSize: '0.76rem' }}
                onClick={() => {
                  setRoastFilter(r.id)
                  setVisibleCount(GALLERY_PAGE_SIZE)
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="filter-row-divider" style={{ opacity: 0.25, alignSelf: 'center' }}>
            |
          </span>

          <div className="gallery-subfilter-group">
            <span className="subfilter-tag">温度</span>
            {[
              { id: 'all' as const, label: '全部' },
              { id: '热饮' as const, label: '热饮' },
              { id: '冷饮' as const, label: '冷饮' },
              { id: '冷热分层' as const, label: '冷热分层' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`mood-pill ${tempFilter === t.id ? 'active' : ''}`}
                style={{ padding: '3px 10px', fontSize: '0.76rem' }}
                onClick={() => {
                  setTempFilter(t.id)
                  setVisibleCount(GALLERY_PAGE_SIZE)
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span className="filter-row-divider" style={{ opacity: 0.25, alignSelf: 'center' }}>
            |
          </span>

          <div className="gallery-subfilter-group">
            <span className="subfilter-tag">难度</span>
            {[
              { id: 'all' as const, label: '全部' },
              { id: '新手友好' as const, label: '新手友好' },
              { id: '进阶风味' as const, label: '进阶风味' },
              { id: '专业品鉴' as const, label: '专业品鉴' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                className={`mood-pill ${difficultyFilter === d.id ? 'active' : ''}`}
                style={{ padding: '3px 10px', fontSize: '0.76rem' }}
                onClick={() => {
                  setDifficultyFilter(d.id)
                  setVisibleCount(GALLERY_PAGE_SIZE)
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {hasActiveFilter && (
        <div className="gallery-filter-summary">
          <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--espresso-600)' }}>
            当前匹配展示 {filtered.length} / {exhibits.length} 款馆藏
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: '4px 10px', fontSize: '0.78rem' }}
            onClick={resetAllFilters}
          >
            × 清空全部筛选
          </button>
        </div>
      )}

      <div className="gallery-grid">
        {visibleExhibits.map((coffee) => (
          <ExhibitCard
            key={coffee.id}
            coffee={coffee}
            equipLabel={equipLabelById.get(coffee.id) ?? ''}
            isUnlocked={unlockedIds.has(coffee.id)}
            wished={wishlistIds.has(coffee.id)}
            inCompare={compareIds.includes(coffee.id)}
            onInspect={onInspect}
            onStartBrew={handleStartBrewStandard}
            onToggleWishlist={onToggleWishlist}
            onToggleCompare={toggleCompare}
          />
        ))}
      </div>

      {filtered.length > GALLERY_PAGE_SIZE && (
        <div className="gallery-pagination-bar" role="region" aria-label="馆藏分页加载">
          <div className="gallery-pagination-meta">
            <span className="mono">
              已呈现 {visibleExhibits.length} / {filtered.length} 款馆藏
              {remainingCount > 0 ? ` · 还有 ${remainingCount} 款待阅览` : ' · 已全部展开'}
            </span>
            <div className="gallery-pagination-track" aria-hidden="true">
              <div
                className="gallery-pagination-fill"
                style={{
                  width: `${Math.round((visibleExhibits.length / filtered.length) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="gallery-pagination-actions">
            {remainingCount > 0 ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setVisibleCount((prev) => Math.min(filtered.length, prev + GALLERY_PAGE_SIZE))
                    playGentleChime('tick')
                  }}
                >
                  加载更多馆藏（+{nextBatchSize} 款）
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setVisibleCount(filtered.length)
                    playGentleChime('tick')
                  }}
                >
                  一次展开全部 {filtered.length} 款
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setVisibleCount(GALLERY_PAGE_SIZE)
                  scrollPageToTop()
                }}
              >
                ↑ 收起至前 {GALLERY_PAGE_SIZE} 款并回到顶部
              </button>
            )}
          </div>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="archive-empty" style={{ marginTop: 24 }}>
          <h3 className="exhibit-title">未找到匹配的咖啡馆藏</h3>
          <p className="section-lead" style={{ margin: '8px auto 18px' }}>
            试试切换分类、萃取器具、烘焙度或清空搜索关键词。
          </p>
          <button type="button" className="btn btn-outline" onClick={resetAllFilters}>
            重置全部筛选
          </button>
        </div>
      )}

      {/* Floating Comparison Bar */}
      {comparePair.length > 0 &&
        createPortal(
          <div className="compare-bar" role="region" aria-label="馆藏对比栏">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                className="mono"
                style={{ fontSize: '0.76rem', color: 'var(--brass-700)', fontWeight: 600 }}
              >
                风味对比台 ({comparePair.length}/2)
              </span>
              {comparePair.map((c) => (
                <span key={c.id} className="tag tag-brass">
                  {c.name.split('·')[0].trim()}
                </span>
              ))}
              {comparePair.length === 1 && (
                <span style={{ fontSize: '0.8rem', color: 'var(--espresso-600)' }}>
                  再选 1 款即可叠加五维风味图对比
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCompareIds([])}
              >
                清空
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={comparePair.length < 2}
                style={{ opacity: comparePair.length < 2 ? 0.5 : 1 }}
                onClick={() => setShowCompareModal(true)}
              >
                开启双豆对比 →
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Floating Back-to-Top Button */}
      {showBackToTop &&
        !inspectedCoffee &&
        !showCompareModal &&
        createPortal(
          <button
            id="gallery-back-to-top"
            type="button"
            className={`back-to-top-fab ${comparePair.length > 0 ? 'above-compare' : ''}`}
            aria-label="返回展厅顶部"
            onClick={scrollPageToTop}
          >
            ↑ 顶部
          </button>,
          document.body
        )}

      {/* Specimen Detail & Interactive Brew Calculator Modal */}
      {inspectedCoffee &&
        createPortal(
          <SpecimenModal
            key={inspectedCoffee.id}
            coffee={inspectedCoffee}
            browsePool={
              filtered.some((c) => c.id === inspectedCoffee.id) ? filtered : exhibits
            }
            wished={wishlistIds.has(inspectedCoffee.id)}
            tuning={tunings[inspectedCoffee.id]}
            onResetTuning={() => onResetTuning(inspectedCoffee.id)}
            inCompare={compareIds.includes(inspectedCoffee.id)}
            onToggleWishlist={() => onToggleWishlist(inspectedCoffee.id)}
            onToggleCompare={() => toggleCompare(inspectedCoffee.id)}
            onSelectExhibit={(next) => {
              playGentleChime('tick')
              onInspect(next)
            }}
            onClose={() => onInspect(null)}
            onStartBrew={(c, s, preset) => {
              onInspect(null)
              onStartBrew(c, s, preset)
            }}
          />,
          document.body
        )}

      {/* Dual Exhibit Comparison Modal */}
      {showCompareModal &&
        comparePair.length === 2 &&
        createPortal(
          <CompareExhibitsModal
            first={comparePair[0]}
            second={comparePair[1]}
            onClose={() => setShowCompareModal(false)}
            onStartBrew={(c) => {
              setShowCompareModal(false)
              onStartBrew(c, 1, 'standard')
            }}
          />,
          document.body
        )}
    </div>
  )
})
