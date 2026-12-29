import { memo, useDeferredValue, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCatalog } from '../context/catalogContext'
import { loadFullCoffeeCatalog } from '../data/catalogLoader'
import type {
  CoffeeBean,
  CoffeeExhibit,
  FlavorProfile,
  PostcardTheme,
  SavedBrewRecord,
  TasteCustomizePreset,
} from '../types/coffee'
import { formatArchiveCsv } from '../utils/archive'
import { parseBackup, serializeBackup, type MuseumBackup } from '../utils/backup'
import type { BeanStock } from '../utils/cellar'
import type { RecipeTunings } from '../utils/dialIn'
import type { MyGear } from '../utils/equipment'
import {
  downloadTastingPostcard,
  POSTCARD_THEME_OPTIONS,
  renderPostcardDataUrl,
} from '../utils/exportCard'
import {
  computeCuratorBadges,
  copyTextToClipboard,
  formatArchiveSummaryText,
  playGentleChime,
} from '../utils/platform'
import { useDialogFocus } from '../utils/useDialogFocus'
import { toDateKey } from '../utils/localDate'
import { BeanCellar } from './archive/BeanCellar'
import { BrewJournalPanel } from './archive/BrewJournalPanel'
import { MyRecipes } from './archive/MyRecipes'
import { FlavorRadar } from './FlavorRadar'
import { CupEmblem } from './Icons'
import { matchesCatalogQuery } from '../utils/search'

interface TastingArchiveProps {
  records: SavedBrewRecord[]
  wishlistIds: Set<string>
  beanStocks: BeanStock[]
  onSaveBean: (bean: CoffeeBean) => void
  onDeleteBean: (beanId: string) => void
  onBrewWithBean: (coffee: CoffeeExhibit, beanId: string) => void
  tunings: RecipeTunings
  gear: MyGear
  onBrewRecipe: (coffee: CoffeeExhibit) => void
  onResetTuning: (coffeeId: string) => void
  bestQuizScore: number
  bestBlindStreak: number
  onDeleteRecord: (recordId: string) => void
  onUpdateRecord: (
    recordId: string,
    updates: { rating: number; tastingNote: string }
  ) => void
  onImportBackup: (backup: MuseumBackup) => { added: number; skipped: number }
  onToggleWishlist: (coffeeId: string) => void
  onInspectCoffee: (coffee: CoffeeExhibit) => void
  onApplyFlavorPortrait: (profile: FlavorProfile) => void
  onRebrew: (
    coffee: CoffeeExhibit,
    servings: number,
    tastePreset?: TasteCustomizePreset
  ) => void
  onGoCurator: () => void
}

