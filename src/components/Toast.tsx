import { ArrowRight, Check } from 'lucide-react'
import { useShop } from '../state'

export function AddToast() {
  const { t, toast, dismissToast, bagOpen, setBagOpen } = useShop()
  // With the bag open the item is already in view, and the message would cover the checkout button.
  if (!toast || bagOpen) return null
  return (
    <div className="add-toast" role="status" aria-live="polite">
      <span>
        <Check size={16} aria-hidden="true" />
      </span>
      <div>
        <strong>{t.added}</strong>
        <p>
          <bdi>{toast}</bdi>
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          dismissToast()
          setBagOpen(true)
        }}
      >
        {t.viewBag}
        <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
