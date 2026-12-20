import { getSupabaseAdmin, getAppUrl } from '../_lib/supabaseAdmin.js'
import { exchangeOAuthCode, fetchMpUserProfile } from '../_lib/mercadoPago.js'

export default async function handler(req, res) {
  const appUrl = getAppUrl(req)
  const redirectError = (reason) =>
    res.redirect(302, `${appUrl}/admin/pagos?mp=error&reason=${encodeURIComponent(reason)}`)

  try {
    const code = req.query?.code
    const state = req.query?.state
    const mpError = req.query?.error

    if (mpError) {
      return redirectError(`Autorización cancelada (${mpError}).`)
    }
    if (!code || !state) {
      return redirectError('Faltan parámetros code o state de Mercado Pago.')
    }

    const supabaseAdmin = getSupabaseAdmin()

    // Validar state CSRF y recuperar code_verifier (PKCE)
    const { data: stateRow, error: stateErr } = await supabaseAdmin
      .from('oauth_states')
      .select('*')
      .eq('state', String(state))
      .maybeSingle()

    if (stateErr || !stateRow) {
      return redirectError('El enlace de autorización expiró o no es válido. Intenta nuevamente.')
    }

    // Consumir state (un solo uso)
    await supabaseAdmin.from('oauth_states').delete().eq('state', String(state))

    if (new Date(stateRow.expires_at).getTime() < Date.now()) {
      return redirectError('El tiempo de autorización expiró. Vuelve a intentarlo.')
    }

    const redirectUri = `${appUrl}/api/mp/oauth-callback`
    const tokenData = await exchangeOAuthCode({
      code: String(code),
      redirectUri,
      codeVerifier: stateRow.code_verifier,
    })

    const profile = await fetchMpUserProfile(tokenData.access_token)
    const expiresAt = new Date(
      Date.now() + Number(tokenData.expires_in || 21600) * 1000
    ).toISOString()

    const { error: upsertErr } = await supabaseAdmin.from('mp_connections').upsert(
      {
        id: 1,
        mp_user_id: String(tokenData.user_id || profile.id || ''),
        mp_nickname: profile.nickname || '',
        mp_email: profile.email || '',
        mp_site_id: profile.site_id || 'MLC',
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token || '',
        public_key: tokenData.public_key || '',
        token_type: tokenData.token_type || 'Bearer',
        scope: tokenData.scope || '',
        expires_at: expiresAt,
        connected_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )

    if (upsertErr) {
      throw upsertErr
    }

    return res.redirect(302, `${appUrl}/admin/pagos?mp=connected`)
  } catch (err) {
    console.error('Error en /api/mp/oauth-callback:', err)
    return redirectError(err.message || 'Error conectando cuenta de Mercado Pago Chile.')
  }
}
