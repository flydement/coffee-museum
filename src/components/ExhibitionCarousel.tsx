import { memo, useEffect, useMemo, useRef, useState } from 'react'

const HERO_EXHIBITION_SLIDES = [
  {
    id: 'pour-over',
    src: './images/coffee-museum-hero.webp',
    caption: '常设展 · 01 — 萃取器具与风味地图',
    alt: '拾光咖啡博物馆常设展 01：手冲铜壶、玻璃滤杯、拉花陶瓷杯与咖啡果枝',
  },
  {
    id: 'espresso-moka',
    src: './images/exhibition-espresso-moka.webp',
    caption: '常设展 · 02 — 意式浓缩与复古摩卡馆',
    alt: '拾光咖啡博物馆常设展 02：八角复古摩卡壶、双流意式浓缩手柄与咖啡樱桃枝',
  },
  {
    id: 'coldbrew-iced',
    src: './images/exhibition-coldbrew-iced.webp',
    caption: '常设展 · 03 — 京都冰滴与柑橘特调馆',
    alt: '拾光咖啡博物馆常设展 03：京都慢萃冰滴塔、球冰冷萃与鲜橙迷迭香特调',
  },
  {
    id: 'syphon-kissaten',
    src: './images/exhibition-syphon-kissaten.webp',
    caption: '常设展 · 04 — 昭和吃茶与虹吸真空剧场',
    alt: '拾光咖啡博物馆常设展 04：玻璃虹吸真空壶、酒精灯、昭和吃茶馆木质吧台与香料咖啡枝',
  },
  {
    id: 'turkish-atlas',
    src: './images/exhibition-turkish-atlas.webp',
    caption: '常设展 · 05 — 千年铜壶与世界咖啡种植带',
    alt: '拾光咖啡博物馆常设展 05：手工锻打土耳其铜壶、复古手摇磨豆机、绿豆蔻与世界咖啡地图',
  },
] as const

const HERO_SLIDE_INTERVAL_MS = 4500

export const ExhibitionCarousel = memo(function ExhibitionCarousel() {
  const [slideTrackIdx, setSlideTrackIdx] = useState(0)
  const [slideAnimate, setSlideAnimate] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const frameRef = useRef<HTMLDivElement>(null)
  const carouselPaused = hovered || focused || paused || !visible

  useEffect(() => {
    if (!frameRef.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(frameRef.current)
    return () => observer.disconnect()
  }, [])

  const [tabHidden, setTabHidden] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  )
  const touchStartXRef = useRef<number | null>(null)

  const slideCount = HERO_EXHIBITION_SLIDES.length
  const activeSlideIdx = slideTrackIdx % slideCount
  const activeSlide = HERO_EXHIBITION_SLIDES[activeSlideIdx]
  const carouselTrackSlides = useMemo(
    () => [...HERO_EXHIBITION_SLIDES, HERO_EXHIBITION_SLIDES[0]],
    []
  )

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onMotionChange)
    return () => mq.removeEventListener('change', onMotionChange)
  }, [])

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (carouselPaused || tabHidden || prefersReducedMotion) return
    const timer = window.setTimeout(() => {
      setSlideAnimate(true)
      setSlideTrackIdx((prev) => (prev >= slideCount ? 1 : prev + 1))
    }, HERO_SLIDE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [carouselPaused, prefersReducedMotion, slideCount, slideTrackIdx, tabHidden])

  const handleSlideTransitionEnd = () => {
    if (slideTrackIdx === slideCount) {
      setSlideAnimate(false)
      setSlideTrackIdx(0)
    }
  }

  const handleStepSlide = (delta: 1 | -1) => {
    if (prefersReducedMotion) {
      setSlideAnimate(false)
      setSlideTrackIdx((prev) => (prev + delta + slideCount) % slideCount)
      return
    }
    setSlideAnimate(true)
    setSlideTrackIdx((prev) => {
      const normalized = prev % slideCount
      if (delta === 1) return normalized + 1
      return normalized === 0 ? slideCount - 1 : normalized - 1
    })
  }

  const handleJumpSlide = (targetIndex: number) => {
    setSlideAnimate(!prefersReducedMotion)
    setSlideTrackIdx(targetIndex)
  }

  return (
    <div
      className="hero-artwork-frame"
      ref={frameRef}
      onPointerEnter={(e) => setHovered(e.pointerType === 'mouse')}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current
        const endX = e.changedTouches[0]?.clientX ?? null
        if (startX !== null && endX !== null) {
          const diff = startX - endX
          if (Math.abs(diff) > 36) {
            handleStepSlide(diff > 0 ? 1 : -1)
          }
        }
        touchStartXRef.current = null
      }}
      role="group"
      aria-roledescription="carousel"
      aria-label="拾光咖啡博物馆常设展轮播插画"
    >
      <div className="hero-carousel-viewport">
        <div
          className="hero-carousel-track"
          style={{
            transform: `translate3d(-${slideTrackIdx * 100}%, 0, 0)`,
            transition: slideAnimate
              ? 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
          onTransitionEnd={handleSlideTransitionEnd}
        >
          {carouselTrackSlides.map((slide, idx) => (
            <div key={`${slide.id}-${idx}`} className="hero-carousel-slide" aria-hidden={idx !== slideTrackIdx}>
              <img
                src={slide.src}
                alt={slide.alt}
                width={1376}
                height={768}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding={idx === 0 ? 'sync' : 'async'}
                fetchPriority={idx === 0 ? 'high' : 'low'}
                draggable={false}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          className="hero-carousel-arrow prev"
          aria-label="上一张常设展插画"
          onClick={() => handleStepSlide(-1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="hero-carousel-arrow next"
          aria-label="下一张常设展插画"
          onClick={() => handleStepSlide(1)}
        >
          ›
        </button>

        <span className="hero-carousel-counter mono" aria-hidden="true">
          {String(activeSlideIdx + 1).padStart(2, '0')} /{' '}
          {String(slideCount).padStart(2, '0')}
        </span>
      </div>

      <div className="hero-artwork-caption">
        <span key={activeSlide.id} className="hero-caption-title">
          {activeSlide.caption}
        </span>
        <div className="hero-carousel-controls">
          <div className="hero-carousel-dots" role="group" aria-label="切换常设展插画">
            {HERO_EXHIBITION_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-pressed={activeSlideIdx === idx}
                aria-label={slide.caption}
                className={`hero-dot-btn ${activeSlideIdx === idx ? 'active' : ''}`}
                onClick={() => handleJumpSlide(idx)}
              />
            ))}
          </div>
          {!prefersReducedMotion && (
            <button
              className="hero-playback"
              type="button"
              aria-label={paused ? '继续轮播' : '暂停轮播'}
              onClick={() => {
                setPaused(!paused)
                if (paused) {
                  setFocused(false)
                  setHovered(false)
                }
              }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d={paused ? 'M4 2L14 8L4 14Z' : 'M4 2H7V14H4ZM9 2H12V14H9Z'} />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  )
})
