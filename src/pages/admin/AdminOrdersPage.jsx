import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { MessageCircle, X, MapPin, Store, CreditCard } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import { useStore } from '../../context/StoreContext'
import { fetchOrders, updateOrderStatus } from '../../lib/storeRepository'
import { formatCLP, formatDateCL, buildWhatsAppUrl, ORDER_STATUS_META } from '../../lib/format'

const STATUS_TABS = [
  { id: 'all', label: 'Todos' },
  { id: 'paid', label: 'Pagados' },
  { id: 'preparing', label: 'En preparación' },
  { id: 'shipped', label: 'Enviados' },
  { id: 'delivered', label: 'Entregados' },
  { id: 'pending_payment', label: 'Pendientes' },
  { id: 'cancelled', label: 'Cancelados' },
]

export default function AdminOrdersPage() {
  const { showToast } = useStore()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedOrder, setSelectedOrder] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchOrders()
      setOrders(list)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return orders
    return orders.filter((o) => o.status === statusFilter)
  }, [orders, statusFilter])

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      const updated = await updateOrderStatus(orderId, nextStatus)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
      setSelectedOrder(updated)
      showToast('Estado del pedido actualizado')
    } catch (err) {
      showToast(err.message || 'No se pudo actualizar el estado', 'error')
    }
  }

  return (
    <AdminLayout
      title="Pedidos"
      subtitle="Gestiona los pagos confirmados por Mercado Pago Chile y el despacho a tus clientes."
    >
      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Cargando pedidos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No hay pedidos en este estado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Pedido</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Entrega</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Total CLP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((order) => {
                  const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending_payment
                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-emerald-50/40 cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{order.order_number}</p>
                        <p className="text-xs text-slate-400">{formatDateCL(order.created_at)}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{order.customer_name}</p>
                        <p className="text-xs text-slate-500">{order.customer_email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {order.shipping_method === 'pickup'
                          ? 'Retiro en tienda'
                          : order.shipping_address?.commune || 'Despacho'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${meta.classes}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-slate-900">
                        {formatCLP(order.total)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Drawer */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Detalle pedido ${selectedOrder.order_number}`}
        >
          <div
            className="fixed inset-0 bg-slate-950/45"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-slide-in-right">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-slate-900 text-lg">
                  Pedido {selectedOrder.order_number}
                </h2>
                <p className="text-xs text-slate-500">{formatDateCL(selectedOrder.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Status Selector */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Estado del pedido
                </label>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
                >
                  {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <p className="font-bold text-slate-900">{selectedOrder.customer_name}</p>
                <p className="text-xs text-slate-600">{selectedOrder.customer_email}</p>
                <p className="text-xs text-slate-600">{selectedOrder.customer_phone}</p>
                {selectedOrder.customer_phone && (
                  <a
                    href={buildWhatsAppUrl(
                      selectedOrder.customer_phone,
                      `Hola ${selectedOrder.customer_name}, te escribimos por tu pedido ${selectedOrder.order_number} en PetOne Store.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <MessageCircle size={14} />
                    Contactar por WhatsApp
                  </a>
                )}
              </div>

              {/* Shipping */}
              <div className="space-y-1.5 text-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Entrega
                </h3>
                {selectedOrder.shipping_method === 'pickup' ? (
                  <p className="flex items-center gap-2 text-slate-700 font-medium">
                    <Store size={16} className="text-emerald-600" />
                    Retiro en tienda
                  </p>
                ) : (
                  <p className="flex items-start gap-2 text-slate-700">
                    <MapPin size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      {selectedOrder.shipping_address?.street},{' '}
                      {selectedOrder.shipping_address?.commune},{' '}
                      {selectedOrder.shipping_address?.region}
                    </span>
                  </p>
                )}
                {selectedOrder.notes && (
                  <p className="text-xs text-slate-500 italic">Nota: {selectedOrder.notes}</p>
                )}
              </div>

              {/* Payment */}
              <div className="space-y-1 text-xs text-slate-600">
                <h3 className="font-bold uppercase tracking-wider text-slate-500">
                  Mercado Pago Chile
                </h3>
                <p className="flex items-center gap-1.5">
                  <CreditCard size={14} className="text-sky-600" />
                  Estado MP: <strong>{selectedOrder.mp_status || 'Sin confirmación'}</strong>
                  {selectedOrder.mp_payment_id && ` · ID #${selectedOrder.mp_payment_id}`}
                </p>
              </div>

              {/* Items */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Productos ({(selectedOrder.items || []).length})
                </h3>
                <div className="divide-y divide-slate-100 border rounded-2xl border-slate-200 px-4">
                  {(selectedOrder.items || []).map((item) => (
                    <div key={item.id} className="py-3 flex justify-between gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{item.product_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.variant_title} · x{item.quantity}
                        </p>
                      </div>
                      <span className="font-bold text-slate-900">
                        {formatCLP(item.unit_price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-1.5 text-sm border-t border-slate-200 pt-4">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{formatCLP(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Despacho</span>
                  <span>
                    {selectedOrder.shipping_cost === 0
                      ? 'Gratis'
                      : formatCLP(selectedOrder.shipping_cost)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total</span>
                  <span>{formatCLP(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
