import { memo, useEffect, useMemo, useState } from 'react'
import { useCatalog } from '../../context/catalogContext'
import type { CoffeeBean, SavedBrewRecord } from '../../types/coffee'
import {
  buildBrewJournal,
  CAFFEINE_HALF_LIFE_HOURS,
  DAILY_CAFFEINE_REFERENCE_MG,
  getHeatLevel,
  type JournalDay,
} from '../../utils/brewJournal'

const WEEKDAY_LABELS = ['一', '', '三', '', '五', '', '日']
const HEAT_LEGEND = [0, 1, 2, 3, 4] as const

function describeDay(day: JournalDay): string {
  const date = day.date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })
  return day.cups > 0 ? `${date} · ${day.cups} 杯 · 约 ${day.caffeineMg} mg 咖啡因` : `${date} · 未冲煮`
}

interface BrewJournalPanelProps {
  records: SavedBrewRecord[]
  beans: CoffeeBean[]
}

export const BrewJournalPanel = memo(function BrewJournalPanel({
  records,
  beans,
}: BrewJournalPanelProps) {
  const { byId } = useCatalog()
  const [now, setNow] = useState(() => new Date())
  const [focusedKey, setFocusedKey] = useState<string | null>(null)

  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  const journal = useMemo(
    () => buildBrewJournal(records, byId, beans, now),
    [beans, byId, now, records]
  )
  const days = journal.weeks.flat()
  const focusedDay = days.find((d) => d.key === focusedKey)
  const activeDays = days.filter((d) => d.cups > 0).reverse()
  const overReference = journal.todayMg > DAILY_CAFFEINE_REFERENCE_MG

  return (
    <section className="journal-panel" aria-label="冲煮日历与咖啡因">
      <div className="journal-calendar">
        <p className="eyebrow">BREW CALENDAR · 冲煮日历</p>
        <h2 className="journal-title">
          {journal.currentStreak > 0 ? `已连续冲煮 ${journal.currentStreak} 天` : '今天冲一杯，开始新的连续记录'}
        </h2>
        <p className="journal-sub">
          最长连续 {journal.longestStreak} 天 · 累计 {journal.activeDays} 天有咖啡
        </p>

        <div className="journal-heat" onMouseLeave={() => setFocusedKey(null)}>
          <div className="journal-weekdays" aria-hidden="true">
            {WEEKDAY_LABELS.map((label, i) => (
              <span key={i}>{label}</span>
            ))}
          </div>
          <div
            className="journal-grid"
            role="img"
            aria-label={`近 ${journal.weeks.length} 周冲煮热力图，明细见下方表格`}
          >
            {days.map((day) => (
              <span
                key={day.key}
                className="journal-cell"
                data-level={day.isFuture ? undefined : getHeatLevel(day.cups)}
                data-focused={day.key === focusedKey || undefined}
                onMouseEnter={() => setFocusedKey(day.isFuture ? null : day.key)}
                onClick={() => setFocusedKey(day.isFuture ? null : day.key)}
              />
            ))}
          </div>
        </div>
        <div className="journal-foot">
          <span className="journal-readout">
            {focusedDay ? describeDay(focusedDay) : `近 ${journal.weeks.length} 周 · 点选格子看当天明细`}
          </span>
          <span className="journal-legend" aria-hidden="true">
            0
            {HEAT_LEGEND.map((level) => (
              <span key={level} className="journal-cell" data-level={level} />
            ))}
            4+ 杯
          </span>
        </div>
        {activeDays.length > 0 && (
          <details className="journal-table">
            <summary>以表格查看</summary>
            <div className="journal-table-scroll" tabIndex={0} role="region" aria-label="冲煮明细表">
              <table>
                <thead>
                  <tr>
                    <th scope="col">日期</th>
                    <th scope="col">杯数</th>
                    <th scope="col">咖啡因（约）</th>
                  </tr>
                </thead>
                <tbody>
                  {activeDays.map((day) => (
                    <tr key={day.key}>
                      <th scope="row">{day.key}</th>
                      <td>{day.cups}</td>
                      <td>{day.caffeineMg} mg</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        )}
      </div>

      <div className="journal-caffeine">
        <p className="eyebrow">CAFFEINE TODAY · 今日咖啡因</p>
        <h2 className="journal-title" id="caffeine-today">
          约 {journal.todayMg} mg
        </h2>
        <p className="journal-sub">
          今天 {journal.todayCups} 杯 · 健康成人每日参考上限 {DAILY_CAFFEINE_REFERENCE_MG} mg
        </p>
        <div
          className="journal-meter"
          role="meter"
          aria-labelledby="caffeine-today"
          aria-valuemin={0}
          aria-valuemax={DAILY_CAFFEINE_REFERENCE_MG}
          aria-valuenow={Math.min(DAILY_CAFFEINE_REFERENCE_MG, journal.todayMg)}
          aria-valuetext={`约 ${journal.todayMg} 毫克`}
        >
          <span
            data-over={overReference || undefined}
            style={{
              width: `${Math.min(100, (journal.todayMg / DAILY_CAFFEINE_REFERENCE_MG) * 100)}%`,
            }}
          />
        </div>
        {overReference && (
          <p className="journal-warning">⚠ 已超过每日参考上限，下一杯可以换成低因</p>
        )}
        <dl className="journal-residual">
          <div>
            <dt>此刻体内残留</dt>
            <dd>约 {journal.residualNowMg} mg</dd>
          </div>
          {journal.residualBedtimeMg !== null && (
            <div>
              <dt>今晚 23:00 残留</dt>
              <dd>约 {journal.residualBedtimeMg} mg</dd>
            </div>
          )}
        </dl>
        <p className="journal-note">
          按馆藏记录的粉量、冲煮方式与豆种粗略估算，假设整份由你喝完、半衰期 {CAFFEINE_HALF_LIFE_HOURS}{' '}
          小时。个体差异很大，孕期、哺乳期或服药者请遵医嘱。
        </p>
      </div>
    </section>
  )
})
