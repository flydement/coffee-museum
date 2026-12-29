import { memo, useMemo, useRef, useState, type FormEvent } from 'react'
import { useCatalog } from '../../context/catalogContext'
import type { CoffeeBean, CoffeeExhibit, RoastLevel } from '../../types/coffee'
import { BEAN_CAFFEINE_OPTIONS } from '../../utils/calculator'
import {
  getAdjustmentForRemaining,
  getBeanFreshness,
  MAX_BEAN_GRAMS,
  recommendExhibitsForBean,
  ROAST_LEVELS,
  type BeanStock,
} from '../../utils/cellar'
import { toDateKey } from '../../utils/localDate'

interface BeanCellarProps {
  stocks: BeanStock[]
  onSaveBean: (bean: CoffeeBean) => void
  onDeleteBean: (beanId: string) => void
  onBrewWithBean: (coffee: CoffeeExhibit, beanId: string) => void
}

export const BeanCellar = memo(function BeanCellar({
  stocks,
  onSaveBean,
  onDeleteBean,
  onBrewWithBean,
}: BeanCellarProps) {
  // `null` = closed, 'new' = adding, otherwise the id being edited
  const [formTarget, setFormTarget] = useState<string | null>(null)
  const addButtonRef = useRef<HTMLButtonElement | null>(null)
  const editing = stocks.find((s) => s.bean.id === formTarget)

  // Bags worth drinking first on top, finished ones at the bottom
  const sorted = useMemo(
    () =>
      [...stocks].sort(
        (a, b) =>
          Number(a.remainingGrams === 0) - Number(b.remainingGrams === 0) ||
          a.bean.roastDate.localeCompare(b.bean.roastDate)
      ),
    [stocks]
  )
  const totalGrams = Math.round(stocks.reduce((sum, s) => sum + s.remainingGrams, 0))

  const closeForm = () => {
    setFormTarget(null)
    addButtonRef.current?.focus()
  }

  return (
    <section className="cellar" aria-labelledby="cellar-title">
      <div className="cellar-head">
        <div>
          <p className="eyebrow">BEAN CELLAR · 我的豆仓</p>
          <h2 id="cellar-title" className="journal-title">
            {stocks.length > 0 ? `${stocks.length} 包豆子，共剩 ${totalGrams} g` : '记下家里的咖啡豆'}
          </h2>
          <p className="journal-sub">
            {stocks.length > 0
              ? '收藏冲煮记录时选择豆子，余量会自动扣除；删除记录则自动退回。'
              : '登记烘焙日期和重量后，可以看到养豆进度、最佳赏味期和剩余杯数。'}
          </p>
        </div>
        <button
          ref={addButtonRef}
          id="cellar-add-btn"
          type="button"
          className="btn btn-brass btn-sm"
          aria-expanded={formTarget === 'new'}
          onClick={() => setFormTarget((t) => (t === 'new' ? null : 'new'))}
        >
          + 添加豆子
        </button>
      </div>

      {formTarget && (formTarget === 'new' || editing) && (
        <BeanForm
          key={formTarget}
          stock={editing}
          onCancel={closeForm}
          onSubmit={(bean) => {
            onSaveBean(bean)
            closeForm()
          }}
        />
      )}

      {sorted.length > 0 && (
        <div className="cellar-grid">
          {sorted.map((stock) => (
            <BeanCard
              key={stock.bean.id}
              stock={stock}
              onEdit={() => setFormTarget(stock.bean.id)}
              onDelete={() => {
                onDeleteBean(stock.bean.id)
                if (formTarget === stock.bean.id) setFormTarget(null)
              }}
              onBrew={(coffee) => onBrewWithBean(coffee, stock.bean.id)}
            />
          ))}
        </div>
      )}
    </section>
  )
})

interface BeanCardProps {
  stock: BeanStock
  onEdit: () => void
  onDelete: () => void
  onBrew: (coffee: CoffeeExhibit) => void
}

