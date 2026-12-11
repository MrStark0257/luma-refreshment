import { useEffect, useState } from 'react'
import { loadLabelFonts } from './labels'

/** Labels need the brand fonts; render children only once they're loaded. */
export function FontGate({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let live = true
    const t = setTimeout(() => live && setOk(true), 2500) // never wait forever
    loadLabelFonts().then(() => live && setOk(true))
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [])
  return ok ? <>{children}</> : null
}
