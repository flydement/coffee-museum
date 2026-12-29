import { applyUpdate, dismissUpdate, useUpdateReady } from '../utils/pwaUpdate'

export function UpdateToast({ brewing }: { brewing: boolean }) {
  const ready = useUpdateReady()
  if (!ready) return null
  return (
    <div className="update-toast" role="status">
      <span>
        <strong>新版展馆已就绪</strong>
        {brewing ? '正在冲煮计时，更新会中断本次计时，建议出杯后再更新。' : '更新只需刷新一次页面。'}
      </span>
      <span className="update-toast-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={applyUpdate}>
          立即更新
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={dismissUpdate}>
          稍后
        </button>
      </span>
    </div>
  )
}
