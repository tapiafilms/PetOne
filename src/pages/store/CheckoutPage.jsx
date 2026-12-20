import React, { useState, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ChevronLeft,
  Truck,
  Store,
  ShieldCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CreditCard,
} from 'lucide-react'
import StoreHeader from '../../components/store/StoreHeader'
import StoreFooter from '../../components/store/StoreFooter'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { formatCLP, CHILE_REGIONS, calculateCartTotals } from '../../lib/format'
import { createCheckoutPreference, completeDemoPayment } from '../../lib/storeRepository'

const checkoutSchema = z
  .object({
    name: z.string().min(3, 'Ingresa tu nombre completo'),
    email: z.string().email('Ingresa un correo válido'),
    phone: z.string().min(8, 'Ingresa un teléfono o WhatsApp válido (ej. +56 9 1234 5678)'),
    shippingMethod: z.enum(['delivery', 'pickup']),
    region: z.string().optional(),
    commune: z.string().optional(),
    street: z.string().optional(),
    notes: z.string().max(400).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.shippingMethod === 'delivery') {
      if (!data.region) {
        ctx.addIssue({ code: 'custom', path: ['region'], message: 'Selecciona una región' })
      }
      if (!data.commune || data.commune.trim().length < 2) {
        ctx.addIssue({ code: 'custom', path: ['commune'], message: 'Ingresa tu comuna' })
      }
      if (!data.street || data.street.trim().length < 5) {
        ctx.addIssue({
          code: 'custom',
          path: ['street'],
          message: 'Ingresa calle, número y depto/casa',
        })
      }
    }
  })

