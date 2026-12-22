import { useEffect } from 'react'
import { useStore } from './store.jsx'

export default function Toast() {
  const { toast, dismissToast, undo } = useStore()

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => dismissToast(toast.id), 6000)
    return () => clearTimeout(id)
  }, [toast, dismissToast])

  if (!toast) return null

  return (
    <div className="toast" role="status">
      <span className="toast-text">{toast.text}</span>
      {toast.prev && <button className="toast-undo" onClick={() => undo(toast.prev)}>실행취소</button>}
    </div>
  )
}
