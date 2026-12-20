import { requireAdmin, getAppUrl } from '../_lib/supabaseAdmin.js'
import {
  MP_CHILE_AUTH_URL,
  createPkcePair,
  createRandomState,
  getMpCredentials,
} from '../_lib/mercadoPago.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const auth = await requireAdmin(req)
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error })
    }

    const { clientId } = getMpCredentials()
    const appUrl = getAppUrl(req)
    const redirectUri = `${appUrl}/api/mp/oauth-callback`

    const state = createRandomState()
    const { codeVerifier, codeChallenge } = createPkcePair()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()

    // Limpiar states expirados y guardar el nuevo state CSRF + PKCE
    await auth.supabaseAdmin
      .from('oauth_states')
      .delete()
      .lt('expires_at', new Date().toISOString())

    const { error: insertErr } = await auth.supabaseAdmin.from('oauth_states').insert({
      state,
      user_id: auth.user.id,
      code_verifier: codeVerifier,
      expires_at: expiresAt,
    })

    if (insertErr) {
      throw insertErr
    }

    const params = new URLSearchParams({
      client_id: clientId,
      response_type: 'code',
      platform_id: 'mp',
      state,
      redirect_uri: redirectUri,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    })

    return res.status(200).json({
      url: `${MP_CHILE_AUTH_URL}?${params.toString()}`,
    })
  } catch (err) {
    console.error('Error en /api/mp/oauth-start:', err)
    return res.status(500).json({
      error: err.message || 'No se pudo iniciar la autorización con Mercado Pago Chile.',
    })
  }
}
