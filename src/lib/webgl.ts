let cached: boolean | null = null
/** True when the browser can create a WebGL2 (or WebGL1) context. */
export function hasWebGL() {
  if (cached !== null) return cached
  try {
    const c = document.createElement('canvas')
    cached = !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    cached = false
  }
  return cached
}
export const isMobileView = () => window.innerWidth < 768 || window.innerWidth / window.innerHeight < 0.8
