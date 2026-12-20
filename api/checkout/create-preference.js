import { getSupabaseAdmin, getAppUrl } from '../_lib/supabaseAdmin.js'
import { MP_API_BASE, getValidMpConnection } from '../_lib/mercadoPago.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const { items, customer, shipping_method = 'delivery', shipping_address = {}, notes = '' } = body

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Tu carrito está vacío.' })
    }
    if (!customer?.name || !customer?.email || !customer?.phone) {
      return res.status(400).json({ error: 'Faltan datos de contacto del comprador.' })
    }

    const supabaseAdmin = getSupabaseAdmin()

    // 1. Verificar cuenta de Mercado Pago Chile vinculada
    const mpConn = await getValidMpConnection(supabaseAdmin)
    if (!mpConn?.access_token) {
      return res.status(503).json({
        error:
          'La tienda aún no tiene vinculada su cuenta de Mercado Pago Chile. Conéctala desde /admin/pagos.',
      })
    }

    // 2. Obtener configuración de envío desde DB
    const { data: settingsRow } = await supabaseAdmin
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()

    const flatRate = Math.max(0, Math.round(Number(settingsRow?.shipping_flat_rate ?? 3990)))
    const freeThreshold = Math.max(0, Math.round(Number(settingsRow?.free_shipping_threshold ?? 35000)))

    // 3. Validar variantes, precios y stock directamente desde Supabase
    const variantIds = [...new Set(items.map((i) => i.variant_id).filter(Boolean))]
    if (variantIds.length === 0) {
      return res.status(400).json({ error: 'Los ítems seleccionados no son válidos.' })
    }

    const { data: dbVariants, error: varErr } = await supabaseAdmin
      .from('product_variants')
      .select('id, product_id, sku, title, price, stock, is_active, products(id, name, is_active, images)')
      .in('id', variantIds)

    if (varErr) throw varErr

    const variantMap = new Map((dbVariants || []).map((v) => [v.id, v]))
    const verifiedItems = []
    let subtotal = 0

    for (const reqItem of items) {
      const qty = Math.max(1, Math.round(Number(reqItem.quantity || 0)))
      const variant = variantMap.get(reqItem.variant_id)
      const product = variant?.products

      if (!variant || !product || !variant.is_active || !product.is_active) {
        return res.status(400).json({
          error: 'Uno de los productos de tu carrito ya no está disponible.',
        })
      }
      if (Number(variant.stock || 0) < qty) {
        return res.status(409).json({
          error: `Stock insuficiente para ${product.name} (${variant.title}). Disponible: ${variant.stock}.`,
        })
      }

      const unitPrice = Math.round(Number(variant.price))
      subtotal += unitPrice * qty

      verifiedItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        variant_title: variant.title,
        sku: variant.sku || '',
        unit_price: unitPrice,
        quantity: qty,
        image_url: Array.isArray(product.images) ? product.images[0] || '' : '',
      })
    }

    const isFreeShipping =
      shipping_method === 'pickup' || (freeThreshold > 0 && subtotal >= freeThreshold)
    const shippingCost = isFreeShipping ? 0 : flatRate
    const total = subtotal + shippingCost

    // 4. Crear pedido en estado pending_payment
    const { data: order, error: orderErr } = await supabaseAdmin
      .from('orders')
      .insert({
        status: 'pending_payment',
        customer_name: String(customer.name).trim(),
        customer_email: String(customer.email).trim(),
        customer_phone: String(customer.phone).trim(),
        shipping_method: shipping_method === 'pickup' ? 'pickup' : 'delivery',
        shipping_address: shipping_method === 'pickup' ? {} : shipping_address,
        subtotal,
        shipping_cost: shippingCost,
        total,
        currency: 'CLP',
        notes: String(notes || '').trim(),
      })
      .select('*')
      .single()

    if (orderErr) throw orderErr

    const { error: itemsErr } = await supabaseAdmin.from('order_items').insert(
      verifiedItems.map((i) => ({
        ...i,
        order_id: order.id,
      }))
    )

    if (itemsErr) throw itemsErr

    // 5. Crear Preferencia Checkout Pro en Mercado Pago Chile (CLP)
    const appUrl = getAppUrl(req)
    const querySuffix = `order=${encodeURIComponent(order.id)}&token=${encodeURIComponent(order.tracking_token)}`

    const mpItems = verifiedItems.map((item) => ({
      id: item.sku || item.variant_id,
      title: `${item.product_name} (${item.variant_title})`.slice(0, 250),
      quantity: item.quantity,
      unit_price: item.unit_price,
      currency_id: 'CLP',
      picture_url: item.image_url || undefined,
    }))

    if (shippingCost > 0) {
      mpItems.push({
        id: 'SHIPPING',
        title: 'Despacho a domicilio',
        quantity: 1,
        unit_price: shippingCost,
        currency_id: 'CLP',
      })
    }

    const preferencePayload = {
      items: mpItems,
      payer: {
        name: order.customer_name,
        email: order.customer_email,
      },
      external_reference: order.id,
      statement_descriptor: (settingsRow?.name || 'PETONE STORE').slice(0, 16),
      back_urls: {
        success: `${appUrl}/checkout/success?${querySuffix}`,
        pending: `${appUrl}/checkout/pending?${querySuffix}`,
        failure: `${appUrl}/checkout/failure?${querySuffix}`,
      },
      auto_return: 'approved',
      notification_url: `${appUrl}/api/mp/webhook`,
      metadata: {
        order_id: order.id,
        order_number: order.order_number,
      },
    }

    const mpRes = await fetch(`${MP_API_BASE}/checkout/preferences`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${mpConn.access_token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(preferencePayload),
    })

    const mpData = await mpRes.json().catch(() => ({}))
    if (!mpRes.ok || !mpData.init_point) {
      console.error('Error creando preferencia MP:', mpData)
      return res.status(502).json({
        error: mpData.message || 'Mercado Pago Chile rechazó la creación de la preferencia de pago.',
      })
    }

    await supabaseAdmin
      .from('orders')
      .update({ mp_preference_id: mpData.id, updated_at: new Date().toISOString() })
      .eq('id', order.id)

    return res.status(200).json({
      init_point: mpData.init_point,
      sandbox_init_point: mpData.sandbox_init_point,
      order_id: order.id,
      order_number: order.order_number,
      tracking_token: order.tracking_token,
    })
  } catch (err) {
    console.error('Error en /api/checkout/create-preference:', err)
    return res.status(500).json({
      error: err.message || 'No se pudo iniciar el checkout con Mercado Pago.',
    })
  }
}
