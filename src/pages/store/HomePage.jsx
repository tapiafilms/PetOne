import React, { useState, useMemo, useEffect } from 'react'
import {
  ArrowRight,
  Star,
  Sparkles,
  Palette,
  ShieldCheck,
  Search,
  PawPrint,
} from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import ProductCard from '../../components/store/ProductCard'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, getProductPriceRange } from '../../lib/format'

const CATEGORY_VISUALS = [
  '/images/productos/collar-con-luz-led.avif',
  '/images/productos/juego-comida.avif',
  '/images/productos/ropa-perrita.avif',
  '/images/productos/llavero-gatitos.avif',
  '/images/productos/pesa-dispensador-comda.avif',
]

const LEGACY_TAGLINES = new Set([
  'Nutrición, descanso y diversión para perros y gatos en todo Chile.',
  'Todo lo que tu mascota ama, directo a tu casa en Chile.',
  'Seleccionamos en China y Chile artículos llamativos, colores nuevos y accesorios inteligentes para tu mascota.',
  'Seleccionamos en China y Chile artículos llamativos, colores nuevos y accesorios inteligentes —como collares con luz, dispensadores automáticos y diseño fuera de lo común— con stock real y pago seguro en Chile.',
  'Seleccionamos en China y Chile artículos llamativos, colores nuevos y accesorios inteligentes —como collares con luz, balanzas medidoras, ropa original y juguetes interactivos— con stock real en Chile.',
])

const DEFAULT_HERO_COPY =
  'Descubre accesorios, juguetes y pequeños hallazgos que hacen más entretenida la vida junto a ellos. Elegimos productos por su diseño, originalidad y esas cosas especiales que nos hacen decir: ¡lo quiero para mi mascota!'

