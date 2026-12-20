import React, { useState } from 'react'
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import AdminLayout from '../../components/admin/AdminLayout'
import { useStore } from '../../context/StoreContext'
import { saveCategory, deleteCategory } from '../../lib/storeRepository'
import { PET_TYPE_BADGE } from '../../lib/format'

export default function AdminCategoriesPage() {
  const { categories, refreshCatalog, showToast } = useStore()
  const [editing, setEditing] = useState(null)
  const [name, setName] = useState('')
  const [petType, setPetType] = useState('both')
  const [description, setDescription] = useState('')
  const [sortOrder, setSortOrder] = useState(1)
  const [saving, setSaving] = useState(false)

  const resetForm = () => {
    setEditing(null)
    setName('')
    setPetType('both')
    setDescription('')
    setSortOrder(categories.length + 1)
  }

  const startEdit = (cat) => {
    setEditing(cat)
    setName(cat.name)
    setPetType(cat.pet_type || 'both')
    setDescription(cat.description || '')
    setSortOrder(cat.sort_order ?? 1)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      await saveCategory({
        id: editing?.id,
        name: name.trim(),
        pet_type: petType,
        description: description.trim(),
        sort_order: Number(sortOrder || 0),
      })
      await refreshCatalog({ includeInactive: false })
      showToast(editing ? 'Categoría actualizada' : 'Categoría creada')
      resetForm()
    } catch (err) {
      showToast(err.message || 'Error guardando categoría', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (cat) => {
    if (!window.confirm(`¿Eliminar la categoría "${cat.name}"?`)) return
    await deleteCategory(cat.id)
    await refreshCatalog({ includeInactive: false })
    showToast('Categoría eliminada')
  }

  return (
    <AdminLayout
      title="Categorías"
      subtitle="Organiza los productos por sección para facilitar la búsqueda en tu tienda."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit"
        >
          <h2 className="font-bold text-slate-900">
            {editing ? `Editar: ${editing.name}` : 'Nueva categoría'}
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Alimento y Snacks"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mascota</label>
              <select
                value={petType}
                onChange={(e) => setPetType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="both">Perros y Gatos</option>
                <option value="dog">Perros</option>
                <option value="cat">Gatos</option>
                <option value="other">Otros</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Orden</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve resumen..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              {editing ? 'Guardar cambios' : 'Crear categoría'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {/* List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
          {categories.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Sin categorías aún.</p>
          ) : (
            categories.map((cat) => {
              const badge = PET_TYPE_BADGE[cat.pet_type] || PET_TYPE_BADGE.both
              return (
                <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{cat.name}</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge.classes}`}>
                        {badge.label}
                      </span>
                    </div>
                    {cat.description && (
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{cat.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
