import { useEffect, useState } from 'react'
import { PerformanceMonitor } from '@react-three/drei'
import { useThree } from '@react-three/fiber'

/** 'always' while the element is on screen, 'never' when it scrolls away. */
export function useVisibleFrameloop(ref: React.RefObject<HTMLElement | null>) {
  const [loop, setLoop] = useState<'always' | 'never'>('always')
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setLoop(e.isIntersecting ? 'always' : 'never'), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return loop
}

/**
 * Watches the frame rate: on slow devices drops the pixel ratio step by
 * step (down to 1); on fast ones lets it climb back to the max.
 */
export function AdaptiveQuality({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr)
  return (
    <PerformanceMonitor
      bounds={() => [45, 58]}
      flipflops={3}
      onDecline={() => setDpr(1)}
      onIncline={() => setDpr(Math.min(max, window.devicePixelRatio || 1))}
      onFallback={() => setDpr(1)}
    />
  )
}
