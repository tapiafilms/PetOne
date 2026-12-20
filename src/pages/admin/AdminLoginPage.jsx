import React, { useState } from 'react'
import { PawPrint, Lock, Loader2, AlertCircle, ChevronLeft } from 'lucide-react'
import { Link, useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'

export default function AdminLoginPage() {
  const { loginAdmin, isDemoMode, settings } = useStore()
  const { navigate } = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await loginAdmin({ email, password })
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err.message || 'Credenciales inválidas.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoEnter = async () => {
    setLoading(true)
    await loginAdmin({ email: 'admin@petone.cl' })
    navigate('/admin', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto mb-3 shadow-sm">
            <PawPrint size={24} />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">{settings.name}</h1>
          <p className="text-sm text-slate-500 mt-1">Acceso al panel administrador</p>
        </div>

        {isDemoMode ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>Modo Demo Local:</strong> Supabase aún no está configurado en las variables de
              entorno. Puedes entrar al panel administrador con un clic para probar productos,
              variantes, stock, pedidos y el módulo de Mercado Pago Chile.
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoEnter}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
              Entrar al Panel Demo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Correo electrónico
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@petone.cl"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-slate-700 mb-1">
                Contraseña
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
              Iniciar sesión
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-700"
          >
            <ChevronLeft size={14} />
            Volver a la tienda
          </Link>
        </div>
      </div>
    </div>
  )
}
