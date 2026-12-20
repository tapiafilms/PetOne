import React, { useEffect, useState, useCallback } from 'react'
import {
  CreditCard,
  CheckCircle2,
  Link2,
  Unlink,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import { useRouter } from '../../lib/router'
import { useStore } from '../../context/StoreContext'
import { APP_PRODUCTION_URL } from '../../lib/supabaseClient'
import { fetchMpStatus, startMpOAuth, disconnectMpAccount } from '../../lib/storeRepository'
import { formatDateCL } from '../../lib/format'

export default function AdminPaymentsPage() {
  const { searchParams } = useRouter()
  const { showToast, isDemoMode } = useStore()

  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copiedField, setCopiedField] = useState('')

  const baseUrl =
    typeof window !== 'undefined' && window.location.hostname !== 'localhost'
      ? window.location.origin
      : APP_PRODUCTION_URL

  const redirectUri = `${baseUrl}/api/mp/oauth-callback`
  const webhookUrl = `${baseUrl}/api/mp/webhook`

  const loadStatus = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchMpStatus()
      setStatus(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  useEffect(() => {
    const mpParam = searchParams.get('mp')
    if (mpParam === 'connected') {
      showToast('¡Cuenta de Mercado Pago Chile vinculada con éxito!')
    } else if (mpParam === 'error') {
      setError(searchParams.get('reason') || 'No se pudo completar la vinculación con Mercado Pago.')
    }
  }, [searchParams, showToast])

  const handleConnect = async () => {
    setBusy(true)
    setError('')
    try {
      const res = await startMpOAuth()
      if (res.demo) {
        setStatus(res.status)
        showToast('Cuenta demo de Mercado Pago Chile conectada')
        return
      }
      if (res.url) {
        window.location.assign(res.url)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const handleDisconnect = async () => {
    if (!window.confirm('¿Desconectar la cuenta actual de Mercado Pago Chile?')) return
    setBusy(true)
    setError('')
    try {
      await disconnectMpAccount()
      setStatus({ connected: false })
      showToast('Cuenta de Mercado Pago desconectada')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const copyText = async (label, text) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(label)
      setTimeout(() => setCopiedField(''), 2000)
    } catch {
      // fallback
    }
  }

  return (
    <AdminLayout
      title="Pagos · Mercado Pago Chile"
      subtitle="Vincula tu cuenta de Mercado Pago (CLP) con un clic vía OAuth para cobrar con Checkout Pro."
    >
      <div className="space-y-6 max-w-3xl">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Main Connection Card */}
        <section className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="bg-gradient-to-r from-[#009EE3] to-[#0077B6] px-6 py-5 text-white flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                <CreditCard size={24} />
              </div>
              <div>
                <h2 className="font-extrabold text-lg">Mercado Pago Chile (MLC)</h2>
                <p className="text-xs text-sky-100">
                  Checkout Pro · Pesos chilenos (CLP) · OAuth 2.0 + PKCE
                </p>
              </div>
            </div>

            {!loading && (
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full ${
                  status?.connected
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-white/20 text-white'
                }`}
              >
                {status?.connected ? 'Conectado' : 'Sin vincular'}
              </span>
            )}
          </div>

          <div className="p-6 space-y-5">
            {loading ? (
              <div className="py-6 flex items-center gap-2 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin text-sky-600" />
                Verificando conexión...
              </div>
            ) : status?.connected ? (
              <>
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                  <CheckCircle2 size={22} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-sm space-y-1">
                    <p className="font-bold text-emerald-950">
                      Tu tienda está lista para recibir pagos en CLP
                    </p>
                    <p className="text-xs text-emerald-900">
                      Usuario: <strong>{status.mp_nickname || '—'}</strong> · Email:{' '}
                      <strong>{status.mp_email || '—'}</strong> · ID:{' '}
                      <strong>{status.mp_user_id}</strong>
                    </p>
                    {status.connected_at && (
                      <p className="text-[11px] text-emerald-800/80">
                        Conectado el {formatDateCL(status.connected_at)}
                        {isDemoMode ? ' (Simulación local)' : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConnect}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold cursor-pointer"
                  >
                    <Link2 size={16} />
                    Reconectar cuenta
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDisconnect}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-bold cursor-pointer"
                  >
                    <Unlink size={16} />
                    Desconectar
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Al conectar tu cuenta de <strong>Mercado Pago Chile</strong>, tus clientes podrán
                  pagar con tarjetas de débito, crédito y dinero en cuenta en pesos chilenos (CLP),
                  y los pagos acreditados actualizarán el pedido y descontarán el stock
                  automáticamente.
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConnect}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#009EE3] hover:bg-[#0089C7] disabled:opacity-60 text-white font-extrabold text-sm shadow-sm cursor-pointer"
                >
                  {busy ? <Loader2 size={18} className="animate-spin" /> : <Link2 size={18} />}
                  Conectar cuenta de Mercado Pago Chile
                </button>
              </>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
              <span>
                Tus credenciales OAuth se guardan exclusivamente en servidor (Supabase{' '}
                <code>service_role</code>) y nunca se exponen al navegador.
              </span>
            </div>
          </div>
        </section>

        {/* Configuration Guide for pet-one-one.vercel.app */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-extrabold text-slate-900">
              URLs para tu aplicación en Mercado Pago Developers (Chile)
            </h3>
            <a
              href="https://www.mercadopago.cl/developers/panel/app"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#009EE3] hover:underline"
            >
              Abrir panel MP <ExternalLink size={13} />
            </a>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-bold text-slate-700 mb-1">
                1. Redirect URI (OAuth)
              </p>
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs text-slate-800 break-all">{redirectUri}</code>
                <button
                  type="button"
                  onClick={() => copyText('redirect', redirectUri)}
                  className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 shrink-0 cursor-pointer"
                >
                  {copiedField === 'redirect' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-bold text-slate-700 mb-1">
                2. Webhook URL (Evento: Pagos / payment)
              </p>
              <div className="flex items-center justify-between gap-2">
                <code className="text-xs text-slate-800 break-all">{webhookUrl}</code>
                <button
                  type="button"
                  onClick={() => copyText('webhook', webhookUrl)}
                  className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 shrink-0 cursor-pointer"
                >
                  {copiedField === 'webhook' ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-800">
                3. Variables de entorno en Vercel (proyecto pet-one-one)
              </p>
              <p>
                Configura <code>VITE_SUPABASE_URL</code>, <code>VITE_SUPABASE_ANON_KEY</code>,{' '}
                <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>,{' '}
                <code>APP_URL={APP_PRODUCTION_URL}</code>, <code>MP_CLIENT_ID</code>,{' '}
                <code>MP_CLIENT_SECRET</code> y <code>MP_WEBHOOK_SECRET</code>.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  )
}