function BeanCard({ stock, onEdit, onDelete, onBrew }: BeanCardProps) {
  const { exhibits } = useCatalog()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const { bean, remainingGrams, cupsLeft, brewCount } = stock
  const freshness = getBeanFreshness(bean)
  const suggestions = useMemo(() => recommendExhibitsForBean(bean, exhibits), [bean, exhibits])
  const capacity = Math.max(bean.initialGrams, remainingGrams)

  return (
    <article className="cellar-card" data-empty={remainingGrams === 0 || undefined}>
      <div className="cellar-card-top">
        <h3>{bean.name}</h3>
        {freshness && (
          <span className="cellar-stage" data-stage={freshness.stage}>
            {freshness.label}
          </span>
        )}
      </div>
      <p className="cellar-meta">
        {[bean.origin, bean.roast, freshness && `烘焙后第 ${freshness.ageDays} 天`]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {freshness && remainingGrams > 0 && <p className="cellar-hint">{freshness.hint}</p>}

      <div className="cellar-stock">
        <span>
          <strong>{remainingGrams}</strong> / {bean.initialGrams} g
        </span>
        <span>{remainingGrams === 0 ? '已喝完' : `约 ${cupsLeft} 杯`} · 冲过 {brewCount} 次</span>
      </div>
      <div className="journal-meter" aria-hidden="true">
        <span style={{ width: `${(remainingGrams / capacity) * 100}%` }} />
      </div>

      {remainingGrams > 0 && (
        <div className="cellar-suggest">
          <span>适合的冲法</span>
          {suggestions.map((coffee) => (
            <button
              key={coffee.id}
              type="button"
              className="mood-pill"
              title={`${coffee.name} · ${coffee.roast}`}
              onClick={() => onBrew(coffee)}
            >
              {coffee.name.split('·')[0].trim()} · {coffee.methodLabel.split(/[（(]/)[0].trim()} →
            </button>
          ))}
        </div>
      )}

      <div className="cellar-actions">
        {confirmingDelete ? (
          <>
            <button type="button" className="btn btn-sm cellar-danger" onClick={onDelete}>
              确认移除
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmingDelete(false)}
            >
              取消
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              aria-label={`编辑 ${bean.name}`}
              onClick={onEdit}
            >
              编辑 / 校准余量
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-label={`移除 ${bean.name}`}
              onClick={() => setConfirmingDelete(true)}
            >
              移除
            </button>
          </>
        )}
      </div>
    </article>
  )
}

interface BeanFormProps {
  stock?: BeanStock
  onSubmit: (bean: CoffeeBean) => void
  onCancel: () => void
}

function BeanForm({ stock, onSubmit, onCancel }: BeanFormProps) {
  const [today] = useState(() => toDateKey(new Date()))
  const bean = stock?.bean

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const name = String(data.get('name')).trim()
    const initialGrams = Number(data.get('initialGrams'))
    if (!name || !(initialGrams > 0)) return
    const next: CoffeeBean = {
      id: bean?.id ?? `bean-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      origin: String(data.get('origin')).trim(),
      roast: data.get('roast') as RoastLevel,
      roastDate: String(data.get('roastDate')),
      initialGrams,
      adjustGrams: bean?.adjustGrams ?? 0,
      caffeineType: data.get('caffeineType') as CoffeeBean['caffeineType'],
      createdAt: bean?.createdAt ?? new Date().toISOString(),
    }
    // Only recalibrate when the field was touched, so correcting the bag size alone still counts
    const remainingInput = data.get('remaining')
    if (stock && remainingInput !== null && Number(remainingInput) !== stock.remainingGrams) {
      next.adjustGrams = getAdjustmentForRemaining(
        { ...stock, bean: next },
        Number(remainingInput)
      )
    }
    onSubmit(next)
  }

  return (
    <form
      className="cellar-form"
      aria-label={bean ? `编辑 ${bean.name}` : '添加豆子'}
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel()
      }}
    >
      <label>
        <span>名称</span>
        <input
          name="name"
          required
          autoFocus
          maxLength={60}
          defaultValue={bean?.name}
          placeholder="例如：耶加雪菲 水洗"
        />
      </label>
      <label>
        <span>产区 / 烘焙商（选填）</span>
        <input
          name="origin"
          maxLength={60}
          defaultValue={bean?.origin}
          placeholder="例如：埃塞俄比亚"
        />
      </label>
      <label>
        <span>烘焙度</span>
        <select name="roast" defaultValue={bean?.roast ?? '中浅烘'}>
          {ROAST_LEVELS.map((level) => (
            <option key={level}>{level}</option>
          ))}
        </select>
      </label>
      <label>
        <span>豆种</span>
        <select name="caffeineType" defaultValue={bean?.caffeineType ?? 'arabica'}>
          {BEAN_CAFFEINE_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.shortLabel}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>烘焙日期</span>
        <input
          name="roastDate"
          type="date"
          required
          max={today}
          defaultValue={bean?.roastDate ?? today}
        />
      </label>
      <label>
        <span>包装重量（g）</span>
        <input
          name="initialGrams"
          type="number"
          inputMode="decimal"
          required
          min={1}
          max={MAX_BEAN_GRAMS}
          step="any"
          defaultValue={bean?.initialGrams ?? 200}
        />
      </label>
      {stock && (
        <label>
          <span>实际剩余（g）</span>
          <input
            name="remaining"
            type="number"
            inputMode="decimal"
            required
            min={0}
            max={MAX_BEAN_GRAMS}
            step="any"
            defaultValue={stock.remainingGrams}
          />
        </label>
      )}
      <div className="cellar-form-actions">
        <button type="submit" className="btn btn-primary btn-sm">
          {bean ? '保存修改' : '放入豆仓'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  )
}
