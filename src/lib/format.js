const clpFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})

export function formatCLP(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '$0'
  return clpFormatter.format(Math.round(num))
}

export function slugify(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function formatDateCL(isoString) {
  if (!isoString) return '—'
  try {
    return new Intl.DateTimeFormat('es-CL', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString))
  } catch {
    return isoString
  }
}

export function buildWhatsAppUrl(phone, message = '') {
  const digits = String(phone || '').replace(/\D/g, '')
  if (!digits) return '#'
  const encoded = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${digits}${encoded}`
}

export const PET_TYPES = [
  { id: 'all', label: 'Todas las mascotas' },
  { id: 'dog', label: 'Perros' },
  { id: 'cat', label: 'Gatos' },
  { id: 'both', label: 'Perros y Gatos' },
  { id: 'other', label: 'Otros' },
]

export const PET_TYPE_BADGE = {
  dog: { label: 'Perros', classes: 'bg-amber-100 text-amber-800' },
  cat: { label: 'Gatos', classes: 'bg-violet-100 text-violet-800' },
  both: { label: 'Perros y Gatos', classes: 'bg-emerald-100 text-emerald-800' },
  other: { label: 'Mascotas', classes: 'bg-sky-100 text-sky-800' },
}

export const ORDER_STATUS_META = {
  pending_payment: {
    label: 'Pendiente de pago',
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  paid: {
    label: 'Pagado',
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  preparing: {
    label: 'En preparación',
    classes: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  shipped: {
    label: 'Enviado',
    classes: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  delivered: {
    label: 'Entregado',
    classes: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  cancelled: {
    label: 'Cancelado',
    classes: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  refunded: {
    label: 'Reembolsado',
    classes: 'bg-slate-200 text-slate-700 border-slate-300',
  },
}

export const CHILE_REGIONS = [
  'Región Metropolitana de Santiago',
  'Región de Valparaíso',
  'Región del Biobío',
  'Región de Coquimbo',
  'Región de O\'Higgins',
  'Región del Maule',
  'Región de La Araucanía',
  'Región de Los Lagos',
  'Región de Antofagasta',
  'Región de Tarapacá',
  'Región de Atacama',
  'Región de Ñuble',
  'Región de Los Ríos',
  'Región de Arica y Parinacota',
  'Región de Aysén',
  'Región de Magallanes y de la Antártica Chilena',
]

export function getProductPriceRange(product) {
  const activeVariants = (product?.variants || []).filter((v) => v.is_active !== false)
  if (activeVariants.length === 0) {
    return {
      min: Number(product?.base_price || 0),
      max: Number(product?.base_price || 0),
      compareAt: product?.compare_at_price ? Number(product.compare_at_price) : null,
      totalStock: 0,
      hasVariants: false,
    }
  }
  const prices = activeVariants.map((v) => Number(v.price || 0))
  const totalStock = activeVariants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0)
  const firstWithCompare = activeVariants.find((v) => v.compare_at_price && v.compare_at_price > v.price)
  return {
    min: Math.min(...prices),
    max: Math.max(...prices),
    compareAt: firstWithCompare ? Number(firstWithCompare.compare_at_price) : null,
    totalStock,
    hasVariants: activeVariants.length > 1,
  }
}

export function calculateCartTotals(items, settings, shippingMethod = 'delivery') {
  const subtotal = (items || []).reduce(
    (sum, item) => sum + Math.round(Number(item.price || 0)) * Math.max(0, Number(item.quantity || 0)),
    0
  )
  const flatRate = Math.round(Number(settings?.shipping_flat_rate ?? 3990))
  const freeThreshold = Math.round(Number(settings?.free_shipping_threshold ?? 35000))

  if (subtotal === 0) {
    return { subtotal: 0, shippingCost: 0, total: 0, freeShippingRemaining: freeThreshold, isFreeShipping: false }
  }

  if (shippingMethod === 'pickup') {
    return { subtotal, shippingCost: 0, total: subtotal, freeShippingRemaining: 0, isFreeShipping: true }
  }

  const isFreeShipping = freeThreshold > 0 && subtotal >= freeThreshold
  const shippingCost = isFreeShipping ? 0 : flatRate
  const freeShippingRemaining = isFreeShipping ? 0 : Math.max(0, freeThreshold - subtotal)

  return {
    subtotal,
    shippingCost,
    total: subtotal + shippingCost,
    freeShippingRemaining,
    isFreeShipping,
  }
}
