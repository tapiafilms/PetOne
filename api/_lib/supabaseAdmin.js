import { createClient } from '@supabase/supabase-js'

export const DEFAULT_APP_URL = 'https://pet-one-one.vercel.app'

export function getAppUrl(req) {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '')
  }
  const host = req?.headers?.['x-forwarded-host'] || req?.headers?.host
  const proto = req?.headers?.['x-forwarded-proto'] || 'https'
  if (host && !host.includes('localhost')) {
    return `${proto}://${host}`.replace(/\/+$/, '')
  }
  return DEFAULT_APP_URL
}

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Faltan variables de entorno SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Vercel.'
    )
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}

export async function requireAdmin(req) {
  const authHeader = req.headers?.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token) {
    return { ok: false, status: 401, error: 'Falta token de autorización.' }
  }

  const supabaseAdmin = getSupabaseAdmin()
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
  if (userErr || !userData?.user) {
    return { ok: false, status: 401, error: 'Sesión inválida o expirada.' }
  }

  const { data: adminRow, error: adminErr } = await supabaseAdmin
    .from('admin_users')
    .select('user_id, email, role')
    .eq('user_id', userData.user.id)
    .maybeSingle()

  if (adminErr || !adminRow) {
    return { ok: false, status: 403, error: 'No tienes permisos de administrador.' }
  }

  return { ok: true, user: userData.user, admin: adminRow, supabaseAdmin }
}
