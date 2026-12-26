import React, { useState } from 'react'
import {
  ShoppingBag,
  Search,
  Phone,
  Clock,
  Menu,
  X,
  Truck,
} from 'lucide-react'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, buildWhatsAppUrl } from '../../lib/format'

export default function StoreHeader({
  searchQuery = '',
  onSearchChange,
  onSelectPet,
  activePet = 'all',
  overlay = false,
}) {
  const { settings, cartCount, setCartOpen, isDemoMode } = useStore()
  const { pathname, navigate } = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    `Hola ${settings.name}, quiero hacer una consulta sobre la tienda.`
  )

  const handlePetNav = (petId) => {
    setMobileMenuOpen(false)
    if (pathname === '/' && onSelectPet) {
      onSelectPet(petId)
      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate(petId === 'all' ? '/#catalogo' : `/?pet=${petId}#catalogo`)
    }
  }

  const isHome = pathname === '/'

  return (
    <header
      className={
        overlay
          ? 'relative z-30 w-full'
          : 'sticky top-0 z-30 w-full bg-[#F5F3F0]/95 backdrop-blur-md pb-3 border-b border-[#E8E3DB]'
      }
    >
      {/* Top utility strip (HappyTails signature) */}
      <div
        className={`max-w-[1240px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-medium ${
          overlay ? 'text-white/90' : 'text-[#4B4B4B]'
        }`}
      >
        <div className="flex items-center gap-2">
          <Truck size={14} className={overlay ? 'text-white/80' : 'text-[#7A1F11]'} />
          <span>
            {settings.free_shipping_threshold > 0
              ? `Envío gratis en Chile desde ${formatCLP(settings.free_shipping_threshold)}`
              : 'Selección original China & Chile · Mercado Pago'}
          </span>
          {isDemoMode && (
            <span
              className={`ml-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                overlay
                  ? 'bg-white/20 text-white border border-white/25'
                  : 'bg-[#E8E3DB] text-[#7A1F11]'
              }`}
            >
              Modo Demo
            </span>
          )}
        </div>

        <div className="hidden md:flex items-center gap-5">
          {settings.whatsapp && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:opacity-80 transition-opacity"
            >
              <Phone size={13} />
              <span>{settings.whatsapp}</span>
            </a>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} />
            <span>Lun – Sáb: 9:00 – 19:00 hrs</span>
          </span>
        </div>
      </div>

      {/* Floating White Pill Navigation Bar */}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-[20px] shadow-[0_12px_36px_-12px_rgba(24,24,24,0.14)] border border-[#E8E3DB]/70 px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center shrink-0 group py-1">
            <img
              src="/logo-petone.png"
              alt={settings.name || 'PetOne Store'}
              className="h-11 sm:h-12 w-auto object-contain group-hover:scale-[1.03] transition-transform"
            />
          </Link>

          {/* Center Nav Links */}
          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-1.5">
            <Link
              to="/"
              className={`px-4 py-2 rounded-[10px] text-[15px] font-semibold transition-colors ${
                isHome && activePet === 'all'
                  ? 'bg-[#E8E3DB] text-[#181818]'
                  : 'text-[#181818] hover:bg-[#F5F3F0]'
              }`}
            >
              Inicio
            </Link>
            <button
              type="button"
              onClick={() => handlePetNav('dog')}
              className={`px-4 py-2 rounded-[10px] text-[15px] font-semibold transition-colors cursor-pointer ${
                isHome && activePet === 'dog'
                  ? 'bg-[#E8E3DB] text-[#181818]'
                  : 'text-[#181818] hover:bg-[#F5F3F0]'
              }`}
            >
              Perros
            </button>
            <button
              type="button"
              onClick={() => handlePetNav('cat')}
              className={`px-4 py-2 rounded-[10px] text-[15px] font-semibold transition-colors cursor-pointer ${
                isHome && activePet === 'cat'
                  ? 'bg-[#E8E3DB] text-[#181818]'
                  : 'text-[#181818] hover:bg-[#F5F3F0]'
              }`}
            >
              Gatos
            </button>
            <Link
              to="/checkout"
              className={`px-4 py-2 rounded-[10px] text-[15px] font-semibold transition-colors ${
                pathname === '/checkout'
                  ? 'bg-[#E8E3DB] text-[#181818]'
                  : 'text-[#181818] hover:bg-[#F5F3F0]'
              }`}
            >
              Checkout
            </Link>
            <Link
              to="/admin"
              className="px-4 py-2 rounded-[10px] text-[15px] font-semibold text-[#4B4B4B] hover:text-[#7A1F11] hover:bg-[#F5F3F0] transition-colors"
            >
              Admin
            </Link>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {onSearchChange && (
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Buscar productos"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#181818] hover:bg-[#F5F3F0] transition-colors cursor-pointer"
              >
                <Search size={19} />
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrito (${cartCount} productos)`}
              className="relative w-10 h-10 rounded-full flex items-center justify-center text-[#181818] hover:bg-[#F5F3F0] transition-colors cursor-pointer"
            >
              <ShoppingBag size={19} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#7A1F11] text-white text-[11px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#7A1F11] hover:bg-transparent text-white hover:text-[#7A1F11] border border-[#7A1F11] text-[14px] font-semibold tracking-[-0.02em] transition-colors"
            >
              Contáctanos
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menú"
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#181818] hover:bg-[#F5F3F0] cursor-pointer"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && onSearchChange && (
          <div className="mt-2.5 bg-white rounded-[16px] shadow-lg border border-[#E8E3DB] px-4 py-3 animate-scale-up">
            <div className="relative flex items-center">
              <Search size={17} className="text-[#7A1F11] mr-3 shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar collares con luz, dispensadores automáticos, accesorios..."
                className="w-full text-sm text-[#181818] placeholder:text-[#4B4B4B]/60 bg-transparent border-0 outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="text-xs font-semibold text-[#7A1F11] px-2 cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-2.5 bg-white rounded-[20px] shadow-xl border border-[#E8E3DB] p-4 space-y-1 animate-scale-up">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#181818] hover:bg-[#F5F3F0]"
            >
              Inicio
            </Link>
            <button
              type="button"
              onClick={() => handlePetNav('dog')}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#181818] hover:bg-[#F5F3F0] cursor-pointer"
            >
              Perros
            </button>
            <button
              type="button"
              onClick={() => handlePetNav('cat')}
              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-[#181818] hover:bg-[#F5F3F0] cursor-pointer"
            >
              Gatos
            </button>
            <Link
              to="/checkout"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#181818] hover:bg-[#F5F3F0]"
            >
              Finalizar compra
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#7A1F11] hover:bg-[#F5F3F0]"
            >
              Panel Admin
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
