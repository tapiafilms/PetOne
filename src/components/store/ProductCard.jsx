import React from 'react'
import { ShoppingCart, Star, PawPrint, Layers } from 'lucide-react'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, getProductPriceRange } from '../../lib/format'

export default function ProductCard({ product }) {
  const { addToCart } = useStore()
  const priceInfo = getProductPriceRange(product)
  const mainImage = product.images?.[0]
  const activeVariants = (product.variants || []).filter((v) => v.is_active !== false)
  const firstInStockVariant = activeVariants.find((v) => v.stock > 0) || null

  const discountPct =
    priceInfo.compareAt && priceInfo.compareAt > priceInfo.min
      ? Math.round(((priceInfo.compareAt - priceInfo.min) / priceInfo.compareAt) * 100)
      : 0

  const isOutOfStock = priceInfo.totalStock <= 0

  const handleQuickAdd = (e) => {
    e.preventDefault()
    if (!firstInStockVariant) return
    addToCart(product, firstInStockVariant, 1)
  }

  return (
    <article className="group flex flex-col">
      {/* Hairline-framed rounded image container (HappyTails signature) */}
      <Link
        to={`/producto/${product.slug}`}
        className="relative block aspect-square rounded-[20px] bg-white border border-[#181818]/20 group-hover:border-[#7A1F11] overflow-hidden transition-colors duration-300"
      >
        {mainImage ? (
          <img
            src={mainImage}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ${
              isOutOfStock ? 'opacity-55 grayscale-[40%]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#E8E3DB]">
            <PawPrint size={48} />
          </div>
        )}

        {/* Top-left subtle pills */}
        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
          {discountPct > 0 && !isOutOfStock && (
            <span className="px-2.5 py-1 rounded-full bg-[#7A1F11] text-white text-[11px] font-semibold tracking-[-0.01em]">
              -{discountPct}%
            </span>
          )}
          {priceInfo.hasVariants && !isOutOfStock && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs border border-[#E8E3DB] text-[#181818] text-[11px] font-semibold">
              <Layers size={11} className="text-[#7A1F11]" />
              {activeVariants.length} opciones
            </span>
          )}
        </div>

        {isOutOfStock && (
          <span className="absolute bottom-3.5 left-3.5 px-3 py-1 rounded-full bg-[#181818]/85 text-white text-xs font-semibold">
            Agotado
          </span>
        )}
      </Link>

      {/* Metadata below frame */}
      <div className="pt-4 flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          {/* 5 amber rating stars */}
          <div className="flex items-center gap-0.5 text-[#F5A623]" aria-label="Calificación 5 de 5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={13} className="fill-current" />
            ))}
          </div>

          <Link
            to={`/producto/${product.slug}`}
            className="block font-semibold text-[#181818] group-hover:text-[#7A1F11] transition-colors text-[16px] leading-[1.3] tracking-[-0.02em] line-clamp-2"
          >
            {product.name}
          </Link>

          <div className="flex items-baseline gap-2 pt-0.5">
            <span className="text-[17px] font-bold text-[#7A1F11] tracking-[-0.02em]">
              {priceInfo.hasVariants && priceInfo.min !== priceInfo.max
                ? `Desde ${formatCLP(priceInfo.min)}`
                : formatCLP(priceInfo.min)}
            </span>
            {priceInfo.compareAt && priceInfo.compareAt > priceInfo.min && (
              <span className="text-xs text-[#4B4B4B]/60 line-through">
                {formatCLP(priceInfo.compareAt)}
              </span>
            )}
          </div>
        </div>

        {/* Circular #F5F3F0 quick cart button anchored bottom-right */}
        {!isOutOfStock && activeVariants.length === 1 && firstInStockVariant ? (
          <button
            type="button"
            onClick={handleQuickAdd}
            aria-label={`Agregar ${product.name} al carrito`}
            title="Agregar al carrito"
            className="w-11 h-11 rounded-full bg-[#F5F3F0] hover:bg-[#7A1F11] text-[#7A1F11] hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingCart size={18} />
          </button>
        ) : (
          <Link
            to={`/producto/${product.slug}`}
            aria-label={`Elegir opciones de ${product.name}`}
            title={isOutOfStock ? 'Ver producto' : 'Elegir opción'}
            className="w-11 h-11 rounded-full bg-[#F5F3F0] hover:bg-[#7A1F11] text-[#7A1F11] hover:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <ShoppingCart size={18} />
          </Link>
        )}
      </div>
    </article>
  )
}
