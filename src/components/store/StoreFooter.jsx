import React, { useState } from 'react'
import { Mail, Phone, MapPin, ArrowUp, ShieldCheck } from 'lucide-react'
import { Link } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { buildWhatsAppUrl } from '../../lib/format'

export default function StoreFooter() {
  const { settings, showToast } = useStore()
  const [email, setEmail] = useState('')

  const waUrl = buildWhatsAppUrl(
    settings.whatsapp,
    `Hola ${settings.name}, tengo una consulta sobre sus productos.`
  )

  const handleSubscribe = (e) => {
    e.preventDefault()
    if (!email.trim()) return
    setEmail('')
    showToast('¡Gracias! Te avisaremos de nuevos lanzamientos y ofertas.')
  }

  return (
    <footer className="mt-20 bg-[#362721] text-white/80 relative">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-14 pb-10">
        {/* Top Brand + Tagline */}
        <div className="pb-10 border-b border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/logo-petone.png"
              alt={settings.name || 'PetOne Store'}
              className="h-12 w-auto object-contain"
            />
            <span className="text-xs text-white/65 border-l border-white/20 pl-4">
              Diseño e innovación para mascotas · Chile
            </span>
          </div>

          <p className="text-lg sm:text-xl font-medium text-white tracking-[-0.02em]">
            Accesorios con{' '}
            <span className="font-editorial text-[#E8E3DB]">diseño e innovación</span> para
            mascotas únicas
          </p>
        </div>

        {/* 3-Column Body */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Subscribe + Social Pills */}
          <div className="md:col-span-5 space-y-6">
            <div>
              <h3 className="text-white font-semibold text-base mb-2 tracking-[-0.02em]">
                Suscríbete a novedades
              </h3>
              <p className="text-sm text-white/65 mb-4 max-w-sm">
                Entérate primero de nuevos hallazgos de China y Chile, colores de temporada y
                accesorios innovadores.
              </p>
              <form
                onSubmit={handleSubscribe}
                className="flex items-center border-b border-white/30 focus-within:border-white pb-2 max-w-sm"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Tu correo electrónico..."
                  aria-label="Correo para novedades"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/50 outline-none border-0"
                />
                <button
                  type="submit"
                  aria-label="Suscribirse"
                  className="p-2 text-white hover:text-[#E8E3DB] transition-colors cursor-pointer"
                >
                  <Mail size={18} />
                </button>
              </form>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: 'Instagram', href: waUrl },
                { label: 'WhatsApp', href: waUrl },
                { label: 'TikTok', href: waUrl },
              ].map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-1.5 rounded-[10px] border border-white/25 hover:border-white hover:bg-white/10 text-xs font-semibold text-white transition-colors"
                >
                  {soc.label}
                </a>
              ))}
            </div>
          </div>

          {/* Contacts */}
          <div className="md:col-span-4 space-y-3 text-sm">
            <h3 className="text-white font-semibold text-base mb-3 tracking-[-0.02em]">
              Contacto y Retiro
            </h3>
            {settings.pickup_enabled && settings.pickup_address && (
              <p className="flex items-start gap-2.5 text-white/75">
                <MapPin size={16} className="text-[#E8E3DB] shrink-0 mt-1" />
                <span>{settings.pickup_address}</span>
              </p>
            )}
            <p className="flex items-center gap-2.5 text-white/75">
              <Mail size={16} className="text-[#E8E3DB] shrink-0" />
              <span>{settings.support_email || 'hola@petone.cl'}</span>
            </p>
            {settings.whatsapp && (
              <a
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 pt-2 text-lg font-bold text-white hover:text-[#E8E3DB] transition-colors"
              >
                <Phone size={18} className="text-[#E8E3DB]" />
                <span>{settings.whatsapp}</span>
              </a>
            )}
            <p className="flex items-center gap-2 text-xs text-white/60 pt-2">
              <ShieldCheck size={15} className="text-[#E8E3DB] shrink-0" />
              Pagos protegidos con Mercado Pago Chile (CLP)
            </p>
          </div>

          {/* Useful Links */}
          <div className="md:col-span-3 space-y-2.5 text-sm">
            <h3 className="text-white font-semibold text-base mb-3 tracking-[-0.02em]">
              Enlaces útiles
            </h3>
            <ul className="space-y-2 text-white/75">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Inicio y Catálogo
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-white transition-colors">
                  Carrito y Checkout
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Panel Administrador
                </Link>
              </li>
              <li>
                <Link to="/admin/pagos" className="hover:text-white transition-colors">
                  Mercado Pago Chile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright + Back to Top */}
        <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>
            © {new Date().getFullYear()} {settings.name || 'PetOne Store'} · Todos los derechos
            reservados · Precios en pesos chilenos (CLP)
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Volver arriba"
            className="w-10 h-10 rounded-[12px] bg-[#F5F3F0] hover:bg-white text-[#7A1F11] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </div>
    </footer>
  )
}
