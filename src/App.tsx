import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LiveBrewStatus } from './components/BrewStudio'
import { ErrorBoundary } from './components/ErrorBoundary'
import { FlavorCurator } from './components/FlavorCurator'
import { Header } from './components/Header'
import { CORE_COFFEE_EXHIBITS, loadFullCoffeeCatalog } from './data/catalogLoader'
import type {
  AppView,
  AtlasSection,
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
import { formatSeconds, setCafeAmbience, setSoundMuted } from './utils/platform'
import { buildMuseumHash, parseMuseumHash } from './utils/router'
import { APP_VERSION } from './utils/version'

const loadMuseumGallery = () => import('./components/MuseumGallery')
const loadBrewStudio = () => import('./components/BrewStudio')
const loadCoffeeAtlas = () => import('./components/CoffeeAtlas')
const loadTastingArchive = () => import('./components/TastingArchive')
const loadQuickFinder = () => import('./components/QuickFinder')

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

const ARCHIVE_STORAGE_KEY = 'atelier_coffee_museum_archive_v1'
const WISHLIST_STORAGE_KEY = 'atelier_coffee_museum_wishlist_v1'
const THEME_STORAGE_KEY = 'atelier_coffee_museum_theme_v1'
const QUIZ_BEST_STORAGE_KEY = 'atelier_coffee_museum_quiz_best_v1'
const MUTE_STORAGE_KEY = 'atelier_coffee_museum_muted_v1'

function loadArchive(): SavedBrewRecord[] {
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedBrewRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.recordId === 'string' &&
        typeof item.coffeeId === 'string'
    )
  } catch {
    return []
  }
}

function loadWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return Array.from(
      new Set(parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
    )
  } catch {
    return []
  }
}

function loadTheme(): MuseumTheme {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    return raw === 'kissaten' ? 'kissaten' : 'daylight'
  } catch {
    return 'daylight'
  }
}

function loadQuizBest(): number {
  try {
    const raw = Number(window.localStorage.getItem(QUIZ_BEST_STORAGE_KEY))
    return Number.isFinite(raw) && raw > 0 ? raw : 0
  } catch {
    return 0
  }
}

function loadSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function resolveInitialRoute() {
  if (typeof window === 'undefined') {
    return parseMuseumHash('', CORE_COFFEE_EXHIBITS)
  }
  return parseMuseumHash(window.location.hash, CORE_COFFEE_EXHIBITS)
}

