import { useState } from 'react'
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react'
import { useShop } from '../state'

const SECTION_LINKS = ['#collection', '#flavours', '#gifting', '#story']

interface HeaderProps {
  onSearch: () => void
  onShowSaved: () => void
  onShowSales: () => void
}

export function Header({ onSearch, onShowSaved, onShowSales }: HeaderProps) {
  const { t, content, toggleLang, cartCount, setBagOpen, wishlist } = useShop()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <>
      <div className="announcement" id="top">
        <span>{content('announcement')}</span>
      </div>

      <header className="site-header">
        <a href="#top" className="brand-mark" aria-label="Drip by M home">
          <img src="/images/drip-icon-v3.webp" alt="" width={60} height={60} />
          <span dir="ltr">
            Drip <small>by M</small>
          </span>
        </a>

        <nav className="desktop-nav" aria-label="Main navigation">
          {t.nav.map((label, i) => (
            <a key={label} href={SECTION_LINKS[i]}>
              {label}
            </a>
          ))}
          <a href="#products" className="sales-link" onClick={onShowSales}>
            {t.sales}
          </a>
        </nav>

        <div className="header-actions">
          <button type="button" className="icon-button" onClick={onSearch} aria-label={t.search}>
            <Search size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <a href="#products" className="icon-button saved-link" onClick={onShowSaved} aria-label={`${t.saved}, ${wishlist.length}`}>
            <Heart size={20} strokeWidth={1.8} aria-hidden="true" />
          </a>
          <button type="button" className="icon-button language-button" onClick={toggleLang} aria-label={t.switchLang}>
            {t.langButton}
          </button>
          <button
            type="button"
            className="bag-button"
            onClick={() => setBagOpen(true)}
            aria-label={`${t.bag}, ${cartCount}`}
            aria-haspopup="dialog"
          >
            <ShoppingBag size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>{cartCount}</span>
          </button>
          <button
            type="button"
            className="icon-button mobile-menu-button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? t.closeMenu : t.menu}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>

        {menuOpen && (
          <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
            {t.nav.map((label, i) => (
              <a key={label} href={SECTION_LINKS[i]} onClick={() => setMenuOpen(false)}>
                {label}
              </a>
            ))}
            <a
              href="#products"
              className="sales-link"
              onClick={() => {
                onShowSales()
                setMenuOpen(false)
              }}
            >
              {t.sales}
            </a>
            <a
              href="#products"
              onClick={() => {
                onShowSaved()
                setMenuOpen(false)
              }}
            >
              {t.saved}
            </a>
          </nav>
        )}
      </header>
    </>
  )
}
