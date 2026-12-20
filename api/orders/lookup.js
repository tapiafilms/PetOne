import { getSupabaseAdmin } from '../_lib/supabaseAdmin.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const orderId = req.query?.id
    const token = req.query?.token

    if (!orderId || !token) {
      return res.status(400).json({ error: 'Faltan parámetros de consulta.' })
    }

    const supabaseAdmin = getSupabaseAdmin()
    const { data: order, error } = await supabaseAdmin
      .from('orders')
      .select(
        'id, order_number, status, customer_name, shipping_method, subtotal, shipping_cost, total, currency, mp_payment_id, mp_status, created_at, order_items(id, product_name, variant_title, unit_price, quantity, image_url)'
      )
      .eq('id', String(orderId))
      .eq('tracking_token', String(token))
      .maybeSingle()

    if (error) throw error
    if (!order) {
      return res.status(404).json({ error: 'Pedido no encontrado.' })
    }

    return res.status(200).json({
      order: {
        ...order,
        items: order.order_items || [],
      },
    })
  } catch (err) {
    console.error('Error en /api/orders/lookup:', err)
    return res.status(500).json({ error: 'Error consultando pedido.' })
  }
}
