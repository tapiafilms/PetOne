import React, { Suspense, lazy } from 'react'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { RouterProvider, useRouter, matchPath } from './lib/router'
import { StoreProvider, useStore } from './context/StoreContext'
import CartDrawer from './components/store/CartDrawer'

// Storefront pages
const HomePage = lazy(() => import('./pages/store/HomePage'))
const ProductDetailPage = lazy(() => import('./pages/store/ProductDetailPage'))
const CheckoutPage = lazy(() => import('./pages/store/CheckoutPage'))
const CheckoutResultPage = lazy(() => import('./pages/store/CheckoutResultPage'))

// Admin pages (Mini-Shopify)
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'))
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'))
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))

function PageSpinner() {
  return (
    <div className="min-h-screen bg-[#faf9f6] flex flex-col items-center justify-center gap-3 text-slate-500">
      <Loader2 size={32} className="animate-spin text-emerald-600" />
      <span className="text-xs font-medium">Cargando PetOne Store...</span>
    </div>
  )
}

function AdminGuard({ children }) {
  const { isAdmin, authLoading } = useStore()
  if (authLoading) return <PageSpinner />
  if (!isAdmin) return <AdminLoginPage />
  return children
}

function ToastBanner() {
  const { toast } = useStore()
  if (!toast) return null
  const isError = toast.tone === 'error'
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-lg border text-sm font-semibold flex items-center gap-2 animate-scale-up ${
        isError
          ? 'bg-rose-600 text-white border-rose-500'
          : 'bg-slate-900 text-white border-slate-800'
      }`}
    >
      {isError ? (
        <AlertCircle size={17} className="text-rose-200 shrink-0" />
      ) : (
        <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  )
}

function AppRoutes() {
  const { pathname } = useRouter()

  let page = null

  const productMatch = matchPath('/producto/:slug', pathname)
  const orderMatch = matchPath('/pedido/:id', pathname)

  if (matchPath('/', pathname)) {
    page = <HomePage />
  } else if (productMatch) {
    page = <ProductDetailPage slug={productMatch.slug} />
  } else if (matchPath('/checkout', pathname)) {
    page = <CheckoutPage />
  } else if (matchPath('/checkout/success', pathname)) {
    page = <CheckoutResultPage outcome="success" />
  } else if (matchPath('/checkout/pending', pathname)) {
    page = <CheckoutResultPage outcome="pending" />
  } else if (matchPath('/checkout/failure', pathname)) {
    page = <CheckoutResultPage outcome="failure" />
  } else if (orderMatch) {
    page = <CheckoutResultPage outcome="lookup" orderIdParam={orderMatch.id} />
  } else if (matchPath('/admin/login', pathname)) {
    page = <AdminLoginPage />
  } else if (matchPath('/admin', pathname)) {
    page = (
      <AdminGuard>
        <AdminDashboardPage />
      </AdminGuard>
    )
  } else if (matchPath('/admin/productos', pathname)) {
    page = (
      <AdminGuard>
        <AdminProductsPage />
      </AdminGuard>
    )
  } else if (matchPath('/admin/categorias', pathname)) {
    page = (
      <AdminGuard>
        <AdminCategoriesPage />
      </AdminGuard>
    )
  } else if (matchPath('/admin/pedidos', pathname)) {
    page = (
      <AdminGuard>
        <AdminOrdersPage />
      </AdminGuard>
    )
  } else if (matchPath('/admin/pagos', pathname)) {
    page = (
      <AdminGuard>
        <AdminPaymentsPage />
      </AdminGuard>
    )
  } else if (matchPath('/admin/configuracion', pathname)) {
    page = (
      <AdminGuard>
        <AdminSettingsPage />
      </AdminGuard>
    )
  } else {
    page = <HomePage />
  }

  return (
    <>
      <Suspense fallback={<PageSpinner />}>{page}</Suspense>
      <CartDrawer />
      <ToastBanner />
    </>
  )
}

export default function App() {
  return (
    <RouterProvider>
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </RouterProvider>
  )
}
