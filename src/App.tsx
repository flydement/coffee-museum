import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LiveBrewStatus } from './components/BrewStudio'
import { ErrorBoundary } from './components/ErrorBoundary'
import { FlavorCurator } from './components/FlavorCurator'
import { Header } from './components/Header'
import { UpdateToast } from './components/UpdateToast'
import { CatalogProvider } from './context/CatalogProvider'
import {
  CORE_COFFEE_EXHIBITS,
  loadExhibitExtras,
  loadFullCoffeeCatalog,
} from './data/catalogLoader'
import type { ExhibitEditorialExtra } from './data/exhibitExtras'
import type {
  AppView,
  AtlasSection,
  CoffeeBean,
  CoffeeExhibit,
  DrinkCategory,
  EquipmentFilterId,
  FlavorPreference,
  FlavorProfile,
  MuseumTheme,
  SavedBrewRecord,
  TasteCustomizePreset,
  TemperatureStyle,
} from './types/coffee'
import { getNextCatalogSeq } from './utils/archive'
import type { MuseumBackup } from './utils/backup'
import { computeBeanStocks, sanitizeBean } from './utils/cellar'
import {
  sanitizeTunings,
  setTuning,
  type RecipeTuning,
  type RecipeTunings,
} from './utils/dialIn'
import { EMPTY_GEAR, sanitizeGear, type MyGear } from './utils/equipment'
import { formatSeconds, setCafeAmbience, setSoundMuted } from './utils/platform'
import { buildMuseumHash, parseMuseumHash } from './utils/router'
import { APP_VERSION } from './utils/version'
import {
  rawBooleanCodec,
  rawNumberCodec,
  rawStringCodec,
  usePersistedState,
  type PersistedStateOptions,
} from './utils/useLocalStorageState'

const loadMuseumGallery = () => import('./components/MuseumGallery')
const loadBrewStudio = () => import('./components/BrewStudio')
const loadCoffeeAtlas = () => import('./components/CoffeeAtlas')
const loadTastingArchive = () => import('./components/TastingArchive')
const loadQuickFinder = () => import('./components/QuickFinder')
const loadShortcutHelp = () => import('./components/ShortcutHelpModal')

const MuseumGallery = lazy(() =>
  loadMuseumGallery().then((m) => ({ default: m.MuseumGallery }))
)
const BrewStudio = lazy(() =>
  loadBrewStudio().then((m) => ({ default: m.BrewStudio }))
)
const CoffeeAtlas = lazy(() =>
  loadCoffeeAtlas().then((m) => ({ default: m.CoffeeAtlas }))
)
const TastingArchive = lazy(() =>
  loadTastingArchive().then((m) => ({ default: m.TastingArchive }))
)
const QuickFinder = lazy(() =>
  loadQuickFinder().then((m) => ({ default: m.QuickFinder }))
)
const ShortcutHelpModal = lazy(() =>
  loadShortcutHelp().then((m) => ({ default: m.ShortcutHelpModal }))
)

const ARCHIVE_STORAGE_KEY = 'atelier_coffee_museum_archive_v1'
const WISHLIST_STORAGE_KEY = 'atelier_coffee_museum_wishlist_v1'
const THEME_STORAGE_KEY = 'atelier_coffee_museum_theme_v1'
const QUIZ_BEST_STORAGE_KEY = 'atelier_coffee_museum_quiz_best_v1'
const MUTE_STORAGE_KEY = 'atelier_coffee_museum_muted_v1'
const BLIND_STREAK_STORAGE_KEY = 'atelier_coffee_museum_blind_streak_v1'

const BEANS_STORAGE_KEY = 'atelier_coffee_museum_beans_v1'
const TUNINGS_STORAGE_KEY = 'atelier_coffee_museum_tunings_v1'
const GEAR_STORAGE_KEY = 'atelier_coffee_museum_gear_v1'

const EMPTY_ARCHIVE: SavedBrewRecord[] = []
const EMPTY_BEANS: CoffeeBean[] = []
const EMPTY_WISHLIST: string[] = []
const EMPTY_TUNINGS: RecipeTunings = {}

// Stable codecs keep the `storage` listeners from resubscribing on every render.
const archiveCodec: PersistedStateOptions<SavedBrewRecord[]> = {
  syncAcrossTabs: true,
  deserialize: (raw) => {
    if (!raw) return EMPTY_ARCHIVE
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return EMPTY_ARCHIVE
      return parsed.filter(
        (item): item is SavedBrewRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.recordId === 'string' &&
          typeof item.coffeeId === 'string'
      )
    } catch {
      return EMPTY_ARCHIVE
    }
  },
}

