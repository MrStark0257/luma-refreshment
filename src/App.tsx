import { lazy, Suspense } from 'react'
import { createHashRouter, RouterProvider } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'

const Shop = lazy(() => import('./pages/Shop'))
const ProductPage = lazy(() => import('./pages/ProductPage'))
const Collection = lazy(() => import('./pages/Collection'))
const MixLab = lazy(() => import('./pages/MixLab'))
const About = lazy(() => import('./pages/About'))
const Contact = lazy(() => import('./pages/Contact'))
const Checkout = lazy(() => import('./pages/Checkout'))
const NotFound = lazy(() => import('./pages/NotFound'))

const wrap = (el: React.ReactNode) => <Suspense fallback={<div className="page-loading" />}>{el}</Suspense>

// Hash routing: works on any static host with no server rewrites.
const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/shop', element: wrap(<Shop />) },
      { path: '/product/:id', element: wrap(<ProductPage />) },
      { path: '/collections/:zone', element: wrap(<Collection />) },
      { path: '/mix-lab', element: wrap(<MixLab />) },
      { path: '/about', element: wrap(<About />) },
      { path: '/contact', element: wrap(<Contact />) },
      { path: '/checkout', element: wrap(<Checkout />) },
      { path: '*', element: wrap(<NotFound />) },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
