import { describe, it, expect } from 'vitest'
import {
  formatCLP,
  slugify,
  getProductPriceRange,
  calculateCartTotals,
} from '../lib/format'
import { verifyWebhookSignature } from '../../api/_lib/mercadoPago'
import crypto from 'node:crypto'

describe('PetOne Store — Formato CLP y utilidades', () => {
  it('formatea precios en pesos chilenos sin decimales', () => {
    expect(formatCLP(16990)).toContain('16.990')
    expect(formatCLP(0)).toContain('0')
  })

  it('genera slugs limpios sin tildes ni caracteres especiales', () => {
    expect(slugify('Arnés Ergonómico Tamaño M!')).toBe('arnes-ergonomico-tamano-m')
  })
})

describe('PetOne Store — Variantes, stock y cálculo de carrito', () => {
  const sampleProduct = {
    base_price: 10000,
    variants: [
      { id: 'v1', price: 16990, compare_at_price: 19990, stock: 5, is_active: true },
      { id: 'v2', price: 34990, compare_at_price: null, stock: 2, is_active: true },
      { id: 'v3', price: 5000, compare_at_price: null, stock: 99, is_active: false },
    ],
  }

  it('calcula rango de precios y stock total solo de variantes activas', () => {
    const info = getProductPriceRange(sampleProduct)
    expect(info.min).toBe(16990)
    expect(info.max).toBe(34990)
    expect(info.totalStock).toBe(7)
    expect(info.hasVariants).toBe(true)
  })

  it('calcula despacho pagado bajo el umbral de envío gratis', () => {
    const settings = { shipping_flat_rate: 3990, free_shipping_threshold: 35000 }
    const res = calculateCartTotals([{ price: 16990, quantity: 1 }], settings, 'delivery')
    expect(res.subtotal).toBe(16990)
    expect(res.shippingCost).toBe(3990)
    expect(res.total).toBe(20980)
    expect(res.isFreeShipping).toBe(false)
    expect(res.freeShippingRemaining).toBe(18010)
  })

  it('aplica envío gratis al superar umbral o al elegir retiro en tienda', () => {
    const settings = { shipping_flat_rate: 3990, free_shipping_threshold: 35000 }
    const freeByAmount = calculateCartTotals([{ price: 18000, quantity: 2 }], settings, 'delivery')
    expect(freeByAmount.shippingCost).toBe(0)
    expect(freeByAmount.isFreeShipping).toBe(true)
    expect(freeByAmount.total).toBe(36000)

    const pickup = calculateCartTotals([{ price: 9990, quantity: 1 }], settings, 'pickup')
    expect(pickup.shippingCost).toBe(0)
    expect(pickup.total).toBe(9990)
  })
})

describe('Mercado Pago Chile — Verificación de firma Webhook x-signature', () => {
  it('valida correctamente una firma HMAC-SHA256 legítima y rechaza manipulaciones', () => {
    const secret = 'test-webhook-secret'
    const dataId = '123456789'
    const xRequestId = 'req-abc-001'
    const ts = '1704908010'
    const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`
    const validHash = crypto.createHmac('sha256', secret).update(manifest).digest('hex')

    expect(
      verifyWebhookSignature({
        xSignature: `ts=${ts},v1=${validHash}`,
        xRequestId,
        dataId,
        secret,
      })
    ).toBe(true)

    expect(
      verifyWebhookSignature({
        xSignature: `ts=${ts},v1=deadbeef`,
        xRequestId,
        dataId,
        secret,
      })
    ).toBe(false)
  })
})
