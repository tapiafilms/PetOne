import { supabase, isSupabaseConfigured } from './supabaseClient'
import {
  DEFAULT_STORE_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_ORDERS,
} from '../data/demoSeed'
import { slugify, calculateCartTotals } from './format'

const KEYS = {
  settings: 'petone_store_v1_settings',
  categories: 'petone_store_v3_categories',
  products: 'petone_store_v3_products',
  orders: 'petone_store_v2_orders',
  mpDemo: 'petone_store_v1_mp_demo',
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback))
      return structuredClone(fallback)
    }
    return JSON.parse(raw)
  } catch {
    return structuredClone(fallback)
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err)
  }
}

function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

async function getAuthHeader() {
  if (!isSupabaseConfigured) return {}
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ----------------------------------------------------------------------------
// Store Settings
// ----------------------------------------------------------------------------
export async function fetchStoreSettings() {
  if (!isSupabaseConfigured) {
    return readLocal(KEYS.settings, DEFAULT_STORE_SETTINGS)
  }
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error || !data) return DEFAULT_STORE_SETTINGS
  return data
}

export async function saveStoreSettings(payload) {
  const sanitized = {
    id: 1,
    name: String(payload.name || 'PetOne Store').trim(),
    tagline: String(payload.tagline || '').trim(),
    currency: 'CLP',
    country: 'CL',
    whatsapp: String(payload.whatsapp || '').trim(),
    support_email: String(payload.support_email || '').trim(),
    shipping_flat_rate: Math.max(0, Math.round(Number(payload.shipping_flat_rate || 0))),
    free_shipping_threshold: Math.max(0, Math.round(Number(payload.free_shipping_threshold || 0))),
    pickup_enabled: Boolean(payload.pickup_enabled),
    pickup_address: String(payload.pickup_address || '').trim(),
    updated_at: new Date().toISOString(),
  }

  if (!isSupabaseConfigured) {
    writeLocal(KEYS.settings, sanitized)
    return sanitized
  }

  const { data, error } = await supabase
    .from('store_settings')
    .upsert(sanitized, { onConflict: 'id' })
    .select()
    .single()
  if (error) throw error
  return data
}

