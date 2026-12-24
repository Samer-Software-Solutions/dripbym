import { useEffect, useMemo, useState } from 'react'
import { Heart, Minus, Plus, ShoppingBag } from 'lucide-react'
import { otherFormats, productType } from '../lib/catalog'
import { effectivePrice, isLowStock, isSoldOut, productImages, type ProductRow } from '../lib/db'
import { useShop } from '../state'
import { Overlay } from './Overlay'
import { Price } from './Price'
import { ProductGallery } from './ProductGallery'

interface ProductDialogProps {
  product: ProductRow | null
  onClose: () => void
  onOpenProduct: (product: ProductRow) => void
}

export function ProductDialog({ product, onClose, onOpenProduct }: ProductDialogProps) {
  const { t, isRtl, store, name, description, details, categoryName, cart, maxQty, addToBag, wishlist, toggleWishlist } = useShop()
  // Keep the last product rendered while the dialog animates closed.
  const [shown, setShown] = useState<ProductRow | null>(product)
  const [qty, setQty] = useState(1)

  useEffect(() => {
    if (product) {
      setShown(product)
      setQty(1)
    }
  }, [product])

  const soldOut = shown ? isSoldOut(shown) : false
  const lowStock = shown ? isLowStock(shown, store.settings.low_stock_threshold) : false
  const canAdd = shown ? maxQty(shown) - (cart[shown.id] || 0) : 0
  const maxedOut = !soldOut && canAdd <= 0
  const amount = Math.max(1, Math.min(qty, canAdd))
  const saved = shown ? wishlist.includes(shown.id) : false
  const formats = useMemo(() => (shown ? otherFormats(shown, store.products) : []), [shown, store.products])
  // Same photos → same array, so the gallery only resets when the photos really change.
  const imagesKey = shown ? productImages(shown).join('\n') : ''
  const images = useMemo(() => (imagesKey ? imagesKey.split('\n') : []), [imagesKey])

  return (
    <Overlay
      open={!!product}
      onClose={onClose}
      variant="dialog"
      className="product-dialog"
      labelledBy="product-dialog-title"
      closeLabel={t.close}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {shown && (
        <>
          <ProductGallery images={images} alt={name(shown)} />

          <div className="product-dialog-copy">
            <div className="dialog-scroll">
              <p className="product-brand">{categoryName(shown.category_id)}</p>
              <h2 id="product-dialog-title" className="dialog-title">
                <bdi>{name(shown)}</bdi>
              </h2>
              <Price product={shown} className="large" />

              <ul className="dialog-facts">
                <li>{t.types[productType(shown)]}</li>
                {description(shown) && (
                  <li>
                    <bdi>{description(shown)}</bdi>
                  </li>
                )}
                {soldOut && <li className="sold-out">{t.soldOut}</li>}
                {lowStock && <li className="low-stock">{t.onlyLeft.replace('{n}', String(shown.stock))}</li>}
              </ul>

              {formats.length > 0 && (
                <div className="dialog-detail">
                  <h3>{t.alsoAvailable}</h3>
                  <div className="format-list">
                    {formats.map((f) => (
                      <button type="button" key={f.id} onClick={() => onOpenProduct(f)} className={isSoldOut(f) ? 'is-sold-out' : ''}>
                        <img src={f.image_url} alt="" />
                        <span>
                          {t.types[productType(f)]}
                          {description(f) && (
                            <>
                              {' · '}
                              <bdi>{description(f)}</bdi>
                            </>
                          )}
                          <small>{isSoldOut(f) ? t.soldOut : `${effectivePrice(f)} ${t.qar}`}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {details(shown) && (
                <div className="dialog-detail">
                  <h3>{t.productDetails}</h3>
                  <p dir="auto">{details(shown)}</p>
                </div>
              )}
              <div className="dialog-detail">
                <h3>{t.packaging}</h3>
                <p>{t.packagingText}</p>
              </div>
            </div>

            <div className="dialog-buy">
              {!soldOut && !maxedOut && (
                <div className="stepper" role="group" aria-label={t.quantity}>
                  <button type="button" onClick={() => setQty(amount - 1)} disabled={amount <= 1} aria-label={t.decrease}>
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <span aria-live="polite">{amount}</span>
                  <button type="button" onClick={() => setQty(amount + 1)} disabled={amount >= canAdd} aria-label={t.increase}>
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
              )}
              <button
                type="button"
                className="primary-button"
                disabled={soldOut || maxedOut}
                onClick={() => {
                  addToBag(shown, amount)
                  onClose()
                }}
              >
                {soldOut ? (
                  t.soldOut
                ) : maxedOut ? (
                  t.maxInBag
                ) : (
                  <>
                    {t.add}
                    <ShoppingBag size={17} aria-hidden="true" />
                  </>
                )}
              </button>
              <button
                type="button"
                className={`dialog-save ${saved ? 'active' : ''}`}
                onClick={() => toggleWishlist(shown.id)}
                aria-label={saved ? t.removeWishlist : t.wishlist}
                aria-pressed={saved}
              >
                <Heart size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
    </Overlay>
  )
}
