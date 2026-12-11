import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'

export function Toast() {
  const toast = useStore((s) => s.toast)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toast) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 2400)
    return () => clearTimeout(t)
  }, [toast])
  return (
    <div className={`toast ${show ? 'is-on' : ''}`} role="status" aria-live="polite">
      <span className="toast-dot" />
      {toast?.text}
    </div>
  )
}
