import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCatalog } from '../context/catalogContext'
import type { AppView, AtlasSection, CoffeeExhibit } from '../types/coffee'
import { acquireModalScrollLock, playGentleChime } from '../utils/platform'
import { searchMuseumCatalog, type MuseumShortcutItem } from '../utils/search'
import { CupEmblem, SearchIcon } from './Icons'

interface QuickFinderProps {
  open: boolean
  onClose: () => void
  onNavigateView: (view: AppView, atlasSection?: AtlasSection) => void
  onInspectCoffee: (coffee: CoffeeExhibit) => void
  onStartBrew: (coffee: CoffeeExhibit) => void
}

type FlatRow =
  | { kind: 'exhibit'; coffee: CoffeeExhibit }
  | { kind: 'shortcut'; item: MuseumShortcutItem }

const QUICK_DISCOVERY_TAGS = [
  '免滤纸',
  '新手友好',
  '雪莉桶',
  '云南百花蜜',
  '越南壶',
  '法式压滤壶',
  '阿里山',
  '氮气冷萃',
  '低因',
  '咖啡冻',
]

const RECENT_SEARCH_STORAGE_KEY = 'atelier_coffee_museum_recent_search_v1'

function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCH_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 6)
      : []
  } catch {
    return []
  }
}

export const QuickFinder = memo(function QuickFinder({
  open,
  onClose,
  onNavigateView,
  onInspectCoffee,
  onStartBrew,
}: QuickFinderProps) {
  const { exhibits } = useCatalog()
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const [activeIndex, setActiveIndex] = useState(0)
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches())
  const inputRef = useRef<HTMLInputElement | null>(null)
  const modalRef = useRef<HTMLDivElement | null>(null)
  const listBodyRef = useRef<HTMLDivElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const recordRecentQuery = (rawQuery: string) => {
    const clean = rawQuery.trim()
    if (!clean) return
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((q) => q !== clean)].slice(0, 6)
      try {
        window.localStorage.setItem(RECENT_SEARCH_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  const clearRecentSearches = () => {
    setRecentSearches([])
    try {
      window.localStorage.removeItem(RECENT_SEARCH_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }

  const results = useMemo(
    () => searchMuseumCatalog(deferredQuery, exhibits, 12),
    [deferredQuery, exhibits]
  )

  const flatRows = useMemo<FlatRow[]>(() => {
    const exhibitRows: FlatRow[] = results.exhibits.map((coffee) => ({
      kind: 'exhibit',
      coffee,
    }))
    const shortcutRows: FlatRow[] = results.shortcuts.map((item) => ({
      kind: 'shortcut',
      item,
    }))
    return [...exhibitRows, ...shortcutRows]
  }, [results.exhibits, results.shortcuts])

  const safeActiveIndex =
    flatRows.length === 0 ? -1 : Math.min(activeIndex, flatRows.length - 1)

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement | null
    const releaseScrollLock = acquireModalScrollLock()
    const timer = window.setTimeout(() => {
      inputRef.current?.focus()
    }, 20)
    return () => {
      releaseScrollLock()
      window.clearTimeout(timer)
      previousFocusRef.current?.focus?.()
      previousFocusRef.current = null
    }
  }, [open])

  useEffect(() => {
    if (!open || safeActiveIndex < 0) return
    const activeEl = listBodyRef.current?.querySelector<HTMLElement>('.quick-finder-row.active')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }, [open, safeActiveIndex])

  const handleClose = () => {
    setQuery('')
    setActiveIndex(0)
    onClose()
  }

  const executeRow = (row: FlatRow) => {
    playGentleChime('tick')
    recordRecentQuery(query)
    handleClose()
    if (row.kind === 'exhibit') {
      onInspectCoffee(row.coffee)
    } else {
      onNavigateView(row.item.view, row.item.atlasSection)
    }
  }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopImmediatePropagation()
        setQuery('')
        setActiveIndex(0)
        onClose()
        return
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        )
        if (focusables.length > 0) {
          const first = focusables[0]
          const last = focusables[focusables.length - 1]
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault()
            last.focus()
            return
          }
          if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault()
            first.focus()
            return
          }
        }
      }
      if (flatRows.length === 0) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActiveIndex((prev) => (prev + 1) % flatRows.length)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActiveIndex((prev) => (prev - 1 + flatRows.length) % flatRows.length)
      } else if (e.key === 'Enter' && safeActiveIndex >= 0) {
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName
        if (activeTag === 'BUTTON') return
        e.preventDefault()
        const target = flatRows[safeActiveIndex]
        if (target) {
          playGentleChime('tick')
          recordRecentQuery(query)
          setQuery('')
          setActiveIndex(0)
          onClose()
          if (target.kind === 'exhibit') {
            onInspectCoffee(target.coffee)
          } else {
            onNavigateView(target.item.view, target.item.atlasSection)
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [flatRows, onClose, onInspectCoffee, onNavigateView, open, query, safeActiveIndex])

  if (!open) return null

  return createPortal(
    <div
      className="modal-backdrop quick-finder-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="全馆速查检索台"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div ref={modalRef} className="quick-finder-modal">
        <div className="quick-finder-input-row">
          <SearchIcon size={18} />
          <input
            ref={inputRef}
            id="quick-finder-input"
            type="search"
            role="combobox"
            aria-expanded={flatRows.length > 0}
            aria-controls="quick-finder-listbox"
            aria-activedescendant={safeActiveIndex >= 0 ? `quick-finder-opt-${safeActiveIndex}` : undefined}
            aria-autocomplete="list"
            className="quick-finder-input"
            placeholder={`搜索 ${exhibits.length} 款咖啡展品、器具或产区（如 免滤纸 / 新手友好 / 云南百花蜜 / 越南壶）…`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIndex(0)
            }}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ padding: '4px 9px', fontSize: '0.75rem' }}
            onClick={handleClose}
          >
            ESC
          </button>
        </div>

        {!query.trim() && recentSearches.length > 0 && (
          <div className="quick-finder-tags" aria-label="最近搜索记录">
            <span className="quick-finder-tags-label">最近搜索：</span>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                className="mood-pill"
                style={{ padding: '3px 9px', fontSize: '0.73rem' }}
                onClick={() => {
                  playGentleChime('tick')
                  setQuery(term)
                  setActiveIndex(0)
                  inputRef.current?.focus()
                }}
              >
                ↺ {term}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 7px', fontSize: '0.7rem', marginLeft: 'auto' }}
              onClick={clearRecentSearches}
            >
              清除历史
            </button>
          </div>
        )}

        {!query.trim() && (
          <div className="quick-finder-tags" aria-label="热门检索词条">
            <span className="quick-finder-tags-label">热门直搜：</span>
            {QUICK_DISCOVERY_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="mood-pill"
                style={{ padding: '3px 9px', fontSize: '0.73rem' }}
                onClick={() => {
                  playGentleChime('tick')
                  setQuery(tag)
                  setActiveIndex(0)
                  inputRef.current?.focus()
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        <div ref={listBodyRef} id="quick-finder-listbox" role="listbox" className="quick-finder-body">
          {flatRows.length === 0 ? (
            <div className="quick-finder-empty">
              未找到与「{query}」匹配的展品或功能，试试搜「雪莉桶」「云南百花蜜」「越南壶」或「风味轮」。
            </div>
          ) : (
            <>
              {results.exhibits.length > 0 && (
                <div className="quick-finder-section">
                  <div className="quick-finder-section-title">
                    {query.trim()
                      ? results.totalExhibits > results.exhibits.length
                        ? `匹配馆藏展品（前 ${results.exhibits.length} / 共 ${results.totalExhibits} 款）`
                        : `匹配馆藏展品（${results.totalExhibits} 款）`
                      : `精选馆藏直达（全馆共 ${exhibits.length} 款）`}
                  </div>
                  {results.exhibits.map((coffee, idx) => {
                    const isSelected = safeActiveIndex === idx
                    return (
                      <div
                        key={coffee.id}
                        id={`quick-finder-opt-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        className={`quick-finder-row ${isSelected ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeRow({ kind: 'exhibit', coffee })}
                      >
                        <div className="quick-finder-row-main">
                          <CupEmblem
                            method={coffee.method}
                            liquid={coffee.palette.liquid}
                            crema={coffee.palette.crema}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="quick-finder-row-title">
                              <span className="mono quick-finder-no">{coffee.exhibitNo}</span>
                              <span>{coffee.name}</span>
                            </div>
                            <div className="quick-finder-row-sub">
                              {coffee.methodLabel} · {coffee.roast} · {coffee.flavorNotes.slice(0, 3).join(' / ')}
                            </div>
                          </div>
                        </div>
                        <div
                          className="quick-finder-row-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                            onClick={() => {
                              playGentleChime('tick')
                              recordRecentQuery(query)
                              handleClose()
                              onInspectCoffee(coffee)
                            }}
                          >
                            档案
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                            onClick={() => {
                              playGentleChime('tick')
                              recordRecentQuery(query)
                              handleClose()
                              onStartBrew(coffee)
                            }}
                          >
                            冲煮
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {results.shortcuts.length > 0 && (
                <div className="quick-finder-section">
                  <div className="quick-finder-section-title">展厅与工具直达</div>
                  {results.shortcuts.map((item, offset) => {
                    const rowIdx = results.exhibits.length + offset
                    const isSelected = safeActiveIndex === rowIdx
                    return (
                      <div
                        key={item.id}
                        id={`quick-finder-opt-${rowIdx}`}
                        role="option"
                        aria-selected={isSelected}
                        className={`quick-finder-row ${isSelected ? 'active' : ''}`}
                        onMouseEnter={() => setActiveIndex(rowIdx)}
                        onClick={() => executeRow({ kind: 'shortcut', item })}
                      >
                        <div className="quick-finder-row-main">
                          <span className="tag tag-brass mono" style={{ flexShrink: 0 }}>
                            {item.kind === 'atlas' ? '博物' : '展厅'}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div className="quick-finder-row-title">{item.title}</div>
                            <div className="quick-finder-row-sub">{item.subtitle}</div>
                          </div>
                        </div>
                        <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--espresso-400)' }}>
                          ↵ 进入
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div className="quick-finder-footer mono">
          <span>↑↓ 选择</span>
          <span>↵ 打开展品档案或进入展厅</span>
          <span>⌘K / Ctrl+K 随时唤出</span>
        </div>
      </div>
    </div>,
    document.body
  )
})
