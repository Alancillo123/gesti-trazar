'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Luminaria, EstatusLuminaria } from '@/types/luminaria'
import { createClient } from '@/lib/supabase/client'

interface Props {
  onGuardar: (luminaria: Omit<Luminaria, 'id' | 'created_at'>) => void
  onCancelar: () => void
}

export default function FormularioLuminaria({ onGuardar, onCancelar }: Props) {
  const [form, setForm] = useState({
    codigo: '',
    ubicacion: '',
    tipo: '',
    estatus: 'operativa' as EstatusLuminaria,
    foto_url: '',
  })
  const [error, setError] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setSubiendo(true)
    const supabase = createClient()
    const nombre = `luminarias/${Date.now()}-${file.name}`

    const { error } = await supabase.storage.from('fotos').upload(nombre, file)
    if (error) {
      setError('Error al subir la foto')
      setSubiendo(false)
      return
    }

    const { data } = supabase.storage.from('fotos').getPublicUrl(nombre)
    setForm({ ...form, foto_url: data.publicUrl })
    setPreview(data.publicUrl)
    setSubiendo(false)
  }

  function handleGuardar() {
    if (!form.codigo.trim() || !form.ubicacion.trim()) {
      setError('El código y la ubicación son obligatorios')
      return
    }
    onGuardar(form)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-900">Nueva luminaria</h2>
        <button onClick={onCancelar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">×</button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Código *</label>
          <input
            name="codigo"
            value={form.codigo}
            onChange={handleChange}
            placeholder="Ej. LUM-005"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Ubicación *</label>
          <input
            name="ubicacion"
            value={form.ubicacion}
            onChange={handleChange}
            placeholder="Ej. Calle Hidalgo #23"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Tipo de luminaria</label>
          <input
            name="tipo"
            value={form.tipo}
            onChange={handleChange}
            placeholder="Ej. LED, Sodio, Mercurio"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus inicial</label>
          <select
            name="estatus"
            value={form.estatus}
            onChange={handleChange}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900"
          >
            <option value="operativa">Operativa</option>
            <option value="falla">Falla</option>
            <option value="mantenimiento">Mantenimiento</option>
            <option value="fuera_de_servicio">Fuera de servicio</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Foto de la luminaria</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFoto}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none"
          />
          {subiendo && <p className="text-xs text-gray-400 mt-1">Subiendo foto...</p>}
          {preview && (
            <Image
              src={preview}
              alt="Previsualización"
              width={800}
              height={128}
              unoptimized
              className="mt-2 w-full h-32 object-cover rounded-lg border border-gray-200"
            />
          )}
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancelar}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleGuardar}
            disabled={subiendo}
            className="flex-1 bg-gray-900 hover:bg-gray-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>
  )
}