function EyebrowPill({ children, light = false }) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold tracking-[-0.01em] border ${
        light
          ? 'bg-white/15 border-white/30 text-white backdrop-blur-xs'
          : 'bg-transparent border-[#7A1F11]/40 text-[#7A1F11]'
      }`}
    >
      <PawPrint size={13} />
      {children}
    </span>
  )
}

export default function HomePage() {
  const { settings, categories, products, loadingCatalog, catalogError, refreshCatalog } = useStore()
  const { searchParams } = useRouter()

  const [searchQuery, setSearchQuery] = useState('')
  const [petFilter, setPetFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [sortBy, setSortBy] = useState('featured')
  const [heroVideoReady, setHeroVideoReady] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const onChange = (e) => setPrefersReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    const petParam = searchParams.get('pet')
    if (petParam === 'dog' || petParam === 'cat') {
      setPetFilter(petParam)
    }
  }, [searchParams])

  const heroFeaturedProducts = useMemo(() => {
    const active = products.filter((p) => p.is_active !== false)
    const featured = active.filter((p) => p.is_featured)
    return (featured.length >= 3 ? featured : active).slice(0, 3)
  }, [products])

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

  const heroCopy =
    settings.tagline && !LEGACY_TAGLINES.has(settings.tagline.trim())
      ? settings.tagline
      : DEFAULT_HERO_COPY

  const jumpToCatalog = (opts = {}) => {
    if (opts.pet !== undefined) setPetFilter(opts.pet)
    if (opts.category !== undefined) setCategoryFilter(opts.category)
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Editorial Full-Bleed Hero with Floating Pill Header (HappyTails Pet Store Style) */}
      <section className="relative overflow-hidden bg-[#8A2B15] min-h-[540px] sm:min-h-[620px] lg:min-h-[92vh] flex flex-col">
        {/* Instant Hero Fallback / Poster (/public/hero.jpg) */}
        <img
          src="/hero.jpg"
          alt="PetOne Store — Artículos originales e innovadores para mascotas"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-[60%_20%] sm:object-[54%_22%]"
        />
        {/* Looped Hero Background Video (/public/hero.mp4) with smooth fade-in */}
        {!prefersReducedMotion && (
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster="/hero.jpg"
            aria-hidden="true"
            onCanPlay={() => setHeroVideoReady(true)}
            onPlaying={() => setHeroVideoReady(true)}
            className={`absolute inset-0 w-full h-full object-cover object-[60%_20%] sm:object-[54%_22%] transition-opacity duration-[1200ms] ease-out pointer-events-none ${
              heroVideoReady ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <source src="/hero.mp4" type="video/mp4" />
          </video>
        )}
        {/* Trama de puntos retro (efecto malla) encima del video */}
        <div
          aria-hidden="true"
          className="hero-mesh-overlay absolute inset-0 pointer-events-none z-[5]"
        />
        <div className="absolute inset-0 z-[6] pointer-events-none bg-gradient-to-r from-[#59180B]/70 via-[#59180B]/18 to-[#59180B]/28" />
        <div className="absolute inset-x-0 top-0 z-[6] pointer-events-none h-32 bg-gradient-to-b from-[#361109]/45 to-transparent" />

        <StoreHeader
          overlay
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectPet={setPetFilter}
          activePet={petFilter}
        />

        {/* Hero Main Content */}
        <div className="relative z-10 flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 text-white">
            <EyebrowPill light>
              Una selección diferente para quienes los quieren tanto como tú.
            </EyebrowPill>

            <h1 className="text-[40px] sm:text-[54px] lg:text-[62px] font-medium text-white leading-[1.08] tracking-[-0.04em]">
              Hay mascotas extraordinarias que
              <br />
              merecen cosas{' '}
              <span className="font-editorial text-[#E8E3DB] font-medium">extraordinarias.</span>
            </h1>

            <p className="text-white/85 text-[15px] sm:text-[17px] max-w-xl leading-[1.7]">
              {heroCopy}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => jumpToCatalog({ pet: 'all', category: 'all' })}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#E8E3DB] text-[#7A1F11] font-semibold text-[15px] tracking-[-0.02em] shadow-sm transition-colors cursor-pointer"
              >
                Descubrir novedades
                <ArrowRight size={17} />
              </button>
              <button
                type="button"
                onClick={() => jumpToCatalog({ pet: 'dog', category: 'all' })}
                className="px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-xs border border-white/30 text-white font-semibold text-[15px] tracking-[-0.02em] transition-colors cursor-pointer"
              >
                Para perros
              </button>
              <button
                type="button"
                onClick={() => jumpToCatalog({ pet: 'cat', category: 'all' })}
                className="px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-xs border border-white/30 text-white font-semibold text-[15px] tracking-[-0.02em] transition-colors cursor-pointer"
              >
                Para gatos
              </button>
            </div>
          </div>

          {/* Floating Glassmorphic Featured Mini-Cards (desktop only so mobile hero stays compact for video) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col gap-4 lg:items-end">
            {heroFeaturedProducts.map((prod) => {
              const info = getProductPriceRange(prod)
              return (
                <Link
                  key={prod.id}
                  to={`/producto/${prod.slug}`}
                  className="group w-full max-w-[350px] p-3.5 rounded-[20px] bg-white/88 hover:bg-white backdrop-blur-md border border-white/60 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.35)] flex items-center gap-4 transition-all"
                >
                  <div className="w-20 h-20 rounded-[14px] overflow-hidden bg-white border border-[#E8E3DB] shrink-0">
                    <img
                      src={prod.images?.[0] || '/pwa-192x192.png'}
                      alt={prod.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-0.5 text-[#F5A623] mb-1">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <Star key={i} size={11} className="fill-current" />
                      ))}
                    </div>
                    <p className="font-semibold text-[#181818] text-sm leading-snug line-clamp-2 group-hover:text-[#7A1F11] transition-colors">
                      {prod.name}
                    </p>
                    <p className="font-bold text-[#7A1F11] text-[15px] mt-1">
                      {formatCLP(info.min)}
                    </p>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <main className="flex-1">
        {/* Shop by Category — Hairline-Framed Cards */}
        {categories.length > 0 && (
          <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-16 sm:pt-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-3">
                <EyebrowPill>Diseño, color y funcionalidad</EyebrowPill>
                <h2 className="text-[32px] sm:text-[44px] font-medium text-[#181818] leading-[1.12] tracking-[-0.04em]">
                  Explora por <span className="font-editorial text-[#7A1F11]">categoría</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => jumpToCatalog({ category: 'all', pet: 'all' })}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#7A1F11] hover:underline self-start sm:self-end cursor-pointer"
              >
                Ver toda la selección
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {categories.slice(0, 4).map((cat, idx) => {
                const count = products.filter(
                  (p) => p.is_active !== false && p.category_id === cat.id
                ).length
                const isSelected = categoryFilter === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => jumpToCatalog({ category: cat.id, pet: 'all' })}
                    className={`group text-left rounded-[20px] bg-white border transition-all overflow-hidden flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'border-[#7A1F11] ring-2 ring-[#7A1F11]/15'
                        : 'border-[#181818]/20 hover:border-[#7A1F11]'
                    }`}
                  >
                    <div className="p-5 pb-3">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A1F11]">
                        {count} {count === 1 ? 'producto' : 'productos'}
                      </span>
                      <h3 className="text-[18px] sm:text-[22px] font-medium text-[#181818] group-hover:text-[#7A1F11] leading-[1.2] tracking-[-0.03em] mt-1 transition-colors">
                        {cat.name}
                      </h3>
                    </div>
                    <div className="px-4 pb-4">
                      <div className="aspect-[16/10] rounded-[14px] overflow-hidden bg-[#F5F3F0]">
                        <img
                          src={CATEGORY_VISUALS[idx % CATEGORY_VISUALS.length]}
                          alt={cat.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {/* Dual Split Editorial Promo Banners (HappyTails signature) */}
        <section className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-14">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group relative rounded-[22px] overflow-hidden min-h-[280px] sm:min-h-[320px] flex flex-col justify-end p-7 text-white bg-[#362721]">
              <img
                src="/images/productos/collar-con-luz-led.avif"
                alt="Collares con luz LED y accesorios inteligentes para mascotas"
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-80 group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181818]/90 via-[#181818]/35 to-transparent" />
              <div className="relative z-10 flex items-end justify-between gap-4">
                <div className="space-y-2.5">
                  <EyebrowPill light>Tecnología pet</EyebrowPill>
                  <h3 className="text-2xl sm:text-3xl font-medium text-white leading-tight tracking-[-0.03em]">
                    Collares con luz LED, balanzas y gadgets inteligentes
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    jumpToCatalog({
                      pet: 'all',
                      category:
                        categories.find((c) => c.slug === 'arnes-y-gadgets')?.id || 'all',
                    })
                  }
                  className="shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#E8E3DB] cursor-pointer"
                >
                  Explorar <ArrowRight size={16} />
                </button>
              </div>
            </div>

            <div className="group relative rounded-[22px] overflow-hidden min-h-[280px] sm:min-h-[320px] flex flex-col justify-between bg-[#F5F3F0] border border-[#181818]/15">
              <div className="relative z-20 p-7 flex flex-col justify-between gap-5 lg:flex-1 lg:max-w-[52%]">
                <div className="space-y-2.5">
                  <EyebrowPill>Diseño que destaca</EyebrowPill>
                  <h3 className="text-2xl sm:text-3xl font-medium text-[#181818] leading-tight tracking-[-0.03em]">
                    Moda original, gorros y prendas con estilo único
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    jumpToCatalog({
                      pet: 'all',
                      category: categories.find((c) => c.slug === 'moda-ropa-pet')?.id || 'all',
                    })
                  }
                  className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#7A1F11] hover:underline cursor-pointer"
                >
                  Explorar <ArrowRight size={16} />
                </button>
              </div>
              <div className="relative z-10 h-60 sm:h-64 lg:h-auto lg:absolute lg:inset-0 pointer-events-none">
                <img
                  src="/images/productos/sweter-gato.avif"
                  alt="Gato usando polera polo de rayas náuticas de diseño original"
                  loading="lazy"
                  className="w-full h-full object-cover object-center lg:object-[85%_30%] group-hover:scale-105 transition-transform duration-700"
                />
                <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] bg-gradient-to-r from-[#F5F3F0] via-[#F5F3F0]/92 to-transparent" />
              </div>
            </div>
          </div>
        </section>

        {/* Full Catalog Section */}
        <section id="catalogo" className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-18 sm:pt-24">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <EyebrowPill>Curaduría China &amp; Chile</EyebrowPill>
            <h2 className="text-[32px] sm:text-[46px] font-medium text-[#181818] leading-[1.12] tracking-[-0.04em]">
              Nuestra <span className="font-editorial text-[#7A1F11]">selección original</span>
            </h2>
          </div>

          {/* Clean HappyTails-style filter bar */}
          <div className="mb-10 pb-6 border-b border-[#E8E3DB] space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Minimal bottom-bordered search */}
              <div className="relative w-full md:max-w-xs border-b border-[#181818]/25 focus-within:border-[#7A1F11] pb-2 flex items-center">
                <Search size={16} className="text-[#7A1F11] mr-2.5 shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar collares con luz, dispensadores, colores..."
                  aria-label="Buscar en el catálogo"
                  className="w-full text-sm text-[#181818] placeholder:text-[#4B4B4B]/60 bg-transparent outline-none border-0"
                />
              </div>

              {/* Pet pills + stock toggle + minimal sort */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {[
                  { id: 'all', label: 'Todos' },
                  { id: 'dog', label: 'Perros' },
                  { id: 'cat', label: 'Gatos' },
                ].map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => setPetFilter(pf.id)}
                    className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      petFilter === pf.id
                        ? 'bg-[#7A1F11] text-white'
                        : 'bg-[#F5F3F0] text-[#181818] hover:bg-[#E8E3DB]'
                    }`}
                  >
                    {pf.label}
                  </button>
                ))}

                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B4B4B] ml-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={(e) => setOnlyInStock(e.target.checked)}
                    className="accent-[#7A1F11] rounded"
                  />
                  Con stock
                </label>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Ordenar productos"
                  className="ml-auto text-sm font-semibold text-[#181818] bg-transparent border-b border-[#181818]/25 pb-1 pr-2 outline-none cursor-pointer"
                >
                  <option value="featured">Destacados</option>
                  <option value="price_asc">Menor precio</option>
                  <option value="price_desc">Mayor precio</option>
                </select>
              </div>
            </div>

            {/* Category filter pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`shrink-0 px-4 py-1.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-[#E8E3DB] text-[#181818]'
                    : 'text-[#4B4B4B] hover:bg-[#F5F3F0]'
                }`}
              >
                Todas las categorías ({products.filter((p) => p.is_active !== false).length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`shrink-0 px-4 py-1.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-[#E8E3DB] text-[#181818]'
                      : 'text-[#4B4B4B] hover:bg-[#F5F3F0]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {loadingCatalog ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="animate-pulse space-y-4">
                  <div className="aspect-square rounded-[20px] bg-[#F5F3F0]" />
                  <div className="h-4 w-2/3 bg-[#F5F3F0] rounded" />
                  <div className="h-5 w-24 bg-[#F5F3F0] rounded" />
                </div>
              ))}
            </div>
          ) : catalogError ? (
            <div className="rounded-[24px] bg-rose-50 border border-rose-200 p-12 text-center">
              <PawPrint size={42} className="mx-auto text-rose-400 mb-3" />
              <h3 className="text-xl font-medium text-[#181818] mb-1">
                No pudimos cargar el catálogo
              </h3>
              <p className="text-sm text-[#4B4B4B] mb-6">{catalogError}</p>
              <button
                type="button"
                onClick={() => refreshCatalog({ includeInactive: false })}
                className="px-6 py-3 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white text-sm font-semibold cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-[24px] bg-[#F5F3F0] p-14 text-center">
              <PawPrint size={42} className="mx-auto text-[#7A1F11]/40 mb-3" />
              <h3 className="text-xl font-medium text-[#181818] mb-1">
                No encontramos productos con esos filtros
              </h3>
              <p className="text-sm text-[#4B4B4B] mb-6">
                Prueba otra palabra clave o limpia las categorías seleccionadas.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setPetFilter('all')
                  setCategoryFilter('all')
                  setOnlyInStock(false)
                }}
                className="px-6 py-3 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white text-sm font-semibold cursor-pointer"
              >
                Ver todos los productos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Warm Oat Editorial Band ("Trusted by Pet Owners" HappyTails signature) */}
        <section className="mt-24 bg-[#E8E3DB] relative overflow-hidden">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-16 sm:py-20 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
              <EyebrowPill>Qué nos hace diferentes</EyebrowPill>
              <h2 className="text-[30px] sm:text-[42px] font-medium text-[#181818] leading-[1.12] tracking-[-0.04em]">
                Una tienda para quienes buscan{' '}
                <span className="font-editorial text-[#7A1F11]">salir de lo común</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Sparkles,
                  title: 'Curaduría China & Chile',
                  desc: 'Seleccionamos hallazgos innovadores de China y propuestas originales de Chile para traer artículos que no se ven en las tiendas de siempre.',
                },
                {
                  icon: Palette,
                  title: 'Diseño, color e innovación',
                  desc: 'Desde collares con luz y dispensadores automáticos hasta accesorios en colores frescos: unimos estética llamativa con utilidad diaria.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Stock local y pago seguro',
                  desc:
                    settings.free_shipping_threshold > 0
                      ? `Compra en CLP con Mercado Pago, stock en tiempo real y despacho gratis en todo Chile sobre ${formatCLP(settings.free_shipping_threshold)}.`
                      : 'Compra en CLP con Mercado Pago, stock en tiempo real y envíos rápidos a todo Chile.',
                },
              ].map((perk) => {
                const Icon = perk.icon
                return (
                  <div
                    key={perk.title}
                    className="bg-white rounded-[20px] p-7 border border-[#181818]/10 space-y-3"
                  >
                    <span className="w-12 h-12 rounded-full bg-[#F5F3F0] text-[#7A1F11] flex items-center justify-center">
                      <Icon size={22} />
                    </span>
                    <h3 className="text-xl font-medium text-[#181818] tracking-[-0.03em]">
                      {perk.title}
                    </h3>
                    <p className="text-sm text-[#4B4B4B] leading-relaxed">{perk.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  )
}
