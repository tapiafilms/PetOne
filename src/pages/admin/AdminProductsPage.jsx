import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { Plus, Search, Pencil, Trash2, Eye, EyeOff, PawPrint } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import ProductEditorModal from '../../components/admin/ProductEditorModal'
import { useStore } from '../../context/StoreContext'
import {
  fetchProducts,
  saveProductWithVariants,
  toggleProductActive,
  deleteProduct,
} from '../../lib/storeRepository'
import { formatCLP, getProductPriceRange } from '../../lib/format'

export default function AdminProductsPage() {
  const { categories, refreshCatalog, showToast } = useStore()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editingProduct, setEditingProduct] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchProducts({ includeInactive: true })
      setProducts(list)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) =>
      [p.name, p.brand, ...(p.variants || []).map((v) => `${v.title} ${v.sku}`)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    )
  }, [products, search])

  const handleSave = async (payload) => {
    await saveProductWithVariants(payload)
    await Promise.all([load(), refreshCatalog({ includeInactive: false })])
    showToast(payload.id ? 'Producto actualizado' : 'Producto creado')
  }

  const handleToggle = async (product) => {
    await toggleProductActive(product.id, !product.is_active)
    await Promise.all([load(), refreshCatalog({ includeInactive: false })])
    showToast(product.is_active ? 'Producto ocultado' : 'Producto publicado')
  }

  const handleDelete = async (product) => {
    if (!window.confirm(`¿Eliminar "${product.name}" y todas sus variantes?`)) return
    await deleteProduct(product.id)
    await Promise.all([load(), refreshCatalog({ includeInactive: false })])
    showToast('Producto eliminado')
  }

  return (
    <AdminLayout
      title="Productos"
      subtitle="Administra tu catálogo, variantes (talle, peso, sabor) y stock en tiempo real."
      actions={
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null)
            setModalOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
        >
          <Plus size={17} />
          Nuevo producto
        </button>
      }
    >
      {/* Search bar */}
      <div className="mb-5 relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, marca o SKU..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
        />
      </div>

      {/* Products Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Cargando productos...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <PawPrint size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="font-bold text-slate-800">No hay productos para mostrar</p>
            <p className="text-xs text-slate-500 mt-1">
              Crea tu primer producto con variantes y stock para empezar a vender.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="py-3 px-4">Producto</th>
                  <th className="py-3 px-4">Variantes</th>
                  <th className="py-3 px-4">Precio (CLP)</th>
                  <th className="py-3 px-4">Stock total</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((product) => {
                  const info = getProductPriceRange(product)
                  const catName = categories.find((c) => c.id === product.category_id)?.name || '—'
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.images?.[0] || '/pwa-192x192.png'}
                            alt=""
                            className="w-12 h-12 rounded-xl object-cover bg-slate-100 border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate max-w-[240px]">
                              {product.name}
                            </p>
                            <p className="text-xs text-slate-500">{catName}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {(product.variants || []).length} opciones
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {info.min === info.max
                          ? formatCLP(info.min)
                          : `${formatCLP(info.min)} – ${formatCLP(info.max)}`}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            info.totalStock === 0
                              ? 'bg-rose-100 text-rose-700'
                              : info.totalStock <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {info.totalStock} u.
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            product.is_active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {product.is_active ? 'Activo' : 'Borrador'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggle(product)}
                            title={product.is_active ? 'Ocultar de la tienda' : 'Publicar'}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            {product.is_active ? <Eye size={16} /> : <EyeOff size={16} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product)
                              setModalOpen(true)
                            }}
                            title="Editar"
                            className="p-2 rounded-lg text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(product)}
                            title="Eliminar"
                            className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <ProductEditorModal
          product={editingProduct}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </AdminLayout>
  )
}
