import { requireAdmin } from '../_lib/supabaseAdmin.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const auth = await requireAdmin(req)
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error })
    }

    const { data: conn, error } = await auth.supabaseAdmin
      .from('mp_connections')
      .select('mp_user_id, mp_nickname, mp_email, mp_site_id, connected_at, expires_at')
      .eq('id', 1)
      .maybeSingle()

    if (error) throw error

    if (!conn) {
      return res.status(200).json({ connected: false })
    }

    return res.status(200).json({
      connected: true,
      mp_user_id: conn.mp_user_id,
      mp_nickname: conn.mp_nickname,
      mp_email: conn.mp_email,
      mp_site_id: conn.mp_site_id || 'MLC',
      connected_at: conn.connected_at,
      expires_at: conn.expires_at,
    })
  } catch (err) {
    console.error('Error en /api/mp/status:', err)
    return res.status(500).json({ error: err.message || 'Error consultando estado de Mercado Pago.' })
  }
}
