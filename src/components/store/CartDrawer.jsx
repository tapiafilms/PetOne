import React, { useEffect } from 'react'
import { X, Plus, Minus, Trash2, ShoppingBag, Truck, ArrowRight } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { useRouter } from '../../lib/router'
import { formatCLP } from '../../lib/format'

export default function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartTotals,
    settings,
    updateCartQty,
    removeFromCart,
  } = useStore()
  const { navigate } = useRouter()

  useEffect(() => {
    if (!cartOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setCartOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cartOpen, setCartOpen])

  if (!cartOpen) return null

  const freeThreshold = Number(settings.free_shipping_threshold || 0)
  const progressPct =
    freeThreshold > 0 ? Math.min(100, Math.round((cartTotals.subtotal / freeThreshold) * 100)) : 100

  const handleCheckout = () => {
    setCartOpen(false)
    navigate('/checkout')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in"
        onClick={() => setCartOpen(false)}
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag size={20} className="text-emerald-600" />
            <h2 className="font-bold text-slate-900 text-lg">Tu Carrito</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Cerrar carrito"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.length > 0 && freeThreshold > 0 && (
          <div className="px-5 py-3 bg-emerald-50/70 border-b border-emerald-100">
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-900 mb-1.5">
              <Truck size={15} className="text-emerald-600 shrink-0" />
              {cartTotals.isFreeShipping ? (
                <span>¡Genial! Tienes <strong>envío gratis</strong> incluido.</span>
              ) : (
                <span>
                  Te faltan <strong>{formatCLP(cartTotals.freeShippingRemaining)}</strong> para envío gratis.
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-emerald-200/80 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
                <ShoppingBag size={28} />
              </div>
              <p className="font-bold text-slate-800 mb-1">Tu carrito está vacío</p>
              <p className="text-sm text-slate-500 max-w-xs mb-6">
                Explora nuestros alimentos, juguetes y accesorios para consentir a tu mascota.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
              >
                Ver catálogo
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3.5 pb-4 border-b border-slate-100 last:border-0"
              >
                <img
                  src={item.image || '/pwa-192x192.png'}
                  alt={item.name}
                  className="w-20 h-20 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-200/70"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-slate-900 leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label={`Quitar ${item.name}`}
                      className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 mt-0.5">{item.variantTitle}</p>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        aria-label="Restar cantidad"
                        className="p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                        aria-label="Sumar cantidad"
                        className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-35 cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <span className="font-bold text-sm text-slate-900">
                      {formatCLP(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50/70 space-y-3 safe-area-bottom">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-900">{formatCLP(cartTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Envío estimado</span>
                <span className="font-semibold text-emerald-700">
                  {cartTotals.isFreeShipping ? 'Gratis' : formatCLP(cartTotals.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total estimado</span>
                <span>{formatCLP(cartTotals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              Ir a pagar con Mercado Pago
              <ArrowRight size={17} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
