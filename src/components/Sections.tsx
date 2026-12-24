import { ArrowRight, Coffee, Instagram, MessageCircle, RotateCcw, ShieldCheck, Truck } from 'lucide-react'
import { brewingCornerId, featuredIds } from '../data/store'
import { PRODUCT_TYPES, type ProductType } from '../lib/catalog'
import { isSoldOut, type ProductRow } from '../lib/db'
import { useShop } from '../state'
import { Price } from './Price'

const FEATURED_COUNT = 3

/** The hand-picked products, with any that sold out swapped for others in stock, from different brands. */
function pickFeatured(products: ProductRow[]): ProductRow[] {
  const picked = featuredIds.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined && !isSoldOut(p)) as ProductRow[]
  for (const p of products) {
    if (picked.length >= FEATURED_COUNT) break
    const newBrand = !picked.some((x) => x.category_id === p.category_id)
    if (newBrand && !isSoldOut(p) && (p.images?.length ?? 0) > 1) picked.push(p)
  }
  return picked
}

export function Flavours({ onOpenProduct }: { onOpenProduct: (product: ProductRow) => void }) {
  const { t, content, store, name, categoryName } = useShop()

  return (
    <section className="flavours-section" id="flavours">
      <div className="flavour-intro">
        <h2>{content('flavourTitle')}</h2>
        <p>{content('flavourText')}</p>
        <a href="#collection" className="light-button">
          {t.shop}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
      <div className="flavour-grid">
        {pickFeatured(store.products).map((product) => (
          <button type="button" key={product.id} className="flavour-card" onClick={() => onOpenProduct(product)}>
            <span className="flavour-image">
              <img src={product.image_url} alt="" loading="lazy" />
            </span>
            <span className="flavour-brand">{categoryName(product.category_id)}</span>
            <strong>
              <bdi>{name(product)}</bdi>
            </strong>
            <Price product={product} />
          </button>
        ))}
      </div>
    </section>
  )
}

export function BrewingCorner({ onExplore }: { onExplore: () => void }) {
  const { t, content, store } = useShop()
  const image = store.products.find((p) => p.id === brewingCornerId)?.image_url ?? '/images/denx.webp'

  return (
    <section className="gifting-section" id="gifting">
      <div className="gifting-image">
        <img src={image} alt="DENX complete coffee brewing kit" loading="lazy" />
      </div>
      <div className="gifting-copy">
        <h2>{content('brewingTitle')}</h2>
        <p>{content('brewingText')}</p>
        <ul>
          {t.brewingPoints.map((point) => (
            <li key={point}>
              <Coffee size={18} strokeWidth={1.7} aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
        <a className="primary-button" href="#products" onClick={onExplore}>
          {t.brewingCta}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}

export function Story() {
  const { content } = useShop()
  return (
    <section className="story-section" id="story">
      <img src="/images/drip-logo.webp" alt="" loading="lazy" />
      <h2>{content('storyTitle')}</h2>
      <p>{content('storyText')}</p>
    </section>
  )
}

export function Policies() {
  const { t, content, store } = useShop()
  const { delivery_inside_fee: inside, delivery_outside_fee: outside } = store.settings
  const fee = (amount: number) => (amount ? `${amount} ${t.qar}` : t.free)

  return (
    <section className="policies-section" aria-labelledby="policies-title">
      <h2 id="policies-title">{t.goodToKnow}</h2>
      <div className="policy-grid">
        <article>
          <Truck size={24} strokeWidth={1.6} aria-hidden="true" />
          <h3>{t.policyDelivery}</h3>
          <dl>
            <div>
              <dt>{t.insideDoha}</dt>
              <dd>{fee(inside)}</dd>
            </div>
            <div>
              <dt>{t.outsideDoha}</dt>
              <dd>{fee(outside)}</dd>
            </div>
          </dl>
          <p>{content('policyDelivery')}</p>
        </article>
        <article>
          <RotateCcw size={24} strokeWidth={1.6} aria-hidden="true" />
          <h3>{t.policyReturns}</h3>
          <p>{content('policyReturns')}</p>
        </article>
        <article>
          <ShieldCheck size={24} strokeWidth={1.6} aria-hidden="true" />
          <h3>{t.policyPrivacy}</h3>
          <p>{content('policyPrivacy')}</p>
        </article>
      </div>
    </section>
  )
}

export function Footer({ onShowType, onShowSales }: { onShowType: (type: ProductType) => void; onShowSales: () => void }) {
  const { t, store } = useShop()
  const whatsapp = store.settings.whatsapp.replace(/\D/g, '')
  const { instagram } = store.settings
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <img src="/images/drip-logo.webp" alt="Drip by M" loading="lazy" />
        <p>{t.footer}</p>
      </div>
      <nav aria-label={t.footerShop}>
        <h3>{t.footerShop}</h3>
        <a href="#products" onClick={onShowSales}>
          {t.sales}
        </a>
        {PRODUCT_TYPES.map((type) => (
          <a key={type} href="#products" onClick={() => onShowType(type)}>
            {t.types[type]}
          </a>
        ))}
      </nav>
      {(whatsapp || instagram) && (
        <div className="footer-contact">
          <h3>{t.footerContact}</h3>
          {whatsapp && (
            <a className="contact-button" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">
              <MessageCircle size={18} aria-hidden="true" />
              WhatsApp
            </a>
          )}
          {instagram && (
            <a className="contact-button" href={instagram} target="_blank" rel="noreferrer">
              <Instagram size={18} aria-hidden="true" />
              Instagram
            </a>
          )}
        </div>
      )}
    </footer>
  )
}