const wishlistCodec: PersistedStateOptions<string[]> = {
  syncAcrossTabs: true,
  deserialize: (raw) => {
    if (!raw) return EMPTY_WISHLIST
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return EMPTY_WISHLIST
      return Array.from(
        new Set(
          parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
        )
      )
    } catch {
      return EMPTY_WISHLIST
    }
  },
}

const beansCodec: PersistedStateOptions<CoffeeBean[]> = {
  syncAcrossTabs: true,
  deserialize: (raw) => {
    if (!raw) return EMPTY_BEANS
    try {
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return EMPTY_BEANS
      return parsed.map(sanitizeBean).filter((bean): bean is CoffeeBean => bean !== null)
    } catch {
      return EMPTY_BEANS
    }
  },
}

const tuningsCodec: PersistedStateOptions<RecipeTunings> = {
  syncAcrossTabs: true,
  deserialize: (raw) => (raw ? sanitizeTunings(JSON.parse(raw)) : EMPTY_TUNINGS),
}

const gearCodec: PersistedStateOptions<MyGear> = {
  syncAcrossTabs: true,
  deserialize: (raw) => (raw ? sanitizeGear(JSON.parse(raw)) : EMPTY_GEAR),
}

const themeCodec: PersistedStateOptions<MuseumTheme> = {
  syncAcrossTabs: true,
  serialize: rawStringCodec.serialize,
  deserialize: (raw) => (raw === 'kissaten' ? 'kissaten' : 'daylight'),
}

const quizBestCodec: PersistedStateOptions<number> = {
  syncAcrossTabs: true,
  serialize: rawNumberCodec.serialize,
  deserialize: (raw) => {
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
  },
}

const blindStreakCodec: PersistedStateOptions<number> = {
  syncAcrossTabs: true,
  serialize: rawNumberCodec.serialize,
  deserialize: (raw) => {
    const parsed = Number(raw)
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0
  },
}

const muteCodec: PersistedStateOptions<boolean> = {
  syncAcrossTabs: true,
  serialize: rawBooleanCodec.serialize,
  deserialize: rawBooleanCodec.deserialize,
}

function resolveInitialRoute() {
  if (typeof window === 'undefined') {
    return parseMuseumHash('', CORE_COFFEE_EXHIBITS)
  }
  return parseMuseumHash(window.location.hash, CORE_COFFEE_EXHIBITS)
}

