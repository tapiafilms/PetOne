import React, { useState, useEffect } from 'react'
import { Save, Loader2 } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import { useStore } from '../../context/StoreContext'
import { saveStoreSettings } from '../../lib/storeRepository'

export default function AdminSettingsPage() {
  const { settings, setSettings, showToast } = useStore()
  const [form, setForm] = useState(settings)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(settings)
  }, [settings])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const saved = await saveStoreSettings(form)
      setSettings(saved)
      showToast('Configuración guardada')
    } catch (err) {
      showToast(err.message || 'No se pudo guardar', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout
      title="Configuración de la tienda"
      subtitle="Personaliza nombre, WhatsApp y reglas de despacho en pesos chilenos (CLP)."
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre de la tienda
            </label>
            <input
              type="text"
              required
              value={form.name || ''}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp de ventas (Chile)
            </label>
            <input
              type="text"
              value={form.whatsapp || ''}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="+56912345678"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Correo de soporte y consultas
            </label>
            <input
              type="email"
              value={form.support_email || ''}
              onChange={(e) => setForm({ ...form, support_email: e.target.value })}
              placeholder="hola@petone.cl"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Descripción / Eslogan
          </label>
          <input
            type="text"
            value={form.tagline || ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Costo despacho tarifa plana (CLP)
            </label>
            <input
              type="number"
              min={0}
              value={form.shipping_flat_rate ?? 3990}
              onChange={(e) => setForm({ ...form, shipping_flat_rate: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Envío gratis desde (CLP, 0 = desactivado)
            </label>
            <input
              type="number"
              min={0}
              value={form.free_shipping_threshold ?? 35000}
              onChange={(e) => setForm({ ...form, free_shipping_threshold: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.pickup_enabled)}
              onChange={(e) => setForm({ ...form, pickup_enabled: e.target.checked })}
              className="rounded border-slate-300 text-emerald-600"
            />
            Habilitar retiro en tienda (gratis)
          </label>

          {form.pickup_enabled && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dirección de retiro
              </label>
              <input
                type="text"
                value={form.pickup_address || ''}
                onChange={(e) => setForm({ ...form, pickup_address: e.target.value })}
                placeholder="Av. Providencia 1234, Local 5, Santiago"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm cursor-pointer"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Guardar configuración
        </button>
      </form>
    </AdminLayout>
  )
}
