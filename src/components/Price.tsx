import { effectivePrice, type ProductRow } from '../lib/db'
import { useShop } from '../state'

/** Current price, then the old one struck through. Each is isolated so Arabic text never runs them together. */
export function Price({ product, className = '' }: { product: ProductRow; className?: string }) {
  const { t } = useShop()
  const price = effectivePrice(product)
  return (
    <span className={`price ${className}`}>
      <bdi className={price < product.price ? 'price-now on-sale' : 'price-now'}>
        {price} <small>{t.qar}</small>
      </bdi>
      {price < product.price && (
        <del>
          <bdi>{product.price}</bdi>
        </del>
      )}
    </span>
  )
}