export default function App() {
  const [catalog, setCatalog] = useState<CoffeeExhibit[]>(CORE_COFFEE_EXHIBITS)
  const catalogRef = useRef<CoffeeExhibit[]>(CORE_COFFEE_EXHIBITS)
  const [initialRoute] = useState(() => resolveInitialRoute())
  const isPoppingHistoryRef = useRef(false)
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
  const [galleryPreset, setGalleryPreset] = useState<{
    key: number
    category: '全部' | DrinkCategory
    equipment: EquipmentFilterId
    temperature: 'all' | TemperatureStyle
  }>({
    key: 0,
    category: '全部',
    equipment: 'all',
    temperature: 'all',
  })

  const [theme, setTheme] = useState<MuseumTheme>(() => loadTheme())
  const [ambienceOn, setAmbienceOn] = useState(false)
  const [soundMuted, setSoundMutedState] = useState<boolean>(() => loadSoundMuted())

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
  const [liveBrewStatus, setLiveBrewStatus] = useState<LiveBrewStatus>({
    isRunning: false,
    isComplete: false,
    stepIndex: 0,
    totalSteps: activeBrewCoffee.steps.length,
    remainingSec: 0,
  })

  const [archive, setArchive] = useState<SavedBrewRecord[]>(() => loadArchive())
  const archiveRef = useRef<SavedBrewRecord[]>(archive)
  const [wishlist, setWishlist] = useState<string[]>(() => loadWishlist())
  const [bestQuizScore, setBestQuizScore] = useState<number>(() => loadQuizBest())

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
    archiveRef.current = archive
    try {
      window.localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(archive))
    } catch {
      // Ignore storage quota errors
    }
  }, [archive])

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'kissaten' ? '#18110D' : '#F6F1E7')
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage quota errors
    }
  }, [theme])

  useEffect(() => {
    setSoundMuted(soundMuted)
    try {
      window.localStorage.setItem(MUTE_STORAGE_KEY, String(soundMuted))
    } catch {
      // Ignore storage quota errors
    }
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
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash)
      }
      return
    }
    if (isPoppingHistoryRef.current) {
      isPoppingHistoryRef.current = false
      return
    }
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
  }, [activeBrewCoffee.id, activeView, atlasSection, inspectedCoffee?.id])

  // Progressively hydrate the 90 expansion exhibits after first paint (or immediately for deep links)
  useEffect(() => {
    let cancelled = false
    const rawHash = window.location.hash
    const needsImmediateDeepLink =
      (rawHash.startsWith('#exhibit/') && !initialRoute.exhibitId) ||
      (rawHash.startsWith('#studio/') && !initialRoute.brewCoffeeId)

    const hydrateCatalog = () => {
      void loadFullCoffeeCatalog().then((full) => {
        if (cancelled) return
        catalogRef.current = full
        setCatalog(full)
        if (needsImmediateDeepLink) {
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
  }, [initialRoute.brewCoffeeId, initialRoute.exhibitId])

  // Support browser Back/Forward, Android swipe-back, and external hash changes
  useEffect(() => {
    const syncFromLocationHash = () => {
      isPoppingHistoryRef.current = true
      const currentCatalog = catalogRef.current
      const parsed = parseMuseumHash(window.location.hash, currentCatalog)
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
      window.removeEventListener('hashchange', syncFromLocationHash)
      window.removeEventListener('popstate', syncFromLocationHash)
    }
  }, [])

  // Sync archive, wishlist, theme, mute & quiz best across multiple open tabs/windows
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage) return
      if (e.key === ARCHIVE_STORAGE_KEY) {
        setArchive(loadArchive())
      } else if (e.key === WISHLIST_STORAGE_KEY) {
        setWishlist(loadWishlist())
      } else if (e.key === THEME_STORAGE_KEY) {
        setTheme(loadTheme())
      } else if (e.key === MUTE_STORAGE_KEY) {
        setSoundMutedState(loadSoundMuted())
      } else if (e.key === QUIZ_BEST_STORAGE_KEY) {
        setBestQuizScore(loadQuizBest())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Global Quick Finder shortcut: Cmd+K / Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setQuickFinderOpen((prev) => !prev)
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
  }, [])

  const handleToggleAmbience = useCallback(() => {
    setAmbienceOn((prev) => setCafeAmbience(!prev))
  }, [])

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'daylight' ? 'kissaten' : 'daylight'))
  }, [])

  const handleToggleSoundMuted = useCallback(() => {
    setSoundMutedState((prev) => !prev)
  }, [])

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
      tastePreset: TasteCustomizePreset = 'standard'
    ) => {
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
  const handleResetHome = useCallback(() => handleNavigate('curator'), [handleNavigate])
  const handleOpenGallery = useCallback(() => {
    setGalleryPreset((prev) => ({
      key: prev.key + 1,
      category: '全部',
      equipment: 'all',
      temperature: 'all',
    }))
    handleNavigate('gallery')
  }, [handleNavigate])
  const handleOpenGalleryFiltered = useCallback(
    (filter: {
      category: '全部' | DrinkCategory
      equipment: EquipmentFilterId
      temperature: 'all' | TemperatureStyle
    }) => {
      setGalleryPreset((prev) => ({
        key: prev.key + 1,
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
  }, [])

  const handleDeleteRecord = useCallback((recordId: string) => {
    setArchive((prev) => prev.filter((r) => r.recordId !== recordId))
  }, [])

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
    []
  )

  const handleImportRecords = useCallback((incoming: SavedBrewRecord[]) => {
    const existingIds = new Set(archiveRef.current.map((r) => r.recordId))
    const newOnes = incoming.filter((r) => !existingIds.has(r.recordId))
    if (newOnes.length > 0) {
      setArchive((prev) => {
        const prevIds = new Set(prev.map((r) => r.recordId))
        const uniqueNew = newOnes.filter((r) => !prevIds.has(r.recordId))
        return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev
      })
    }
    return {
      added: newOnes.length,
      skipped: incoming.length - newOnes.length,
    }
  }, [])

  const handleFinishQuiz = useCallback((score: number) => {
    setBestQuizScore((prev) => {
      const next = Math.max(prev, score)
      try {
        window.localStorage.setItem(QUIZ_BEST_STORAGE_KEY, String(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  return (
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
                  existingCount={archive.length}
                />
              </div>
            )}

            {activeView === 'atlas' && (
              <CoffeeAtlas
                onInspect={handleInspectFromCurator}
                onStartBrew={handleStartBrewDefault}
                bestQuizScore={bestQuizScore}
                onFinishQuiz={handleFinishQuiz}
                activeSection={atlasSection}
                onChangeSection={setAtlasSection}
              />
            )}

            {activeView === 'archive' && (
              <TastingArchive
                records={archive}
                wishlistIds={wishlistIds}
                bestQuizScore={bestQuizScore}
                onDeleteRecord={handleDeleteRecord}
                onUpdateRecord={handleUpdateRecord}
                onImportRecords={handleImportRecords}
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

      <footer className="museum-footer">
        <div className="museum-footer-inner">
          <span>拾光咖啡博物馆 · Atelier Café Museum {APP_VERSION}</span>
          <span>一套代码跨端架构：Web / PWA · PC (Electron) · Mobile (Capacitor)</span>
        </div>
      </footer>
    </div>
  )
}
