import React, { useState } from 'react'
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  CreditCard,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  PawPrint,
} from 'lucide-react'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'

const NAV_ITEMS = [
  { to: '/admin', label: 'Inicio', icon: LayoutDashboard, exact: true },
  { to: '/admin/productos', label: 'Productos', icon: Package },
  { to: '/admin/categorias', label: 'Categorías', icon: Tags },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ShoppingCart },
  { to: '/admin/pagos', label: 'Mercado Pago', icon: CreditCard },
  { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
]

export default function AdminLayout({ title, subtitle, actions, children }) {
  const { pathname, navigate } = useRouter()
  const { settings, adminUser, logoutAdmin, isDemoMode } = useStore()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logoutAdmin()
    navigate('/admin/login')
  }

  const isActive = (item) => {
    const clean = pathname.replace(/\/+$/, '') || '/'
    if (item.exact) return clean === item.to
    return clean === item.to || clean.startsWith(`${item.to}/`)
  }

  const SidebarLinks = ({ onSelect }) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const active = isActive(item)
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onSelect}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              active
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon size={18} />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-r border-slate-200 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
          <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <PawPrint size={20} />
          </span>
          <div className="min-w-0">
            <p className="font-extrabold text-slate-900 text-sm truncate">{settings.name}</p>
            <p className="text-[11px] text-slate-500">Panel Mini-Shopify</p>
          </div>
        </div>

        <div className="flex-1">
          <SidebarLinks />
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-2">
          {isDemoMode && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium">
              Modo Demo Local (datos en navegador)
            </div>
          )}
          <Link
            to="/"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
          >
            <span>Ver tienda pública</span>
            <ExternalLink size={14} />
          </Link>
          <div className="px-3 py-1.5 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500 truncate">{adminUser?.email}</span>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Topbar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú"
            className="p-2 -ml-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <Menu size={20} />
          </button>
          <span className="font-bold text-slate-900 text-sm">{settings.name} Admin</span>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg"
        >
          Tienda <ExternalLink size={13} />
        </Link>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 bg-white h-full p-4 flex flex-col shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <PawPrint size={18} />
                </span>
                <span className="font-extrabold text-slate-900 text-sm">Panel Admin</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1">
              <SidebarLinks onSelect={() => setMobileMenuOpen(false)} />
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut size={16} />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  )
}
