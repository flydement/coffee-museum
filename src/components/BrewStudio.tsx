import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useCatalog } from '../context/catalogContext'
import type {
  CoffeeExhibit,
  PostcardTheme,
  SavedBrewRecord,
  TasteCustomizePreset,
} from '../types/coffee'
import {
  buildBeginnerRecipeSummary,
  buildBeginnerStepCue,
  getPrepEquipmentCheckLabel,
  type BrewGuideMode,
} from '../utils/beginnerGuide'
import {
  downloadTastingPostcard,
  POSTCARD_THEME_OPTIONS,
  renderPostcardDataUrl,
} from '../utils/exportCard'
import { advanceBrewClock } from '../utils/brewClock'
import { getBeanFreshness, type BeanStock } from '../utils/cellar'
import {
  describeTuning,
  formatGrindDelta,
  isNeutralTuning,
  NEUTRAL_TUNING,
  type RecipeTuning,
} from '../utils/dialIn'
import {
  computeRemainingFromDeadline,
  copyTextToClipboard,
  findSimilarExhibits,
  formatRecipeShareText,
  formatSeconds,
  playGentleChime,
  scaleRecipe,
  speakBrewPrompt,
  stopBrewSpeech,
  TASTE_PRESET_OPTIONS,
  triggerHaptic,
} from '../utils/platform'
import { scaleSteps } from '../utils/recipeText'
import { buildShareUrl } from '../utils/router'
import { BrewAnimation } from './BrewAnimation'
import { FlavorRadar } from './FlavorRadar'
import { CupEmblem, SearchIcon, SoundIcon } from './Icons'
import { RecipeTuner } from './studio/RecipeTuner'
import { TasteFeedback } from './studio/TasteFeedback'

export interface LiveBrewStatus {
  isRunning: boolean
  isComplete: boolean
  stepIndex: number
  totalSteps: number
  remainingSec: number
}

const BREW_MODE_STORAGE_KEY = 'atelier_coffee_museum_brew_mode_v1'

function loadBrewGuideMode(): BrewGuideMode {
  try {
    return window.localStorage.getItem(BREW_MODE_STORAGE_KEY) === 'pro' ? 'pro' : 'simple'
  } catch {
    return 'simple'
  }
}

const QUICK_TASTING_CHIPS = [
  '花果香清晰',
  '酸质明亮顺口',
  '焦糖甜感饱满',
  '醇厚顺滑',
  '尾韵干净回甘',
  '下次略调细研磨',
  '下次微降 2°C 水温',
]

interface BrewStudioProps {
  coffee: CoffeeExhibit
  isActive?: boolean
  servings: number
  tastePreset: TasteCustomizePreset
  soundMuted: boolean
  onToggleSoundMuted: () => void
  onChangeCoffee: (coffee: CoffeeExhibit) => void
  onChangeServings: (servings: number) => void
  onChangeTastePreset: (preset: TasteCustomizePreset) => void
  onSaveToArchive: (record: SavedBrewRecord) => void
  onBrewComplete: () => void
  onBrewRestart: () => void
  onGoArchive: () => void
  onOpenQuickFinder?: () => void
  onOpenTroubleshoot?: () => void
  onLiveStatusChange?: (status: LiveBrewStatus) => void
  nextCatalogSeq: number
  beanStocks: BeanStock[]
  /** Bag selected for this brew; empty string when none is linked. */
  beanId: string
  onChangeBean: (beanId: string) => void
  savedTuning: RecipeTuning | undefined
  onSaveTuning: (coffeeId: string, tuning: RecipeTuning | null) => void
}

