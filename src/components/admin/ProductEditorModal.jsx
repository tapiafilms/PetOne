import React, { useState } from 'react'
import { X, Plus, Trash2, Upload, Loader2, Image as ImageIcon } from 'lucide-react'
import { uploadProductImage } from '../../lib/storeRepository'
import { slugify } from '../../lib/format'

function emptyVariant() {
  return {
    title: '',
    sku: '',
    price: '',
    compare_at_price: '',
    stock: 10,
    peso: '',
    talle: '',
    sabor: '',
    color: '',
    is_active: true,
  }
}

function hydrateVariant(v) {
  return {
    id: v.id,
    title: v.title || '',
    sku: v.sku || '',
    price: v.price ?? '',
    compare_at_price: v.compare_at_price ?? '',
    stock: v.stock ?? 0,
    peso: v.attributes?.peso || '',
    talle: v.attributes?.talle || '',
    sabor: v.attributes?.sabor || '',
    color: v.attributes?.color || '',
    is_active: v.is_active !== false,
  }
}

export default function ProductEditorModal({ product, categories, onClose, onSave }) {
  const isEdit = Boolean(product?.id)
  const [name, setName] = useState(product?.name || '')
  const [slug, setSlug] = useState(product?.slug || '')
  const [brand, setBrand] = useState(product?.brand || '')
  const [categoryId, setCategoryId] = useState(product?.category_id || categories[0]?.id || '')
  const [petType, setPetType] = useState(product?.pet_type || 'both')
  const [description, setDescription] = useState(product?.description || '')
  const [isActive, setIsActive] = useState(product?.is_active !== false)
  const [isFeatured, setIsFeatured] = useState(Boolean(product?.is_featured))
  const [images, setImages] = useState(product?.images || [])
  const [newImageUrl, setNewImageUrl] = useState('')
  const [uploadingImg, setUploadingImg] = useState(false)

  const [variants, setVariants] = useState(() =>
    product?.variants?.length ? product.variants.map(hydrateVariant) : [emptyVariant()]
  )

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleNameChange = (val) => {
    setName(val)
    if (!isEdit) setSlug(slugify(val))
  }

  const handleAddImageUrl = () => {
    const url = newImageUrl.trim()
    if (!url) return
    setImages((prev) => [...prev, url])
    setNewImageUrl('')
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImg(true)
    setError('')
    try {
      const publicUrl = await uploadProductImage(file)
      setImages((prev) => [...prev, publicUrl])
    } catch (err) {
      setError(err.message || 'Error al subir la imagen.')
    } finally {
      setUploadingImg(false)
      e.target.value = ''
    }
  }

  const updateVariant = (idx, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v
        const updated = { ...v, [field]: value }
        // Auto-componer título si está vacío o se editan atributos
        if (['peso', 'talle', 'sabor', 'color'].includes(field) && !v.titleManual) {
          const parts = [updated.peso, updated.talle, updated.sabor, updated.color]
            .map((x) => x.trim())
            .filter(Boolean)
          if (parts.length > 0) updated.title = parts.join(' · ')
        }
        if (field === 'title') updated.titleManual = true
        return updated
      })
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError('El nombre del producto es obligatorio.')
      return
    }
    const validVariants = variants.map((v) => {
      const attributes = {}
      if (v.peso?.trim()) attributes.peso = v.peso.trim()
      if (v.talle?.trim()) attributes.talle = v.talle.trim()
      if (v.sabor?.trim()) attributes.sabor = v.sabor.trim()
      if (v.color?.trim()) attributes.color = v.color.trim()

      return {
        id: v.id,
        title: v.title?.trim() || Object.values(attributes).join(' · ') || 'Estándar',
        sku: v.sku?.trim() || '',
        price: Math.round(Number(v.price || 0)),
        compare_at_price:
          v.compare_at_price !== '' && Number(v.compare_at_price) > 0
            ? Math.round(Number(v.compare_at_price))
            : null,
        stock: Math.max(0, Math.round(Number(v.stock || 0))),
        attributes,
        is_active: v.is_active !== false,
      }
    })

    if (validVariants.some((v) => v.price <= 0)) {
      setError('Todas las variantes deben tener un precio en CLP mayor a $0.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        id: product?.id,
        created_at: product?.created_at,
        name: name.trim(),
        slug: slugify(slug || name),
        brand: brand.trim(),
        category_id: categoryId || null,
        pet_type: petType,
        description: description.trim(),
        is_active: isActive,
        is_featured: isFeatured,
        images,
        variants: validVariants,
      })
      onClose()
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Editar producto' : 'Nuevo producto'}
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-scale-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-slate-900 text-lg">
            {isEdit ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nombre del producto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ej. Alimento Súper Premium Perro Adulto"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Slug (URL)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="alimento-perro-adulto"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Marca</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej. PetOne Nutrition"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Sin categoría</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mascota</label>
              <select
                value={petType}
                onChange={(e) => setPetType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="dog">Perros</option>
                <option value="cat">Gatos</option>
                <option value="both">Perros y Gatos</option>
                <option value="other">Otras mascotas</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe ingredientes, medidas, materiales o beneficios..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Visible en la tienda
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Producto destacado
              </label>
            </div>
          </div>

          {/* Images */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ImageIcon size={16} className="text-emerald-600" />
              Imágenes del producto
            </h3>

            <div className="flex flex-wrap gap-3">
              {images.map((img, idx) => (
                <div
                  key={img + idx}
                  className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 group"
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-white opacity-90 hover:bg-rose-600 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 flex flex-col items-center justify-center text-xs text-slate-500 cursor-pointer">
                {uploadingImg ? (
                  <Loader2 size={18} className="animate-spin text-emerald-600" />
                ) : (
                  <>
                    <Upload size={16} className="mb-1" />
                    Subir
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="O pega una URL de imagen (https://...)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Agregar URL
              </button>
            </div>
          </div>

          {/* Dynamic Variants Builder */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Variantes y Stock (CLP)
                </h3>
                <p className="text-xs text-slate-500">
                  Define opciones por peso, talle, sabor o color con su precio y stock individual.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
              >
                <Plus size={14} />
                Agregar variante
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={v.id || idx}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">
                      Variante #{idx + 1}
                    </span>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        Quitar
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={v.peso}
                      onChange={(e) => updateVariant(idx, 'peso', e.target.value)}
                      placeholder="Peso (ej. 3 kg)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={v.talle}
                      onChange={(e) => updateVariant(idx, 'talle', e.target.value)}
                      placeholder="Talle (ej. M)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={v.sabor}
                      onChange={(e) => updateVariant(idx, 'sabor', e.target.value)}
                      placeholder="Sabor (ej. Pollo)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={v.color}
                      onChange={(e) => updateVariant(idx, 'color', e.target.value)}
                      placeholder="Color (ej. Verde)"
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                        Nombre visible *
                      </label>
                      <input
                        type="text"
                        required
                        value={v.title}
                        onChange={(e) => updateVariant(idx, 'title', e.target.value)}
                        placeholder="Ej. 3 kg · Pollo"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                        SKU
                      </label>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                        placeholder="PO-001"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                        Precio CLP *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={v.price}
                        onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                        placeholder="16990"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                        Precio antes
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={v.compare_at_price}
                        onChange={(e) => updateVariant(idx, 'compare_at_price', e.target.value)}
                        placeholder="19990"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">
                        Stock *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={v.stock}
                        onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {isEdit ? 'Guardar cambios' : 'Crear producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