// ----------------------------------------------------------------------------
// Categories
// ----------------------------------------------------------------------------
export async function fetchCategories() {
  if (!isSupabaseConfigured) {
    return readLocal(KEYS.categories, DEMO_CATEGORIES).sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
  }
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })
  if (error || !data || data.length === 0) {
    return readLocal(KEYS.categories, DEMO_CATEGORIES).sort(
      (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
  }
  return data
}

export async function saveCategory(category) {
  const clean = {
    name: String(category.name || '').trim(),
    slug: slugify(category.slug || category.name),
    pet_type: category.pet_type || 'both',
    description: String(category.description || '').trim(),
    sort_order: Number(category.sort_order || 0),
  }

  if (!isSupabaseConfigured) {
    const list = readLocal(KEYS.categories, DEMO_CATEGORIES)
    if (category.id) {
      const updated = list.map((c) => (c.id === category.id ? { ...c, ...clean } : c))
      writeLocal(KEYS.categories, updated)
      return updated.find((c) => c.id === category.id)
    }
    const created = { id: makeId('cat'), ...clean, created_at: new Date().toISOString() }
    writeLocal(KEYS.categories, [...list, created])
    return created
  }

  if (category.id) {
    const { data, error } = await supabase
      .from('categories')
      .update(clean)
      .eq('id', category.id)
      .select()
      .single()
    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('categories')
    .insert(clean)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteCategory(categoryId) {
  if (!isSupabaseConfigured) {
    const list = readLocal(KEYS.categories, DEMO_CATEGORIES)
    writeLocal(
      KEYS.categories,
      list.filter((c) => c.id !== categoryId)
    )
    return
  }
  const { error } = await supabase.from('categories').delete().eq('id', categoryId)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Products & Variants
// ----------------------------------------------------------------------------
function normalizeProduct(row) {
  const variants = Array.isArray(row.product_variants || row.variants)
    ? [...(row.product_variants || row.variants)].sort(
        (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
      )
    : []
  return {
    ...row,
    images: Array.isArray(row.images) ? row.images : [],
    variants,
  }
}

export async function fetchProducts({ includeInactive = false } = {}) {
  if (!isSupabaseConfigured) {
    const all = readLocal(KEYS.products, DEMO_PRODUCTS).map(normalizeProduct)
    return includeInactive ? all : all.filter((p) => p.is_active)
  }

  let query = supabase
    .from('products')
    .select('*, product_variants(*)')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })

  if (!includeInactive) {
    query = query.eq('is_active', true)
  }

  const { data, error } = await query
  if (error || (!includeInactive && (!data || data.length === 0))) {
    const all = readLocal(KEYS.products, DEMO_PRODUCTS).map(normalizeProduct)
    return includeInactive ? all : all.filter((p) => p.is_active)
  }
  return (data || []).map(normalizeProduct)
}

export async function saveProductWithVariants(productPayload) {
  const cleanVariants = (productPayload.variants || []).map((v, idx) => ({
    id: v.id || undefined,
    sku: String(v.sku || '').trim(),
    title: String(v.title || 'Estándar').trim(),
    attributes: v.attributes && typeof v.attributes === 'object' ? v.attributes : {},
    price: Math.max(0, Math.round(Number(v.price || 0))),
    compare_at_price:
      v.compare_at_price !== '' && v.compare_at_price != null && Number(v.compare_at_price) > 0
        ? Math.round(Number(v.compare_at_price))
        : null,
    stock: Math.max(0, Math.round(Number(v.stock || 0))),
    is_active: v.is_active !== false,
    sort_order: idx + 1,
  }))

  if (cleanVariants.length === 0) {
    throw new Error('Debes incluir al menos una variante con precio y stock.')
  }

  const minPrice = Math.min(...cleanVariants.map((v) => v.price))
  const firstCompare = cleanVariants.find((v) => v.compare_at_price && v.compare_at_price > v.price)

  const cleanProduct = {
    category_id: productPayload.category_id || null,
    name: String(productPayload.name || '').trim(),
    slug: slugify(productPayload.slug || productPayload.name),
    description: String(productPayload.description || '').trim(),
    pet_type: productPayload.pet_type || 'both',
    brand: String(productPayload.brand || '').trim(),
    images: (productPayload.images || []).filter(Boolean),
    base_price: minPrice,
    compare_at_price: firstCompare ? firstCompare.compare_at_price : null,
    is_active: productPayload.is_active !== false,
    is_featured: Boolean(productPayload.is_featured),
    updated_at: new Date().toISOString(),
  }

  if (!isSupabaseConfigured) {
    const list = readLocal(KEYS.products, DEMO_PRODUCTS)
    const productId = productPayload.id || makeId('prod')
    const savedVariants = cleanVariants.map((v) => ({
      ...v,
      id: v.id || makeId('var'),
      product_id: productId,
    }))
    const savedProduct = {
      id: productId,
      ...cleanProduct,
      created_at: productPayload.created_at || new Date().toISOString(),
      variants: savedVariants,
    }
    const exists = list.some((p) => p.id === productId)
    const nextList = exists
      ? list.map((p) => (p.id === productId ? savedProduct : p))
      : [savedProduct, ...list]
    writeLocal(KEYS.products, nextList)
    return savedProduct
  }

  let productId = productPayload.id
  if (productId) {
    const { error } = await supabase.from('products').update(cleanProduct).eq('id', productId)
    if (error) throw error
  } else {
    const { data, error } = await supabase
      .from('products')
      .insert(cleanProduct)
      .select('id')
      .single()
    if (error) throw error
    productId = data.id
  }

  // Sync variants: delete removed ones, update existing, insert new
  const { data: existingVariants } = await supabase
    .from('product_variants')
    .select('id')
    .eq('product_id', productId)

  const keepIds = new Set(cleanVariants.filter((v) => v.id).map((v) => v.id))
  const toDelete = (existingVariants || [])
    .map((v) => v.id)
    .filter((id) => !keepIds.has(id))

  if (toDelete.length > 0) {
    const { error: delErr } = await supabase
      .from('product_variants')
      .delete()
      .in('id', toDelete)
    if (delErr) throw delErr
  }

  for (const variant of cleanVariants) {
    const row = {
      product_id: productId,
      sku: variant.sku,
      title: variant.title,
      attributes: variant.attributes,
      price: variant.price,
      compare_at_price: variant.compare_at_price,
      stock: variant.stock,
      is_active: variant.is_active,
      sort_order: variant.sort_order,
      updated_at: new Date().toISOString(),
    }
    if (variant.id) {
      const { error } = await supabase.from('product_variants').update(row).eq('id', variant.id)
      if (error) throw error
    } else {
      const { error } = await supabase.from('product_variants').insert(row)
      if (error) throw error
    }
  }

  const { data: full, error: fetchErr } = await supabase
    .from('products')
    .select('*, product_variants(*)')
    .eq('id', productId)
    .single()
  if (fetchErr) throw fetchErr
  return normalizeProduct(full)
}

export async function toggleProductActive(productId, isActive) {
  if (!isSupabaseConfigured) {
    const list = readLocal(KEYS.products, DEMO_PRODUCTS)
    const next = list.map((p) => (p.id === productId ? { ...p, is_active: isActive } : p))
    writeLocal(KEYS.products, next)
    return
  }
  const { error } = await supabase
    .from('products')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', productId)
  if (error) throw error
}

export async function deleteProduct(productId) {
  if (!isSupabaseConfigured) {
    const list = readLocal(KEYS.products, DEMO_PRODUCTS)
    writeLocal(
      KEYS.products,
      list.filter((p) => p.id !== productId)
    )
    return
  }
  const { error } = await supabase.from('products').delete().eq('id', productId)
  if (error) throw error
}

export async function uploadProductImage(file) {
  if (!file) throw new Error('Selecciona una imagen.')

  if (!isSupabaseConfigured) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
      reader.readAsDataURL(file)
    })
  }

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
  const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error: uploadErr } = await supabase.storage
    .from('product-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })
  if (uploadErr) throw uploadErr

  const { data } = supabase.storage.from('product-images').getPublicUrl(path)
  return data.publicUrl
}

