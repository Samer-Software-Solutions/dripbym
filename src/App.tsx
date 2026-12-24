import { useCallback, useRef, useState } from 'react'
import { NO_FILTERS, type Filters, type ProductType } from './lib/catalog'
import type { ProductRow } from './lib/db'
import { useShop } from './state'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Collection } from './components/Collection'
import { BrewingCorner, Flavours, Footer, Policies, Story } from './components/Sections'
import { CartSheet } from './components/CartSheet'
import { ProductDialog } from './components/ProductDialog'
import { AddToast } from './components/Toast'

export default function App() {
  const { isRtl } = useShop()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [openProduct, setOpenProduct] = useState<ProductRow | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const updateFilters = useCallback((change: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...change })), [])
  /** Used by links elsewhere on the page: show just this type, whatever was filtered before. */
  const showType = (type: ProductType | null) => setFilters({ ...NO_FILTERS, type })

  const showSales = () => setFilters({ ...NO_FILTERS, saleOnly: true })

  const openSearch = () => {
    document.getElementById('products')?.scrollIntoView()
    searchRef.current?.focus({ preventScroll: true })
  }

  return (
    <main className="storefront" dir={isRtl ? 'rtl' : 'ltr'}>
      <Header onSearch={openSearch} onShowSaved={() => setFilters({ ...NO_FILTERS, savedOnly: true })} onShowSales={showSales} />
      <Hero />
      <Collection filters={filters} onChange={updateFilters} searchRef={searchRef} onOpenProduct={setOpenProduct} />
      <Flavours onOpenProduct={setOpenProduct} />
      <BrewingCorner onExplore={() => showType('gear')} />
      <Story />
      <Policies />
      <Footer onShowType={showType} onShowSales={showSales} />
      <CartSheet />
      <ProductDialog product={openProduct} onClose={() => setOpenProduct(null)} onOpenProduct={setOpenProduct} />
      <AddToast />
    </main>
  )
}
