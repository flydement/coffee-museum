import { type CSSProperties, memo } from 'react'
import type { CoffeeExhibit } from '../../types/coffee'
import { isNewArrival } from '../../utils/catalogIndex'
import { BookmarkHeartIcon, CupEmblem } from '../Icons'

interface ExhibitCardProps {
  coffee: CoffeeExhibit
  equipLabel: string
  isUnlocked: boolean
  wished: boolean
  inCompare: boolean
  onInspect: (coffee: CoffeeExhibit) => void
  onStartBrew: (coffee: CoffeeExhibit) => void
  onToggleWishlist: (coffeeId: string) => void
  onToggleCompare: (coffeeId: string) => void
}

/**
 * Memoized gallery card.
 *
 * Before v7.0 the card markup was inlined in the `visibleExhibits.map(...)` body, so toggling the
 * wishlist or compare tray re-rendered every visible card. With `memo` + stable callbacks only the
 * affected card re-renders, and `content-visibility` (see styles/gallery.css) skips off-screen
 * layout work for the full grid.
 */
export const ExhibitCard = memo(function ExhibitCard({
  coffee,
  equipLabel,
  isUnlocked,
  wished,
  inCompare,
  onInspect,
  onStartBrew,
  onToggleWishlist,
  onToggleCompare,
}: ExhibitCardProps) {
  return (
    <article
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
          {coffee.exhibitNo}
          {isNewArrival(coffee) && <span className="new-arrival-tag">新</span>}
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          {isUnlocked ? (
            <span className="tag tag-sage">已点亮</span>
          ) : (
            <span className="tag">{coffee.recipe.difficulty}</span>
          )}
          <button
            type="button"
            className={`mood-pill ${inCompare ? 'active' : ''}`}
            style={{ padding: '3px 8px', fontSize: '0.72rem' }}
            onClick={() => onToggleCompare(coffee.id)}
            title="加入双豆风味对比"
          >
            {inCompare ? '✓ 对比中' : '+ 对比'}
          </button>
          <button
            type="button"
            className="wishlist-icon-btn"
            aria-label={wished ? '移出想喝清单' : '加入想喝清单'}
            onClick={() => onToggleWishlist(coffee.id)}
          >
            <BookmarkHeartIcon saved={wished} size={14} />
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
        <div style={{ minWidth: 0 }}>
          <h2 className="exhibit-title">{coffee.name}</h2>
          <p className="exhibit-en">
            {coffee.englishName} · {coffee.storyYear}
          </p>
        </div>
      </div>

      <p className="exhibit-subtitle">{coffee.curatorNote}</p>

      <div className="pill-row">
        <span className="tag tag-brass">{equipLabel}</span>
        <span className="tag">{coffee.roast}</span>
        <span className="tag">{coffee.temperature}</span>
        {coffee.flavorNotes.slice(0, 1).map((note) => (
          <span key={note} className="tag">
            {note}
          </span>
        ))}
      </div>

      <div className="exhibit-spec-strip">
        <span>产区：{coffee.origin.split('·')[0].trim()}</span>
        <span>粉水比：{coffee.recipe.ratioLabel}</span>
        <span className="roast-dots" title={`烘焙度：${coffee.roast} (${coffee.roastValue}/5)`}>
          烘焙
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className={`roast-dot ${i < coffee.roastValue ? 'filled' : ''}`} />
          ))}
        </span>
      </div>

      <div className="exhibit-actions">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onInspect(coffee)}>
          展品档案 & 配方
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => onStartBrew(coffee)}
        >
          进入冲煮
        </button>
      </div>
    </article>
  )
})
