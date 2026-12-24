// How the shop groups, names and searches products. Everything here is worked out from the product
// rows, so nothing extra has to be filled in from the admin panel.

import { effectivePrice, isSoldOut, type CategoryRow, type ProductRow } from './db'

export type ProductType = 'beans' | 'drip' | 'capsules' | 'gear'
export const PRODUCT_TYPES: ProductType[] = ['beans', 'drip', 'capsules', 'gear']

/** Categories that hold equipment. Every other category is a coffee brand. */
const GEAR_CATEGORIES = new Set(['gear', 'filters'])
export const isBrand = (categoryId: string) => !GEAR_CATEGORIES.has(categoryId)

const CAPSULE = /capsul|كبسول/i
const DRIP = /\bdrip\b|\bdarb\b|درب|[أا]ظرف/i

/** Drip bags and capsules say so in their name; other coffee is whole beans. */
export function productType(p: ProductRow): ProductType {
  if (p.category_id && GEAR_CATEGORIES.has(p.category_id)) return 'gear'
  const names = `${p.name_en} ${p.name_ar ?? ''}`
  if (CAPSULE.test(names)) return 'capsules'
  if (DRIP.test(names)) return 'drip'
  return 'beans'
}

const KEEP_CAPS = new Set(['DENX'])

/**
 * Calms down names typed in capitals ("OLD TOWN CAPSULE" → "Old Town Capsule"). Display only:
 * orders and WhatsApp messages keep the name exactly as saved. Codes (P400S), initials (W.B.C)
 * and the brand after a slash (Watermelon / WTR) stay as they are.
 */
export function tidyName(raw: string): string {
  const shouting = !/[a-z]/.test(raw)
  let afterSlash = false
  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.startsWith('/')) afterSlash = true
      const plainCaps = /^[A-Z]+$/.test(word)
      if (afterSlash || !plainCaps || KEEP_CAPS.has(word)) return word
      if (!shouting && word.length < 4) return word
      return word[0] + word.slice(1).toLowerCase()
    })
    .join(' ')
}

/** Same coffee, any format: "Rocky Road", "ROCKY ROAD DRIP" and "ROCKY ROAD CAPSULE" share a key. */
function coffeeKey(p: ProductRow): string | null {
  if (productType(p) === 'gear') return null
  const base = p.name_en
    .toLowerCase()
    .replace(/\b(drip|capsul\w*|beans?)\b/g, '')
    .replace(/[^a-z0-9]/g, '')
  return base.length > 2 ? `${p.category_id}:${base}` : null
}

/** The other formats and sizes of a coffee. */
export function otherFormats(product: ProductRow, all: ProductRow[]): ProductRow[] {
  const key = coffeeKey(product)
  return key ? all.filter((p) => p.id !== product.id && coffeeKey(p) === key) : []
}

export type SortOrder = 'featured' | 'newest' | 'priceLow' | 'priceHigh'
export const SORT_ORDERS: SortOrder[] = ['featured', 'newest', 'priceLow', 'priceHigh']

export interface Filters {
  type: ProductType | null
  brand: string | null
  query: string
  saleOnly: boolean
  inStockOnly: boolean
  savedOnly: boolean
  sort: SortOrder
}

export const NO_FILTERS: Filters = {
  type: null,
  brand: null,
  query: '',
  saleOnly: false,
  inStockOnly: false,
  savedOnly: false,
  sort: 'featured',
}

/** Search ignores case and the usual Arabic spelling variants (فراولة / فراوله, أش / اش). */
const searchable = (text: string) =>
  text
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064b-\u0652\u0640]/g, '')

/** On sale = has a lower sale price. These products make up the "Sales" category by themselves. */
export const onSale = (p: ProductRow) => effectivePrice(p) < p.price

export function filterProducts(products: ProductRow[], categories: CategoryRow[], wishlist: string[], f: Filters): ProductRow[] {
  const words = searchable(f.query).split(/\s+/).filter(Boolean)
  const categoryText = new Map(categories.map((c) => [c.id, `${c.name_en} ${c.name_ar}`]))

  const found = products.filter((p) => {
    if (f.type && productType(p) !== f.type) return false
    if (f.brand && p.category_id !== f.brand) return false
    if (f.saleOnly && !onSale(p)) return false
    if (f.inStockOnly && isSoldOut(p)) return false
    if (f.savedOnly && !wishlist.includes(p.id)) return false
    if (!words.length) return true
    const text = searchable([p.name_en, p.name_ar, p.description_en, p.description_ar, categoryText.get(p.category_id ?? '')].join(' '))
    return words.every((w) => text.includes(w))
  })

  // Array.sort is stable, so products that tie keep the order set in the admin panel.
  const bySort = (a: ProductRow, b: ProductRow) => {
    if (f.sort === 'priceLow') return effectivePrice(a) - effectivePrice(b)
    if (f.sort === 'priceHigh') return effectivePrice(b) - effectivePrice(a)
    if (f.sort === 'newest') return (b.created_at ?? '').localeCompare(a.created_at ?? '')
    return 0
  }
  // Whatever the order, sold-out products come last.
  return found.sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)) || bySort(a, b))
}
