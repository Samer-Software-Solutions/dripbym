import { Heart, Minus, Plus } from 'lucide-react'
import { effectivePrice, isLowStock, isSoldOut, type ProductRow } from '../lib/db'
import { useShop } from '../state'
import { Price } from './Price'

export function ProductCard({ product, onOpen }: { product: ProductRow; onOpen: () => void }) {
  const { t, store, name, description, categoryName, cart, maxQty, wishlist, toggleWishlist, addToBag, changeQty } = useShop()
  const saved = wishlist.includes(product.id)
  const soldOut = isSoldOut(product)
  const inBag = cart[product.id] || 0
  const percentOff = Math.round((1 - effectivePrice(product) / product.price) * 100)
  const title = name(product)
  const subtitle = description(product)

  return (
    <article className={`product-card ${soldOut ? 'is-sold-out' : ''}`}>
      <div className="product-image-wrap">
        {/* The title below is the keyboard and screen-reader way in; this makes the whole photo tappable too. */}
        <button type="button" className="product-image-button" onClick={onOpen} tabIndex={-1} aria-hidden="true">
          <img src={product.image_url} alt="" loading="lazy" />
        </button>
        {soldOut ? (
          <span className="product-tag sold-out">{t.soldOut}</span>
        ) : percentOff > 0 ? (
          <span className="product-tag sale">
            <bdi dir="ltr">−{percentOff}%</bdi>
          </span>
        ) : null}
        <button
          type="button"
          className={`wishlist-button ${saved ? 'active' : ''}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={`${saved ? t.removeWishlist : t.wishlist}: ${title}`}
          aria-pressed={saved}
        >
          <Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>

      <div className="product-info">
        <p className="product-brand">{categoryName(product.category_id)}</p>
        <h3>
          <button type="button" onClick={onOpen}>
            <bdi>{title}</bdi>
          </button>
        </h3>
        <p className="product-meta">
          {subtitle && <bdi>{subtitle}</bdi>}
          {isLowStock(product, store.settings.low_stock_threshold) && (
            <span className="low-stock">{t.onlyLeft.replace('{n}', String(product.stock))}</span>
          )}
        </p>
      </div>

      <div className="product-buy">
        <Price product={product} />
        {soldOut ? null : inBag > 0 ? (
          <div className="stepper" role="group" aria-label={`${t.quantity}: ${title}`}>
            <button type="button" onClick={() => changeQty(product.id, -1)} aria-label={t.decrease}>
              <Minus size={16} aria-hidden="true" />
            </button>
            <span aria-live="polite">{inBag}</span>
            <button type="button" onClick={() => changeQty(product.id, 1)} aria-label={t.increase} disabled={inBag >= maxQty(product)}>
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button type="button" className="add-button" onClick={() => addToBag(product)} aria-label={`${t.add}: ${title}`}>
            <Plus size={20} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  )
}
