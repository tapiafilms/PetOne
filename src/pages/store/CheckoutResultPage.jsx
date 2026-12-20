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

  const orderId = orderIdParam || searchParams.get('order') || searchParams.get('external_reference')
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
          color: 'text-emerald-600 bg-emerald-100',
          title: '¡Gracias por tu compra!',
          subtitle: 'Recibimos tu pago en Mercado Pago Chile y ya estamos preparando tu pedido.',
        }
      : outcome === 'pending'
        ? {
            icon: Clock,
            color: 'text-amber-600 bg-amber-100',
            title: 'Pago en proceso',
            subtitle:
              'Mercado Pago está verificando tu pago. Apenas se confirme, actualizaremos tu pedido.',
          }
        : outcome === 'failure'
          ? {
              icon: XCircle,
              color: 'text-rose-600 bg-rose-100',
              title: 'El pago no se pudo completar',
              subtitle:
                'No te preocupes, tu carrito sigue intacto para que puedas intentar con otro medio de pago.',
            }
          : {
              icon: Package,
              color: 'text-emerald-600 bg-emerald-100',
              title: 'Seguimiento de pedido',
              subtitle: 'Revisa el detalle y estado actualizado de tu compra.',
            }

  const HeroIcon = hero.icon
  const statusMeta = order ? ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment : null

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="max-w-2xl mx-auto px-4 py-12 flex-1 w-full">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="text-center mb-8">
            <div
              className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${hero.color}`}
            >
              <HeroIcon size={34} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              {hero.title}
            </h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">{hero.subtitle}</p>
          </div>

          {loading ? (
            <div className="py-8 flex flex-col items-center gap-2 text-slate-500 text-sm">
              <Loader2 size={24} className="animate-spin text-emerald-600" />
              Cargando detalle del pedido...
            </div>
          ) : order ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">Número de pedido</p>
                  <p className="text-lg font-extrabold text-slate-900">{order.order_number}</p>
                  <p className="text-xs text-slate-400">{formatDateCL(order.created_at)}</p>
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
                <p className="text-xs text-slate-500">
                  Comprobante Mercado Pago:{' '}
                  <strong className="text-slate-800">{order.mp_payment_id || mpPaymentId}</strong>
                </p>
              )}

              <div className="divide-y divide-slate-100 border-t border-b border-slate-200">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{item.product_name}</p>
                      <p className="text-xs text-slate-500">
                        {item.variant_title} · Cantidad: {item.quantity}
                      </p>
                    </div>
                    <span className="font-bold text-slate-900">
                      {formatCLP(item.unit_price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCLP(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{order.shipping_method === 'pickup' ? 'Retiro en tienda' : 'Despacho'}</span>
                  <span>{order.shipping_cost === 0 ? 'Gratis' : formatCLP(order.shipping_cost)}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total pagado</span>
                  <span>{formatCLP(order.total)}</span>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            {outcome === 'failure' ? (
              <Link
                to="/checkout"
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm text-center"
              >
                Reintentar pago
              </Link>
            ) : (
              <Link
                to="/"
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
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
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} className="text-emerald-600" />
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
