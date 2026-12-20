import React, { useState, useMemo } from 'react'
import { Sparkles, Truck, ShieldCheck, SlidersHorizontal, PawPrint } from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import ProductCard from '../../components/store/ProductCard'
import { useStore } from '../../context/StoreContext'
import { formatCLP, getProductPriceRange } from '../../lib/format'

const PET_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: 'dog', label: 'Perros' },
  { id: 'cat', label: 'Gatos' },
]

export default function HomePage() {
  const { settings, categories, products, loadingCatalog } = useStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [petFilter, setPetFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [sortBy, setSortBy] = useState('featured')

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = products.filter((p) => {
      if (p.is_active === false) return false
      if (petFilter !== 'all' && p.pet_type !== petFilter && p.pet_type !== 'both') {
        return false
      }
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) {
        return false
      }
      if (onlyInStock && getProductPriceRange(p).totalStock <= 0) {
        return false
      }
      if (q) {
        const haystack = [
          p.name,
          p.brand,
          p.description,
          ...(p.variants || []).map((v) => v.title),
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return getProductPriceRange(a).min - getProductPriceRange(b).min
      }
      if (sortBy === 'price_desc') {
        return getProductPriceRange(b).min - getProductPriceRange(a).min
      }
      return Number(b.is_featured) - Number(a.is_featured)
    })
  }, [products, searchQuery, petFilter, categoryFilter, onlyInStock, sortBy])

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} showSearch />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white">
          <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold">
                <Sparkles size={14} className="text-amber-300" />
                Envíos a todo Chile · Precios en CLP
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
                Todo lo que tu mascota necesita, en un solo lugar.
              </h1>
              <p className="text-emerald-100/90 text-sm sm:text-base max-w-xl leading-relaxed">
                {settings.tagline} Elige peso, talle o sabor y paga en segundos con tu cuenta o
                tarjeta en Mercado Pago Chile.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#catalogo"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-sm transition-colors"
                >
                  Explorar catálogo
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setPetFilter('dog')
                    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition-colors cursor-pointer"
                >
                  Ver Perros
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPetFilter('cat')
                    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm border border-white/15 transition-colors cursor-pointer"
                >
                  Ver Gatos
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4 space-y-2">
                <Truck size={22} className="text-amber-300" />
                <p className="font-bold text-sm">Despacho rápido</p>
                <p className="text-xs text-emerald-100/80">
                  {settings.free_shipping_threshold > 0
                    ? `Gratis desde ${formatCLP(settings.free_shipping_threshold)}`
                    : `Tarifa fija ${formatCLP(settings.shipping_flat_rate)}`}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4 space-y-2">
                <ShieldCheck size={22} className="text-emerald-300" />
                <p className="font-bold text-sm">Mercado Pago</p>
                <p className="text-xs text-emerald-100/80">
                  Débito, crédito, cuotas y compra protegida en CLP.
                </p>
              </div>
              <div className="col-span-2 rounded-2xl overflow-hidden border border-white/15 aspect-[16/8] bg-emerald-950/40">
                <img
                  src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1000&q=80"
                  alt="Perro y gato felices"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Catalog section */}
        <section id="catalogo" className="max-w-6xl mx-auto px-4 pt-10">
          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
              }`}
            >
              Todas las categorías
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Filter & Sort Toolbar */}
          <div className="mt-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
                <SlidersHorizontal size={14} />
                Mascota:
              </span>
              {PET_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPetFilter(pf.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    petFilter === pf.id
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {pf.label}
                </button>
              ))}

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 ml-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Solo con stock
              </label>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <span className="text-xs text-slate-500">
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'producto' : 'productos'}
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Ordenar productos"
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5"
              >
                <option value="featured">Destacados</option>
                <option value="price_asc">Menor precio</option>
                <option value="price_desc">Mayor precio</option>
              </select>
            </div>
          </div>

          {/* Product Grid */}
          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
                >
                  <div className="aspect-square bg-slate-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-20 bg-slate-200 rounded" />
                    <div className="h-4 w-3/4 bg-slate-200 rounded" />
                    <div className="h-6 w-24 bg-slate-200 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <PawPrint size={40} className="mx-auto text-slate-300 mb-3" />
              <h3 className="font-bold text-slate-900 text-lg mb-1">
                No encontramos productos con esos filtros
              </h3>
              <p className="text-sm text-slate-500 mb-5">
                Prueba limpiar la búsqueda o seleccionar otra categoría.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setPetFilter('all')
                  setCategoryFilter('all')
                  setOnlyInStock(false)
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      <StoreFooter />
    </div>
  )
}
