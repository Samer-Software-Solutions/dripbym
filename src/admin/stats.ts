// Turns approved orders into profit figures.
// - Uses the price the customer paid (so sale prices count as they were) and the cost recorded on approval.
// - Products without a recorded cost are skipped completely, and so are orders with nothing else in them.
import type { OrderItem, OrderRow } from '../lib/db'
import { roundMoney } from './format'

export const PERIODS = ['today', 'week', 'month', 'all'] as const
export type Period = (typeof PERIODS)[number]

export interface ProductStats {
  item: OrderItem
  sold: number
  sales: number
  cost: number
  profit: number
}

export interface Bucket {
  start: Date
  profit: number
}

export interface Stats {
  orders: number
  sales: number
  cost: number
  profit: number
  delivery: number
  /** Most profitable first. */
  products: ProductStats[]
  /** Profit per day, or per month when there are more than about two months of days. Empty for one day. */
  buckets: Bucket[]
  monthly: boolean
}

const day = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset)
const month = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth() + offset, 1)

const costedItems = (order: OrderRow) =>
  order.status === 'approved' && order.item_costs ? order.items.filter((item) => item.product_id in order.item_costs!) : []

/** True once there is at least one sale with a known cost, in any period. */
export const hasStats = (orders: OrderRow[]) => orders.some((order) => costedItems(order).length > 0)

export function computeStats(orders: OrderRow[], period: Period, now = new Date()): Stats {
  const from = { today: day(now), week: day(now, -6), month: day(now, -29), all: null }[period]
  const stats: Stats = { orders: 0, sales: 0, cost: 0, profit: 0, delivery: 0, products: [], buckets: [], monthly: false }
  const products = new Map<string, ProductStats>()
  const sales: { at: Date; profit: number }[] = []

  // Orders come newest first, so each product keeps the name and photo of its latest sale.
  for (const order of orders) {
    const at = new Date(order.approved_at ?? order.created_at)
    const items = costedItems(order)
    if (!items.length || (from && at < from)) continue

    let orderProfit = 0
    for (const item of items) {
      const paid = item.unit_price * item.qty
      const cost = order.item_costs![item.product_id] * item.qty
      const row = products.get(item.product_id) ?? { item, sold: 0, sales: 0, cost: 0, profit: 0 }
      row.sold += item.qty
      row.sales = roundMoney(row.sales + paid)
      row.cost = roundMoney(row.cost + cost)
      row.profit = roundMoney(row.sales - row.cost)
      products.set(item.product_id, row)
      stats.sales = roundMoney(stats.sales + paid)
      stats.cost = roundMoney(stats.cost + cost)
      orderProfit += paid - cost
    }
    stats.orders++
    stats.delivery = roundMoney(stats.delivery + order.delivery_fee)
    sales.push({ at, profit: orderProfit })
  }
  stats.profit = roundMoney(stats.sales - stats.cost)
  stats.products = [...products.values()].sort((a, b) => b.profit - a.profit)

  if (period !== 'today' && sales.length) {
    const first = from ?? day(sales.reduce((min, s) => (s.at < min ? s.at : min), now))
    stats.monthly = first < day(now, -61)
    const unit = stats.monthly ? month : day
    // At least a week of days, so a new shop's chart isn't one lonely column.
    const begin = stats.monthly || first < day(now, -6) ? unit(first) : day(now, -6)
    for (let i = 0, start = begin; start <= now; start = unit(begin, ++i)) stats.buckets.push({ start, profit: 0 })
    const byStart = new Map(stats.buckets.map((bucket) => [bucket.start.getTime(), bucket]))
    for (const sale of sales) {
      const bucket = byStart.get(unit(sale.at).getTime())
      if (bucket) bucket.profit = roundMoney(bucket.profit + sale.profit)
    }
  }
  return stats
}
