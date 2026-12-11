import { useEffect } from 'react'

const BASE = 'LUMA'

/** Sets the tab title for a page ("Shop · LUMA"). */
export function usePageTitle(title?: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${BASE}` : `${BASE} · The Refreshment Spectrum`
  }, [title])
}
