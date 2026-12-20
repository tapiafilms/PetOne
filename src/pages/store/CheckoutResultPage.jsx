import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  XCircle,
  MessageCircle,
  ShoppingBag,
  Loader2,
  Package,
} from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { lookupCustomerOrder } from '../../lib/storeRepository'
import { formatCLP, formatDateCL, buildWhatsAppUrl, ORDER_STATUS_META } from '../../lib/format'

export default function CheckoutResultPage({ outcome = 'success', orderIdParam = null }) {
  const { searchParams } = useRouter()
  const { settings, clearCart } = useStore()

  const orderId =
    orderIdParam || searchParams.get('order') || searchParams.get('external_reference')
  const token = searchParams.get('token') || ''
  const mpPaymentId = searchParams.get('payment_id') || searchParams.get('collection_id')

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(Boolean(orderId))

  useEffect(() => {
    if (outcome === 'success') {
      clearCart()
    }
  }, [outcome, clearCart])

  useEffect(() => {
    if (!orderId) return undefined
    let active = true
    setLoading(true)
    lookupCustomerOrder(orderId, token)
      .then((found) => {
        if (active) setOrder(found)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [orderId, token])

  const hero =
    outcome === 'success'
      ? {
          icon: CheckCircle2,
          color: 'text-[#7A1F11] bg-[#E8E3DB]',
          title: '¡Gracias por tu compra!',
          subtitle:
            'Recibimos tu pago en Mercado Pago Chile y ya estamos preparando tu pedido.',
        }
      : outcome === 'pending'
        ? {
            icon: Clock,
            color: 'text-amber-800 bg-amber-100',
            title: 'Pago en proceso',
            subtitle:
              'Mercado Pago está verificando tu pago. Apenas se confirme, actualizaremos tu pedido.',
          }
        : outcome === 'failure'
          ? {
              icon: XCircle,
              color: 'text-rose-700 bg-rose-100',
              title: 'El pago no se pudo completar',
              subtitle:
                'No te preocupes, tu carrito sigue intacto para que puedas intentar con otro medio de pago.',
            }
          : {
              icon: Package,
              color: 'text-[#7A1F11] bg-[#E8E3DB]',
              title: 'Seguimiento de pedido',
              subtitle: 'Revisa el detalle y estado actualizado de tu compra.',
            }

  const HeroIcon = hero.icon
  const statusMeta = order
    ? ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment
    : null

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <StoreHeader />

      <main className="max-w-2xl mx-auto px-4 py-14 flex-1 w-full">
        <div className="bg-white rounded-[24px] border border-[#181818]/15 p-6 sm:p-10 shadow-xs">
          <div className="text-center mb-8">
            <div
              className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-4 ${hero.color}`}
            >
              <HeroIcon size={32} />
            </div>
            <h1 className="text-2xl sm:text-4xl font-medium text-[#181818] tracking-[-0.04em] mb-2">
              {hero.title}
            </h1>
            <p className="text-sm text-[#4B4B4B] max-w-md mx-auto">{hero.subtitle}</p>
          </div>

          {loading ? (
            <div className="py-8 flex flex-col items-center gap-2 text-[#4B4B4B] text-sm">
              <Loader2 size={24} className="animate-spin text-[#7A1F11]" />
              Cargando detalle del pedido...
            </div>
          ) : order ? (
            <div className="space-y-5">
              <div className="p-4 rounded-[16px] bg-[#F5F3F0] border border-[#E8E3DB] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#4B4B4B]">Número de pedido</p>
                  <p className="text-lg font-bold text-[#181818]">{order.order_number}</p>
                  <p className="text-xs text-[#4B4B4B]/70">{formatDateCL(order.created_at)}</p>
                </div>
                {statusMeta && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${statusMeta.classes}`}
                  >
                    {statusMeta.label}
                  </span>
                )}
              </div>

              {(order.mp_payment_id || mpPaymentId) && (
                <p className="text-xs text-[#4B4B4B]">
                  Comprobante Mercado Pago:{' '}
                  <strong className="text-[#181818]">{order.mp_payment_id || mpPaymentId}</strong>
                </p>
              )}

              <div className="divide-y divide-[#E8E3DB] border-t border-b border-[#E8E3DB]">
                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#181818]">{item.product_name}</p>
                      <p className="text-xs text-[#4B4B4B]">
                        {item.variant_title} · Cantidad: {item.quantity}
                      </p>
                    </div>
                    <span className="font-bold text-[#7A1F11]">
                      {formatCLP(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#4B4B4B]">
                  <span>Subtotal</span>
                  <span>{formatCLP(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#4B4B4B]">
                  <span>
                    {order.shipping_method === 'pickup' ? 'Retiro en tienda' : 'Despacho'}
                  </span>
                  <span>
                    {order.shipping_cost === 0 ? 'Gratis' : formatCLP(order.shipping_cost)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#181818] pt-2 border-t border-[#E8E3DB]">
                  <span>Total (CLP)</span>
                  <span className="text-[#7A1F11]">{formatCLP(order.total)}</span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            {outcome === 'failure' ? (
              <Link
                to="/checkout"
                className="flex-1 py-3.5 px-6 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white font-semibold text-sm text-center"
              >
                Reintentar pago
              </Link>
            ) : (
              <Link
                to="/"
                className="flex-1 py-3.5 px-6 rounded-full bg-[#7A1F11] hover:bg-[#5E170C] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <ShoppingBag size={16} />
                Volver a la tienda
              </Link>
            )}

            {settings.whatsapp && (
              <a
                href={buildWhatsAppUrl(
                  settings.whatsapp,
                  `Hola ${settings.name}, consulto por mi pedido ${order?.order_number || ''}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-3.5 px-6 rounded-full bg-[#F5F3F0] hover:bg-[#E8E3DB] text-[#181818] font-semibold text-sm inline-flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} className="text-[#7A1F11]" />
                Ayuda por WhatsApp
              </a>
            )}
          </div>
        </div>
      </main>

      <StoreFooter />
    </div>
  )
}
