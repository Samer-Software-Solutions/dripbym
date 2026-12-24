import { useMemo, useState } from 'react'
import type { OrderRow, ProductRow } from '../lib/db'
import { useT } from './i18n'
import { PERIODS, computeStats, hasStats, type Bucket, type Period } from './stats'
import { Thumb } from './ui'

export default function StatsPage({ orders, products }: { orders: OrderRow[]; products: ProductRow[] }) {
  const { t, money, productName } = useT()
  const [period, setPeriod] = useState<Period>('month')
  const stats = useMemo(() => computeStats(orders, period), [orders, period])
  const current = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])

  return (
    <div className="ad-page">
      <div className="ad-section-head ad-section-head--bare">
        <div>
          <h1>{t.statsTitle}</h1>
          <p className="ad-muted">{t.statsIntro}</p>
        </div>
        <div className="ad-segment" role="group" aria-label={t.periodLabel}>
          {PERIODS.map((id) => (
            <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)}>
              {t.periods[id]}
            </button>
          ))}
        </div>
      </div>

      {!hasStats(orders) ? (
        <div className="ad-card ad-empty">
          <h2>{t.noStats}</h2>
          <p>{t.noStatsHint}</p>
        </div>
      ) : (
        <>
          <dl className="ad-figures">
            <div className="ad-figure ad-figure--main">
              <dt>{t.profit}</dt>
              <dd>{money(stats.profit)}</dd>
              {stats.sales > 0 && <dd className="ad-figure-note">{t.profitOfSales(Math.round((stats.profit / stats.sales) * 100))}</dd>}
            </div>
            <div className="ad-figure">
              <dt>{t.salesTotal}</dt>
              <dd>{money(stats.sales)}</dd>
            </div>
            <div className="ad-figure">
              <dt>{t.costTotal}</dt>
              <dd>{money(stats.cost)}</dd>
            </div>
            <div className="ad-figure">
              <dt>{t.ordersCount}</dt>
              <dd>{stats.orders}</dd>
            </div>
            <div className="ad-figure">
              <dt>{t.deliveryTotal}</dt>
              <dd>{money(stats.delivery)}</dd>
              <dd className="ad-figure-note">{t.deliveryNote}</dd>
            </div>
          </dl>

          {stats.orders === 0 ? (
            <div className="ad-card ad-empty">
              <p>{t.noStatsPeriod}</p>
            </div>
          ) : (
            <>
              {stats.buckets.length > 1 && <ProfitChart buckets={stats.buckets} monthly={stats.monthly} />}

              <section className="ad-card" aria-labelledby="by-product">
                <h2 id="by-product">{t.profitByProduct}</h2>
                <table className="ad-table ad-table--products">
                  <thead>
                    <tr>
                      <th scope="col">{t.colProduct}</th>
                      <th scope="col">{t.colSold}</th>
                      <th scope="col">{t.salesTotal}</th>
                      <th scope="col">{t.costTotal}</th>
                      <th scope="col">{t.profit}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.products.map((row) => {
                      // Show today's name and photo when the product still exists.
                      const product = current.get(row.item.product_id) ?? row.item
                      return (
                        <tr key={row.item.product_id}>
                          <th scope="row">
                            <span className="ad-table-product">
                              <Thumb src={product.image_url} size={44} />
                              <bdi>{productName(product)}</bdi>
                            </span>
                          </th>
                          <td>{row.sold}</td>
                          <td>{money(row.sales)}</td>
                          <td>{money(row.cost)}</td>
                          <td className={row.profit < 0 ? 'is-loss' : undefined}>
                            <strong>{money(row.profit)}</strong>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </section>
            </>
          )}
        </>
      )}
    </div>
  )
}

/* ---------- Profit per day or month ---------- */

/** Round axis values covering the data and zero: 0, 50, 100, 150… */
function axisTicks(low: number, high: number): number[] {
  const rough = Math.max(high - low, 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max(1, [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!)
  const ticks = []
  for (let n = Math.floor(low / step); n <= Math.ceil(high / step); n++) ticks.push(n * step)
  return ticks
}

function ProfitChart({ buckets, monthly }: { buckets: Bucket[]; monthly: boolean }) {
  const { t, lang, money } = useT()
  const [active, setActive] = useState<number | null>(null)

  const locale = lang === 'ar' ? 'ar-QA-u-nu-latn-ca-gregory' : 'en-GB'
  const format = new Intl.DateTimeFormat(locale, monthly ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' })
  // Arabic has no short month names, so the axis uses numbers there (23/12); full names would overlap on a phone.
  const month = lang === 'ar' ? 'numeric' : 'short'
  const axis = new Intl.DateTimeFormat(locale, monthly ? { month, year: '2-digit' } : { day: 'numeric', month })
  const values = buckets.map((b) => b.profit)
  const ticks = axisTicks(Math.min(0, ...values), Math.max(0, ...values))
  const bottom = ticks[0]
  const span = ticks[ticks.length - 1] - bottom || 1
  const y = (value: number) => ((value - bottom) / span) * 100
  // About six date labels, counted back from today.
  const labelEvery = Math.ceil(buckets.length / 6)
  const shown = active === null ? null : buckets[active]

  return (
    <section className="ad-card" aria-labelledby="profit-chart">
      <h2 id="profit-chart">{t.profitOverTime}</h2>
      <div className="ad-chart" aria-hidden onPointerLeave={() => setActive(null)}>
        {ticks.map((tick) => (
          <div key={tick} className={`ad-chart-line${tick === 0 ? ' is-zero' : ''}`} style={{ bottom: `${y(tick)}%` }}>
            <span>
              <bdi dir="ltr">{tick.toLocaleString('en-US')}</bdi>
            </span>
          </div>
        ))}
        <div className="ad-chart-columns">
          {buckets.map((bucket, i) => (
            <div
              key={bucket.start.getTime()}
              className={`ad-chart-column${active === i ? ' is-active' : ''}`}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
            >
              {bucket.profit !== 0 && (
                <span
                  className={`ad-chart-bar${bucket.profit < 0 ? ' is-loss' : ''}`}
                  style={{ bottom: `${y(Math.min(0, bucket.profit))}%`, height: `${(Math.abs(bucket.profit) / span) * 100}%` }}
                />
              )}
              {(buckets.length - 1 - i) % labelEvery === 0 && <span className="ad-chart-date">{axis.format(bucket.start)}</span>}
            </div>
          ))}
        </div>
        {shown && active !== null && (
          <div
            className="ad-chart-tip"
            style={{
              insetInlineStart: `clamp(64px, ${((active + 0.5) / buckets.length) * 100}%, 100% - 64px)`,
              bottom: `${y(Math.max(0, shown.profit))}%`,
            }}
          >
            <strong>{money(shown.profit)}</strong>
            <span>{format.format(shown.start)}</span>
          </div>
        )}
      </div>

      <details className="ad-chart-table">
        <summary>{t.showNumbers}</summary>
        <table className="ad-table">
          <thead>
            <tr>
              <th scope="col">{t.date}</th>
              <th scope="col">{t.profit}</th>
            </tr>
          </thead>
          <tbody>
            {[...buckets].reverse().map((bucket) => (
              <tr key={bucket.start.getTime()}>
                <th scope="row">{format.format(bucket.start)}</th>
                <td>{money(bucket.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
