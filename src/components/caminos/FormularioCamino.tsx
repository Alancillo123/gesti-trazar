'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Camino, CondicionCamino, TipoSuperficie } from '@/types/camino'
import { createClient } from '@/lib/supabase/client'

interface Props {
  onGuardar: (camino: Omit<Camino, 'id' | 'created_at'>) => void
  onCancelar: () => void
}

export default function FormularioCamino({ onGuardar, onCancelar }: Props) {
  const [form, setForm] = useState({
    nombre: '',
    tramo_inicio: '',
    tramo_fin: '',
    longitud_metros: '',
    tipo_superficie: 'asfalto' as TipoSuperficie,
    condicion: 'bueno' as CondicionCamino,
    observaciones: '',
    foto_url: '',
  })
  const [error, setError] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setSubiendo(true)
    const supabase = createClient()
    const nombre = `caminos/${Date.now()}-${file.name}`

    const { error } = await supabase.storage
      .from('fotos')
      .upload(nombre, file)

    if (error) {
      setError('Error al subir la foto')
      setSubiendo(false)
      return
    }

    const { data: urlData } = supabase.storage.from('fotos').getPublicUrl(nombre)
    setForm({ ...form, foto_url: urlData.publicUrl })
    setPreview(urlData.publicUrl)
    setSubiendo(false)
  }

  function handleGuardar() {
    if (!form.nombre.trim() || !form.tramo_inicio.trim() || !form.tramo_fin.trim()) {
      setError('El nombre, tramo inicio y tramo fin son obligatorios')
      return
    }
    onGuardar({
      ...form,
      longitud_metros: form.longitud_metros ? Number(form.longitud_metros) : undefined,
    })
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-900">Nuevo tramo</h2>
        <button onClick={onCancelar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">×</button>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre del tramo *</label>
          <input
            name="nombre"
            value={form.nombre}
            onChange={handleChange}
            placeholder="Ej. Calle Hidalgo"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Tramo inicio *</label>
            <input
              name="tramo_inicio"
              value={form.tramo_inicio}
              onChange={handleChange}
              placeholder="Ej. Av. Juárez"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Tramo fin *</label>
            <input
              name="tramo_fin"
              value={form.tramo_fin}
              onChange={handleChange}
              placeholder="Ej. Calle Morelos"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Longitud (metros)</label>
          <input
            name="longitud_metros"
            type="number"
            value={form.longitud_metros}
            onChange={handleChange}
            placeholder="Ej. 250"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Superficie</label>
            <select
              name="tipo_superficie"
              value={form.tipo_superficie}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="asfalto">Asfalto</option>
              <option value="concreto">Concreto</option>
              <option value="terraceria">Terracería</option>
              <option value="adoquin">Adoquín</option>
              <option value="otro">Otro</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Condición</label>
            <select
              name="condicion"
              value={form.condicion}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="bueno">Bueno</option>
              <option value="regular">Regular</option>
              <option value="malo">Malo</option>
              <option value="critico">Crítico</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
          <textarea
            name="observaciones"
            value={form.observaciones}
            onChange={handleChange}
            placeholder="Notas adicionales..."
            rows={2}
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Foto del tramo</label>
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