export const BrewStudio = memo(function BrewStudio({
  coffee,
  isActive = true,
  servings,
  tastePreset,
  soundMuted,
  onToggleSoundMuted,
  onChangeCoffee,
  onChangeServings,
  onChangeTastePreset,
  onSaveToArchive,
  onBrewComplete,
  onBrewRestart,
  onGoArchive,
  onOpenQuickFinder,
  onOpenTroubleshoot,
  onLiveStatusChange,
  nextCatalogSeq,
  beanStocks,
  beanId,
  onChangeBean,
  savedTuning,
  onSaveTuning,
}: BrewStudioProps) {
  const { exhibits, byId, grouped, extras } = useCatalog()
  const [guideMode, setGuideMode] = useState<BrewGuideMode>(() => loadBrewGuideMode())
  const [showStepsOutline, setShowStepsOutline] = useState(false)
  const [showBeginnerSos, setShowBeginnerSos] = useState(false)
  const [prepExpanded, setPrepExpanded] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const [remainingSec, setRemainingSec] = useState(coffee.steps[0]?.durationSec ?? 0)
  const [isRunning, setIsRunning] = useState(false)
  const [autoAdvance, setAutoAdvance] = useState(true)
  const [voiceGuide, setVoiceGuide] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const [prepChecks, setPrepChecks] = useState<string[]>([])
  const [copiedRecipe, setCopiedRecipe] = useState(false)
  // This cup's recipe. Saving feedback changes the next cup, never the one already brewed.
  const [tuning, setTuning] = useState<RecipeTuning>(savedTuning ?? NEUTRAL_TUNING)

  const similarNextExhibits = useMemo(
    () => findSimilarExhibits(coffee, exhibits, 3),
    [coffee, exhibits]
  )

  useEffect(() => {
    onLiveStatusChange?.({
      isRunning,
      isComplete,
      stepIndex,
      totalSteps: coffee.steps.length,
      remainingSec,
    })
  }, [coffee.steps.length, isComplete, isRunning, onLiveStatusChange, remainingSec, stepIndex])

  useEffect(() => {
    return () => {
      onLiveStatusChange?.({
        isRunning: false,
        isComplete: false,
        stepIndex: 0,
        totalSteps: coffee.steps.length,
        remainingSec: 0,
      })
    }
  }, [coffee.steps.length, onLiveStatusChange])
  const [copiedLink, setCopiedLink] = useState(false)

  // Completion tasting ceremony state
  const [rating, setRating] = useState(5)
  const [tastingNote, setTastingNote] = useState('')
  const [completedAt, setCompletedAt] = useState(() => new Date().toISOString())
  const [savedRecord, setSavedRecord] = useState<SavedBrewRecord | null>(null)
  const [postcardTheme, setPostcardTheme] = useState<PostcardTheme>('parchment')

  const isSimpleMode = guideMode === 'simple'

  const handleChangeGuideMode = (nextMode: BrewGuideMode) => {
    setGuideMode(nextMode)
    if (!soundMuted) playGentleChime('tick')
    try {
      window.localStorage.setItem(BREW_MODE_STORAGE_KEY, nextMode)
    } catch {
      // Ignore storage errors
    }
  }

  const scaled = useMemo(
    () => scaleRecipe(coffee, servings, tastePreset, tuning),
    [coffee, servings, tastePreset, tuning]
  )
  // Same steps and timings as `coffee.steps`, with the amounts in the copy matching `scaled`
  const steps = useMemo(() => scaleSteps(coffee, scaled), [coffee, scaled])
  const currentStep = steps[stepIndex] ?? steps[0]
  const prevStep = stepIndex > 0 ? steps[stepIndex - 1] : undefined
  const grindNote = formatGrindDelta(tuning.grindDelta)
  const beginnerSummary = useMemo(
    () => buildBeginnerRecipeSummary(coffee, scaled),
    [coffee, scaled]
  )

  const remainingRef = useRef(remainingSec)
  const stepDeadlineMsRef = useRef<number | null>(null)
  useEffect(() => {
    remainingRef.current = remainingSec
  }, [remainingSec])

  const nudgeRemainingSec = useCallback((deltaSec: number) => {
    const next = Math.max(1, remainingRef.current + deltaSec)
    remainingRef.current = next
    if (stepDeadlineMsRef.current !== null) {
      stepDeadlineMsRef.current = Date.now() + next * 1000
    }
    triggerHaptic('tick')
    setRemainingSec(next)
  }, [])

  const resetCurrentStepTimer = useCallback(() => {
    setIsRunning(false)
    stepDeadlineMsRef.current = null
    remainingRef.current = currentStep.durationSec
    setRemainingSec(currentStep.durationSec)
  }, [currentStep.durationSec])

  const goToStep = useCallback(
    (nextIndex: number, autoStart = false) => {
      if (nextIndex < 0) return
      if (nextIndex >= coffee.steps.length) {
        remainingRef.current = 0
        stepDeadlineMsRef.current = null
        setRemainingSec(0)
        setIsRunning(false)
        setCompletedAt(new Date().toISOString())
        setIsComplete(true)
        onBrewComplete()
        triggerHaptic('complete')
        if (!soundMuted) playGentleChime('complete')
        return
      }
      const nextStepObj = coffee.steps[nextIndex]
      const shouldStart = Boolean(autoStart && nextStepObj.durationSec > 0)
      remainingRef.current = nextStepObj.durationSec
      stepDeadlineMsRef.current = shouldStart ? Date.now() + nextStepObj.durationSec * 1000 : null
      setIsComplete(false)
      setStepIndex(nextIndex)
      setRemainingSec(nextStepObj.durationSec)
      setIsRunning(shouldStart)
    },
    [coffee.steps, onBrewComplete, soundMuted]
  )

  const tuningSavedRef = useRef(false)
  const handleSaveTuning = (next: RecipeTuning) => {
    tuningSavedRef.current = true
    onSaveTuning(coffee.id, next)
    if (!soundMuted) playGentleChime('tick')
  }

  const restartBrew = useCallback(() => {
    const firstSec = coffee.steps[0]?.durationSec ?? 0
    remainingRef.current = firstSec
    stepDeadlineMsRef.current = null
    setStepIndex(0)
    setRemainingSec(firstSec)
    setIsRunning(false)
    setIsComplete(false)
    setSavedRecord(null)
    if (tuningSavedRef.current) {
      tuningSavedRef.current = false
      setTuning(savedTuning ?? NEUTRAL_TUNING)
    }
    setRating(5)
    setTastingNote('')
    setPrepChecks([])
    setPrepExpanded(false)
    setShowBeginnerSos(false)
    onBrewRestart()
  }, [coffee.steps, onBrewRestart, savedTuning])

  const toggleOrRestartTimer = useCallback(() => {
    if (currentStep.durationSec <= 0) return
    triggerHaptic('tick')
    if (remainingRef.current <= 0) {
      remainingRef.current = currentStep.durationSec
      stepDeadlineMsRef.current = Date.now() + currentStep.durationSec * 1000
      setRemainingSec(currentStep.durationSec)
      setIsRunning(true)
    } else {
      setIsRunning((prev) => {
        const nextRunning = !prev
        stepDeadlineMsRef.current = nextRunning ? Date.now() + remainingRef.current * 1000 : null
        return nextRunning
      })
    }
  }, [currentStep.durationSec])

  // Wall-clock deadline countdown resilient to mobile background throttling + gentle 3-2-1 cues
  useEffect(() => {
    if (!isRunning || isComplete) {
      stepDeadlineMsRef.current = null
      return
    }
    if (stepDeadlineMsRef.current === null) {
      stepDeadlineMsRef.current = Date.now() + remainingRef.current * 1000
    }

    const syncClock = () => {
      if (stepDeadlineMsRef.current === null) return
      const nextVal = computeRemainingFromDeadline(stepDeadlineMsRef.current, Date.now())
      if (nextVal === remainingRef.current) return

      if (nextVal <= 0) {
        if (autoAdvance) {
          const clock = advanceBrewClock(
            coffee.steps,
            stepIndex,
            stepDeadlineMsRef.current,
            Date.now()
          )
          remainingRef.current = clock.remainingSec
          stepDeadlineMsRef.current = clock.deadlineMs
          if (clock.status === 'complete') {
            setRemainingSec(0)
            setIsRunning(false)
            setCompletedAt(new Date().toISOString())
            setIsComplete(true)
            onBrewComplete()
            triggerHaptic('complete')
            if (!soundMuted) playGentleChime('complete')
          } else {
            triggerHaptic('step')
            if (!soundMuted) playGentleChime('step')
            setStepIndex(clock.stepIndex)
            setRemainingSec(clock.remainingSec)
            setIsRunning(clock.status === 'running')
          }
        } else {
          remainingRef.current = 0
          stepDeadlineMsRef.current = null
          setRemainingSec(0)
          setIsRunning(false)
          triggerHaptic('step')
          if (!soundMuted) playGentleChime('step')
        }
      } else {
        remainingRef.current = nextVal
        if (nextVal <= 3 && nextVal >= 1 && !soundMuted) {
          playGentleChime('countdown')
        }
        setRemainingSec(nextVal)
      }
    }

    const timer = window.setInterval(syncClock, 250)
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncClock()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [autoAdvance, coffee.steps, isComplete, isRunning, onBrewComplete, soundMuted, stepIndex])

  // Keep mobile/tablet screen awake during active countdown (and re-acquire on tab return)
  useEffect(() => {
    if (!isRunning || isComplete) return
    let cancelled = false
    let sentinel: { released?: boolean; release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & {
      wakeLock?: {
        request: (type: 'screen') => Promise<{ released?: boolean; release: () => Promise<void> }>
      }
    }

    const requestLock = () => {
      if (sentinel && !sentinel.released) return
      nav.wakeLock
        ?.request('screen')
        .then((lock) => {
          if (cancelled) {
            lock.release().catch(() => {})
          } else {
            if (sentinel && sentinel !== lock && !sentinel.released) {
              sentinel.release().catch(() => {})
            }
            sentinel = lock
          }
        })
        .catch(() => {
          // Ignore if unsupported by browser
        })
    }

    requestLock()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestLock()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinel && !sentinel.released) {
        sentinel.release().catch(() => {})
      }
      sentinel = null
    }
  }, [isComplete, isRunning])

  // Keyboard shortcuts for PC/Web ergonomics (active only when studio hall is visible)
  useEffect(() => {
    if (!isActive) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return
      }
      if (isComplete) return

      if (e.code === 'Space' && currentStep.durationSec > 0) {
        e.preventDefault()
        toggleOrRestartTimer()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goToStep(stepIndex + 1, false)
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault()
        goToStep(stepIndex - 1, false)
      } else if ((e.key === 'r' || e.key === 'R') && currentStep.durationSec > 0) {
        e.preventDefault()
        resetCurrentStepTimer()
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        onToggleSoundMuted()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    currentStep.durationSec,
    goToStep,
    isActive,
    isComplete,
    onToggleSoundMuted,
    resetCurrentStepTimer,
    stepIndex,
    toggleOrRestartTimer,
  ])

  const stepDuration = currentStep.durationSec
  const stepProgress =
    stepDuration > 0
      ? Math.min(1, Math.max(0, (stepDuration - remainingSec) / stepDuration))
      : 1

  const ringRadius = 40
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - stepProgress)

  const currentTargetMl = scaled.scaleTarget(currentStep.targetWaterMl)
  const prevTargetMl = scaled.scaleTarget(prevStep?.targetWaterMl) ?? 0
  const nextStep = steps[stepIndex + 1]
  const nextTargetMl = scaled.scaleTarget(nextStep?.targetWaterMl)
  const beginnerCue = useMemo(
    () => buildBeginnerStepCue(coffee, currentStep, currentTargetMl, prevTargetMl),
    [coffee, currentStep, currentTargetMl, prevTargetMl]
  )

  // Speak step guidance aloud when hands-free voice guide is enabled and not globally muted
  useEffect(() => {
    if (!voiceGuide || soundMuted) {
      stopBrewSpeech()
      return
    }
    if (isComplete) {
      const tempPhrase =
        coffee.temperature === '冷饮'
          ? '请趁冰爽细品它的风味层次。'
          : coffee.temperature === '冷热分层'
            ? '请不搅拌大口细品它的冷热层次。'
            : '请趁热细品它的风味层次。'
      speakBrewPrompt(`恭喜，你的${coffee.name}已冲煮完成，${tempPhrase}`)
      return
    }
    if (isSimpleMode) {
      const durPhrase = currentStep.durationSec > 0 ? `，计时 ${currentStep.durationSec} 秒` : ''
      speakBrewPrompt(`第 ${stepIndex + 1} 步，${beginnerCue.headline}${durPhrase}。`)
      return
    }
    const targetPhrase = currentTargetMl ? `，目标累计液量 ${currentTargetMl} 毫升` : ''
    const durPhrase = currentStep.durationSec > 0 ? `，计时 ${currentStep.durationSec} 秒` : ''
    speakBrewPrompt(`第 ${stepIndex + 1} 步，${currentStep.title}${targetPhrase}${durPhrase}。`)
  }, [
    beginnerCue.headline,
    coffee.name,
    coffee.temperature,
    currentStep.durationSec,
    currentStep.title,
    currentTargetMl,
    isComplete,
    isSimpleMode,
    soundMuted,
    stepIndex,
    voiceGuide,
  ])

  useEffect(() => {
    return () => {
      stopBrewSpeech()
    }
  }, [])

  // Smooth real-time virtual scale readout during active pouring steps
  const liveScaleMl =
    currentTargetMl && currentStep.isPouring && stepDuration > 0 && (isRunning || stepProgress > 0)
      ? Math.round((prevTargetMl + (currentTargetMl - prevTargetMl) * stepProgress) * 10) / 10
      : currentTargetMl

  const pourRateMlPerSec =
    currentTargetMl &&
    currentStep.isPouring &&
    stepDuration > 0 &&
    currentTargetMl > prevTargetMl
      ? ((currentTargetMl - prevTargetMl) / stepDuration).toFixed(1)
      : null

  const togglePrepCheck = (item: string) => {
    if (!soundMuted) playGentleChime('tick')
    setPrepChecks((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    )
  }

  const totalRemainingSec = useMemo(() => {
    const upcoming = coffee.steps
      .slice(stepIndex + 1)
      .reduce((sum, s) => sum + s.durationSec, 0)
    return remainingSec + upcoming
  }, [coffee.steps, remainingSec, stepIndex])

  const totalTimedSec = useMemo(
    () => Math.max(1, coffee.steps.reduce((sum, s) => sum + s.durationSec, 0)),
    [coffee.steps]
  )

  const totalElapsedSec = useMemo(() => {
    const pastSec = coffee.steps
      .slice(0, stepIndex)
      .reduce((sum, s) => sum + s.durationSec, 0)
    const curElapsed =
      currentStep.durationSec > 0
        ? Math.max(0, currentStep.durationSec - remainingSec)
        : 0
    return pastSec + curElapsed
  }, [coffee.steps, currentStep.durationSec, remainingSec, stepIndex])

  const copyRecipeTimerRef = useRef<number | null>(null)
  const copyLinkTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyRecipeTimerRef.current) window.clearTimeout(copyRecipeTimerRef.current)
      if (copyLinkTimerRef.current) window.clearTimeout(copyLinkTimerRef.current)
    }
  }, [])

  const handleCopyStudioRecipe = async () => {
    const ok = await copyTextToClipboard(
      formatRecipeShareText(coffee, servings, tastePreset, tuning)
    )
    if (ok) {
      if (!soundMuted) playGentleChime('tick')
      setCopiedRecipe(true)
      if (copyRecipeTimerRef.current) window.clearTimeout(copyRecipeTimerRef.current)
      copyRecipeTimerRef.current = window.setTimeout(() => setCopiedRecipe(false), 2200)
    }
  }

  const handleCopyBrewLink = async () => {
    const url = buildShareUrl({ view: 'studio', brewCoffeeId: coffee.id })
    const ok = await copyTextToClipboard(url)
    if (ok) {
      if (!soundMuted) playGentleChime('tick')
      setCopiedLink(true)
      if (copyLinkTimerRef.current) window.clearTimeout(copyLinkTimerRef.current)
      copyLinkTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2200)
    }
  }

  const handleAppendTastingChip = (chip: string) => {
    if (!soundMuted) playGentleChime('tick')
    setTastingNote((prev) => {
      const trimmed = prev.trim()
      if (!trimmed) return chip
      if (trimmed.includes(chip)) return prev
      return `${trimmed}，${chip}`
    })
  }

  const currentYear = useMemo(() => new Date(completedAt).getFullYear(), [completedAt])

  const selectedStock = beanStocks.find((s) => s.bean.id === beanId)

  const handleSaveArchive = () => {
    const record: SavedBrewRecord = {
      recordId: `${coffee.id}-${Date.now()}`,
      catalogNumber: `#${currentYear}-${String(nextCatalogSeq).padStart(3, '0')}`,
      coffeeId: coffee.id,
      coffeeName: coffee.name,
      englishName: coffee.englishName,
      exhibitNo: coffee.exhibitNo,
      methodLabel: coffee.methodLabel,
      temperature: coffee.temperature,
      servings,
      tastePreset,
      doseGrams: scaled.doseGrams,
      waterMl: scaled.waterMl,
      milkMl: scaled.milkMl,
      waterTempC: scaled.waterTempC,
      rating,
      tastingNote,
      brewedAt: new Date().toISOString(),
      flavorNotes: coffee.flavorNotes,
      flavorProfile: coffee.flavorProfile,
      palette: coffee.palette,
      ...(selectedStock
        ? { beanId: selectedStock.bean.id, beanName: selectedStock.bean.name }
        : {}),
    }
    onSaveToArchive(record)
    setSavedRecord(record)
  }

  const deferredTastingNote = useDeferredValue(tastingNote)

  const previewRecord = useMemo<SavedBrewRecord>(() => {
    if (savedRecord) return savedRecord
    return {
      recordId: 'preview',
      catalogNumber: `#${currentYear}-${String(nextCatalogSeq).padStart(3, '0')}`,
      coffeeId: coffee.id,
      coffeeName: coffee.name,
      englishName: coffee.englishName,
      exhibitNo: coffee.exhibitNo,
      methodLabel: coffee.methodLabel,
      temperature: coffee.temperature,
      servings,
      tastePreset,
      doseGrams: scaled.doseGrams,
      waterMl: scaled.waterMl,
      milkMl: scaled.milkMl,
      waterTempC: scaled.waterTempC,
      rating,
      tastingNote: deferredTastingNote,
      brewedAt: completedAt,
      flavorNotes: coffee.flavorNotes,
      flavorProfile: coffee.flavorProfile,
      palette: coffee.palette,
    }
  }, [
    coffee,
    completedAt,
    currentYear,
    deferredTastingNote,
    nextCatalogSeq,
    rating,
    savedRecord,
    scaled.doseGrams,
    scaled.milkMl,
    scaled.waterMl,
    scaled.waterTempC,
    servings,
    tastePreset,
  ])

  const postcardPreviewUrl = useMemo(() => {
    if (!isComplete) return ''
    return renderPostcardDataUrl(previewRecord, postcardTheme)
  }, [isComplete, postcardTheme, previewRecord])

  const coffeeExtra = extras?.[coffee.id]

  return (
    <div className="view-enter">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isComplete
          ? `${coffee.name}已冲煮完成`
          : `第 ${stepIndex + 1} 步，共 ${coffee.steps.length} 步：${currentStep.title}`}
      </div>
      {/* Studio Top Bar */}
      <div className="studio-topbar">
        <div className="studio-topbar-heading">
          <p className="eyebrow" style={{ marginBottom: 4 }}>
            INTERACTIVE BREWING STUDIO · 沉浸式冲煮工坊
          </p>
          <h1 className="section-heading studio-coffee-title" style={{ margin: '0 0 8px' }}>
            {coffee.name}
          </h1>
          <div className="studio-switcher-row">
            <select
              id="studio-coffee-select"
              className="studio-coffee-select"
              aria-label="切换冲煮咖啡"
              value={coffee.id}
              onChange={(e) => {
                const found = byId.get(e.target.value)
                if (found) onChangeCoffee(found)
              }}
            >
              {grouped.map((group) => (
                <optgroup key={group.label} label={`${group.label}（${group.items.length} 款）`}>
                  {group.items.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.exhibitNo} · {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {onOpenQuickFinder && (
              <button
                id="studio-quick-switch-btn"
                type="button"
                className="icon-pill-btn"
                onClick={onOpenQuickFinder}
                title={`快速搜索 ${exhibits.length} 款馆藏换豆冲煮（⌘K / Ctrl+K）`}
              >
                <SearchIcon size={14} />
                <span>搜豆换杯</span>
              </button>
            )}
          </div>
        </div>

        <div className="studio-topbar-actions">
          <div className="brew-mode-switcher" role="group" aria-label="冲煮引导模式">
            <button
              id="studio-mode-simple-btn"
              type="button"
              className={`brew-mode-btn ${isSimpleMode ? 'active' : ''}`}
              onClick={() => handleChangeGuideMode('simple')}
              title="新手极简模式：家用勺/杯直观换算 + 大字号一步一指令"
            >
              🌱 新手极简
            </button>
            <button
              id="studio-mode-pro-btn"
              type="button"
              className={`brew-mode-btn ${!isSimpleMode ? 'active' : ''}`}
              onClick={() => handleChangeGuideMode('pro')}
              title="专业参数模式：实时电子秤流速、口味微调与全程时间轴"
            >
              ⚙ 专业参数
            </button>
          </div>

          <div className="serving-switcher" role="group" aria-label="调整杯数">
            {(isSimpleMode ? [1, 2] : [1, 1.5, 2]).map((s) => (
              <button
                key={s}
                type="button"
                className={`serving-btn ${servings === s ? 'active' : ''}`}
                onClick={() => onChangeServings(s)}
              >
                {s} 杯
              </button>
            ))}
          </div>

          <button
            id="studio-voice-btn"
            type="button"
            className={`icon-pill-btn ${voiceGuide ? 'active' : ''}`}
            onClick={() => setVoiceGuide((v) => !v)}
            title="开启中文语音播报每一步骤，彻底解放持壶双手"
          >
            <span>{voiceGuide ? '🎙 语音导引中' : isSimpleMode ? '🎙 听语音跟着做' : '🎙 语音播报'}</span>
          </button>

          <button
            id="studio-mute-btn"
            type="button"
            className={`icon-pill-btn studio-mute-btn ${soundMuted ? '' : 'active'}`}
            onClick={onToggleSoundMuted}
            title={soundMuted ? '开启全馆交互与计时提示音' : '静音全馆交互与计时提示音'}
          >
            <SoundIcon muted={soundMuted} size={16} />
            <span>{soundMuted ? '已静音' : '提示音'}</span>
          </button>

          {!isSimpleMode && (
            <>
              <button
                id="studio-autoadvance-btn"
                type="button"
                className={`icon-pill-btn ${autoAdvance ? 'active' : ''}`}
                onClick={() => setAutoAdvance((a) => !a)}
                title="开启后倒计时归零将自动切换到下一步并继续计时，解放持壶双手"
              >
                <span>{autoAdvance ? '✓ 自动连贯跳步' : '手动切步'}</span>
              </button>

              <button
                id="studio-copy-recipe-btn"
                type="button"
                className={`icon-pill-btn ${copiedRecipe ? 'active' : ''}`}
                onClick={handleCopyStudioRecipe}
                title="将当前杯数与口味档的完整参数复制为文字配方"
              >
                <span>{copiedRecipe ? '✓ 已复制配方' : '复制配方'}</span>
              </button>

              <button
                id="studio-copy-link-btn"
                type="button"
                className={`icon-pill-btn ${copiedLink ? 'active' : ''}`}
                onClick={handleCopyBrewLink}
                title="复制此款咖啡冲煮工坊的直达链接"
              >
                <span>{copiedLink ? '✓ 已复制链接' : '分享链接'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!isComplete && selectedStock && (
        <p className="studio-bean-banner">
          <span>
            正在使用豆仓的「{selectedStock.bean.name}」· 剩 {selectedStock.remainingGrams}g ·{' '}
            {getBeanFreshness(selectedStock.bean)?.label}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChangeBean('')}>
            取消关联
          </button>
        </p>
      )}

      {!isComplete && !isNeutralTuning(tuning) && (
        <p className="studio-bean-banner">
          <span>正在用我的配方 · {describeTuning(tuning)}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setTuning(NEUTRAL_TUNING)}
          >
            这杯用标准
          </button>
        </p>
      )}

      {/* Interactive Taste Customizer Strip (Pro mode, before completion) */}
      {!isComplete && !isSimpleMode && (
        <section className="taste-customizer-panel" aria-label="口味定制微调">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              口味微调向导 · 按你喜欢的风味动态调整粉量与水温
            </span>
            <span style={{ fontSize: '0.78rem', color: 'var(--brass-700)' }}>
              {scaled.coachNote}
            </span>
          </div>
          <div className="taste-preset-grid">
            {TASTE_PRESET_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`taste-preset-btn ${tastePreset === opt.id ? 'active' : ''}`}
                onClick={() => onChangeTastePreset(opt.id)}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{opt.label}</div>
                <div style={{ fontSize: '0.73rem', color: 'var(--espresso-600)' }}>
                  {opt.shortHint}
                </div>
              </button>
            ))}
          </div>
          <RecipeTuner
            coffee={coffee}
            scaled={scaled}
            tuning={tuning}
            savedTuning={savedTuning}
            onChange={setTuning}
            onSave={handleSaveTuning}
          />
        </section>
      )}

      {/* Completion Ceremony View */}
      {isComplete ? (
        <section className="ceremony-card ceremony-celebrate" aria-label="冲煮完成出杯仪式">
          <div className="ceremony-confetti" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p className="eyebrow">MUSEUM POSTCARD PREVIEW · 实时纪念卡预览</p>
            {postcardPreviewUrl ? (
              <div className="postcard-preview-frame">
                <img
                  src={postcardPreviewUrl}
                  alt={`${coffee.name} 馆藏品鉴明信片预览`}
                />
              </div>
            ) : (
              <FlavorRadar profile={coffee.flavorProfile} size={210} />
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 8,
                flexWrap: 'wrap',
                marginTop: 14,
              }}
            >
              {POSTCARD_THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`theme-swatch-btn ${postcardTheme === t.id ? 'active' : ''}`}
                  onClick={() => setPostcardTheme(t.id)}
                >
                  <span className="swatch-dot" style={{ background: t.swatch }} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="tag tag-brass mono" style={{ marginBottom: 10 }}>
              {savedRecord
                ? `馆藏编号 ${savedRecord.catalogNumber}`
                : `${coffee.exhibitNo} · 新鲜出杯`}
            </span>
            <h2 className="section-heading">
              恭喜！你的「{coffee.name}」已制作完成
            </h2>
            <p className="section-lead" style={{ marginBottom: 14 }}>
              本次采用 {scaled.doseGrams}g 咖啡粉、{scaled.waterMl}ml 萃取液
              {scaled.milkMl ? ` 与 ${scaled.milkMl}ml ${coffee.recipe.milkLabel ?? '牛奶'}` : ''}
              ，在 {scaled.waterTempC}°C 水温下完成萃取。趁最佳赏味期细品它的风味层次：
            </p>

            {coffeeExtra && (
              <div className="specimen-extra-meta" style={{ marginBottom: 16 }}>
                <span>🍰 推荐甜点搭档：{coffeeExtra.pairing}</span>
                <span>🌡 最佳赏味期：{coffeeExtra.tastingWindow}</span>
              </div>
            )}

            <div className="pill-row" style={{ marginBottom: 20 }}>
              {coffee.flavorNotes.map((note) => (
                <span key={note} className="tag tag-brass">
                  {note}
                </span>
              ))}
            </div>

            <TasteFeedback
              coffee={coffee}
              brewedTuning={tuning}
              savedTuning={savedTuning}
              onSave={handleSaveTuning}
            />

            {!savedRecord ? (
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                  为这一杯打分（左侧明信片会实时同步你的星级与手记）
                </div>
                <div className="star-row" role="radiogroup" aria-label="风味评分">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={star === rating}
                      className={`star-btn ${star <= rating ? 'active' : ''}`}
                      onClick={() => setRating(star)}
                      aria-label={`${star} 星`}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <div className="pill-row" style={{ marginBottom: 10 }} aria-label="快捷品鉴风味词">
                  {QUICK_TASTING_CHIPS.map((chip) => {
                    const selected = tastingNote.includes(chip)
                    return (
                      <button
                        key={chip}
                        type="button"
                        className={`mood-pill ${selected ? 'active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => handleAppendTastingChip(chip)}
                      >
                        + {chip}
                      </button>
                    )
                  })}
                </div>

                <textarea
                  id="tasting-note-input"
                  className="tasting-textarea"
                  placeholder="写一句今天的品鉴手记，或点击上方风味短签一键组合…"
                  value={tastingNote}
                  onChange={(e) => setTastingNote(e.target.value)}
                />

                {beanStocks.length > 0 && (
                  <div className="studio-bean-link">
                    <label htmlFor="studio-bean-select">这一杯用的豆子</label>
                    <select
                      id="studio-bean-select"
                      className="studio-coffee-select"
                      value={selectedStock ? beanId : ''}
                      onChange={(e) => onChangeBean(e.target.value)}
                    >
                      <option value="">不从豆仓扣除</option>
                      {beanStocks.map(({ bean, remainingGrams }) => (
                        <option key={bean.id} value={bean.id}>
                          {bean.name} · 剩 {remainingGrams}g
                        </option>
                      ))}
                    </select>
                    {selectedStock && (
                      <small>
                        {selectedStock.remainingGrams >= scaled.doseGrams
                          ? `收藏后扣除 ${scaled.doseGrams}g`
                          : `豆仓只剩 ${selectedStock.remainingGrams}g，少于本次 ${scaled.doseGrams}g，可到豆仓校准余量`}
                      </small>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
                  <button
                    id="save-archive-btn"
                    type="button"
                    className="btn btn-brass btn-lg"
                    onClick={handleSaveArchive}
                  >
                    收入我的咖啡馆藏
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => downloadTastingPostcard(previewRecord, postcardTheme)}
                  >
                    直接导出 PNG 明信片
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={restartBrew}
                  >
                    重新冲煮一杯
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: 18,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--sage-100)',
                  border: '1px solid rgba(79, 103, 83, 0.25)',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--sage-600)', marginBottom: 6 }}>
                  ✓ 已永久收入「我的馆藏」 · 编号 {savedRecord.catalogNumber}
                </div>
                <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--espresso-800)' }}>
                  可在左侧切换四种复古纸张主题并导出高清纪念明信片，或前往馆藏陈列室查看已解锁徽章。
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    id="export-postcard-btn"
                    type="button"
                    className="btn btn-primary"
                    onClick={() => downloadTastingPostcard(savedRecord, postcardTheme)}
                  >
                    下载当前主题明信片
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={onGoArchive}
                  >
                    前往我的馆藏
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={restartBrew}
                  >
                    再冲一杯
                  </button>
                </div>
              </div>
            )}

            {/* Next Cup Discovery: 3 Similar Flavor Exhibits */}
            {similarNextExhibits.length > 0 && (
              <div className="completion-next-box" aria-label="下一杯相近风味推荐">
                <div className="completion-next-head">
                  <span>✦ 喜欢这一杯的风味？下次试试这 3 款同系馆藏</span>
                </div>
                <div className="completion-next-list">
                  {similarNextExhibits.map(({ coffee: nextCup, similarity }) => (
                    <button
                      key={nextCup.id}
                      type="button"
                      className="completion-next-item"
                      onClick={() => onChangeCoffee(nextCup)}
                    >
                      <CupEmblem
                        method={nextCup.method}
                        liquid={nextCup.palette.liquid}
                        crema={nextCup.palette.crema}
                      />
                      <span className="completion-next-meta">
                        <strong>{nextCup.name}</strong>
                        <small>
                          {nextCup.methodLabel} · 风味契合 {similarity}%
                        </small>
                      </span>
                      <span className="mono completion-next-go">去冲 →</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        /* Active Step-by-Step Studio Workspace */
        <section className="studio-grid" aria-label="分步冲煮引导">
          {/* Left Visual Stage */}
          <div className="stage-card">
            <div className="stage-visual-box">
              <div className="stage-live-badges">
                <span className="tag tag-brass">{coffee.methodLabel}</span>
                <span className="tag mono">
                  步骤 {stepIndex + 1} / {coffee.steps.length}
                </span>
              </div>

              <BrewAnimation
                coffee={coffee}
                step={currentStep}
                prevVisualLevel={prevStep?.visualLevel}
                isRunning={isRunning}
                stepProgress={stepProgress}
              />

              {!isSimpleMode && (
                <div
                  style={{
                    fontSize: '0.82rem',
                    color: 'var(--espresso-600)',
                    marginTop: 6,
                  }}
                >
                  研磨建议：{coffee.recipe.grindDesc}
                  {grindNote && ` · ${grindNote}`}
                </div>
              )}
            </div>

            {isSimpleMode ? (
              stepIndex > 0 && !prepExpanded ? (
                <button
                  id="studio-prep-compact-btn"
                  type="button"
                  className="beginner-prep-compact-bar"
                  onClick={() => setPrepExpanded(true)}
                  aria-expanded={false}
                >
                  <span className="beginner-prep-compact-text">
                    📋 <strong>备料速查：</strong>
                    {beginnerSummary.spoonText} · {beginnerSummary.waterText} · 约 {scaled.waterTempC}°C
                  </span>
                  <span className="beginner-prep-compact-toggle">展开 ▾</span>
                </button>
              ) : (
                <>
                  {stepIndex > 0 && (
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                        onClick={() => setPrepExpanded(false)}
                      >
                        收起备料卡 ▴
                      </button>
                    </div>
                  )}
                  <div className="beginner-prep-strip" aria-label="家用无秤直观备料参考">
                    <div className="beginner-prep-tile">
                      <span className="beginner-prep-k">🥄 咖啡粉用量</span>
                      <span className="beginner-prep-v">{beginnerSummary.spoonText}</span>
                      <span className="beginner-prep-sub mono">参考克重 {scaled.doseGrams} g</span>
                    </div>
                    <div className="beginner-prep-tile">
                      <span className="beginner-prep-k">💧 用水参考</span>
                      <span className="beginner-prep-v">{beginnerSummary.waterText}</span>
                      <span className="beginner-prep-sub mono">总水量 {scaled.waterMl} ml</span>
                    </div>
                    <div className="beginner-prep-tile">
                      <span className="beginner-prep-k">🔥 水温怎么控</span>
                      <span className="beginner-prep-v">{beginnerSummary.tempText}</span>
                      <span className="beginner-prep-sub mono">约 {scaled.waterTempC} °C</span>
                    </div>
                    <div className="beginner-prep-tile">
                      <span className="beginner-prep-k">🧂 磨豆粗细</span>
                      <span className="beginner-prep-v">{beginnerSummary.grindText}</span>
                      <span className="beginner-prep-sub">
                        {coffee.recipe.grindDesc}
                        {grindNote && ` · ${grindNote}`}
                      </span>
                    </div>
                    {beginnerSummary.milkText && (
                      <div className="beginner-prep-tile">
                        <span className="beginner-prep-k">🥛 奶液 / 辅料</span>
                        <span className="beginner-prep-v">{beginnerSummary.milkText}</span>
                        {scaled.milkMl ? (
                          <span className="beginner-prep-sub mono">约 {scaled.milkMl} ml</span>
                        ) : null}
                      </div>
                    )}
                    {beginnerSummary.iceText && (
                      <div className="beginner-prep-tile">
                        <span className="beginner-prep-k">🧊 冰块准备</span>
                        <span className="beginner-prep-v">{beginnerSummary.iceText}</span>
                        {scaled.iceGrams ? (
                          <span className="beginner-prep-sub mono">约 {scaled.iceGrams} g</span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className="beginner-zero-scale-tip" role="note">
                    <strong>💡 没电子秤也能冲好：</strong>
                    {beginnerSummary.zeroScaleTip}
                  </div>
                </>
              )
            ) : (
              <>
                <div className="scale-readout-bar four-col" aria-label="实时电子秤与水温参数">
                  <div>
                    <span className="scale-cell-label">咖啡粉量</span>
                    <span className="scale-cell-val">{scaled.doseGrams} g</span>
                  </div>
                  <div>
                    <span className="scale-cell-label">
                      {typeof liveScaleMl === 'number' && isRunning && currentStep.isPouring
                        ? '实时跟随秤重'
                        : currentTargetMl
                          ? '本步目标累计'
                          : '目标总液量'}
                    </span>
                    <span className="scale-cell-val">
                      {typeof liveScaleMl === 'number' ? `${liveScaleMl} ml` : `${scaled.waterMl} ml`}
                    </span>
                  </div>
                  <div>
                    <span className="scale-cell-label">
                      {pourRateMlPerSec
                        ? `本段 +${Math.max(0, (currentTargetMl ?? 0) - prevTargetMl)}ml`
                        : '建议总耗时'}
                    </span>
                    <span className="scale-cell-val">
                      {pourRateMlPerSec
                        ? `${pourRateMlPerSec} ml/s`
                        : formatSeconds(totalTimedSec)}
                    </span>
                  </div>
                  <div>
                    <span className="scale-cell-label">建议水温</span>
                    <span className="scale-cell-val">{scaled.waterTempC} °C</span>
                  </div>
                </div>

                <div className="brew-timeline-box" aria-label="萃取节奏总览时间轴">
                  <div className="brew-timeline-head">
                    <span>全程萃取时间轴</span>
                    <span className="mono">
                      已用 {formatSeconds(totalElapsedSec)} / 总长 {formatSeconds(totalTimedSec)} · 剩余 {formatSeconds(totalRemainingSec)}
                    </span>
                  </div>
                  <div className="brew-timeline-bar">
                    {coffee.steps.map((s, idx) => {
                      const weight = s.durationSec > 0 ? Math.max(14, (s.durationSec / totalTimedSec) * 100) : 14
                      const stepTarget = scaled.scaleTarget(s.targetWaterMl)
                      return (
                        <button
                          key={s.id}
                          type="button"
                          className={`brew-timeline-seg ${
                            idx < stepIndex ? 'done' : idx === stepIndex ? 'active' : ''
                          }`}
                          style={{ flexGrow: weight }}
                          title={`${s.title} (${s.durationSec > 0 ? `${s.durationSec}s` : '准备'}${
                            stepTarget ? ` · 目标 ${stepTarget}ml` : ''
                          })`}
                          onClick={() => goToStep(idx, false)}
                        >
                          <span className="mono">{s.durationSec > 0 ? `${s.durationSec}s` : '备'}</span>
                          {stepTarget ? <small className="mono">{stepTarget}ml</small> : null}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 12,
                    fontSize: '0.78rem',
                    color: 'var(--espresso-400)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <span>
                    水温：{scaled.waterTempC}°C · 粉水比 {coffee.recipe.ratioLabel}
                  </span>
                  <span>快捷键：空格计时 · ←/→ 切步 · R 重置 · M 静音</span>
                </div>
              </>
            )}
          </div>

          {/* Right Coach Instructions & Real-time Timer */}
          <div className="coach-card">
            <div className="step-progress-rail" aria-label="步骤进度条">
              {coffee.steps.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.title}
                  className={`step-rail-seg ${
                    idx < stepIndex ? 'done' : idx === stepIndex ? 'current' : ''
                  }`}
                  onClick={() => goToStep(idx, false)}
                />
              ))}
            </div>

            <div className="active-step-header">
              <div>
                <div className="step-index-tag">
                  {isSimpleMode
                    ? `第 ${stepIndex + 1} 步 / 共 ${coffee.steps.length} 步`
                    : `STEP ${String(stepIndex + 1).padStart(2, '0')} OF ${String(coffee.steps.length).padStart(2, '0')}`}
                </div>
                <h2 className="step-title">{currentStep.title}</h2>
              </div>
              {currentTargetMl ? (
                <span className="tag tag-brass mono">
                  {isSimpleMode ? `累计约 ${currentTargetMl} ml` : `目标 ${currentTargetMl} ml`}
                </span>
              ) : (
                <span className="tag">准备阶段</span>
              )}
            </div>

            {isSimpleMode ? (
              <div className="beginner-action-hero" aria-label="当前一步动作指引">
                <span className="beginner-action-badge">{beginnerCue.badge}</span>
                <p className="beginner-action-headline">{beginnerCue.headline}</p>
                <p className="beginner-action-pace">{beginnerCue.paceTip}</p>
                {beginnerCue.deltaWaterText && (
                  <div className="beginner-delta-pill">
                    <span>💧</span>
                    <span>{beginnerCue.deltaWaterText}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="step-instruction">{currentStep.instruction}</p>
            )}

            {/* Interactive Step Timer */}
            {currentStep.durationSec > 0 ? (
              <div className="timer-panel">
                <div className="timer-ring-wrap">
                  <svg
                    width="96"
                    height="96"
                    viewBox="0 0 96 96"
                    style={{ transform: 'rotate(-90deg)' }}
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="var(--paper-warm)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke={remainingSec === 0 ? 'var(--sage-600)' : 'var(--brass-600)'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      style={{ transition: 'stroke-dashoffset 0.35s linear' }}
                    />
                  </svg>
                  <span className="timer-ring-text">{formatSeconds(remainingSec)}</span>
                </div>

                <div className="timer-controls">
                  <div style={{ fontSize: '0.84rem', color: 'var(--espresso-600)' }}>
                    {remainingSec === 0
                      ? '✓ 这一步已经完成！点击按钮轻松进入下一步'
                      : isRunning
                        ? isSimpleMode
                          ? '正在贴心计时中，按上方大字提示稳稳操作就好…'
                          : pourRateMlPerSec
                            ? `正在实时导引注水（保持约 ${pourRateMlPerSec} ml/s 稳定水流）…`
                            : '正在稳定计时中，保持呼吸与节奏…'
                        : isSimpleMode
                          ? `本步只需 ${currentStep.durationSec} 秒，准备好就点下方按钮`
                          : `建议本步耗时 ${currentStep.durationSec} 秒，准备好即可开始计时`}
                  </div>
                  {isSimpleMode ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                      <button
                        id="studio-timer-toggle-btn"
                        type="button"
                        className={`btn beginner-big-cta ${
                          isRunning ? 'btn-brass' : 'btn-primary'
                        }`}
                        onClick={() => {
                          if (remainingSec === 0) {
                            goToStep(stepIndex + 1, autoAdvance)
                          } else {
                            toggleOrRestartTimer()
                          }
                        }}
                      >
                        {isRunning
                          ? '⏸ 暂停倒计时'
                          : remainingSec === 0
                            ? stepIndex === coffee.steps.length - 1
                              ? '✓ 完成了 · 迎接出杯 →'
                              : '✓ 这一步已完成 · 进入下一步 →'
                            : `▶ 开始倒计时（${currentStep.durationSec} 秒）`}
                      </button>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={resetCurrentStepTimer}
                        >
                          ↺ 重新计时
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => nudgeRemainingSec(10)}
                        >
                          +10 秒多泡会儿
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="timer-btn-row">
                      <button
                        id="studio-timer-toggle-btn"
                        type="button"
                        className={`btn btn-sm ${isRunning ? 'btn-brass' : 'btn-primary'}`}
                        onClick={toggleOrRestartTimer}
                      >
                        {isRunning ? '暂停计时' : remainingSec === 0 ? '重新计时' : '开始计时'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={resetCurrentStepTimer}
                      >
                        重置
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => nudgeRemainingSec(-10)}
                      >
                        -10 秒
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => nudgeRemainingSec(10)}
                      >
                        +10 秒
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="timer-panel" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>
                    {isSimpleMode ? '开冲前 3 件小事（点一点打勾）' : '准备阶段 · 备料确认清单'}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--espresso-600)' }}>
                    {isSimpleMode
                      ? '不用追求 100% 精确，准备好就点下方按钮开始倒计时：'
                      : '可逐项勾选确认准备就绪，随后点击下方“下一步操作”进入实时计时：'}
                  </div>
                </div>
                <div className="prep-checklist">
                  {(isSimpleMode
                    ? [
                        { id: 'dose', label: `舀好 ${beginnerSummary.spoonText}` },
                        { id: 'preheat', label: getPrepEquipmentCheckLabel(coffee.method, true) },
                        { id: 'water', label: beginnerSummary.tempText },
                      ]
                    : [
                        { id: 'dose', label: `称取 ${scaled.doseGrams}g 粉` },
                        { id: 'preheat', label: getPrepEquipmentCheckLabel(coffee.method, false) },
                        {
                          id: 'water',
                          label:
                            scaled.waterTempC <= 15
                              ? '备好冰水/冰块'
                              : `水温备至 ${scaled.waterTempC}°C`,
                        },
                      ]
                  ).map((item) => {
                    const checked = prepChecks.includes(item.id)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`prep-check-btn ${checked ? 'checked' : ''}`}
                        onClick={() => togglePrepCheck(item.id)}
                      >
                        <span>{checked ? '✓' : '○'}</span>
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
                {isSimpleMode && (
                  <button
                    id="studio-next-step-btn"
                    type="button"
                    className="btn btn-primary beginner-big-cta"
                    style={{ marginTop: 6 }}
                    onClick={() => goToStep(stepIndex + 1, autoAdvance)}
                  >
                    准备好了 · 开始计时冲煮 →
                  </button>
                )}
              </div>
            )}

            {nextStep && (
              <div className="next-step-preview-bar" aria-label="下一步操作预告">
                <span>
                  <span className="next-step-preview-tag">下一步预告</span>
                  {nextStep.title}
                </span>
                <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--espresso-600)' }}>
                  {nextTargetMl ? `目标 ${nextTargetMl} ml` : ''}
                  {nextTargetMl && nextStep.durationSec > 0 ? ' · ' : ''}
                  {nextStep.durationSec > 0 ? `${nextStep.durationSec}s` : ''}
                </span>
              </div>
            )}

            {!isSimpleMode && (
              <div className="barista-tip-box">
                <strong>咖啡师防翻车秘诀：</strong>
                {currentStep.baristaTip}
              </div>
            )}

            {isSimpleMode && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                <button
                  id="studio-toggle-outline-btn"
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setShowStepsOutline((v) => !v)}
                >
                  {showStepsOutline
                    ? '📋 收起全部步骤 ↑'
                    : `📋 查看全部 ${coffee.steps.length} 步流程 ↓`}
                </button>
                <button
                  id="studio-beginner-sos-btn"
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowBeginnerSos((v) => !v)}
                >
                  {showBeginnerSos ? '收起新手急救 ↑' : '❓ 怕翻车 / 口味不对？新手急救'}
                </button>
              </div>
            )}

            {isSimpleMode && showBeginnerSos && (
              <div className="beginner-sos-panel" role="region" aria-label="新手口味急救指南">
                <div>
                  <strong>🍋 喝起来偏酸 / 发涩？</strong>
                  下次倒水慢一点，或把豆子磨细一格、水刚烧开晾 20 秒就冲。
                </div>
                <div>
                  <strong>☕ 喝起来太苦 / 发焦？</strong>
                  下次水烧开后多晾 30 秒降温，或者少放半勺咖啡粉、缩短浸泡时间。
                </div>
                <div>
                  <strong>💧 喝起来太淡像白水？</strong>
                  下次多加半勺咖啡粉，或者少倒一点水（约少倒 1/5 杯）。
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
                  <span style={{ color: 'var(--espresso-600)', fontSize: '0.78rem' }}>
                    本步进阶秘诀：{currentStep.baristaTip}
                  </span>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {onOpenTroubleshoot && (
                      <button
                        id="studio-sos-troubleshoot-btn"
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={onOpenTroubleshoot}
                      >
                        🔬 深度翻车诊断室 →
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleChangeGuideMode('pro')}
                    >
                      切换 ⚙ 专业参数微调
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step Outline (always shown in Pro Mode; collapsible in Simple Mode) */}
            {(!isSimpleMode || showStepsOutline) && (
              <div className="steps-outline-list" aria-label="全部步骤总览">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`step-outline-item ${
                      idx === stepIndex ? 'current' : idx < stepIndex ? 'done' : ''
                    }`}
                    onClick={() => goToStep(idx, false)}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        className="mono"
                        style={{ fontSize: '0.78rem', color: 'var(--brass-700)' }}
                      >
                        {idx < stepIndex ? '✓' : String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        style={{
                          fontSize: '0.9rem',
                          fontWeight: idx === stepIndex ? 600 : 400,
                        }}
                      >
                        {s.title}
                      </span>
                    </span>
                    <span
                      className="mono"
                      style={{ fontSize: '0.78rem', color: 'var(--espresso-600)' }}
                    >
                      {s.durationSec > 0 ? `${s.durationSec}s` : '准备'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {(!isSimpleMode || currentStep.durationSec > 0 || stepIndex > 0) && (
              <div className="studio-nav-footer">
                <button
                  id="studio-prev-step-btn"
                  type="button"
                  className="btn btn-outline"
                  disabled={stepIndex === 0}
                  style={{ opacity: stepIndex === 0 ? 0.45 : 1 }}
                  onClick={() => goToStep(stepIndex - 1, false)}
                >
                  ← 上一步
                </button>

                {!(isSimpleMode && currentStep.durationSec === 0) && (
                  <button
                    id="studio-next-step-btn"
                    type="button"
                    className={`btn ${isSimpleMode ? 'btn-outline' : 'btn-primary btn-lg'}`}
                    onClick={() =>
                      goToStep(
                        stepIndex + 1,
                        stepIndex === 0 && autoAdvance
                      )
                    }
                  >
                    {stepIndex === coffee.steps.length - 1
                      ? '完成冲煮 · 迎接出杯 →'
                      : isSimpleMode
                        ? '直接跳到下一步 →'
                        : stepIndex === 0 && autoAdvance
                          ? '开始冲煮并启动计时 →'
                          : '下一步操作 →'}
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Mobile-only Sticky One-Handed Brew Control Bar */}
      {!isComplete && isActive && (
        <div
          className="studio-mobile-sticky-bar"
          role="region"
          aria-label="手机端单手快捷冲煮控制栏"
        >
          <div className="studio-mobile-sticky-info">
            <span className="studio-mobile-sticky-step mono">
              第 {stepIndex + 1}/{coffee.steps.length} 步
            </span>
            <span className="studio-mobile-sticky-title">
              {currentStep.durationSec > 0 ? formatSeconds(remainingSec) : currentStep.title}
            </span>
          </div>
          <div className="studio-mobile-sticky-actions">
            {currentStep.durationSec > 0 && (
              <button
                type="button"
                className={`btn btn-sm ${isRunning ? 'btn-brass' : 'btn-primary'}`}
                onClick={() => {
                  if (remainingSec === 0) {
                    goToStep(stepIndex + 1, autoAdvance)
                  } else {
                    toggleOrRestartTimer()
                  }
                }}
              >
                {isRunning ? '⏸ 暂停' : remainingSec === 0 ? '下一步 →' : '▶ 计时'}
              </button>
            )}
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => goToStep(stepIndex + 1, stepIndex === 0 && autoAdvance)}
            >
              {stepIndex === coffee.steps.length - 1 ? '完成出杯' : '下一步 →'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
})
