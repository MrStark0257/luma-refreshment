import { Link } from 'react-router-dom'
import { usePageTitle } from '../lib/usePageTitle'
import { VesselArt } from '../components/VesselArt'
import { Icon } from '../components/Icon'

export default function NotFound() {
  usePageTitle('Page not found')
  return (
    <section className="container simple-page">
      <VesselArt
        product={{ id: 'empty', name: 'Empty', vessel: 'glass', fizz: 0, colors: { liquid: '#d9f6f8', accent: '#19b8c9', deep: '#0b4f5c', label: '#fff' } }}
        level={0.08}
        className="simple-art"
      />
      <h1 className="display simple-title">
        This glass is <span className="serif">empty</span>
      </h1>
      <p className="simple-lead">We couldn’t find that page. Let’s get you a refill.</p>
      <div className="nf-row">
        <Link to="/" className="btn btn-primary">
          Back home <Icon name="arrow" />
        </Link>
        <Link to="/shop" className="btn btn-ghost">
          Browse the shop
        </Link>
        <Link to="/mix-lab" className="btn btn-ghost">
          Mix your own
        </Link>
      </div>
    </section>
  )
}