// ----------------------------------------------------------------------------
// Orders
// ----------------------------------------------------------------------------
export async function fetchOrders() {
  if (!isSupabaseConfigured) {
    return readLocal(KEYS.orders, DEMO_ORDERS).sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    )
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || []).map((o) => ({
    ...o,
    items: o.order_items || [],
  }))
}

export async function updateOrderStatus(orderId, status) {
  if (!isSupabaseConfigured) {
    const orders = readLocal(KEYS.orders, DEMO_ORDERS)
    const next = orders.map((o) =>
      o.id === orderId ? { ...o, status, updated_at: new Date().toISOString() } : o
    )
    writeLocal(KEYS.orders, next)
    return next.find((o) => o.id === orderId)
  }

  const { data, error } = await supabase
    .from('orders')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .select('*, order_items(*)')
    .single()
  if (error) throw error
  return { ...data, items: data.order_items || [] }
}

export async function lookupCustomerOrder(orderId, trackingToken) {
  const localOrders = readLocal(KEYS.orders, DEMO_ORDERS)
  const localMatch = localOrders.find(
    (o) => o.id === orderId && (!trackingToken || o.tracking_token === trackingToken)
  )
  if (!isSupabaseConfigured || localMatch) {
    return localMatch || null
  }

  const qs = new URLSearchParams({ id: orderId, token: trackingToken || '' })
  const res = await fetch(`/api/orders/lookup?${qs.toString()}`)
  if (!res.ok) return null
  const json = await res.json()
  return json.order || null
}

// ----------------------------------------------------------------------------
// Mercado Pago Chile OAuth & Checkout Pro
// ----------------------------------------------------------------------------
export async function fetchMpStatus() {
  if (!isSupabaseConfigured) {
    return readLocal(KEYS.mpDemo, {
      connected: true,
      demo: true,
      mp_user_id: 'MLC-209384712',
      mp_nickname: 'PETONE_CHILE_DEMO',
      mp_email: 'ventas@petone.cl',
      mp_site_id: 'MLC',
      connected_at: new Date().toISOString(),
    })
  }

  const headers = await getAuthHeader()
  const res = await fetch('/api/mp/status', { headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || 'No se pudo consultar el estado de Mercado Pago.')
  }
  return res.json()
}

export async function startMpOAuth() {
  if (!isSupabaseConfigured) {
    const demoState = {
      connected: true,
      demo: true,
      mp_user_id: 'MLC-209384712',
      mp_nickname: 'PETONE_CHILE_DEMO',
      mp_email: 'ventas@petone.cl',
      mp_site_id: 'MLC',
      connected_at: new Date().toISOString(),
    }
    writeLocal(KEYS.mpDemo, demoState)
    return { demo: true, status: demoState }
  }

  const headers = await getAuthHeader()
  const res = await fetch('/api/mp/oauth-start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.url) {
    throw new Error(body.error || 'No se pudo iniciar la vinculación con Mercado Pago Chile.')
  }
  return body
}

export async function disconnectMpAccount() {
  if (!isSupabaseConfigured) {
    const disconnected = { connected: false, demo: true }
    writeLocal(KEYS.mpDemo, disconnected)
    return disconnected
  }

  const headers = await getAuthHeader()
  const res = await fetch('/api/mp/disconnect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body.error || 'No se pudo desconectar la cuenta de Mercado Pago.')
  }
  return body
}

