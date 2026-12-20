import React from 'react'
import { ShoppingBag, Search, PawPrint, ShieldCheck, Store } from 'lucide-react'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP } from '../../lib/format'

export default function StoreHeader({ searchQuery = '', onSearchChange, showSearch = false }) {
  const { settings, cartCount, setCartOpen, isDemoMode } = useStore()

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      {/* Top announcement bar */}
      <div className="bg-emerald-950 text-emerald-50 text-xs py-1.5 px-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-medium">
            <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
            {settings.free_shipping_threshold > 0
              ? `Envío gratis en compras desde ${formatCLP(settings.free_shipping_threshold)} · Mercado Pago Chile`
              : 'Pagos seguros con Mercado Pago Chile'}
          </span>
          {isDemoMode && (
            <span className="bg-amber-400/20 text-amber-200 border border-amber-300/30 rounded-full px-2.5 py-0.5 text-[11px] font-semibold">
              Modo Demo Local
            </span>
          )}
        </div>
      </div>

      {/* Main nav */}
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
          <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm group-hover:bg-emerald-700 transition-colors">
            <PawPrint size={20} />
          </span>
          <div className="leading-tight">
            <span className="block font-bold text-slate-900 tracking-tight text-lg">
              {settings.name || 'PetOne Store'}
            </span>
            <span className="hidden sm:block text-[11px] text-slate-500">
              Tienda de mascotas · Chile
            </span>
          </div>
        </Link>

        {showSearch && onSearchChange && (
          <div className="hidden md:flex flex-1 max-w-md relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar alimento, arnés, arena, juguetes..."
              aria-label="Buscar productos"
              className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-100/90 border border-transparent focus:border-emerald-500 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 transition-all"
            />
          </div>
        )}

        <div className="flex items-center gap-2">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
            title="Panel de administración"
          >
            <Store size={16} />
            <span className="hidden sm:inline">Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Abrir carrito (${cartCount} productos)`}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <ShoppingBag size={18} />
            <span className="hidden sm:inline">Carrito</span>
            {cartCount > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile search bar */}
      {showSearch && onSearchChange && (
        <div className="md:hidden px-4 pb-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar productos para tu mascota..."
              aria-label="Buscar productos"
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-100 border border-transparent focus:border-emerald-500 focus:bg-white text-sm text-slate-800"
            />
          </div>
        </div>
      )}
    </header>
  )
}