function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export const TastingArchive = memo(function TastingArchive({
  records,
  wishlistIds,
  beanStocks,
  onSaveBean,
  onDeleteBean,
  onBrewWithBean,
  tunings,
  gear,
  onBrewRecipe,
  onResetTuning,
  bestQuizScore,
  bestBlindStreak,
  onDeleteRecord,
  onUpdateRecord,
  onImportBackup,
  onToggleWishlist,
  onInspectCoffee,
  onApplyFlavorPortrait,
  onRebrew,
  onGoCurator,
}: TastingArchiveProps) {
  const { exhibits, byId } = useCatalog()
  const [previewRec, setPreviewRec] = useState<SavedBrewRecord | null>(null)
  const [postcardTheme, setPostcardTheme] = useState<PostcardTheme>('parchment')
  const [backupNotice, setBackupNotice] = useState<string | null>(null)
  const [archiveSearch, setArchiveSearch] = useState('')
  const [onlyFiveStar, setOnlyFiveStar] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editRating, setEditRating] = useState(5)
  const [editNote, setEditNote] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const wishlistedCoffees = useMemo(
    () => exhibits.filter((c) => wishlistIds.has(c.id)),
    [exhibits, wishlistIds]
  )

  const brewInsights = useMemo(() => {
    if (records.length === 0) return null
    const totalBeansG = Math.round(
      records.reduce((sum, r) => sum + (Number.isFinite(r.doseGrams) ? r.doseGrams : 0), 0) * 10
    ) / 10
    const methodCounts = new Map<string, number>()
    for (const r of records) {
      methodCounts.set(r.methodLabel, (methodCounts.get(r.methodLabel) ?? 0) + 1)
    }
    let favoriteMethod = records[0].methodLabel
    let maxMethodCount = 0
    for (const [label, count] of methodCounts.entries()) {
      if (count > maxMethodCount) {
        maxMethodCount = count
        favoriteMethod = label
      }
    }
    return {
      totalBeansG,
      favoriteMethod,
      favoriteMethodCount: maxMethodCount,
    }
  }, [records])

  const deferredArchiveSearch = useDeferredValue(archiveSearch)

  const filteredRecords = useMemo(() => {
    const q = deferredArchiveSearch.trim()
    return records.filter((rec) => {
      if (onlyFiveStar && rec.rating < 5) return false
      if (!q) return true
      const haystack = `${rec.coffeeName} ${rec.englishName} ${rec.exhibitNo} ${rec.catalogNumber} ${rec.methodLabel} ${rec.flavorNotes.join(' ')} ${rec.tastingNote} ${rec.beanName ?? ''}`
      return matchesCatalogQuery(haystack, q)
    })
  }, [deferredArchiveSearch, onlyFiveStar, records])

  const startEdit = (rec: SavedBrewRecord) => {
    setConfirmDeleteId(null)
    setEditingId(rec.recordId)
    setEditRating(rec.rating)
    setEditNote(rec.tastingNote)
  }

  const saveEdit = (recordId: string) => {
    onUpdateRecord(recordId, { rating: editRating, tastingNote: editNote })
    setEditingId(null)
    setBackupNotice('已更新品鉴星级与手记')
  }

  const coffeeByIdMap = byId
  const beans = useMemo(() => beanStocks.map((s) => s.bean), [beanStocks])
  const hasBackupContent =
    records.length > 0 ||
    beans.length > 0 ||
    wishlistIds.size > 0 ||
    gear.owned.length > 0 ||
    Object.keys(tunings).length > 0

  const unlockedIdSet = useMemo(
    () => new Set(records.map((r) => r.coffeeId)),
    [records]
  )

  const hallPassportStats = useMemo(() => {
    const categories = ['手冲黑咖', '意式奶咖', '冰爽特调', '复古器具'] as const
    return categories.map((cat) => {
      let total = 0
      let lit = 0
      for (const c of exhibits) {
        if (c.category === cat) {
          total += 1
          if (unlockedIdSet.has(c.id)) lit += 1
        }
      }
      return { cat, total, lit, pct: Math.round((lit / Math.max(1, total)) * 100) }
    })
  }, [exhibits, unlockedIdSet])

  const badges = useMemo(
    () => computeCuratorBadges(records, exhibits, bestQuizScore),
    [bestQuizScore, exhibits, records]
  )
  const uniqueCount = unlockedIdSet.size
  const avgRating = useMemo(
    () =>
      records.length > 0
        ? (records.reduce((sum, r) => sum + r.rating, 0) / records.length).toFixed(1)
        : '—',
    [records]
  )
  const unlockedBadges = useMemo(
    () => badges.filter((b) => b.unlocked).length,
    [badges]
  )

  const previewDialogRef = useDialogFocus({
    open: Boolean(previewRec),
    onEscape: () => setPreviewRec(null),
  })

  const averageFlavorProfile = useMemo<FlavorProfile | null>(() => {
    if (records.length === 0) return null
    const sum = records.reduce(
      (acc, r) => ({
        acidity: acc.acidity + r.flavorProfile.acidity,
        sweetness: acc.sweetness + r.flavorProfile.sweetness,
        body: acc.body + r.flavorProfile.body,
        bitterness: acc.bitterness + r.flavorProfile.bitterness,
        aroma: acc.aroma + r.flavorProfile.aroma,
      }),
      { acidity: 0, sweetness: 0, body: 0, bitterness: 0, aroma: 0 }
    )
    const n = records.length
    return {
      acidity: Math.round(sum.acidity / n),
      sweetness: Math.round(sum.sweetness / n),
      body: Math.round(sum.body / n),
      bitterness: Math.round(sum.bitterness / n),
      aroma: Math.round(sum.aroma / n),
    }
  }, [records])

  const previewDataUrl = useMemo(() => {
    if (!previewRec) return ''
    return renderPostcardDataUrl(previewRec, postcardTheme)
  }, [postcardTheme, previewRec])

  const handleCopyYearbook = async () => {
    const summary = formatArchiveSummaryText(records, exhibits.length, badges)
    const ok = await copyTextToClipboard(summary)
    if (ok) {
      playGentleChime('tick')
      setBackupNotice('已复制「我的咖啡馆藏年鉴战报」，可直接粘贴分享')
    }
  }

  const handleExportJson = () => {
    const backup = serializeBackup({
      records,
      beans,
      wishlist: [...wishlistIds],
      tunings,
      gear,
      bestQuizScore,
      bestBlindStreak,
    })
    const blob = new Blob([backup], { type: 'application/json' })
    downloadBlobFile(blob, `拾光咖啡博物馆-馆藏备份-${toDateKey(new Date())}.json`)
    setBackupNotice('已导出完整备份：冲煮记录、豆仓、我的配方与器具、想喝清单和挑战最佳成绩')
  }

  const handleExportCsv = () => {
    const csv = formatArchiveCsv(records)
    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8',
    })
    downloadBlobFile(blob, `拾光咖啡博物馆-品鉴记录-${toDateKey(new Date())}.csv`)
    setBackupNotice('已导出品鉴记录 CSV 表格（可直接用 Excel / Numbers / Notion 打开）')
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onerror = () => {
      setBackupNotice('读取备份文件失败，请检查文件权限后重试')
      e.target.value = ''
    }
    reader.onload = async () => {
      try {
        // Resolve against the full catalog even if background hydration has not finished yet
        const backup = parseBackup(String(reader.result), await loadFullCoffeeCatalog())
        if (!backup) {
          setBackupNotice('备份文件格式不正确')
        } else if (
          backup.records.length +
            backup.beans.length +
            backup.wishlist.length +
            backup.gear.owned.length +
            Object.keys(backup.tunings).length ===
          0
        ) {
          setBackupNotice('未在文件中识别到有效的馆藏数据')
        } else {
          const newBeans = backup.beans.filter((b) => !beans.some((own) => own.id === b.id)).length
          const newWishes = backup.wishlist.filter((id) => !wishlistIds.has(id)).length
          const newRecipes = Object.keys(backup.tunings).filter((id) => !tunings[id]).length
          const { added, skipped } = onImportBackup(backup)
          const parts = [`新增 ${added} 条冲煮记录`]
          if (skipped > 0) parts.push(`跳过 ${skipped} 条重复项`)
          if (newBeans > 0) parts.push(`${newBeans} 包豆子`)
          if (newWishes > 0) parts.push(`${newWishes} 款想喝`)
          if (newRecipes > 0) parts.push(`${newRecipes} 份我的配方`)
          if (gear.owned.length === 0 && backup.gear.owned.length > 0) parts.push('我的器具')
          setBackupNotice(`导入完成：${parts.join('，')}`)
        }
      } catch {
        setBackupNotice('无法解析该 JSON 备份文件')
      }
      e.target.value = ''
    }
    reader.readAsText(file)
  }

  return (
    <div className="view-enter">
      <div className="results-header" style={{ marginBottom: 24 }}>
        <div>
          <p className="eyebrow">PERSONAL TASTING ARCHIVE · 个人馆藏陈列室</p>
          <h1 className="section-heading">我亲手冲煮的咖啡馆藏</h1>
          <p className="section-lead">
            每一次完成的冲煮都会被编入专属馆藏编号，支持切换四种复古纸张导出明信片，或跨端备份迁移你的品鉴记录。
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {records.length > 0 && (
            <>
              <button
                id="archive-copy-yearbook-btn"
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleCopyYearbook}
              >
                复制馆藏战报
              </button>
              <button
                id="archive-export-csv-btn"
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleExportCsv}
              >
                导出表格 CSV
              </button>
            </>
          )}
          {hasBackupContent && (
            <button
              id="archive-export-json-btn"
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleExportJson}
            >
              导出完整备份
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            导入馆藏备份
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </div>

      {backupNotice && (
        <div
          style={{
            marginBottom: 18,
            padding: '10px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--sage-100)',
            color: 'var(--sage-600)',
            fontSize: '0.84rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>✓ {backupNotice}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setBackupNotice(null)}
          >
            关闭
          </button>
        </div>
      )}

      {/* Summary Plaques */}
      <div className="archive-stats-row">
        <div className="stat-plaque">
          <div className="stat-plaque-val">{records.length}</div>
          <div className="stat-plaque-label">累计制作杯数</div>
        </div>
        <div className="stat-plaque">
          <div className="stat-plaque-val">
            {uniqueCount} / {exhibits.length}
          </div>
          <div className="stat-plaque-label">已点亮风味展品</div>
        </div>
        <div className="stat-plaque">
          <div className="stat-plaque-val">{avgRating}</div>
          <div className="stat-plaque-label">平均品鉴评分</div>
        </div>
        <div className="stat-plaque">
          <div className="stat-plaque-val">
            {unlockedBadges} / {badges.length}
          </div>
          <div className="stat-plaque-label">已解锁策展徽章</div>
        </div>
      </div>

      {/* 4-Hall Collection Passport Progress */}
      <section className="archive-passport-strip" aria-label="四大展区点亮护照进度">
        {hallPassportStats.map(({ cat, total, lit, pct }) => (
          <div key={cat} className="archive-passport-cell">
            <div className="archive-passport-head">
              <span>{cat}</span>
              <span className="mono">
                {lit} / {total}
              </span>
            </div>
            <div className="archive-passport-track" aria-hidden="true">
              <div className="archive-passport-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        ))}
      </section>

      {records.length > 0 && <BrewJournalPanel records={records} beans={beans} />}

      <BeanCellar
        stocks={beanStocks}
        onSaveBean={onSaveBean}
        onDeleteBean={onDeleteBean}
        onBrewWithBean={onBrewWithBean}
      />

      <MyRecipes tunings={tunings} onBrew={onBrewRecipe} onReset={onResetTuning} />

      {/* Personal Flavor Portrait */}
      {averageFlavorProfile && (
        <section
          aria-label="个人风味偏好画像"
          style={{
            marginBottom: 24,
            padding: '20px 24px',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--paper-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-soft)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <p className="eyebrow" style={{ marginBottom: 4 }}>
              PERSONAL PALATE PORTRAIT · 个人风味偏好画像
            </p>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.25rem', margin: '0 0 8px' }}>
              基于你已冲煮的 {records.length} 杯馆藏生成的风味指纹
            </h2>
            <p className="section-lead" style={{ margin: '0 0 10px' }}>
              酸度均值 {averageFlavorProfile.acidity} · 甜感均值 {averageFlavorProfile.sweetness} · 醇厚均值{' '}
              {averageFlavorProfile.body} · 苦韵均值 {averageFlavorProfile.bitterness} · 花果香均值{' '}
              {averageFlavorProfile.aroma}
            </p>
            {brewInsights && (
              <p className="mono" style={{ fontSize: '0.8rem', color: 'var(--espresso-600)', margin: '0 0 12px' }}>
                累计冲煮耗豆 {brewInsights.totalBeansG} g · 最常使用器具：{brewInsights.favoriteMethod}（{brewInsights.favoriteMethodCount} 次）
              </p>
            )}
            <div className="pill-row" style={{ marginBottom: 14 }}>
              {averageFlavorProfile.sweetness >= 80 && <span className="tag tag-brass">偏爱甘甜圆润</span>}
              {averageFlavorProfile.acidity >= 65 && <span className="tag tag-brass">偏爱明亮果酸</span>}
              {averageFlavorProfile.body >= 78 && <span className="tag tag-brass">偏爱丝绒醇厚</span>}
              {averageFlavorProfile.aroma >= 85 && <span className="tag tag-sage">花果香气控</span>}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onApplyFlavorPortrait(averageFlavorProfile)}
            >
              ✦ 按我的风味指纹一键去策展 →
            </button>
          </div>
          <div style={{ flex: '0 0 auto', margin: '0 auto' }}>
            <FlavorRadar profile={averageFlavorProfile} size={186} />
          </div>
        </section>
      )}

      {/* Wishlisted Exhibits Shelf */}
      {wishlistedCoffees.length > 0 && (
        <section style={{ marginBottom: 26 }} aria-label="我的想喝清单">
          <div className="results-header" style={{ marginBottom: 12 }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', margin: 0 }}>
              ♥ 我的想喝清单（{wishlistedCoffees.length} 款待打卡）
            </h2>
          </div>
          <div className="wishlist-shelf-grid">
            {wishlistedCoffees.map((c) => (
              <div key={c.id} className="atlas-mini-exhibit">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <CupEmblem
                    method={c.method}
                    liquid={c.palette.liquid}
                    crema={c.palette.crema}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontWeight: 700,
                        fontSize: '0.94rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {c.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--espresso-600)' }}>
                      {c.exhibitNo} · {c.methodLabel} · {c.roast}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                    onClick={() => onInspectCoffee(c)}
                  >
                    档案
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                    onClick={() => onRebrew(c, 1, 'standard')}
                  >
                    冲煮
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                    aria-label={`将 ${c.name} 移出想喝清单`}
                    title="移出想喝清单"
                    onClick={() => onToggleWishlist(c.id)}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Curator Badges */}
      <div style={{ marginBottom: 14 }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', margin: '0 0 12px' }}>
          博物馆策展徽章
        </h2>
        <div className="badges-row">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`badge-card ${badge.unlocked ? 'unlocked' : ''}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--brass-700)' }}>
                  {badge.unlocked ? '★ 已获得' : badge.progress}
                </span>
              </div>
              <strong style={{ fontSize: '0.94rem', fontFamily: 'var(--font-serif)' }}>
                {badge.title}
              </strong>
              <span style={{ fontSize: '0.76rem', color: 'var(--espresso-600)', lineHeight: 1.45 }}>
                {badge.subtitle}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Saved Brews List */}
      <div className="results-header" style={{ marginBottom: 14 }}>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', margin: 0 }}>
          馆藏冲煮记录（{filteredRecords.length}）
        </h2>
        {records.length >= 2 && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`mood-pill ${onlyFiveStar ? 'active' : ''}`}
              style={{ padding: '5px 11px', fontSize: '0.78rem' }}
              onClick={() => setOnlyFiveStar((v) => !v)}
            >
              ★ 仅看五星最爱
            </button>
            <input
              type="search"
              className="search-input"
              style={{ minWidth: 190, padding: '6px 12px', fontSize: '0.82rem' }}
              placeholder="搜索馆藏名称或品鉴手记…"
              value={archiveSearch}
              onChange={(e) => setArchiveSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {records.length === 0 ? (
        <div className="archive-empty">
          <p className="eyebrow">EXHIBITION VAULT EMPTY</p>
          <h3 className="exhibit-title" style={{ marginBottom: 8 }}>
            你的私人咖啡馆藏还没有第一件作品
          </h3>
          <p className="section-lead" style={{ margin: '0 auto 20px' }}>
            去风味策展台选一种你今天想喝的口味，或直接点下方「新手零失败」代表作开启第 1 次冲煮打卡：
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            {[
              { id: 'brazil-cerrado-mug-steep', label: '☕ 马克杯免滤纸直冲' },
              { id: 'colombia-pink-bourbon-clever', label: '🌱 聪明杯零翻车' },
              { id: 'yunnan-puer-wildflower-honey', label: '🍯 云南百花蜜手冲' },
              { id: 'costa-rica-french-press', label: '🫖 法压壶懒人泡' },
            ].map((starter) => {
              const target = coffeeByIdMap.get(starter.id)
              if (!target) return null
              return (
                <button
                  key={starter.id}
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onRebrew(target, 1, 'standard')}
                >
                  {starter.label} →
                </button>
              )
            })}
          </div>
          <button
            id="archive-empty-cta"
            type="button"
            className="btn btn-primary btn-lg"
            onClick={onGoCurator}
          >
            去风味策展台自由挑豆
          </button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="archive-empty" style={{ padding: '32px 20px' }}>
          <h3 className="exhibit-title">没有匹配的馆藏记录</h3>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ marginTop: 12 }}
            onClick={() => {
              setArchiveSearch('')
              setOnlyFiveStar(false)
            }}
          >
            显示全部记录
          </button>
        </div>
      ) : (
        <div className="archive-grid">
          {filteredRecords.map((rec) => {
            const matchedCoffee = coffeeByIdMap.get(rec.coffeeId)
            const isEditing = editingId === rec.recordId
            const safeRating = Math.min(
              5,
              Math.max(0, Math.round(Number.isFinite(rec.rating) ? rec.rating : 5))
            )
            const parsedDate = new Date(rec.brewedAt)
            const dateLabel = Number.isNaN(parsedDate.getTime())
              ? '—'
              : parsedDate.toLocaleDateString('zh-CN')
            return (
              <article key={rec.recordId} className="exhibit-card">
                <div className="exhibit-top-row">
                  <span className="exhibit-no">
                    {rec.catalogNumber} · {rec.exhibitNo}
                  </span>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--espresso-600)' }}>
                    {dateLabel}
                  </span>
                </div>

                <div>
                  <h3 className="exhibit-title">{rec.coffeeName}</h3>
                  <p className="exhibit-en">{rec.englishName}</p>
                </div>

                {isEditing ? (
                  <div className="archive-inline-editor">
                    <div className="star-row" style={{ margin: '0 0 8px' }} role="radiogroup" aria-label="修改星级">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          role="radio"
                          aria-checked={star === editRating}
                          aria-label={`${star} 星`}
                          className={`star-btn ${star <= editRating ? 'active' : ''}`}
                          style={{ fontSize: '1.35rem' }}
                          onClick={() => setEditRating(star)}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <textarea
                      className="tasting-textarea"
                      style={{ minHeight: 74, fontSize: '0.86rem' }}
                      placeholder="补充冷却后的风味变化或冲煮微调心得…"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                    />
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => saveEdit(rec.recordId)}
                      >
                        保存修改
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ color: 'var(--brass-600)', fontSize: '1rem', letterSpacing: 2 }}>
                      {'★'.repeat(safeRating)}
                      {'☆'.repeat(5 - safeRating)}
                    </div>

                    <p className="exhibit-subtitle" style={{ fontStyle: 'italic' }}>
                      “{rec.tastingNote.trim() || '按标准馆藏参数完成冲煮，香气干净平衡。'}”
                    </p>
                  </>
                )}

                <div className="exhibit-spec-strip">
                  <span>{rec.methodLabel}</span>
                  <span className="mono">{rec.doseGrams}g 粉</span>
                  <span className="mono">{rec.waterMl}ml 液</span>
                  {rec.milkMl && <span className="mono">{rec.milkMl}ml 奶/辅料</span>}
                  <span className="mono">{rec.waterTempC}°C</span>
                  {rec.beanName && <span>豆仓：{rec.beanName}</span>}
                </div>

                <div className="exhibit-actions">
                  <button
                    type="button"
                    className="btn btn-brass btn-sm"
                    onClick={() => setPreviewRec(rec)}
                  >
                    纪念明信片
                  </button>
                  {matchedCoffee && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        onRebrew(matchedCoffee, rec.servings, rec.tastePreset)
                      }
                    >
                      复刻再冲
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ flex: 0 }}
                    onClick={() => (isEditing ? setEditingId(null) : startEdit(rec))}
                  >
                    {isEditing ? '收起' : '编辑'}
                  </button>
                  {confirmDeleteId === rec.recordId ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{
                          flex: 0,
                          background: 'var(--cherry-100)',
                          color: 'var(--cherry-600)',
                          borderColor: 'var(--cherry-600)',
                          whiteSpace: 'nowrap',
                        }}
                        onClick={() => {
                          onDeleteRecord(rec.recordId)
                          setConfirmDeleteId(null)
                        }}
                      >
                        确认删除
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ flex: 0, whiteSpace: 'nowrap' }}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ flex: 0 }}
                      onClick={() => setConfirmDeleteId(rec.recordId)}
                    >
                      删除
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Postcard Theme Preview Modal */}
      {previewRec &&
        createPortal(
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="纪念明信片预览与导出"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPreviewRec(null)
            }}
          >
            <div
              ref={previewDialogRef}
              className="specimen-modal"
              style={{ maxWidth: 520, textAlign: 'center' }}
            >
              <button
                type="button"
                className="modal-close"
                aria-label="关闭预览"
                onClick={() => setPreviewRec(null)}
              >
                ×
              </button>
              <p className="eyebrow">{previewRec.catalogNumber} · 馆藏纪念明信片</p>
              <h3 className="section-heading" style={{ fontSize: '1.35rem', marginBottom: 14 }}>
                {previewRec.coffeeName}
              </h3>

              {previewDataUrl && (
                <div className="postcard-preview-frame" style={{ maxWidth: 310 }}>
                  <img src={previewDataUrl} alt="馆藏明信片高清预览" />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  margin: '16px 0',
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

              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%' }}
                onClick={() => downloadTastingPostcard(previewRec, postcardTheme)}
              >
                下载高清 PNG 明信片
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  )
})