export async function createCheckoutPreference({ items, customer, shippingMethod, shippingAddress, notes, settings }) {
  const isDemoCart = items.some((i) => String(i.productId || '').startsWith('prod-'))
  if (!isSupabaseConfigured || isDemoCart) {
    // Modo Demo: crea pedido localmente y devuelve flujo simulado de Mercado Pago Chile
    const products = readLocal(KEYS.products, DEMO_PRODUCTS)
    const resolvedItems = items.map((cartItem) => {
      const product = products.find((p) => p.id === cartItem.productId)
      const variant = product?.variants?.find((v) => v.id === cartItem.variantId)
      if (!product || !variant) {
        throw new Error(`El producto "${cartItem.name}" ya no está disponible.`)
      }
      if (variant.stock < cartItem.quantity) {
        throw new Error(`Stock insuficiente para ${product.name} (${variant.title}).`)
      }
      return {
        id: makeId('oi'),
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        variant_title: variant.title,
        sku: variant.sku || '',
        unit_price: Math.round(Number(variant.price)),
        quantity: cartItem.quantity,
        image_url: product.images?.[0] || '',
      }
    })

    const totals = calculateCartTotals(
      resolvedItems.map((i) => ({ price: i.unit_price, quantity: i.quantity })),
      settings,
      shippingMethod
    )

    const existingOrders = readLocal(KEYS.orders, DEMO_ORDERS)
    const nextNum = 1001 + existingOrders.length
    const order = {
      id: makeId('ord'),
      order_number: `PO-${nextNum}`,
      status: 'pending_payment',
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
      shipping_method: shippingMethod,
      shipping_address: shippingMethod === 'delivery' ? shippingAddress : {},
      subtotal: totals.subtotal,
      shipping_cost: totals.shippingCost,
      total: totals.total,
      currency: 'CLP',
      mp_status: 'pending',
      tracking_token: makeId('trk'),
      notes: notes || '',
      created_at: new Date().toISOString(),
      items: resolvedItems,
    }

    writeLocal(KEYS.orders, [order, ...existingOrders])
    return {
      demo: true,
      order,
      order_id: order.id,
      order_number: order.order_number,
      tracking_token: order.tracking_token,
    }
  }

  const res = await fetch('/api/checkout/create-preference', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items.map((i) => ({
        product_id: i.productId,
        variant_id: i.variantId,
        quantity: i.quantity,
      })),
      customer,
      shipping_method: shippingMethod,
      shipping_address: shippingMethod === 'delivery' ? shippingAddress : {},
      notes: notes || '',
    }),
  })

  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(body.error || 'No se pudo generar el pago en Mercado Pago.')
  }
  return body
}

export function completeDemoPayment(orderId, outcome = 'approved') {
  const orders = readLocal(KEYS.orders, DEMO_ORDERS)
  const target = orders.find((o) => o.id === orderId)
  if (!target) return null

  const nextStatus =
    outcome === 'approved' ? 'paid' : outcome === 'pending' ? 'pending_payment' : 'cancelled'

  // Descontar stock en modo demo si fue aprobado
  if (outcome === 'approved' && !target.stock_deducted) {
    const products = readLocal(KEYS.products, DEMO_PRODUCTS)
    const updatedProducts = products.map((p) => ({
      ...p,
      variants: (p.variants || []).map((v) => {
        const bought = target.items.find((i) => i.variant_id === v.id)
        if (!bought) return v
        return { ...v, stock: Math.max(0, Number(v.stock || 0) - bought.quantity) }
      }),
    }))
    writeLocal(KEYS.products, updatedProducts)
  }

  const updatedOrder = {
    ...target,
    status: nextStatus,
    mp_status: outcome,
    mp_payment_id: outcome === 'approved' ? `MP-CL-${Date.now().toString().slice(-8)}` : null,
    stock_deducted: outcome === 'approved' ? true : target.stock_deducted,
    updated_at: new Date().toISOString(),
  }

  writeLocal(
    KEYS.orders,
    orders.map((o) => (o.id === orderId ? updatedOrder : o))
  )
  return updatedOrder
}

// ----------------------------------------------------------------------------
// Admin Auth Helpers
// ----------------------------------------------------------------------------
export async function checkIsCurrentUserAdmin(userId) {
  if (!isSupabaseConfigured) return true
  if (!userId) return false
  const { data, error } = await supabase
    .from('admin_users')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) return false
  return Boolean(data)
}
