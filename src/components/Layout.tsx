import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Nav } from './Nav'
import { MobileMenu } from './MobileMenu'
import { CartDrawer } from './CartDrawer'
import { Toast } from './Toast'
import { Preloader } from './Preloader'
import { CompareDock } from './Compare'
import { QuickView } from './QuickView'
import { Footer } from './Footer'
import { Cursor, FlyToBag, PageWipe } from './Delight'
import { scrollToTop, startSmoothScroll } from '../lib/smoothScroll'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useShotQueue } from '../lib/shots'

const ShotStudio = lazy(() => import('../three/ShotStudio'))

export function Layout() {
  const { pathname, search } = useLocation()
  // the product photo studio loads the first time a photo is needed
  const shotsPending = useShotQueue()
  const [studio, setStudio] = useState(false)
  useEffect(() => {
    if (studio || shotsPending === 0) return
    // let the page finish loading first
    const t = setTimeout(() => setStudio(true), 900)
    return () => clearTimeout(t)
  }, [shotsPending, studio])

  useEffect(() => {
    startSmoothScroll()
  }, [])

  useLayoutEffect(() => {
    scrollToTop(true)
    // let the new page lay out, then re-measure any scroll triggers
    const t = setTimeout(() => ScrollTrigger.refresh(), 120)
    return () => clearTimeout(t)
  }, [pathname])

  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Nav />
      <MobileMenu />
      <main id="main" key={pathname + (pathname === '/shop' || pathname === '/mix-lab' ? '' : search)} className="page">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <CompareDock />
      <QuickView />
      <Toast />
      <Preloader />
      <PageWipe />
      <FlyToBag />
      <Cursor />
      {studio && (
        <Suspense fallback={null}>
          <ShotStudio />
        </Suspense>
      )}
    </>
  )
}
