import { requireAdmin } from '../_lib/supabaseAdmin.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const auth = await requireAdmin(req)
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error })
    }

    const { error } = await auth.supabaseAdmin.from('mp_connections').delete().eq('id', 1)
    if (error) throw error

    return res.status(200).json({ ok: true, connected: false })
  } catch (err) {
    console.error('Error en /api/mp/disconnect:', err)
    return res.status(500).json({ error: err.message || 'No se pudo desconectar Mercado Pago.' })
  }
}
