import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient'
import {
  fetchStoreSettings,
  fetchCategories,
  fetchProducts,
  checkIsCurrentUserAdmin,
} from '../lib/storeRepository'
import { DEFAULT_STORE_SETTINGS, DEMO_CATEGORIES } from '../data/demoSeed'
import { calculateCartTotals } from '../lib/format'

const CART_STORAGE_KEY = 'petone_cart_v1'
const DEMO_ADMIN_KEY = 'petone_demo_admin_session'

const StoreContext = createContext(null)

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_STORE_SETTINGS)
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)
  const [catalogError, setCatalogError] = useState('')

  const [cart, setCart] = useState(loadCartFromStorage)
  const [cartOpen, setCartOpen] = useState(false)
  const [toast, setToast] = useState(null)

  // Admin auth state
  const [authLoading, setAuthLoading] = useState(true)
  const [adminUser, setAdminUser] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ id: Date.now(), message, tone })
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const t = setTimeout(() => setToast(null), 3400)
    return () => clearTimeout(t)
  }, [toast])

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
    } catch {
      // ignore quota errors
    }
  }, [cart])

  const refreshCatalog = useCallback(async ({ includeInactive = false } = {}) => {
    setLoadingCatalog(true)
    setCatalogError('')
    try {
      const [s, c, p] = await Promise.all([
        fetchStoreSettings(),
        fetchCategories(),
        fetchProducts({ includeInactive }),
      ])
      const usingDemoProducts =
        p.length > 0 && p.every((prod) => String(prod.id || '').startsWith('prod-'))
      const hasMatchingCat = c.some((cat) => p.some((prod) => prod.category_id === cat.id))
      const resolvedCategories = usingDemoProducts && !hasMatchingCat ? DEMO_CATEGORIES : c

      setSettings(s)
      setCategories(resolvedCategories)
      setProducts(p)

      // Sincronizar precios y stock vigentes en el carrito almacenado localmente
      if (p.length > 0) {
        const variantLookup = new Map()
        for (const prod of p) {
          for (const v of prod.variants || []) {
            variantLookup.set(v.id, { product: prod, variant: v })
          }
        }
        setCart((prev) =>
          prev
            .map((item) => {
              const match = variantLookup.get(item.variantId)
              if (!match) return item
              const { product, variant } = match
              const maxStock = Math.max(0, Number(variant.stock || 0))
              if (product.is_active === false || variant.is_active === false || maxStock <= 0) {
                return null
              }
              return {
                ...item,
                slug: product.slug,
                name: product.name,
                variantTitle: variant.title,
                sku: variant.sku || '',
                price: Math.round(Number(variant.price || 0)),
                maxStock,
                image: product.images?.[0] || item.image || '',
                quantity: Math.min(maxStock, Math.max(1, Number(item.quantity || 1))),
              }
            })
            .filter(Boolean)
        )
      }
    } catch (err) {
      console.error('Error cargando catálogo:', err)
      setCatalogError(err.message || 'No se pudo cargar el catálogo.')
    } finally {
      setLoadingCatalog(false)
    }
  }, [])

  // Initial load
  useEffect(() => {
    refreshCatalog({ includeInactive: false })
  }, [refreshCatalog])

  // Auth listener
  useEffect(() => {
    if (!isSupabaseConfigured) {
      const logged = sessionStorage.getItem(DEMO_ADMIN_KEY) === '1'
      setAdminUser(logged ? { email: 'admin@petone.cl', demo: true } : null)
      setIsAdmin(logged)
      setAuthLoading(false)
      return undefined
    }

    let active = true
    async function syncSession(session) {
      if (!active) return
      const user = session?.user || null
      setAdminUser(user)
      if (user) {
        const ok = await checkIsCurrentUserAdmin(user.id)
        if (active) setIsAdmin(ok)
      } else {
        setIsAdmin(false)
      }
      if (active) setAuthLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => syncSession(data.session))
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session)
    })

    return () => {
      active = false
      subscription?.unsubscribe()
    }
  }, [])

  const loginAdmin = useCallback(async ({ email, password }) => {
    if (!isSupabaseConfigured) {
      sessionStorage.setItem(DEMO_ADMIN_KEY, '1')
      setAdminUser({ email: email || 'admin@petone.cl', demo: true })
      setIsAdmin(true)
      return true
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    const ok = await checkIsCurrentUserAdmin(data.user.id)
    if (!ok) {
      await supabase.auth.signOut()
      throw new Error(
        'Tu cuenta existe en Supabase, pero no está registrada en la tabla admin_users.'
      )
    }
    setAdminUser(data.user)
    setIsAdmin(true)
    return true
  }, [])

  const logoutAdmin = useCallback(async () => {
    if (!isSupabaseConfigured) {
      sessionStorage.removeItem(DEMO_ADMIN_KEY)
      setAdminUser(null)
      setIsAdmin(false)
      return
    }
    await supabase.auth.signOut()
    setAdminUser(null)
    setIsAdmin(false)
  }, [])

  // Cart operations with live stock clamping
  const addToCart = useCallback(
    (product, variant, quantity = 1) => {
      if (!product || !variant) return
      const maxStock = Math.max(0, Number(variant.stock || 0))
      if (maxStock <= 0) {
        showToast('Esta variante está sin stock por ahora.', 'error')
        return
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === variant.id)
        const nextQty = Math.min(maxStock, (existing?.quantity || 0) + Math.max(1, quantity))
        const item = {
          productId: product.id,
          variantId: variant.id,
          slug: product.slug,
          name: product.name,
          variantTitle: variant.title,
          sku: variant.sku || '',
          price: Math.round(Number(variant.price || 0)),
          maxStock,
          image: product.images?.[0] || '',
          quantity: nextQty,
        }
        if (existing) {
          return prev.map((i) => (i.variantId === variant.id ? item : i))
        }
        return [...prev, item]
      })

      showToast(`Agregado: ${product.name}`)
      setCartOpen(true)
    },
    [showToast]
  )

  const updateCartQty = useCallback((variantId, nextQuantity) => {
    setCart((prev) => {
      if (nextQuantity <= 0) {
        return prev.filter((i) => i.variantId !== variantId)
      }
      return prev.map((i) => {
        if (i.variantId !== variantId) return i
        const clamped = Math.min(i.maxStock || 99, Math.max(1, nextQuantity))
        return { ...i, quantity: clamped }
      })
    })
  }, [])

  const removeFromCart = useCallback((variantId) => {
    setCart((prev) => prev.filter((i) => i.variantId !== variantId))
  }, [])

  const clearCart = useCallback(() => {
    setCart([])
  }, [])

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  )

  const cartTotals = useMemo(
    () => calculateCartTotals(cart, settings, 'delivery'),
    [cart, settings]
  )

  const value = useMemo(
    () => ({
      settings,
      setSettings,
      categories,
      products,
      loadingCatalog,
      catalogError,
      refreshCatalog,
      cart,
      cartCount,
      cartTotals,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toast,
      showToast,
      adminUser,
      isAdmin,
      authLoading,
      loginAdmin,
      logoutAdmin,
      isDemoMode: !isSupabaseConfigured,
    }),
    [
      settings,
      categories,
      products,
      loadingCatalog,
      catalogError,
      refreshCatalog,
      cart,
      cartCount,
      cartTotals,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      toast,
      showToast,
      adminUser,
      isAdmin,
      authLoading,
      loginAdmin,
      logoutAdmin,
    ]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider')
  return ctx
}
