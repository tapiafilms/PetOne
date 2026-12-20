import React from 'react'
import { ShoppingBag, Layers, PawPrint } from 'lucide-react'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, getProductPriceRange, PET_TYPE_BADGE } from '../../lib/format'

export default function ProductCard({ product }) {
  const { addToCart } = useStore()
  const priceInfo = getProductPriceRange(product)
  const petBadge = PET_TYPE_BADGE[product.pet_type] || PET_TYPE_BADGE.both
  const mainImage = product.images?.[0]
  const activeVariants = (product.variants || []).filter((v) => v.is_active !== false)
  const singleInStockVariant =
    activeVariants.length === 1 && activeVariants[0].stock > 0 ? activeVariants[0] : null

  const discountPct =
    priceInfo.compareAt && priceInfo.compareAt > priceInfo.min
      ? Math.round(((priceInfo.compareAt - priceInfo.min) / priceInfo.compareAt) * 100)
      : 0

  const isOutOfStock = priceInfo.totalStock <= 0

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-200 transition-all flex flex-col">
      <Link
        to={`/producto/${product.slug}`}
        className="relative block aspect-square bg-slate-100 overflow-hidden"
      >
        {mainImage ? (
          <img
            src={mainImage}
            alt={product.name}
            loading="lazy"
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
              isOutOfStock ? 'opacity-60 grayscale-[35%]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <PawPrint size={44} />
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${petBadge.classes}`}>
            {petBadge.label}
          </span>
          {discountPct > 0 && !isOutOfStock && (
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
              -{discountPct}%
            </span>
          )}
        </div>

        {isOutOfStock && (
          <span className="absolute bottom-3 left-3 bg-slate-900/85 text-white text-xs font-semibold px-3 py-1 rounded-full">
            Agotado
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        {product.brand && (
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
            {product.brand}
          </span>
        )}

        <Link
          to={`/producto/${product.slug}`}
          className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2 text-[15px] leading-snug mb-2"
        >
          {product.name}
        </Link>

        {priceInfo.hasVariants && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3">
            <Layers size={13} className="text-emerald-600" />
            <span>{activeVariants.length} opciones disponibles</span>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            {priceInfo.hasVariants && priceInfo.min !== priceInfo.max && (
              <span className="block text-[11px] text-slate-400 leading-none mb-0.5">Desde</span>
            )}
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-extrabold text-slate-900">
                {formatCLP(priceInfo.min)}
              </span>
              {priceInfo.compareAt && priceInfo.compareAt > priceInfo.min && (
                <span className="text-xs text-slate-400 line-through">
                  {formatCLP(priceInfo.compareAt)}
                </span>
              )}
            </div>
          </div>

          {singleInStockVariant ? (
            <button
              type="button"
              onClick={() => addToCart(product, singleInStockVariant, 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBag size={14} />
              Agregar
            </button>
          ) : (
            <Link
              to={`/producto/${product.slug}`}
              className={`inline-flex items-center px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                isOutOfStock
                  ? 'bg-slate-100 text-slate-400'
                  : 'bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white'
              }`}
            >
              {isOutOfStock ? 'Ver ficha' : 'Elegir opción'}
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
