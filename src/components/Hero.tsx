import { ArrowRight } from 'lucide-react'
import { useShop } from '../state'

export function Hero() {
  const { t, content } = useShop()
  return (
    <section className="coffee-hero" aria-label={t.heroLabel}>
      <div className="coffee-hero-content">
        <h1>
          <span>{content('heroTitleA')}</span> <span className="accent">{content('heroTitleB')}</span>
        </h1>
        <p className="coffee-intro">{content('heroText')}</p>
        <a href="#collection" className="primary-button">
          {t.heroCta}
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      </div>
      <div className="coffee-hero-photo">
        <img src="/images/coffee-hero-v3.webp" alt={t.heroImageAlt} width={1893} height={1185} {...{ fetchpriority: 'high' }} />
      </div>
    </section>
  )
}
