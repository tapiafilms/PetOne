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
} from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import ProductCard from '../../components/store/ProductCard'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, PET_TYPE_BADGE } from '../../lib/format'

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
      .sort((a, b) => Number(b.category_id === product.category_id) - Number(a.category_id === product.category_id))
      .slice(0, 3)
  }, [products, product])

  if (loadingCatalog) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreHeader />
        <main className="max-w-6xl mx-auto px-4 py-12 flex-1 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 animate-pulse">
            <div className="aspect-square bg-slate-200 rounded-3xl" />
            <div className="space-y-4">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
              <div className="h-10 w-40 bg-slate-200 rounded" />
            </div>
          </div>
        </main>
        <StoreFooter />
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreHeader />
        <main className="max-w-xl mx-auto px-4 py-20 text-center flex-1">
          <PawPrint size={48} className="mx-auto text-slate-300 mb-4" />
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Producto no encontrado</h1>
          <p className="text-sm text-slate-500 mb-6">
            Es posible que este producto haya cambiado de enlace o ya no esté disponible.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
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
  const petBadge = PET_TYPE_BADGE[product.pet_type] || PET_TYPE_BADGE.both
  const displayPrice = selectedVariant ? selectedVariant.price : product.base_price
  const compareAt = selectedVariant?.compare_at_price || product.compare_at_price
  const discountPct =
    compareAt && compareAt > displayPrice
      ? Math.round(((compareAt - displayPrice) / compareAt) * 100)
      : 0

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10 flex-1 w-full">
        {/* Breadcrumb */}
        <nav aria-label="Ruta de navegación" className="mb-6 flex items-center gap-2 text-xs text-slate-500">
          <Link to="/" className="hover:text-emerald-700 inline-flex items-center gap-1 font-medium">
            <ChevronLeft size={14} />
            Tienda
          </Link>
          {category && (
            <>
              <span>/</span>
              <span>{category.name}</span>
            </>
          )}
          <span>/</span>
          <span className="text-slate-800 font-semibold truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="aspect-square rounded-3xl overflow-hidden bg-white border border-slate-200/80 shadow-xs">
              {images[selectedImageIdx] ? (
                <img
                  src={images[selectedImageIdx]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300">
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
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'border-emerald-600 ring-2 ring-emerald-100'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt={`${product.name} vista ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details + Variant Selector */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${petBadge.classes}`}>
                {petBadge.label}
              </span>
              {product.brand && (
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {product.brand}
                </span>
              )}
              {selectedVariant?.sku && (
                <span className="text-xs text-slate-400 ml-auto">SKU: {selectedVariant.sku}</span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mb-3">
              {product.name}
            </h1>

            {/* Price */}
            <div className="flex items-baseline gap-3 mb-5">
              <span className="text-3xl font-extrabold text-slate-900">
                {formatCLP(displayPrice)}
              </span>
              {compareAt && compareAt > displayPrice && (
                <>
                  <span className="text-base text-slate-400 line-through">
                    {formatCLP(compareAt)}
                  </span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    Ahorras {discountPct}%
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-6">{product.description}</p>

            {/* Variants selector */}
            {activeVariants.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Elige tu opción ({activeVariants.length})
                  </span>
                  {selectedVariant && (
                    <span className="text-xs font-semibold text-emerald-700">
                      {selectedVariant.title}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeVariants.map((variant) => {
                    const isSelected = selectedVariant?.id === variant.id
                    const soldOut = Number(variant.stock || 0) <= 0
                    const attrEntries = Object.entries(variant.attributes || {}).filter(([, val]) => val)
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer relative ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/60 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        } ${soldOut ? 'opacity-65' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-bold text-sm text-slate-900 leading-snug">
                            {variant.title}
                          </span>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                              <Check size={12} />
                            </span>
                          )}
                        </div>

                        {attrEntries.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {attrEntries.map(([k, val]) => (
                              <span
                                key={k}
                                className="text-[11px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded capitalize"
                              >
                                {k}: {val}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-900">
                            {formatCLP(variant.price)}
                          </span>
                          <span
                            className={`font-semibold ${
                              soldOut
                                ? 'text-rose-600'
                                : variant.stock <= 5
                                  ? 'text-amber-600'
                                  : 'text-emerald-700'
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
            <div className="mb-5">
              {isOutOfStock ? (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-600">
                  <AlertCircle size={16} />
                  Esta opción está temporalmente agotada.
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <PackageCheck size={16} />
                  {maxStock <= 5
                    ? `¡Quedan solo ${maxStock} unidades en stock!`
                    : `Stock disponible (${maxStock} unidades)`}
                </p>
              )}
            </div>

            {/* Quantity + Add to cart */}
            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <div className="inline-flex items-center justify-between sm:justify-center rounded-xl border border-slate-200 bg-white px-2 h-12 sm:w-36">
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                  className="p-2 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                >
                  <Minus size={16} />
                </button>
                <span className="font-bold text-slate-900 px-3">{quantity}</span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= maxStock}
                  onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                  aria-label="Aumentar cantidad"
                  className="p-2 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                disabled={isOutOfStock || !selectedVariant}
                onClick={() => addToCart(product, selectedVariant, quantity)}
                className="flex-1 h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <ShoppingBag size={18} />
                {isOutOfStock
                  ? 'Sin stock'
                  : `Agregar al carrito · ${formatCLP(displayPrice * quantity)}`}
              </button>
            </div>

            {/* Trust perks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-6 border-t border-slate-200 text-xs text-slate-600">
              <div className="flex items-start gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200/70">
                <Truck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">Despacho a todo Chile</p>
                  <p>
                    {settings.free_shipping_threshold > 0
                      ? `Gratis sobre ${formatCLP(settings.free_shipping_threshold)}.`
                      : `Tarifa fija ${formatCLP(settings.shipping_flat_rate)}.`}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 bg-white p-3.5 rounded-xl border border-slate-200/70">
                <ShieldCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">Mercado Pago Chile</p>
                  <p>Paga seguro con débito, crédito o saldo en pesos chilenos.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-10 border-t border-slate-200">
            <h2 className="text-xl font-extrabold text-slate-900 mb-6">
              También te puede interesar
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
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
