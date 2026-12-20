import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js'
import {
  getValidMpConnection,
  fetchMpPayment,
  verifyWebhookSignature,
} from '../_lib/mercadoPago.js'

export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const topic = req.query?.type || req.query?.topic || body.type || body.topic || ''
    const dataId =
      req.query?.['data.id'] ||
      req.query?.id ||
      body?.data?.id ||
      (topic === 'payment' ? body?.resource : null)

    // Responder 200 si es un evento distinto de payment o ping de verificación
    if (topic && topic !== 'payment') {
      return res.status(200).json({ received: true, ignored: topic })
    }
    if (!dataId) {
      return res.status(200).json({ received: true, ignored: 'no_data_id' })
    }

    // Validar firma criptográfica x-signature si MP_WEBHOOK_SECRET está configurado
    const secret = process.env.MP_WEBHOOK_SECRET
    if (secret) {
      const valid = verifyWebhookSignature({
        xSignature: req.headers['x-signature'],
        xRequestId: req.headers['x-request-id'],
        dataId,
        secret,
      })
      if (!valid) {
        console.warn('Webhook Mercado Pago con firma x-signature inválida:', dataId)
        return res.status(401).json({ error: 'Firma x-signature inválida' })
      }
    }

    const supabaseAdmin = getSupabaseAdmin()
    const mpConn = await getValidMpConnection(supabaseAdmin)
    if (!mpConn?.access_token) {
      console.error('Webhook recibido sin cuenta Mercado Pago vinculada')
      return res.status(200).json({ received: true, warning: 'mp_not_connected' })
    }

    // Consultar estado real del pago directamente a Mercado Pago API
    const payment = await fetchMpPayment(String(dataId), mpConn.access_token)
    const orderId = payment.external_reference || payment.metadata?.order_id

    if (!orderId) {
      return res.status(200).json({ received: true, warning: 'missing_external_reference' })
    }

    // Actualizar pedido y descontar stock atómicamente vía RPC idempotente
    const { data: rpcResult, error: rpcErr } = await supabaseAdmin.rpc('confirm_order_payment', {
      p_order_id: orderId,
      p_mp_payment_id: String(payment.id),
      p_mp_status: String(payment.status || ''),
      p_mp_status_detail: payment.status_detail ? String(payment.status_detail) : null,
    })

    if (rpcErr) {
      console.error('Error en RPC confirm_order_payment:', rpcErr)
      return res.status(500).json({ error: 'Error actualizando pedido' })
    }

    return res.status(200).json({ received: true, result: rpcResult })
  } catch (err) {
    console.error('Error en /api/mp/webhook:', err)
    return res.status(500).json({ error: err.message || 'Error procesando webhook' })
  }
}
