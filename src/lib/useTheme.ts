import { useEffect } from 'react'
import { useStore } from '../store/useStore'

/** Set the page accent while this page/section is mounted. */
export function useTheme(accent: string, deep: string, liquid: string, glow = liquid) {
  const setTheme = useStore((s) => s.setTheme)
  useEffect(() => {
    setTheme({ accent, deep, liquid, glow })
  }, [accent, deep, liquid, glow, setTheme])
}
