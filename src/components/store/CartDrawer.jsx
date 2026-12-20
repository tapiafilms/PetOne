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
        className="fixed inset-0 bg-[#181818]/50 backdrop-blur-[2px] animate-fade-in"
        onClick={() => setCartOpen(false)}
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E8E3DB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-[#7A1F11]" />
            <h2 className="font-semibold text-[#181818] text-xl tracking-[-0.03em]">Tu Carrito</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Cerrar carrito"
            className="w-9 h-9 rounded-full bg-[#F5F3F0] hover:bg-[#E8E3DB] text-[#181818] flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.length > 0 && freeThreshold > 0 && (
          <div className="px-6 py-3.5 bg-[#F5F3F0] border-b border-[#E8E3DB]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#181818] mb-2">
              <Truck size={15} className="text-[#7A1F11] shrink-0" />
              {cartTotals.isFreeShipping ? (
                <span>
                  ¡Genial! Tienes <strong>envío gratis</strong> incluido.
                </span>
              ) : (
                <span>
                  Te faltan <strong>{formatCLP(cartTotals.freeShippingRemaining)}</strong> para envío
                  gratis.
                </span>
              )}
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E8E3DB] overflow-hidden">
              <div
                className="h-full bg-[#7A1F11] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F5F3F0] text-[#7A1F11]/60 flex items-center justify-center mb-4">
                <ShoppingBag size={28} />
              </div>
              <p className="font-semibold text-[#181818] text-lg mb-1">Tu carrito está vacío</p>
              <p className="text-sm text-[#4B4B4B] max-w-xs mb-6">
                Explora nuestros alimentos, camas, juguetes y accesorios para tu mascota.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-7 py-3 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white text-sm font-semibold cursor-pointer"
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 pb-5 border-b border-[#E8E3DB] last:border-0"
              >
                <img
                  src={item.image || '/pwa-192x192.png'}
                  alt={item.name}
                  className="w-20 h-20 rounded-[14px] object-cover bg-[#F5F3F0] shrink-0 border border-[#E8E3DB]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-sm text-[#181818] leading-snug line-clamp-2">
                      {item.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label={`Quitar ${item.name}`}
                      className="text-[#4B4B4B]/50 hover:text-[#7A1F11] p-1 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <p className="text-xs text-[#4B4B4B] mt-0.5">{item.variantTitle}</p>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-full border border-[#E8E3DB] bg-[#F5F3F0]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        aria-label="Restar cantidad"
                        className="p-1.5 text-[#181818] hover:text-[#7A1F11] cursor-pointer"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-[#181818]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                        aria-label="Sumar cantidad"
                        className="p-1.5 text-[#181818] hover:text-[#7A1F11] disabled:opacity-35 cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <span className="font-bold text-sm text-[#7A1F11]">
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
          <div className="p-6 border-t border-[#E8E3DB] bg-[#F5F3F0]/70 space-y-4 safe-area-bottom">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#4B4B4B]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#181818]">
                  {formatCLP(cartTotals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#4B4B4B]">
                <span>Envío estimado</span>
                <span className="font-semibold text-[#7A1F11]">
                  {cartTotals.isFreeShipping ? 'Gratis' : formatCLP(cartTotals.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#181818] pt-2 border-t border-[#E8E3DB]">
                <span>Total estimado (CLP)</span>
                <span className="text-[#7A1F11]">{formatCLP(cartTotals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="w-full py-3.5 px-6 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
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