/** A deep link whose id is not in `known` yet, i.e. it may live in the lazy expansion catalog. */
function isUnresolvedDeepLink(hash: string, known: readonly CoffeeExhibit[]): boolean {
  if (!/^#\/?(exhibit|studio)\/./.test(hash)) return false
  const parsed = parseMuseumHash(hash, known)
  return !parsed.exhibitId && !parsed.brewCoffeeId
}

export default function App() {
  const [catalog, setCatalog] = useState<CoffeeExhibit[]>(CORE_COFFEE_EXHIBITS)
  const [exhibitExtras, setExhibitExtras] = useState<Record<string, ExhibitEditorialExtra> | null>(
    null
  )
  const catalogRef = useRef<CoffeeExhibit[]>(CORE_COFFEE_EXHIBITS)
  const [initialRoute] = useState(() => resolveInitialRoute())
  const [initialHash] = useState(() => window.location.hash)
  const hasSyncedInitialHashRef = useRef(false)

  const [activeView, setActiveView] = useState<AppView>(initialRoute.view)
  const [atlasSection, setAtlasSection] = useState<AtlasSection>(
    initialRoute.atlasSection ?? 'map'
  )
  const [studioMounted, setStudioMounted] = useState<boolean>(
    initialRoute.view === 'studio'
  )
  const [brewSessionId, setBrewSessionId] = useState<number>(0)
  const [quickFinderOpen, setQuickFinderOpen] = useState(false)
  const [shortcutHelpOpen, setShortcutHelpOpen] = useState(false)
  const [galleryPreset, setGalleryPreset] = useState<{
    key: number
    category: '全部' | DrinkCategory
    equipment: EquipmentFilterId
    temperature: 'all' | TemperatureStyle
    arrivalsOnly: boolean
  }>({
    key: 0,
    category: '全部',
    equipment: 'all',
    temperature: 'all',
    arrivalsOnly: false,
  })

  const [theme, setTheme] = usePersistedState<MuseumTheme>(THEME_STORAGE_KEY, 'daylight', themeCodec)
  const [ambienceOn, setAmbienceOn] = useState(false)
  const [soundMuted, setSoundMutedState] = usePersistedState<boolean>(
    MUTE_STORAGE_KEY,
    false,
    muteCodec
  )

  const [preference, setPreference] = useState<FlavorPreference>({
    style: 'all',
    temperature: 'all',
    equipment: 'all',
    acidity: 55,
    sweetness: 80,
    body: 65,
    bitterness: 40,
    selectedMoods: [],
  })

  const [inspectedCoffee, setInspectedCoffee] = useState<CoffeeExhibit | null>(() =>
    initialRoute.exhibitId
      ? CORE_COFFEE_EXHIBITS.find((c) => c.id === initialRoute.exhibitId) ?? null
      : null
  )
  const [activeBrewCoffee, setActiveBrewCoffee] = useState<CoffeeExhibit>(() =>
    initialRoute.brewCoffeeId
      ? CORE_COFFEE_EXHIBITS.find((c) => c.id === initialRoute.brewCoffeeId) ?? CORE_COFFEE_EXHIBITS[0]
      : CORE_COFFEE_EXHIBITS[0]
  )
  const [activeServings, setActiveServings] = useState<number>(1)
  const [activeTastePreset, setActiveTastePreset] =
    useState<TasteCustomizePreset>('standard')
  const [hasActiveBrew, setHasActiveBrew] = useState<boolean>(
    Boolean(initialRoute.brewCoffeeId)
  )
  const activeBrewCoffeeIdRef = useRef(activeBrewCoffee.id)
  const [liveBrewStatus, setLiveBrewStatus] = useState<LiveBrewStatus>({
    isRunning: false,
    isComplete: false,
    stepIndex: 0,
    totalSteps: activeBrewCoffee.steps.length,
    remainingSec: 0,
  })

  const [archive, setArchive] = usePersistedState<SavedBrewRecord[]>(
    ARCHIVE_STORAGE_KEY,
    EMPTY_ARCHIVE,
    archiveCodec
  )
  const archiveRef = useRef<SavedBrewRecord[]>(archive)
  const [wishlist, setWishlist] = usePersistedState<string[]>(
    WISHLIST_STORAGE_KEY,
    EMPTY_WISHLIST,
    wishlistCodec
  )
  const [beans, setBeans] = usePersistedState<CoffeeBean[]>(
    BEANS_STORAGE_KEY,
    EMPTY_BEANS,
    beansCodec
  )
  const [activeBeanId, setActiveBeanId] = useState('')
  const [tunings, setTunings] = usePersistedState<RecipeTunings>(
    TUNINGS_STORAGE_KEY,
    EMPTY_TUNINGS,
    tuningsCodec
  )
  const [gear, setGear] = usePersistedState<MyGear>(GEAR_STORAGE_KEY, EMPTY_GEAR, gearCodec)
  const [bestQuizScore, setBestQuizScore] = usePersistedState<number>(
    QUIZ_BEST_STORAGE_KEY,
    0,
    quizBestCodec
  )
  const [bestBlindStreak, setBestBlindStreak] = usePersistedState<number>(
    BLIND_STREAK_STORAGE_KEY,
    0,
    blindStreakCodec
  )

  useEffect(() => {
    archiveRef.current = archive
  }, [archive])

  useEffect(() => {
    activeBrewCoffeeIdRef.current = activeBrewCoffee.id
  }, [activeBrewCoffee.id])

  // Keep browser tab & PWA title bar informative (including live brew countdown when running)
  useEffect(() => {
    const brand = '拾光咖啡博物馆'
    if (liveBrewStatus.isRunning && liveBrewStatus.remainingSec > 0) {
      const shortName = activeBrewCoffee.name.split('·')[0].trim()
      document.title = `⏱ ${formatSeconds(liveBrewStatus.remainingSec)} · ${shortName} | ${brand}`
      return
    }
    if (activeView === 'studio') {
      document.title = `${activeBrewCoffee.name.split('·')[0].trim()} · 冲煮工坊 | ${brand}`
    } else if (activeView === 'gallery') {
      document.title = inspectedCoffee
        ? `${inspectedCoffee.name.split('·')[0].trim()} · 馆藏档案 | ${brand}`
        : `世界咖啡馆藏展厅 | ${brand}`
    } else if (activeView === 'atlas') {
      document.title = `风味博物图鉴 | ${brand}`
    } else if (activeView === 'archive') {
      document.title = `我的个人馆藏 | ${brand}`
    } else {
      document.title = `${brand} · Atelier Café Museum`
    }
  }, [
    activeBrewCoffee.name,
    activeView,
    inspectedCoffee,
    liveBrewStatus.isRunning,
    liveBrewStatus.remainingSec,
  ])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'kissaten' ? '#18110D' : '#F6F1E7')
    }
  }, [theme])

  useEffect(() => {
    setSoundMuted(soundMuted)
  }, [soundMuted])

  useEffect(() => {
    return () => {
      setCafeAmbience(false)
    }
  }, [])

  // Sync active museum route to browser history for deep-linking & native Android/browser Back gesture
  useEffect(() => {
    const nextHash = buildMuseumHash({
      view: activeView,
      exhibitId: activeView === 'gallery' ? inspectedCoffee?.id : undefined,
      brewCoffeeId: activeView === 'studio' ? activeBrewCoffee.id : undefined,
      atlasSection: activeView === 'atlas' ? atlasSection : undefined,
    })
    if (!hasSyncedInitialHashRef.current) {
      hasSyncedInitialHashRef.current = true
      // Keep the shared URL until the expansion catalog can resolve it (see hydration below)
      if (isUnresolvedDeepLink(initialHash, CORE_COFFEE_EXHIBITS)) return
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash)
      }
      return
    }
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
  }, [activeBrewCoffee.id, activeView, atlasSection, initialHash, inspectedCoffee?.id])

  // Progressively hydrate the expansion exhibits + editorial extras after first paint
  // (or immediately for deep links that target an expansion-only id)
  useEffect(() => {
    let cancelled = false
    const needsImmediateDeepLink = isUnresolvedDeepLink(initialHash, CORE_COFFEE_EXHIBITS)

    const hydrateCatalog = () => {
      void Promise.all([loadFullCoffeeCatalog(), loadExhibitExtras()]).then(([full, extras]) => {
        if (cancelled) return
        catalogRef.current = full
        setCatalog(full)
        setExhibitExtras(extras)
        // Skip when the visitor already navigated elsewhere while the catalog was loading
        if (needsImmediateDeepLink && window.location.hash === initialHash) {
          const resolved = parseMuseumHash(window.location.hash, full)
          if (resolved.view === 'gallery' && resolved.exhibitId) {
            const match = full.find((c) => c.id === resolved.exhibitId) ?? null
            if (match) setInspectedCoffee(match)
          } else if (resolved.view === 'studio' && resolved.brewCoffeeId) {
            const match = full.find((c) => c.id === resolved.brewCoffeeId)
            if (match) {
              setActiveBrewCoffee(match)
              setHasActiveBrew(true)
            }
          } else {
            window.history.replaceState(null, '', buildMuseumHash(resolved))
          }
        }
      })
    }

    if (needsImmediateDeepLink) {
      hydrateCatalog()
      return () => {
        cancelled = true
      }
    }

    if ('requestIdleCallback' in window) {
      const win = window as Window & {
        requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number
        cancelIdleCallback: (id: number) => void
      }
      const idleId = win.requestIdleCallback(hydrateCatalog, { timeout: 1400 })
      return () => {
        cancelled = true
        win.cancelIdleCallback(idleId)
      }
    }

    const timerId = setTimeout(hydrateCatalog, 160)
    return () => {
      cancelled = true
      clearTimeout(timerId)
    }
  }, [initialHash])

  // Support browser Back/Forward, Android swipe-back, and external hash changes
  useEffect(() => {
    let disposed = false
    const syncFromLocationHash = () => {
      const currentCatalog = catalogRef.current
      const requestedHash = window.location.hash
      if (
        currentCatalog === CORE_COFFEE_EXHIBITS &&
        isUnresolvedDeepLink(requestedHash, currentCatalog)
      ) {
        void loadFullCoffeeCatalog().then((full) => {
          if (disposed || window.location.hash !== requestedHash) return
          catalogRef.current = full
          setCatalog(full)
          syncFromLocationHash()
        })
        return
      }
      const parsed = parseMuseumHash(requestedHash, currentCatalog)
      // Canonicalize in place, so the state-driven sync effect sees a matching URL and does not
      // push a duplicate entry that would trap the Back button.
      const canonicalHash = buildMuseumHash({
        ...parsed,
        brewCoffeeId: parsed.brewCoffeeId ?? activeBrewCoffeeIdRef.current,
      })
      if (requestedHash !== canonicalHash) window.history.replaceState(null, '', canonicalHash)
      setActiveView(parsed.view)
      if (parsed.view === 'studio') {
        setStudioMounted(true)
        if (parsed.brewCoffeeId) {
          const match = currentCatalog.find((c) => c.id === parsed.brewCoffeeId)
          if (match) {
            setActiveBrewCoffee(match)
            setHasActiveBrew(true)
          }
        }
      }
      if (parsed.view === 'gallery') {
        const match = parsed.exhibitId
          ? currentCatalog.find((c) => c.id === parsed.exhibitId) ?? null
          : null
        setInspectedCoffee(match)
      } else {
        setInspectedCoffee(null)
      }
      if (parsed.view === 'atlas' && parsed.atlasSection) {
        setAtlasSection(parsed.atlasSection)
      }
    }
    window.addEventListener('hashchange', syncFromLocationHash)
    window.addEventListener('popstate', syncFromLocationHash)
    return () => {
      disposed = true
      window.removeEventListener('hashchange', syncFromLocationHash)
      window.removeEventListener('popstate', syncFromLocationHash)
    }
  }, [])

  // Global shortcuts: Cmd/Ctrl+K quick finder, ? shortcut cheat-sheet
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickFinderOpen((prev) => !prev)
        return
      }
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null
        const tag = target?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
          return
        }
        e.preventDefault()
        setShortcutHelpOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const unlockedIds = useMemo(
    () => new Set(archive.map((rec) => rec.coffeeId)),
    [archive]
  )

  const wishlistIds = useMemo(() => new Set(wishlist), [wishlist])

  const handleToggleWishlist = useCallback((coffeeId: string) => {
    setWishlist((prev) =>
      prev.includes(coffeeId) ? prev.filter((id) => id !== coffeeId) : [...prev, coffeeId]
    )
  }, [setWishlist])

  const handleToggleAmbience = useCallback(() => {
    setAmbienceOn((prev) => setCafeAmbience(!prev))
  }, [])

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'daylight' ? 'kissaten' : 'daylight'))
  }, [setTheme])

  const handleToggleSoundMuted = useCallback(() => {
    setSoundMutedState((prev) => !prev)
  }, [setSoundMutedState])

  const prefetchedChunksRef = useRef<Set<string>>(new Set())

  const handlePrefetchView = useCallback((view: AppView) => {
    if (view === 'curator' || prefetchedChunksRef.current.has(view)) return
    prefetchedChunksRef.current.add(view)
    void loadFullCoffeeCatalog()
    switch (view) {
      case 'gallery':
        void loadMuseumGallery()
        break
      case 'studio':
        void loadBrewStudio()
        break
      case 'atlas':
        void loadCoffeeAtlas()
        break
      case 'archive':
        void loadTastingArchive()
        break
    }
  }, [])

  const handlePrefetchQuickFinder = useCallback(() => {
    if (prefetchedChunksRef.current.has('quickfinder')) return
    prefetchedChunksRef.current.add('quickfinder')
    void loadFullCoffeeCatalog()
    void loadQuickFinder()
  }, [])

  const handleOpenShortcutHelp = useCallback(() => {
    if (prefetchedChunksRef.current.has('shortcuts')) return
    prefetchedChunksRef.current.add('shortcuts')
    void loadShortcutHelp()
  }, [])

  const handleNavigate = useCallback((view: AppView, nextAtlasSection?: AtlasSection) => {
    setActiveView(view)
    if (view === 'studio') setStudioMounted(true)
    if (view === 'atlas' && nextAtlasSection) {
      setAtlasSection(nextAtlasSection)
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }, [])

  const handleStartBrew = useCallback(
    (
      coffee: CoffeeExhibit,
      servings = 1,
      tastePreset: TasteCustomizePreset = 'standard',
      beanId = ''
    ) => {
      setActiveBeanId(beanId)
      setActiveBrewCoffee(coffee)
      setActiveServings(servings)
      setActiveTastePreset(tastePreset)
      setHasActiveBrew(true)
      setStudioMounted(true)
      setBrewSessionId((id) => id + 1)
      handleNavigate('studio')
    },
    [handleNavigate]
  )

  const handleInspectFromCurator = useCallback(
    (coffee: CoffeeExhibit) => {
      setInspectedCoffee(coffee)
      handleNavigate('gallery')
    },
    [handleNavigate]
  )

  const handleApplyFlavorPortrait = useCallback(
    (profile: FlavorProfile) => {
      setPreference({
        style: 'all',
        temperature: 'all',
        equipment: 'all',
        acidity: profile.acidity,
        sweetness: profile.sweetness,
        body: profile.body,
        bitterness: profile.bitterness,
        selectedMoods: [],
      })
      handleNavigate('curator')
    },
    [handleNavigate]
  )

  const handleNavigateDirect = useCallback(
    (view: AppView) => handleNavigate(view),
    [handleNavigate]
  )
  const handleOpenQuickFinder = useCallback(() => setQuickFinderOpen(true), [])
  const handleCloseQuickFinder = useCallback(() => setQuickFinderOpen(false), [])
  const handleCloseShortcutHelp = useCallback(() => setShortcutHelpOpen(false), [])
  const handleResetHome = useCallback(() => handleNavigate('curator'), [handleNavigate])
  const openGalleryWith = useCallback(
    (arrivalsOnly: boolean) => {
      setGalleryPreset((prev) => ({
        key: prev.key + 1,
        category: '全部',
        equipment: 'all',
        temperature: 'all',
        arrivalsOnly,
      }))
      handleNavigate('gallery')
    },
    [handleNavigate]
  )
  const handleOpenGallery = useCallback(() => openGalleryWith(false), [openGalleryWith])
  const handleOpenArrivals = useCallback(() => openGalleryWith(true), [openGalleryWith])
  const handleOpenGalleryFiltered = useCallback(
    (filter: {
      category: '全部' | DrinkCategory
      equipment: EquipmentFilterId
      temperature: 'all' | TemperatureStyle
    }) => {
      setGalleryPreset((prev) => ({
        key: prev.key + 1,
        arrivalsOnly: false,
        ...filter,
      }))
      handleNavigate('gallery')
    },
    [handleNavigate]
  )
  const handleGoArchive = useCallback(() => handleNavigate('archive'), [handleNavigate])
  const handleOpenTroubleshoot = useCallback(
    () => handleNavigate('atlas', 'troubleshoot'),
    [handleNavigate]
  )
  const handleStartBrewDefault = useCallback(
    (coffee: CoffeeExhibit) => handleStartBrew(coffee, 1, 'standard'),
    [handleStartBrew]
  )
  const handleChangeStudioCoffee = useCallback((coffee: CoffeeExhibit) => {
    setActiveBrewCoffee(coffee)
    setHasActiveBrew(true)
  }, [])
  const handleBrewComplete = useCallback(() => setHasActiveBrew(false), [])
  const handleBrewRestart = useCallback(() => setHasActiveBrew(true), [])

  const handleSaveArchive = useCallback((record: SavedBrewRecord) => {
    setArchive((prev) => [record, ...prev])
  }, [setArchive])

  const handleDeleteRecord = useCallback((recordId: string) => {
    setArchive((prev) => prev.filter((r) => r.recordId !== recordId))
  }, [setArchive])

  const handleUpdateRecord = useCallback(
    (recordId: string, updates: { rating: number; tastingNote: string }) => {
      setArchive((prev) =>
        prev.map((rec) =>
          rec.recordId === recordId
            ? { ...rec, rating: updates.rating, tastingNote: updates.tastingNote }
            : rec
        )
      )
    },
    [setArchive]
  )

  const handleSaveBean = useCallback((bean: CoffeeBean) => {
    setBeans((prev) =>
      prev.some((b) => b.id === bean.id)
        ? prev.map((b) => (b.id === bean.id ? bean : b))
        : [bean, ...prev]
    )
  }, [setBeans])

  const handleDeleteBean = useCallback((beanId: string) => {
    setBeans((prev) => prev.filter((b) => b.id !== beanId))
    setActiveBeanId((prev) => (prev === beanId ? '' : prev))
  }, [setBeans])

  const handleBrewWithBean = useCallback(
    (coffee: CoffeeExhibit, beanId: string) => handleStartBrew(coffee, 1, 'standard', beanId),
    [handleStartBrew]
  )

  const handleSaveTuning = useCallback(
    (coffeeId: string, tuning: RecipeTuning | null) =>
      setTunings((prev) => setTuning(prev, coffeeId, tuning)),
    [setTunings]
  )
  const handleResetTuning = useCallback(
    (coffeeId: string) => handleSaveTuning(coffeeId, null),
    [handleSaveTuning]
  )

  const handleImportBackup = useCallback((backup: MuseumBackup) => {
    const incoming = backup.records
    const existingIds = new Set(archiveRef.current.map((r) => r.recordId))
    const newOnes = incoming.filter((r) => !existingIds.has(r.recordId))
    if (newOnes.length > 0) {
      setArchive((prev) => {
        const prevIds = new Set(prev.map((r) => r.recordId))
        const uniqueNew = newOnes.filter((r) => !prevIds.has(r.recordId))
        return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev
      })
    }
    // Existing bags win over imported ones: the local copy may carry newer corrections
    setBeans((prev) => {
      const known = new Set(prev.map((b) => b.id))
      const fresh = backup.beans.filter((b) => !known.has(b.id))
      return fresh.length > 0 ? [...prev, ...fresh] : prev
    })
    setWishlist((prev) => Array.from(new Set([...prev, ...backup.wishlist])))
    setTunings((prev) => ({ ...backup.tunings, ...prev }))
    setGear((prev) => (prev.owned.length > 0 ? prev : backup.gear))
    setBestQuizScore((prev) => Math.max(prev, backup.bestQuizScore))
    setBestBlindStreak((prev) => Math.max(prev, backup.bestBlindStreak))
    return {
      added: newOnes.length,
      skipped: incoming.length - newOnes.length,
    }
  }, [setArchive, setBeans, setBestBlindStreak, setBestQuizScore, setGear, setTunings, setWishlist])

  const handleFinishQuiz = useCallback((score: number) => {
    setBestQuizScore((prev) => Math.max(prev, score))
  }, [setBestQuizScore])

  const handleBlindStreak = useCallback((streak: number) => {
    setBestBlindStreak((prev) => Math.max(prev, streak))
  }, [setBestBlindStreak])

  const beanStocks = useMemo(() => computeBeanStocks(beans, archive), [archive, beans])
  const nextCatalogSeq = useMemo(() => getNextCatalogSeq(archive), [archive])

  return (
    <CatalogProvider exhibits={catalog} extras={exhibitExtras}>
      <div className="app-shell">
        <a href="#main-content" className="skip-to-content">
          跳至主内容
        </a>
        <Header
          activeView={activeView}
          onNavigate={handleNavigateDirect}
          onPrefetchView={handlePrefetchView}
          onPrefetchQuickFinder={handlePrefetchQuickFinder}
          archiveCount={archive.length}
          hasActiveBrew={hasActiveBrew}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          ambienceOn={ambienceOn}
          onToggleAmbience={handleToggleAmbience}
          soundMuted={soundMuted}
          onToggleSoundMuted={handleToggleSoundMuted}
          onOpenQuickFinder={handleOpenQuickFinder}
        />

        <main id="main-content" className="main-content" tabIndex={-1}>
          <ErrorBoundary onResetHome={handleResetHome}>
            <Suspense
              fallback={
                <div
                  style={{
                    padding: '64px 20px',
                    textAlign: 'center',
                    color: 'var(--espresso-600)',
                    fontFamily: 'var(--font-serif)',
                  }}
                >
                  正在布置展厅…
                </div>
              }
            >
              {activeView === 'curator' && (
                <FlavorCurator
                  exhibits={catalog}
                  preference={preference}
                  onChangePreference={setPreference}
                  onSelectInspect={handleInspectFromCurator}
                  onStartBrew={handleStartBrewDefault}
                  onOpenGallery={handleOpenGallery}
                  onOpenArrivals={handleOpenArrivals}
                  gear={gear}
                  onChangeGear={setGear}
                  onOpenGalleryFiltered={handleOpenGalleryFiltered}
                  archiveCount={archive.length}
                  wishlistIds={wishlistIds}
                  onToggleWishlist={handleToggleWishlist}
                />
              )}

              {activeView === 'gallery' && (
                <MuseumGallery
                  key={galleryPreset.key}
                  inspectedCoffee={inspectedCoffee}
                  onInspect={setInspectedCoffee}
                  onStartBrew={handleStartBrew}
                  unlockedIds={unlockedIds}
                  wishlistIds={wishlistIds}
                  onToggleWishlist={handleToggleWishlist}
                  initialCategory={galleryPreset.category}
                  initialEquipment={galleryPreset.equipment}
                  initialTemperature={galleryPreset.temperature}
                  initialArrivalsOnly={galleryPreset.arrivalsOnly}
                  gear={gear}
                  onChangeGear={setGear}
                  tunings={tunings}
                  onResetTuning={handleResetTuning}
                />
              )}

              {studioMounted && (
                <div hidden={activeView !== 'studio'}>
                  <BrewStudio
                    key={`${activeBrewCoffee.id}-${brewSessionId}`}
                    coffee={activeBrewCoffee}
                    isActive={activeView === 'studio'}
                    servings={activeServings}
                    tastePreset={activeTastePreset}
                    soundMuted={soundMuted}
                    onToggleSoundMuted={handleToggleSoundMuted}
                    onChangeCoffee={handleChangeStudioCoffee}
                    onChangeServings={setActiveServings}
                    onChangeTastePreset={setActiveTastePreset}
                    onSaveToArchive={handleSaveArchive}
                    onBrewComplete={handleBrewComplete}
                    onBrewRestart={handleBrewRestart}
                    onGoArchive={handleGoArchive}
                    onOpenQuickFinder={handleOpenQuickFinder}
                    onOpenTroubleshoot={handleOpenTroubleshoot}
                    onLiveStatusChange={setLiveBrewStatus}
                    nextCatalogSeq={nextCatalogSeq}
                    beanStocks={beanStocks}
                    beanId={activeBeanId}
                    onChangeBean={setActiveBeanId}
                    savedTuning={tunings[activeBrewCoffee.id]}
                    onSaveTuning={handleSaveTuning}
                  />
                </div>
              )}

              {activeView === 'atlas' && (
                <CoffeeAtlas
                  onInspect={handleInspectFromCurator}
                  onStartBrew={handleStartBrewDefault}
                  bestQuizScore={bestQuizScore}
                  onFinishQuiz={handleFinishQuiz}
                  bestBlindStreak={bestBlindStreak}
                  onBlindStreak={handleBlindStreak}
                  activeSection={atlasSection}
                  onChangeSection={setAtlasSection}
                />
              )}

              {activeView === 'archive' && (
                <TastingArchive
                  records={archive}
                  wishlistIds={wishlistIds}
                  beanStocks={beanStocks}
                  onSaveBean={handleSaveBean}
                  onDeleteBean={handleDeleteBean}
                  onBrewWithBean={handleBrewWithBean}
                  tunings={tunings}
                  gear={gear}
                  onBrewRecipe={handleStartBrewDefault}
                  onResetTuning={handleResetTuning}
                  bestQuizScore={bestQuizScore}
                  bestBlindStreak={bestBlindStreak}
                  onDeleteRecord={handleDeleteRecord}
                  onUpdateRecord={handleUpdateRecord}
                  onImportBackup={handleImportBackup}
                  onToggleWishlist={handleToggleWishlist}
                  onInspectCoffee={handleInspectFromCurator}
                  onApplyFlavorPortrait={handleApplyFlavorPortrait}
                  onRebrew={handleStartBrew}
                  onGoCurator={handleResetHome}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        {studioMounted &&
          activeView !== 'studio' &&
          liveBrewStatus.isRunning &&
          !liveBrewStatus.isComplete && (
            <button
              id="floating-brew-resume-pill"
              type="button"
              className="floating-brew-resume-pill"
              onClick={() => handleNavigate('studio')}
              aria-label="返回正在计时的冲煮工坊"
            >
              <span className="floating-brew-dot" aria-hidden="true" />
              <span className="floating-brew-name">
                {activeBrewCoffee.name.split('·')[0].trim()}
              </span>
              <span className="mono">
                第 {liveBrewStatus.stepIndex + 1}/{liveBrewStatus.totalSteps} 步 ·{' '}
                {formatSeconds(liveBrewStatus.remainingSec)}
              </span>
              <span>返回冲煮 →</span>
            </button>
          )}

        {quickFinderOpen && (
          <Suspense fallback={null}>
            <QuickFinder
              open={quickFinderOpen}
              onClose={handleCloseQuickFinder}
              onNavigateView={handleNavigate}
              onInspectCoffee={handleInspectFromCurator}
              onStartBrew={handleStartBrewDefault}
            />
          </Suspense>
        )}

        {shortcutHelpOpen && (
          <Suspense fallback={null}>
            <ShortcutHelpModal open={shortcutHelpOpen} onClose={handleCloseShortcutHelp} />
          </Suspense>
        )}

        <UpdateToast brewing={liveBrewStatus.isRunning && !liveBrewStatus.isComplete} />

        <footer className="museum-footer">
          <div className="museum-footer-inner">
            <span>拾光咖啡博物馆 · Atelier Café Museum {APP_VERSION}</span>
            <span>一套代码跨端架构：Web / PWA · PC (Electron) · Mobile (Capacitor)</span>
            <button
              id="footer-shortcuts-btn"
              type="button"
              className="footer-shortcut-btn"
              onMouseEnter={handleOpenShortcutHelp}
              onFocus={handleOpenShortcutHelp}
              onClick={() => setShortcutHelpOpen(true)}
            >
              ⌨ 全馆快捷键（按 ?）
            </button>
          </div>
        </footer>
      </div>
    </CatalogProvider>
  )
}
