import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react'
import { NO_FILTERS, PRODUCT_TYPES, SORT_ORDERS, filterProducts, isBrand, onSale, productType, type Filters, type ProductType, type SortOrder } from '../lib/catalog'
import { isSoldOut, type ProductRow } from '../lib/db'
import { useShop } from '../state'
import { ProductCard } from './ProductCard'
import { TypeArt } from './TypeArt'

const PAGE_SIZE = 24

interface CollectionProps {
  filters: Filters
  onChange: (change: Partial<Filters>) => void
  searchRef: RefObject<HTMLInputElement>
  onOpenProduct: (product: ProductRow) => void
}

export function Collection({ filters, onChange, searchRef, onOpenProduct }: CollectionProps) {
  const { t, content, store, categoryName, wishlist } = useShop()
  const { products, categories } = store
  const [limit, setLimit] = useState(PAGE_SIZE)
  const results = useRef<HTMLDivElement>(null)

  const found = useMemo(() => filterProducts(products, categories, wishlist, filters), [products, categories, wishlist, filters])

  const typeCounts = useMemo(() => {
    const counts = { beans: 0, drip: 0, capsules: 0, gear: 0 }
    for (const p of products) counts[productType(p)]++
    return counts
  }, [products])

  const saleCount = useMemo(() => products.filter(onSale).length, [products])

  /** Brands that have something in the chosen category, each with a photo (of something in stock if possible). */
  const brands = useMemo(() => {
    const pool = products.filter((p) => (!filters.type || productType(p) === filters.type) && (!filters.saleOnly || onSale(p)))
    return categories
      .filter((c) => filters.type === 'gear' || isBrand(c.id))
      .map((c) => {
        const items = pool.filter((p) => p.category_id === c.id)
        return { id: c.id, count: items.length, image: (items.find((p) => !isSoldOut(p)) ?? items[0])?.image_url }
      })
      .filter((b) => b.count > 0)
  }, [products, categories, filters.type, filters.saleOnly])

  // New filters: back to the first page, and to the top of the results if they were scrolled past.
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setLimit(PAGE_SIZE)
    const el = results.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'auto' })
  }, [filters])

  const chooseType = (type: ProductType) => {
    const next = filters.type === type ? null : type
    const brandStays = products.some((p) => p.category_id === filters.brand && (!next || productType(p) === next))
    onChange({ type: next, brand: brandStays ? filters.brand : null, saleOnly: false })
  }
  const chooseSales = () => onChange({ type: null, brand: null, saleOnly: !filters.saleOnly || filters.type !== null })
  const salesActive = filters.saleOnly && filters.type === null

  const filtered = !!(filters.type || filters.brand || filters.query || filters.saleOnly || filters.inStockOnly || filters.savedOnly)
  const clear = () => onChange({ ...NO_FILTERS, sort: filters.sort })
  const visible = found.slice(0, limit)

  return (
    <section className="collection-section" id="collection">
      <div className="section-heading">
        <h2>{content('collectionTitle')}</h2>
        <p>{content('collectionText')}</p>
      </div>

      <div className={`type-tiles ${saleCount ? 'with-sales' : ''}`} role="group" aria-label={t.shopByType}>
        {saleCount > 0 && (
          <button type="button" className={`type-tile sales ${salesActive ? 'active' : ''}`} aria-pressed={salesActive} onClick={chooseSales}>
            <TypeArt type="sales" />
            <span className="type-name">{t.sales}</span>
            <span className="type-hint">{t.salesHint}</span>
            <span className="type-count">{saleCount}</span>
          </button>
        )}
        {PRODUCT_TYPES.filter((type) => typeCounts[type] > 0).map((type) => (
          <button
            type="button"
            key={type}
            className={`type-tile ${type} ${filters.type === type ? 'active' : ''}`}
            aria-pressed={filters.type === type}
            onClick={() => chooseType(type)}
          >
            <TypeArt type={type} />
            <span className="type-name">{t.types[type]}</span>
            <span className="type-hint">{t.typeHints[type]}</span>
            <span className="type-count">{typeCounts[type]}</span>
          </button>
        ))}
      </div>

      {brands.length > 1 && (
        <BrandRail key={`${filters.type}-${filters.saleOnly}`}>
          <button type="button" className={`brand-chip ${filters.brand ? '' : 'active'}`} aria-pressed={!filters.brand} onClick={() => onChange({ brand: null })}>
            <span className="brand-photo">
              <img src="/images/drip-icon-v3.webp" alt="" loading="lazy" />
            </span>
            {t.allBrands}
          </button>
          {brands.map((b) => (
            <button
              type="button"
              key={b.id}
              className={`brand-chip ${filters.brand === b.id ? 'active' : ''}`}
              aria-pressed={filters.brand === b.id}
              onClick={() => onChange({ brand: filters.brand === b.id ? null : b.id })}
            >
              <span className="brand-photo">
                <img src={b.image} alt="" loading="lazy" />
              </span>
              <bdi>{categoryName(b.id)}</bdi>
            </button>
          ))}
        </BrandRail>
      )}

      <div className="shop-results" id="products" ref={results}>
        <div className="shop-toolbar">
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={filters.query}
              onChange={(e) => onChange({ query: e.target.value })}
              placeholder={t.searchPlaceholder}
              aria-label={t.search}
              enterKeyHint="search"
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            {filters.query && (
              <button type="button" onClick={() => onChange({ query: '' })} aria-label={t.clearSearch}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <label className="sort-field">
            <span className="sr-only">{t.sort}</span>
            <select value={filters.sort} onChange={(e) => onChange({ sort: e.target.value as SortOrder })}>
              {SORT_ORDERS.map((s) => (
                <option key={s} value={s}>
                  {t.sorts[s]}
                </option>
              ))}
            </select>
          </label>
          <div className="quick-filters">
            <button type="button" className={filters.saleOnly ? 'active' : ''} aria-pressed={filters.saleOnly} onClick={() => onChange({ saleOnly: !filters.saleOnly })}>
              {t.onSale}
            </button>
            <button type="button" className={filters.inStockOnly ? 'active' : ''} aria-pressed={filters.inStockOnly} onClick={() => onChange({ inStockOnly: !filters.inStockOnly })}>
              {t.inStock}
            </button>
            <button type="button" className={filters.savedOnly ? 'active' : ''} aria-pressed={filters.savedOnly} onClick={() => onChange({ savedOnly: !filters.savedOnly })}>
              <Heart size={14} aria-hidden="true" />
              {t.saved}
            </button>
          </div>
        </div>

        <div className="result-line">
          <p role="status">{found.length === 1 ? t.productCountOne : t.productCount.replace('{n}', String(found.length))}</p>
          {filters.saleOnly && (
            <button type="button" className="active-filter" onClick={() => onChange({ saleOnly: false })}>
              {t.sales}
              <X size={14} aria-hidden="true" />
              <span className="sr-only">{t.remove}</span>
            </button>
          )}
          {filters.type && (
            <button type="button" className="active-filter" onClick={() => onChange({ type: null })}>
              {t.types[filters.type]}
              <X size={14} aria-hidden="true" />
              <span className="sr-only">{t.remove}</span>
            </button>
          )}
          {filters.brand && (
            <button type="button" className="active-filter" onClick={() => onChange({ brand: null })}>
              <bdi>{categoryName(filters.brand)}</bdi>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">{t.remove}</span>
            </button>
          )}
          {filtered && (
            <button type="button" className="clear-filters" onClick={clear}>
              {t.clearFilters}
            </button>
          )}
        </div>

        {found.length === 0 ? (
          <div className="no-results">
            <h3>{filters.savedOnly && !wishlist.length ? t.noSaved : t.noResults}</h3>
            <p>{filters.savedOnly && !wishlist.length ? t.noSavedHint : t.noResultsHint}</p>
            <button type="button" className="primary-button" onClick={clear}>
              {t.allProducts}
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} onOpen={() => onOpenProduct(product)} />
            ))}
          </div>
        )}

        {found.length > limit && (
          <div className="load-more">
            <p>{t.showingOf.replace('{n}', String(visible.length)).replace('{total}', String(found.length))}</p>
            <progress value={visible.length} max={found.length} aria-hidden="true" />
            <button type="button" className="secondary-button" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              {t.loadMore}
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

/** One sideways-scrolling row of brands: swipe on a phone, arrows on a computer. */
function BrandRail({ children }: { children: React.ReactNode }) {
  const { t } = useShop()
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ back: false, forward: false })

  const measure = () => {
    const el = track.current
    if (!el) return
    const position = Math.abs(el.scrollLeft) // negative in right-to-left layouts
    setEdges({ back: position > 4, forward: position < el.scrollWidth - el.clientWidth - 4 })
  }

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [children])

  const go = (direction: 1 | -1) => {
    const el = track.current
    if (!el) return
    const rtl = getComputedStyle(el).direction === 'rtl'
    el.scrollBy({ left: direction * (rtl ? -1 : 1) * el.clientWidth * 0.75, behavior: 'smooth' })
  }

  return (
    <div className={`brand-rail ${edges.back ? 'fade-back' : ''} ${edges.forward ? 'fade-forward' : ''}`}>
      <h3>{t.shopByBrand}</h3>
      <div className="rail-arrows">
        <button type="button" onClick={() => go(-1)} disabled={!edges.back} aria-label={t.scrollBack}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => go(1)} disabled={!edges.forward} aria-label={t.scrollForward}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="brand-track" ref={track} onScroll={measure} role="group" aria-label={t.shopByBrand}>
        {children}
      </div>
    </div>
  )
}
