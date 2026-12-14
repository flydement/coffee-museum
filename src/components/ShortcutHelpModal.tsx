import { memo } from 'react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from '../utils/useDialogFocus'

interface ShortcutHelpModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUT_GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: '全馆通用',
    items: [
      { keys: ['⌘ / Ctrl', 'K'], label: '唤出 / 收起全馆速查检索台' },
      { keys: ['?'], label: '打开 / 关闭本快捷键面板' },
      { keys: ['Esc'], label: '关闭当前弹窗（档案、对比、检索台）' },
    ],
  },
  {
    title: '馆藏展厅',
    items: [
      { keys: ['/'], label: '聚焦展厅搜索框' },
      { keys: ['←', '→'], label: '在展品档案弹窗中切换上一款 / 下一款' },
      { keys: ['R'], label: '从当前筛选结果随机抽 1 杯' },
    ],
  },
  {
    title: '冲煮工坊',
    items: [
      { keys: ['空格'], label: '开始 / 暂停当前步骤计时' },
      { keys: ['←', '→'], label: '切换上一步 / 下一步' },
      { keys: ['R'], label: '重置当前步骤计时' },
      { keys: ['M'], label: '切换全馆提示音静音' },
    ],
  },
  {
    title: '全馆速查检索台',
    items: [
      { keys: ['↑', '↓'], label: '上下选择结果行' },
      { keys: ['↵'], label: '打开展品档案或进入展厅' },
      { keys: ['Tab'], label: '在弹窗内循环切换焦点' },
    ],
  },
]

export const ShortcutHelpModal = memo(function ShortcutHelpModal({
  open,
  onClose,
}: ShortcutHelpModalProps) {
  const containerRef = useDialogFocus({ open, onEscape: onClose })

  if (!open) return null

  return createPortal(
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcut-help-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div ref={containerRef} className="specimen-modal shortcut-help-modal">
        <button
          type="button"
          className="modal-close"
          aria-label="关闭快捷键面板"
          onClick={onClose}
        >
          ×
        </button>

        <p className="eyebrow">KEYBOARD SHORTCUTS · 全馆快捷键</p>
        <h2 id="shortcut-help-title" className="section-heading" style={{ fontSize: '1.4rem', marginBottom: 6 }}>
          用键盘逛完整座博物馆
        </h2>
        <p className="section-lead" style={{ marginBottom: 18 }}>
          鼠标与触屏之外，桌面端还可以完全用键盘完成检索、浏览与冲煮计时。
        </p>

        <div className="shortcut-help-grid">
          {SHORTCUT_GROUPS.map((group) => (
            <section key={group.title} className="shortcut-help-group">
              <h3 className="shortcut-help-group-title">{group.title}</h3>
              <ul className="shortcut-help-list">
                {group.items.map((item) => (
                  <li key={item.label} className="shortcut-help-row">
                    <span className="shortcut-help-keys">
                      {item.keys.map((key, idx) => (
                        <span key={`${key}-${idx}`}>
                          <kbd className="shortcut-kbd">{key}</kbd>
                          {idx < item.keys.length - 1 && (
                            <span className="shortcut-plus" aria-hidden="true">
                              +
                            </span>
                          )}
                        </span>
                      ))}
                    </span>
                    <span className="shortcut-help-label">{item.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>,
    document.body
  )
})
