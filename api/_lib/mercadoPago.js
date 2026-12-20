import crypto from 'node:crypto'

export const MP_CHILE_AUTH_URL = 'https://auth.mercadopago.cl/authorization'
export const MP_API_BASE = 'https://api.mercadopago.com'

export function createPkcePair() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url')
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url')
  return { codeVerifier, codeChallenge }
}

export function createRandomState() {
  return crypto.randomBytes(24).toString('hex')
}

export function getMpCredentials() {
  const clientId = process.env.MP_CLIENT_ID
  const clientSecret = process.env.MP_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error('Faltan variables MP_CLIENT_ID y MP_CLIENT_SECRET en Vercel.')
  }
  return { clientId, clientSecret }
}

export async function exchangeOAuthCode({ code, redirectUri, codeVerifier }) {
  const { clientId, clientSecret } = getMpCredentials()

  const payload = {
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  }
  if (codeVerifier) {
    payload.code_verifier = codeVerifier
  }

  const res = await fetch(`${MP_API_BASE}/oauth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) {
    throw new Error(data.message || data.error_description || 'Error intercambiando código OAuth con Mercado Pago.')
  }
  return data
}

export async function fetchMpUserProfile(accessToken) {
  const res = await fetch(`${MP_API_BASE}/users/me`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  })
  if (!res.ok) return {}
  return res.json().catch(() => ({}))
}

export async function getValidMpConnection(supabaseAdmin) {
  const { data: conn, error } = await supabaseAdmin
    .from('mp_connections')
    .select('*')
    .eq('id', 1)
    .maybeSingle()

  if (error || !conn) {
    return null
  }

  // Refrescar si faltan menos de 10 minutos para vencer
  const expiresAtMs = new Date(conn.expires_at).getTime()
  const needsRefresh = !Number.isFinite(expiresAtMs) || expiresAtMs - Date.now() < 10 * 60 * 1000

  if (!needsRefresh) {
    return conn
  }

  if (!conn.refresh_token) {
    return conn
  }

  try {
    const { clientId, clientSecret } = getMpCredentials()
    const res = await fetch(`${MP_API_BASE}/oauth/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: conn.refresh_token,
      }),
    })

    const refreshed = await res.json().catch(() => ({}))
    if (!res.ok || !refreshed.access_token) {
      return conn
    }

    const nextExpiresAt = new Date(
      Date.now() + Number(refreshed.expires_in || 21600) * 1000
    ).toISOString()

    const updatedRow = {
      access_token: refreshed.access_token,
      refresh_token: refreshed.refresh_token || conn.refresh_token,
      public_key: refreshed.public_key || conn.public_key,
      expires_at: nextExpiresAt,
      updated_at: new Date().toISOString(),
    }

    const { data: saved } = await supabaseAdmin
      .from('mp_connections')
      .update(updatedRow)
      .eq('id', 1)
      .select()
      .single()

    return saved || { ...conn, ...updatedRow }
  } catch {
    return conn
  }
}

export async function fetchMpPayment(paymentId, accessToken) {
  const res = await fetch(`${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.message || `Error consultando pago ${paymentId} en Mercado Pago.`)
  }
  return data
}

/**
 * Verifica el header x-signature de Webhooks de Mercado Pago.
 * Formato x-signature: "ts=1704908010,v1=<hmac_sha256_hex>"
 * Manifest: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;"
 */
export function verifyWebhookSignature({ xSignature, xRequestId, dataId, secret }) {
  if (!secret) return true // Permite operar si aún no se configuró MP_WEBHOOK_SECRET
  if (!xSignature || !dataId) return false

  const parts = Object.fromEntries(
    String(xSignature)
      .split(',')
      .map((kv) => kv.trim().split('='))
      .filter(([k, v]) => k && v)
  )

  const ts = parts.ts
  const v1 = parts.v1
  if (!ts || !v1) return false

  const manifest = `id:${String(dataId).toLowerCase()};request-id:${xRequestId || ''};ts:${ts};`
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex')

  const bufA = Buffer.from(expected, 'utf8')
  const bufB = Buffer.from(v1, 'utf8')
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}
