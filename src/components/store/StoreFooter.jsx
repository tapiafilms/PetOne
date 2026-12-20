import React from 'react'
import { PawPrint, MessageCircle, ShieldCheck, MapPin } from 'lucide-react'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { buildWhatsAppUrl } from '../../lib/format'

export default function StoreFooter() {
  const { settings } = useStore()
  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    `Hola ${settings.name}, tengo una consulta sobre un producto.`
  )

  return (
    <footer className="mt-16 bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <PawPrint size={18} />
            </span>
            <span className="font-bold text-white text-lg">{settings.name}</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed max-w-xs">{settings.tagline}</p>
        </div>

        <div className="space-y-2.5 text-sm">
          <h3 className="font-semibold text-white">Despacho y Retiro</h3>
          {settings.pickup_enabled && settings.pickup_address && (
            <p className="flex items-start gap-2 text-slate-400">
              <MapPin size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <span>Retiro en tienda: {settings.pickup_address}</span>
            </p>
          )}
          <p className="flex items-start gap-2 text-slate-400">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <span>Pagos protegidos vía Mercado Pago Chile (Tarjetas de débito, crédito y saldo).</span>
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <h3 className="font-semibold text-white">Atención al cliente</h3>
          {settings.whatsapp && (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
            >
              <MessageCircle size={16} />
              Escribir por WhatsApp
            </a>
          )}
          <div className="pt-2 flex flex-wrap gap-4 text-xs text-slate-400">
            <Link to="/" className="hover:text-white transition-colors">
              Catálogo
            </Link>
            <Link to="/checkout" className="hover:text-white transition-colors">
              Checkout
            </Link>
            <Link to="/admin" className="hover:text-white transition-colors">
              Panel Admin
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-4 px-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {settings.name} · Precios en pesos chilenos (CLP)
      </div>
    </footer>
  )
}
