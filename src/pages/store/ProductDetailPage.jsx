import React, { useState, useMemo, useEffect } from 'react'
import {
  ChevronLeft,
  ShoppingBag,
  Check,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
  PackageCheck,
  AlertCircle,
  PawPrint,
  Star,
} from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import ProductCard from '../../components/store/ProductCard'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP } from '../../lib/format'

export default function ProductDetailPage({ slug }) {
  const { products, categories, settings, addToCart, loadingCatalog } = useStore()

  const product = useMemo(
    () => products.find((p) => p.slug === slug),
    [products, slug]
  )

  const activeVariants = useMemo(
    () => (product?.variants || []).filter((v) => v.is_active !== false),
    [product]
  )

  const [selectedVariantId, setSelectedVariantId] = useState(null)
  const [selectedImageIdx, setSelectedImageIdx] = useState(0)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    setSelectedImageIdx(0)
    setQuantity(1)
    if (activeVariants.length > 0) {
      const firstInStock = activeVariants.find((v) => v.stock > 0) || activeVariants[0]
      setSelectedVariantId(firstInStock.id)
    } else {
      setSelectedVariantId(null)
    }
  }, [product?.id, activeVariants])

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0] || null

  const maxStock = Math.max(0, Number(selectedVariant?.stock || 0))
  const isOutOfStock = maxStock <= 0

  useEffect(() => {
    setQuantity((q) => (maxStock <= 0 ? 1 : Math.min(q, maxStock)))
  }, [maxStock])

  const category = categories.find((c) => c.id === product?.category_id)
  const relatedProducts = useMemo(() => {
    if (!product) return []
    return products
      .filter((p) => p.id !== product.id && p.is_active !== false)
      .sort(
        (a, b) =>
          Number(b.category_id === product.category_id) -
          Number(a.category_id === product.category_id)
      )
      .slice(0, 3)
  }, [products, product])

  if (loadingCatalog) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <StoreHeader />
        <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
            <div className="aspect-square bg-[#F5F3F0] rounded-[22px]" />
            <div className="space-y-4">
              <div className="h-5 w-32 bg-[#F5F3F0] rounded" />
              <div className="h-9 w-3/4 bg-[#F5F3F0] rounded" />
              <div className="h-10 w-40 bg-[#F5F3F0] rounded" />
            </div>
          </div>
        </main>
        <StoreFooter />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <StoreHeader />
        <main className="max-w-xl mx-auto px-4 py-24 text-center flex-1">
          <PawPrint size={48} className="mx-auto text-[#7A1F11]/40 mb-4" />
          <h1 className="text-3xl font-medium text-[#181818] mb-2">Producto no encontrado</h1>
          <p className="text-sm text-[#4B4B4B] mb-8">
            Es posible que este producto haya cambiado de enlace o ya no esté disponible.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#7A1F11] text-white text-sm font-semibold hover:bg-[#5E170C]"
          >
            <ChevronLeft size={16} />
            Volver a la tienda
          </Link>
        </main>
        <StoreFooter />
      </div>
    )
  }

  const images = product.images?.length ? product.images : []
  const displayPrice = selectedVariant ? selectedVariant.price : product.base_price
  const compareAt = selectedVariant?.compare_at_price || product.compare_at_price
  const discountPct =
    compareAt && compareAt > displayPrice
      ? Math.round(((compareAt - displayPrice) / compareAt) * 100)
      : 0

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Inner Photographic Hero Banner with Pill Breadcrumbs (HappyTails signature) */}
      <section className="relative overflow-hidden bg-[#7A1F11] pb-12">
        <img
          src="/hero.png"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-[55%_28%] opacity-65"
        />
        <div className="absolute inset-0 bg-[#4A140B]/55" />

        <StoreHeader overlay />

        <div className="relative z-10 max-w-[1240px] mx-auto px-4 sm:px-6 pt-10 text-center">
          <h2 className="text-3xl sm:text-5xl font-medium text-white tracking-[-0.04em] mb-4">
            {category?.name || 'Tienda'}
          </h2>
          <nav
            aria-label="Ruta de navegación"
            className="inline-flex flex-wrap items-center justify-center gap-2 text-xs font-semibold"
          >
            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-[10px] bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-xs transition-colors"
            >
              Inicio
            </Link>
            {category && (
              <Link
                to="/#catalogo"
                className="px-3.5 py-1.5 rounded-[10px] bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-xs transition-colors"
              >
                {category.name}
              </Link>
            )}
            <span className="px-3.5 py-1.5 rounded-[10px] bg-white text-[#181818] max-w-[240px] truncate">
              {product.name}
            </span>
          </nav>
        </div>
      </section>

      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 sm:py-16 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left Gallery — 1px #7A1F11 Frame */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-square rounded-[22px] overflow-hidden bg-white border border-[#7A1F11]/60">
              {images[selectedImageIdx] ? (
                <img
                  src={images[selectedImageIdx]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#E8E3DB]">
                  <PawPrint size={64} />
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-20 h-20 rounded-[14px] overflow-hidden border-2 bg-[#F5F3F0] shrink-0 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-[#7A1F11]'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} vista ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Buy Box */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex items-center gap-0.5 text-[#F5A623]">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={15} className="fill-current" />
                ))}
              </div>
              {product.brand && (
                <span className="text-xs font-semibold uppercase tracking-wider text-[#7A1F11]">
                  {product.brand}
                </span>
              )}
            </div>

            <h1 className="text-[30px] sm:text-[40px] font-medium text-[#181818] leading-[1.12] tracking-[-0.04em] mb-4">
              {product.name}
            </h1>

            {/* Price in #7A1F11 */}
            <div className="flex items-baseline gap-3 mb-5">
              <span className="text-3xl font-bold text-[#7A1F11] tracking-[-0.03em]">
                {formatCLP(displayPrice)}
              </span>
              {compareAt && compareAt > displayPrice && (
                <>
                  <span className="text-base text-[#4B4B4B]/55 line-through">
                    {formatCLP(compareAt)}
                  </span>
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#7A1F11] text-white">
                    Ahorras {discountPct}%
                  </span>
                </>
              )}
            </div>

            <p className="text-[15px] text-[#4B4B4B] leading-[1.75] mb-7">
              {product.description}
            </p>

            {/* Variant Selector */}
            {activeVariants.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7A1F11]">
                    Elige tu variante ({activeVariants.length})
                  </span>
                  {selectedVariant && (
                    <span className="text-xs font-semibold text-[#181818]">
                      {selectedVariant.title}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeVariants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id
                    const soldOut = Number(variant.stock || 0) <= 0
                    const attrEntries = Object.entries(variant.attributes || {}).filter(
                      ([, val]) => val
                    )
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`text-left p-3.5 rounded-[16px] border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#7A1F11] bg-[#F5F3F0] shadow-xs'
                            : 'border-[#181818]/20 bg-white hover:border-[#7A1F11]/60'
                        } ${soldOut ? 'opacity-60' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-[#181818] leading-snug">
                            {variant.title}
                          </span>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#7A1F11] text-white flex items-center justify-center shrink-0">
                              <Check size={12} />
                            </span>
                          )}
                        </div>

                        {attrEntries.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {attrEntries.map(([k, val]) => (
                              <span
                                key={k}
                                className="text-[11px] bg-white border border-[#E8E3DB] text-[#4B4B4B] px-2 py-0.5 rounded-full capitalize"
                              >
                                {k}: {val}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#7A1F11]">
                            {formatCLP(variant.price)}
                          </span>
                          <span
                            className={`font-semibold ${
                              soldOut
                                ? 'text-rose-700'
                                : variant.stock <= 5
                                  ? 'text-amber-700'
                                  : 'text-[#4B4B4B]'
                            }`}
                          >
                            {soldOut
                              ? 'Sin stock'
                              : variant.stock <= 5
                                ? `Últimas ${variant.stock}`
                                : `${variant.stock} disp.`}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Stock indicator */}
            <div className="mb-6">
              {isOutOfStock ? (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-700">
                  <AlertCircle size={16} />
                  Esta variante está temporalmente agotada.
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#181818]">
                  <PackageCheck size={16} className="text-[#7A1F11]" />
                  {maxStock <= 5
                    ? `¡Quedan solo ${maxStock} unidades disponibles!`
                    : `En stock (${maxStock} unidades listas para despacho)`}
                </p>
              )}
            </div>

            {/* Quantity Stepper + HappyTails Full Pill CTA */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-8">
              <div className="inline-flex items-center justify-between border-b-2 border-[#181818]/25 focus-within:border-[#7A1F11] px-2 h-13 sm:w-32">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                  className="p-2 text-[#181818] hover:text-[#7A1F11] disabled:opacity-35 cursor-pointer"
                >
                  <Minus size={16} />
                </button>
                <span className="font-bold text-[#181818] text-base">{quantity}</span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= maxStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  aria-label="Aumentar cantidad"
                  className="p-2 text-[#181818] hover:text-[#7A1F11] disabled:opacity-35 cursor-pointer"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock || !selectedVariant}
                onClick={() => addToCart(product, selectedVariant, quantity)}
                className="flex-1 h-13 px-8 rounded-full bg-[#7A1F11] hover:bg-transparent text-white hover:text-[#7A1F11] border border-[#7A1F11] disabled:bg-[#E8E3DB] disabled:border-[#E8E3DB] disabled:text-[#4B4B4B] disabled:cursor-not-allowed font-semibold text-[15px] tracking-[-0.02em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag size={18} />
                {isOutOfStock
                  ? 'Sin stock'
                  : `Agregar al carrito · ${formatCLP(displayPrice * quantity)}`}
              </button>
            </div>

            {/* Metadata + Perks */}
            <div className="pt-6 border-t border-[#E8E3DB] space-y-2 text-xs">
              {selectedVariant?.sku && (
                <p>
                  <span className="font-bold uppercase tracking-wider text-[#7A1F11] mr-2">
                    SKU:
                  </span>
                  <span className="text-[#4B4B4B] font-mono">{selectedVariant.sku}</span>
                </p>
              )}
              {category && (
                <p>
                  <span className="font-bold uppercase tracking-wider text-[#7A1F11] mr-2">
                    Categoría:
                  </span>
                  <span className="text-[#4B4B4B]">{category.name}</span>
                </p>
              )}
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#4B4B4B]">
              <div className="flex items-start gap-2.5 bg-[#F5F3F0] p-4 rounded-[16px]">
                <Truck size={18} className="text-[#7A1F11] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#181818]">Despacho a todo Chile</p>
                  <p>
                    {settings.free_shipping_threshold > 0
                      ? `Gratis sobre ${formatCLP(settings.free_shipping_threshold)}.`
                      : `Tarifa fija ${formatCLP(settings.shipping_flat_rate)}.`}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-[#F5F3F0] p-4 rounded-[16px]">
                <ShieldCheck size={18} className="text-[#7A1F11] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-[#181818]">Mercado Pago Chile</p>
                  <p>Débito, crédito y cuotas protegidas en CLP.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-12 border-t border-[#E8E3DB]">
            <h2 className="text-2xl sm:text-3xl font-medium text-[#181818] tracking-[-0.03em] mb-8">
              Productos <span className="font-editorial text-[#7A1F11]">relacionados</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <StoreFooter />
    </div>
  )
}
