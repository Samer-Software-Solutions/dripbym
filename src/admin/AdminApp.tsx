import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import {
  ChartColumn,
  ClipboardList,
  ExternalLink,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  Settings as SettingsIcon,
  ShieldAlert,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { CategoryRow, OrderRow, ProductRow, SettingsRow } from '../lib/db'
import {
  byNewest,
  byOrder,
  fetchCategories,
  fetchCosts,
  fetchOrders,
  fetchProducts,
  fetchSettings,
  isAdmin,
  subscribeToStore,
  type Costs,
} from './api'
import { accountName } from './account'
import { I18nProvider, useT, type Dict } from './i18n'
import { disablePush, onOpenOrdersRequest, registerAdminWorker } from './push'
import { playChime, unlockSound } from './sound'
import { LangToggle, Spinner, ToastProvider, useToast } from './ui'
import Login from './Login'
import OrdersPage from './OrdersPage'
import ProductsPage from './ProductsPage'
import CategoriesPanel from './CategoriesPanel'
import SettingsPage from './SettingsPage'
import StatsPage from './StatsPage'
import './admin.css'

type Tab = 'orders' | 'stats' | 'products' | 'categories' | 'settings'

const TABS: { id: Tab; label: (t: Dict) => string; icon: typeof Package }[] = [
  { id: 'orders', label: (t) => t.tabOrders, icon: ClipboardList },
  { id: 'stats', label: (t) => t.tabStats, icon: ChartColumn },
  { id: 'products', label: (t) => t.tabProducts, icon: Package },
  { id: 'categories', label: (t) => t.tabCategories, icon: LayoutGrid },
  { id: 'settings', label: (t) => t.tabSettings, icon: SettingsIcon },
]

function readTab(): Tab {
  const hash = window.location.hash.replace(/^#\/?/, '')
  return TABS.some((tab) => tab.id === hash) ? (hash as Tab) : 'orders'
}

const SOUND_KEY = 'drip:admin-sound'

function readSoundSetting(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

function saveSoundSetting(on: boolean) {
  try {
    window.localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    // Not saved; the choice still applies until the page is closed.
  }
}

/** Inserts or replaces a row by id, keeping the list in display order. */
function upsertRow<T extends { id: string; sort_order: number; name_en: string }>(list: T[], row: T): T[] {
  const exists = list.some((item) => item.id === row.id)
  return (exists ? list.map((item) => (item.id === row.id ? row : item)) : [...list, row]).sort(byOrder)
}

export default function AdminApp() {
  useEffect(() => {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    // Makes the admin installable as its own app (needed for notifications on iPhone).
    const manifest = document.createElement('link')
    manifest.rel = 'manifest'
    manifest.href = '/admin.webmanifest'
    const appTitle = document.createElement('meta')
    appTitle.name = 'apple-mobile-web-app-title'
    appTitle.content = 'Drip Admin'
    document.head.append(robots, manifest, appTitle)
    const touchIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
    const shopTouchIcon = touchIcon?.getAttribute('href')
    touchIcon?.setAttribute('href', '/images/admin-apple-touch-icon.png')
    return () => {
      robots.remove()
      manifest.remove()
      appTitle.remove()
      if (shopTouchIcon) touchIcon?.setAttribute('href', shopTouchIcon)
    }
  }, [])

  return (
    <I18nProvider>
      <Root />
    </I18nProvider>
  )
}

function Root() {
  const { t, dir, lang } = useT()
  return (
    <div className="admin" dir={dir} lang={lang}>
      {supabase ? (
        <ToastProvider>
          <Gate client={supabase} />
        </ToastProvider>
      ) : (
        <div className="ad-center">
          <div className="ad-card ad-message">
            <div className="ad-message-top">
              <ShieldAlert size={32} aria-hidden />
              <LangToggle />
            </div>
            <h1>{t.notConfiguredTitle}</h1>
            <p>{t.notConfiguredNeeds}</p>
            <p dir="ltr">
              <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>
            </p>
            <p>{t.notConfiguredFix}</p>
          </div>
        </div>
      )}
    </div>
  )
}

type Access = 'checking' | 'yes' | 'no' | 'error'

function Gate({ client }: { client: SupabaseClient }) {
  const { t, errorText } = useT()
  const toast = useToast()
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [access, setAccess] = useState<Access>('checking')
  const [accessError, setAccessError] = useState<unknown>(null)
  const [attempt, setAttempt] = useState(0)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    let active = true
    client.auth
      .getSession()
      .then(({ data }) => active && setSession(data.session))
      .catch(() => active && setSession(null))
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [client])

  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return
    let active = true
    setAccess('checking')
    isAdmin(userId)
      .then((ok) => active && setAccess(ok ? 'yes' : 'no'))
      .catch((e) => {
        if (!active) return
        setAccessError(e)
        setAccess('error')
      })
    return () => {
      active = false
    }
  }, [userId, attempt])

  const signOut = useCallback(async () => {
    setSigningOut(true)
    // A signed-out device should stop getting order details.
    await disablePush().catch((e) => console.warn('Could not turn off notifications', e))
    const { error } = await client.auth.signOut()
    if (error) {
      // Still clear this browser's session if the server could not be reached.
      await client.auth.signOut({ scope: 'local' })
      toast.error(t.signedOutLocally(errorText(error)))
    }
    setSigningOut(false)
  }, [client, toast, t, errorText])

  if (session === undefined) {
    return (
      <div className="ad-center">
        <Spinner size={24} label={t.loading} />
      </div>
    )
  }

  if (!session) return <Login client={client} />

  if (access === 'checking') {
    return (
      <div className="ad-center">
        <Spinner size={24} label={t.checkingAccess} />
      </div>
    )
  }

  if (access !== 'yes') {
    return (
      <div className="ad-center">
        <div className="ad-card ad-message">
          <div className="ad-message-top">
            <ShieldAlert size={32} aria-hidden />
            <LangToggle />
          </div>
          {access === 'no' ? (
            <>
              <h1>{t.noAccessTitle}</h1>
              <p>
                {t.signedInAs} <strong dir="ltr">{accountName(session.user.email)}</strong>. {t.noAccessHint}
              </p>
            </>
          ) : (
            <>
              <h1>{t.accessErrorTitle}</h1>
              <p>{errorText(accessError)}</p>
            </>
          )}
          <div className="ad-actions">
            {access === 'error' && (
              <button type="button" className="ad-btn ad-btn--secondary" onClick={() => setAttempt((n) => n + 1)}>
                <RefreshCw size={18} aria-hidden /> {t.tryAgain}
              </button>
            )}
            <button type="button" className="ad-btn ad-btn--primary" onClick={signOut} disabled={signingOut}>
              {signingOut ? <Spinner size={18} /> : <LogOut size={18} aria-hidden className="ad-flip" />} {t.signOut}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <Shell username={accountName(session.user.email)} onSignOut={signOut} signingOut={signingOut} />
}

interface ShellProps {
  username: string
  onSignOut: () => void
  signingOut: boolean
}

function Shell({ username, onSignOut, signingOut }: ShellProps) {
  const { t, errorText } = useT()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>(readTab)
  const [orders, setOrders] = useState<OrderRow[]>([])
  const [products, setProducts] = useState<ProductRow[]>([])
  const [costs, setCosts] = useState<Costs>({})
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [settings, setSettings] = useState<SettingsRow | null>(null)
  const [soundOn, setSoundOn] = useState(readSoundSetting)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<unknown>(null)
  const [live, setLive] = useState(false)
  const [showOffline, setShowOffline] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // Only mention the connection when it has been down for a while (not while it first connects).
  useEffect(() => {
    if (live || !loaded) {
      setShowOffline(false)
      return
    }
    const timer = window.setTimeout(() => setShowOffline(true), 5000)
    return () => window.clearTimeout(timer)
  }, [live, loaded])

  // Phone menu: close with Escape.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  useEffect(() => {
    const onHash = () => {
      setTab(readTab())
      setMenuOpen(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Order notifications: keep the service worker registered, and open Orders when one is tapped.
  useEffect(() => {
    registerAdminWorker()
    return onOpenOrdersRequest(() => {
      window.location.hash = '#/orders'
    })
  }, [])

  const pendingCount = orders.filter((order) => order.status === 'pending').length

  useEffect(() => {
    document.title = pendingCount > 0 ? `(${pendingCount}) ${t.docTitle}` : t.docTitle
    return () => {
      document.title = t.docTitle
    }
  }, [pendingCount, t])

  // Browsers only play sound after the first click/tap/key on the page.
  useEffect(() => {
    const unlock = () => {
      unlockSound()
      document.removeEventListener('pointerdown', unlock)
      document.removeEventListener('keydown', unlock)
    }
    document.addEventListener('pointerdown', unlock)
    document.addEventListener('keydown', unlock)
    return unlock
  }, [])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    saveSoundSetting(next)
    if (next) playChime()
    toast.success(next ? t.soundOn : t.soundOff)
  }

  // Read by the live-update handler, which is set up once.
  const announceOrder = useRef<(row: OrderRow) => void>(() => undefined)
  announceOrder.current = (row) => {
    if (soundOn) playChime()
    toast.success(t.newOrder(row.number, row.customer_name))
  }

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const [o, p, k, c, s] = await Promise.all([
        fetchOrders(),
        fetchProducts(),
        fetchCosts(),
        fetchCategories(),
        fetchSettings(),
      ])
      setOrders(o.sort(byNewest))
      setProducts(p.sort(byOrder))
      setCosts(k)
      setCategories(c.sort(byOrder))
      setSettings(s)
      setLoaded(true)
    } catch (e) {
      setLoadError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Live updates from other devices, once the first load has finished.
  useEffect(() => {
    if (!loaded) return
    return subscribeToStore({
      onProduct: (change) =>
        setProducts((list) =>
          change.type === 'delete' ? list.filter((p) => p.id !== change.id) : upsertRow(list, change.row),
        ),
      onCategory: (change) =>
        setCategories((list) =>
          change.type === 'delete' ? list.filter((c) => c.id !== change.id) : upsertRow(list, change.row),
        ),
      onSettings: (row) => setSettings(row),
      onOrder: (change) => {
        if (change.type === 'delete') {
          setOrders((list) => list.filter((order) => order.id !== change.id))
          return
        }
        const { row } = change
        setOrders((list) => [row, ...list.filter((order) => order.id !== row.id)].sort(byNewest))
        if (change.type === 'insert') announceOrder.current(row)
      },
      onStatus: setLive,
    })
  }, [loaded])

  const hasData = orders.length > 0 || products.length > 0 || categories.length > 0 || settings !== null

  const logo = (
    <a href="#/orders" className="ad-logo">
      <img src="/images/drip-icon-v3.webp" alt="" width={46} height={46} />
      <span>
        <bdi>Drip by M</bdi>
        <span className="ad-logo-sub">{t.adminLabel}</span>
      </span>
    </a>
  )

  return (
    <div className="ad-shell">
      {/* Phone only: slim bar with the menu button. */}
      <div className="ad-topbar" role="banner">
        <button
          type="button"
          className="ad-icon-btn ad-menu-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? t.closeMenu : t.openMenu}
          aria-expanded={menuOpen}
          aria-controls="ad-sidebar"
        >
          {menuOpen ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
        {logo}
        {pendingCount > 0 && (
          <a href="#/orders" className="ad-topbar-orders">
            <ClipboardList size={18} aria-hidden />
            <span aria-hidden>{pendingCount}</span>
            <span className="ad-sr-only">{t.pendingBadge(pendingCount)}</span>
          </a>
        )}
      </div>

      {menuOpen && <div className="ad-sidebar-backdrop" onClick={() => setMenuOpen(false)} aria-hidden />}

      <aside id="ad-sidebar" className={`ad-sidebar${menuOpen ? ' is-open' : ''}`}>
        <div className="ad-sidebar-brand">{logo}</div>

        <nav className="ad-sidenav" aria-label={t.navLabel}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#/${id}`} className="ad-sidenav-link" aria-current={tab === id ? 'page' : undefined}>
              <Icon size={19} aria-hidden />
              {label(t)}
              {id === 'orders' && pendingCount > 0 && (
                <span className="ad-nav-count">
                  <span aria-hidden>{pendingCount}</span>
                  <span className="ad-sr-only">{t.pendingBadge(pendingCount)}</span>
                </span>
              )}
            </a>
          ))}
        </nav>

        <div className="ad-sidebar-foot">
          {showOffline && (
            <p className="ad-offline" title={t.offlineTitle}>
              <span className="ad-offline-dot" aria-hidden />
              {t.offline}
            </p>
          )}
          <span className="ad-sidebar-user" title={username} dir="ltr">
            {username}
          </span>
          <LangToggle className="ad-btn--ghost ad-sidebar-btn" />
          <a className="ad-btn ad-btn--ghost ad-sidebar-btn" href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={17} aria-hidden className="ad-flip" />
            <span>
              {t.viewShop}
              <span className="ad-sr-only"> {t.opensNewTab}</span>
            </span>
          </a>
          <button type="button" className="ad-btn ad-btn--ghost ad-sidebar-btn" onClick={onSignOut} disabled={signingOut}>
            {signingOut ? <Spinner size={17} /> : <LogOut size={17} aria-hidden className="ad-flip" />}
            <span>{t.signOut}</span>
          </button>
        </div>
      </aside>

      <main className="ad-main">
        {loading && !hasData ? (
          <div className="ad-loading">
            <Spinner size={24} label={t.loadingData} />
          </div>
        ) : loadError != null && !hasData ? (
          <div className="ad-card ad-message">
            <ShieldAlert size={32} aria-hidden />
            <h1>{t.loadErrorTitle}</h1>
            <p>{errorText(loadError)}</p>
            <div className="ad-actions">
              <button type="button" className="ad-btn ad-btn--primary" onClick={() => void load()}>
                <RefreshCw size={18} aria-hidden /> {t.tryAgain}
              </button>
            </div>
          </div>
        ) : (
          <>
            {loadError != null && (
              <p className="ad-banner ad-banner--error" role="alert">
                {t.refreshFailed(errorText(loadError))}
              </p>
            )}
            {tab === 'orders' && (
              <OrdersPage
                orders={orders}
                setOrders={setOrders}
                products={products}
                soundOn={soundOn}
                onToggleSound={toggleSound}
                onReload={load}
                reloading={loading}
              />
            )}
            {tab === 'stats' && <StatsPage orders={orders} products={products} />}
            {tab === 'products' && (
              <ProductsPage
                products={products}
                setProducts={setProducts}
                costs={costs}
                setCosts={setCosts}
                categories={categories}
                settings={settings}
                onReload={load}
                reloading={loading}
              />
            )}
            {tab === 'categories' && (
              <CategoriesPanel
                categories={categories}
                setCategories={setCategories}
                products={products}
                setProducts={setProducts}
              />
            )}
            {tab === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} />}
          </>
        )}
      </main>
    </div>
  )
}
