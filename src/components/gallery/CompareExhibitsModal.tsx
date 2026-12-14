import type { CoffeeExhibit } from '../../types/coffee'
import { useDialogFocus } from '../../utils/useDialogFocus'
import { FlavorRadar } from '../FlavorRadar'

interface CompareExhibitsModalProps {
  first: CoffeeExhibit
  second: CoffeeExhibit
  onClose: () => void
  onStartBrew: (coffee: CoffeeExhibit) => void
}

export function CompareExhibitsModal({
  first,
  second,
  onClose,
  onStartBrew,
}: CompareExhibitsModalProps) {
  const containerRef = useDialogFocus({ open: true, onEscape: onClose })

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="双豆风味对比"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div ref={containerRef} className="specimen-modal">
        <button type="button" className="modal-close" aria-label="关闭对比" onClick={onClose}>
          ×
        </button>

        <p className="eyebrow">CURATORIAL COMPARISON · 双展品风味与参数对照</p>
        <h2 className="section-heading" style={{ fontSize: '1.45rem', marginBottom: 14 }}>
          {first.name} <span style={{ color: 'var(--brass-600)' }}>vs</span> {second.name}
        </h2>

        <div className="specimen-grid" style={{ alignItems: 'center' }}>
          <div style={{ minWidth: 0 }}>
            <div className="compare-table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>对比维度</th>
                    <th style={{ color: 'var(--brass-700)', fontWeight: 700 }}>
                      ● {first.name.split('·')[0].trim()}
                    </th>
                    <th style={{ color: 'var(--sage-600)', fontWeight: 700 }}>
                      ◆ {second.name.split('·')[0].trim()}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>产区与处理</th>
                    <td>
                      {first.origin.split('·')[0]} · {first.process}
                    </td>
                    <td>
                      {second.origin.split('·')[0]} · {second.process}
                    </td>
                  </tr>
                  <tr>
                    <th>烘焙与温度</th>
                    <td>
                      {first.roast} · {first.temperature}
                    </td>
                    <td>
                      {second.roast} · {second.temperature}
                    </td>
                  </tr>
                  <tr>
                    <th>器具与水温</th>
                    <td>
                      {first.methodLabel} · {first.recipe.waterTempC}°C
                    </td>
                    <td>
                      {second.methodLabel} · {second.recipe.waterTempC}°C
                    </td>
                  </tr>
                  <tr>
                    <th>标准粉水比</th>
                    <td className="mono">{first.recipe.ratioLabel}</td>
                    <td className="mono">{second.recipe.ratioLabel}</td>
                  </tr>
                  <tr>
                    <th>研磨粗细</th>
                    <td>刻度 {first.recipe.grindLevel}/10</td>
                    <td>刻度 {second.recipe.grindLevel}/10</td>
                  </tr>
                  <tr>
                    <th>核心风味调</th>
                    <td>{first.flavorNotes.slice(0, 3).join(' / ')}</td>
                    <td>{second.flavorNotes.slice(0, 3).join(' / ')}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                onClick={() => onStartBrew(first)}
              >
                冲煮 {first.name.split('·')[0].trim()}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                onClick={() => onStartBrew(second)}
              >
                冲煮 {second.name.split('·')[0].trim()}
              </button>
            </div>
          </div>

          <div
            style={{
              background: 'var(--paper-bg)',
              borderRadius: 'var(--radius-lg)',
              padding: 18,
              border: '1px solid var(--border-subtle)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 6 }}>
              五维风味重叠对照图
            </div>
            <FlavorRadar
              profile={first.flavorProfile}
              compareProfile={second.flavorProfile}
              size={236}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 16,
                fontSize: '0.78rem',
                marginTop: 8,
              }}
            >
              <span style={{ color: 'var(--brass-700)', fontWeight: 600 }}>
                ━━ {first.name.split('·')[0].trim()}
              </span>
              <span style={{ color: 'var(--sage-600)', fontWeight: 600 }}>
                ┅┅ {second.name.split('·')[0].trim()}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
