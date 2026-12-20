import React, { useEffect, useState, useMemo } from 'react'
import {
  DollarSign,
  ShoppingCart,
  Package,
  AlertTriangle,
  CreditCard,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import { Link } from '../../lib/router'
import { fetchProducts, fetchOrders, fetchMpStatus } from '../../lib/storeRepository'
import { formatCLP, formatDateCL, ORDER_STATUS_META } from '../../lib/format'

export default function AdminDashboardPage() {
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [mpStatus, setMpStatus] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchProducts({ includeInactive: true }),
      fetchOrders(),
      fetchMpStatus().catch(() => ({ connected: false })),
    ])
      .then(([p, o, mp]) => {
        if (!active) return
        setProducts(p)
        setOrders(o)
        setMpStatus(mp)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const stats = useMemo(() => {
    const paidStatuses = new Set(['paid', 'preparing', 'shipped', 'delivered'])
    const revenue = orders
      .filter((o) => paidStatuses.has(o.status))
      .reduce((sum, o) => sum + Number(o.total || 0), 0)
    const pendingToShip = orders.filter((o) => o.status === 'paid' || o.status === 'preparing').length
    const activeProducts = products.filter((p) => p.is_active).length

    const lowStockVariants = []
    products.forEach((p) => {
      ;(p.variants || []).forEach((v) => {
        if (v.is_active !== false && Number(v.stock || 0) <= 5) {
          lowStockVariants.push({
            productName: p.name,
            variantTitle: v.title,
            stock: Number(v.stock || 0),
          })
        }
      })
    })

    return { revenue, pendingToShip, activeProducts, lowStockVariants }
  }, [products, orders])

  return (
    <AdminLayout
      title="Resumen de tu tienda"
      subtitle="Métricas en tiempo real en pesos chilenos (CLP)"
      actions={
        <Link
          to="/admin/productos"
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
        >
          + Nuevo producto
        </Link>
      }
    >
      {/* Mercado Pago Connection Banner */}
      {!loading && (
        <div
          className={`mb-6 p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            mpStatus?.connected
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-sky-50 border-sky-200 text-sky-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {mpStatus?.connected ? (
              <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <CreditCard size={22} className="text-sky-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold text-sm">
                {mpStatus?.connected
                  ? `Mercado Pago Chile conectado (${mpStatus.mp_nickname || mpStatus.mp_email || mpStatus.mp_user_id})`
                  : 'Conecta tu cuenta de Mercado Pago Chile para comenzar a cobrar'}
              </p>
              <p className="text-xs opacity-80">
                {mpStatus?.connected
                  ? 'Checkout Pro activo en pesos chilenos (CLP) con confirmación automática por webhook.'
                  : 'Vincula tu cuenta en 1 clic vía OAuth desde la sección de Pagos.'}
              </p>
            </div>
          </div>
          <Link
            to="/admin/pagos"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-50 shrink-0 self-start sm:self-center"
          >
            {mpStatus?.connected ? 'Administrar pagos' : 'Conectar ahora'}
            <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Ventas aprobadas</span>
            <DollarSign size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{formatCLP(stats.revenue)}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Pedidos por preparar</span>
            <ShoppingCart size={16} className="text-sky-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.pendingToShip}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Productos activos</span>
            <Package size={16} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">{stats.activeProducts}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-2">
            <span>Alertas de stock bajo</span>
            <AlertTriangle size={16} className="text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900">
            {stats.lowStockVariants.length}
          </p>
        </div>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Últimos pedidos</h2>
            <Link to="/admin/pedidos" className="text-xs font-bold text-emerald-700 hover:underline">
              Ver todos
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">Aún no hay pedidos registrados.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 5).map((order) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment
                return (
                  <div key={order.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900">
                        {order.order_number} · {order.customer_name}
                      </p>
                      <p className="text-xs text-slate-500">{formatDateCL(order.created_at)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-slate-900">{formatCLP(order.total)}</p>
                      <span
                        className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${meta.classes}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900">Stock bajo o agotado</h2>
            <Link
              to="/admin/productos"
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              Reponer
            </Link>
          </div>
          {stats.lowStockVariants.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              ¡Excelente! Todas tus variantes tienen buen stock.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.lowStockVariants.slice(0, 6).map((row, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{row.productName}</p>
                    <p className="text-xs text-slate-500 truncate">{row.variantTitle}</p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${
                      row.stock === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {row.stock === 0 ? 'Agotado' : `${row.stock} u.`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}