export default function CheckoutPage() {
  const { cart, settings, clearCart, refreshCatalog, isDemoMode } = useStore()
  const { navigate } = useRouter()

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [demoCheckoutOrder, setDemoCheckoutOrder] = useState(null)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '+56 9 ',
      shippingMethod: 'delivery',
      region: CHILE_REGIONS[0],
      commune: '',
      street: '',
      notes: '',
    },
  })

  const shippingMethod = watch('shippingMethod')

  const totals = useMemo(
    () => calculateCartTotals(cart, settings, shippingMethod),
    [cart, settings, shippingMethod]
  )

  const onSubmit = async (values) => {
    if (cart.length === 0) return
    setErrorMsg('')
    setSubmitting(true)
    try {
      const result = await createCheckoutPreference({
        items: cart,
        customer: {
          name: values.name.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        },
        shippingMethod: values.shippingMethod,
        shippingAddress: {
          region: values.region || '',
          commune: values.commune?.trim() || '',
          street: values.street?.trim() || '',
        },
        notes: values.notes?.trim() || '',
        settings,
      })

      if (result.demo && result.order) {
        setDemoCheckoutOrder(result.order)
        return
      }

      if (result.init_point) {
        window.location.assign(result.init_point)
        return
      }

      throw new Error('Mercado Pago no devolvió un enlace de pago válido.')
    } catch (err) {
      setErrorMsg(err.message || 'Ocurrió un error al iniciar el pago.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDemoOutcome = async (outcome) => {
    if (!demoCheckoutOrder) return
    const updated = completeDemoPayment(demoCheckoutOrder.id, outcome)
    if (outcome === 'approved') {
      clearCart()
      await refreshCatalog({ includeInactive: false })
    }
    const route =
      outcome === 'approved'
        ? '/checkout/success'
        : outcome === 'pending'
          ? '/checkout/pending'
          : '/checkout/failure'
    navigate(
      `${route}?order=${encodeURIComponent(updated.id)}&token=${encodeURIComponent(updated.tracking_token)}`
    )
  }

  if (cart.length === 0 && !demoCheckoutOrder) {
    return (
      <div className="min-h-screen flex flex-col">
        <StoreHeader />
        <main className="max-w-lg mx-auto px-4 py-20 text-center flex-1">
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Tu carrito está vacío</h1>
          <p className="text-sm text-slate-500 mb-6">
            Agrega productos antes de pasar por caja.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
          >
            <ChevronLeft size={16} />
            Ir al catálogo
          </Link>
        </main>
        <StoreFooter />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />

      <main className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700 mb-4"
        >
          <ChevronLeft size={14} />
          Seguir comprando
        </Link>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">
          Finalizar compra
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-7 space-y-6">
            {errorMsg && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5">
                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Contact Info */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-slate-900 text-base">1. Datos de contacto</h2>

              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre y apellido *
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  {...register('name')}
                  placeholder="Ej. Camila Rojas"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
                {errors.name && (
                  <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Correo electrónico *
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    {...register('email')}
                    placeholder="camila@ejemplo.cl"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-600 mt-1">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    {...register('phone')}
                    placeholder="+56 9 1234 5678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                  {errors.phone && (
                    <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>
                  )}
                </div>
              </div>
            </section>

            {/* Delivery Method */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h2 className="font-bold text-slate-900 text-base">2. Entrega</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue('shippingMethod', 'delivery')}
                  className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    shippingMethod === 'delivery'
                      ? 'border-emerald-600 bg-emerald-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="inline-flex items-center gap-2 font-bold text-sm text-slate-900">
                      <Truck size={17} className="text-emerald-600" />
                      Despacho a domicilio
                    </span>
                    <span className="text-xs font-bold text-emerald-700">
                      {calculateCartTotals(cart, settings, 'delivery').isFreeShipping
                        ? 'Gratis'
                        : formatCLP(settings.shipping_flat_rate)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">Envío a todo Chile</p>
                </button>

                {settings.pickup_enabled && (
                  <button
                    type="button"
                    onClick={() => setValue('shippingMethod', 'pickup')}
                    className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      shippingMethod === 'pickup'
                        ? 'border-emerald-600 bg-emerald-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-flex items-center gap-2 font-bold text-sm text-slate-900">
                        <Store size={17} className="text-emerald-600" />
                        Retiro en tienda
                      </span>
                      <span className="text-xs font-bold text-emerald-700">Gratis</span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {settings.pickup_address || 'Coordinar por WhatsApp'}
                    </p>
                  </button>
                )}
              </div>

              {shippingMethod === 'delivery' ? (
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="region" className="block text-xs font-semibold text-slate-700 mb-1">
                        Región *
                      </label>
                      <select
                        id="region"
                        {...register('region')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        {CHILE_REGIONS.map((reg) => (
                          <option key={reg} value={reg}>
                            {reg}
                          </option>
                        ))}
                      </select>
                      {errors.region && (
                        <p className="text-xs text-rose-600 mt-1">{errors.region.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="commune" className="block text-xs font-semibold text-slate-700 mb-1">
                        Comuna *
                      </label>
                      <input
                        id="commune"
                        type="text"
                        autoComplete="address-level2"
                        {...register('commune')}
                        placeholder="Ej. Providencia, Ñuñoa, Viña del Mar"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      {errors.commune && (
                        <p className="text-xs text-rose-600 mt-1">{errors.commune.message}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="street" className="block text-xs font-semibold text-slate-700 mb-1">
                      Dirección completa (calle, número, depto/casa) *
                    </label>
                    <input
                      id="street"
                      type="text"
                      autoComplete="street-address"
                      {...register('street')}
                      placeholder="Ej. Av. Providencia 1234, Depto 402"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                    {errors.street && (
                      <p className="text-xs text-rose-600 mt-1">{errors.street.message}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-900">
                  <p className="font-bold mb-1">Punto de retiro:</p>
                  <p>{settings.pickup_address}</p>
                </div>
              )}

              <div>
                <label htmlFor="notes" className="block text-xs font-semibold text-slate-700 mb-1">
                  Notas para la entrega (opcional)
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  {...register('notes')}
                  placeholder="Ej. Dejar en conserjería o llamar al llegar..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </section>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-2xl bg-[#009EE3] hover:bg-[#0089C7] disabled:opacity-60 text-white font-extrabold text-base shadow-md transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Conectando con Mercado Pago Chile...
                </>
              ) : (
                <>
                  <CreditCard size={20} />
                  Pagar {formatCLP(totals.total)} con Mercado Pago
                </>
              )}
            </button>

            <p className="text-xs text-slate-500 text-center flex items-center justify-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-600" />
              Serás redirigido al entorno seguro de Mercado Pago Chile (Checkout Pro).
            </p>
          </form>

          {/* Order Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 sticky top-24 space-y-4">
              <h2 className="font-bold text-slate-900 text-base">Resumen de tu pedido</h2>

              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.variantId} className="py-3 flex gap-3 items-center">
                    <img
                      src={item.image || '/pwa-192x192.png'}
                      alt={item.name}
                      className="w-14 h-14 rounded-xl object-cover bg-slate-100 border border-slate-200/70 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.variantTitle} · x{item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900 shrink-0">
                      {formatCLP(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">{formatCLP(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{shippingMethod === 'pickup' ? 'Retiro en tienda' : 'Despacho'}</span>
                  <span className="font-semibold text-emerald-700">
                    {totals.shippingCost === 0 ? 'Gratis' : formatCLP(totals.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total (CLP)</span>
                  <span>{formatCLP(totals.total)}</span>
                </div>
              </div>

              {isDemoMode && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <strong>Modo Demo activo:</strong> Al presionar pagar verás un simulador de
                  Mercado Pago Chile para probar la aprobación y el descuento de stock sin cobro real.
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      {/* Demo Mode Mercado Pago Simulator Modal */}
      {demoCheckoutOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Simulador Mercado Pago Chile"
        >
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl animate-scale-up">
            <div className="bg-[#009EE3] text-white px-6 py-5">
              <p className="text-xs uppercase tracking-wider font-semibold text-sky-100 mb-1">
                Simulador Checkout Pro · Mercado Pago Chile
              </p>
              <h3 className="text-xl font-extrabold">
                Pedido {demoCheckoutOrder.order_number}
              </h3>
              <p className="text-2xl font-extrabold mt-1">
                {formatCLP(demoCheckoutOrder.total)} CLP
              </p>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">
                Estás en <strong>Modo Demo Local</strong>. Elige el resultado que deseas simular
                para comprobar el flujo completo de confirmación y stock:
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleDemoOutcome('approved')}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={18} />
                  Simular Pago Aprobado (descuenta stock)
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoOutcome('pending')}
                  className="w-full py-2.5 px-4 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-sm cursor-pointer"
                >
                  Simular Pago Pendiente
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoOutcome('rejected')}
                  className="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-sm cursor-pointer"
                >
                  Simular Pago Rechazado
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <StoreFooter />
    </div>
  )
}
