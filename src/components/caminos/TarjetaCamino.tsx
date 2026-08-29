'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Camino, IntervencionCamino } from '@/types/camino'
import { createClient } from '@/lib/supabase/client'

interface Props {
  camino: Camino
  onCerrar: () => void
}

const CONDICION_COLORES: Record<string, string> = {
  bueno:   'bg-emerald-50 text-emerald-700 ring-emerald-200',
  regular: 'bg-amber-50 text-amber-700 ring-amber-200',
  malo:    'bg-orange-50 text-orange-700 ring-orange-200',
  critico: 'bg-red-50 text-red-700 ring-red-200',
}

export default function TarjetaCamino({ camino, onCerrar }: Props) {
  const [intervenciones, setIntervenciones] = useState<IntervencionCamino[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState({ tipo_intervencion: 'mantenimiento', descripcion: '' })
  const [fotoIntervencion, setFotoIntervencion] = useState<string | null>(null)
  const [subiendo, setSubiendo] = useState(false)

  async function handleFotoIntervencion(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setSubiendo(true)
    const supabase = createClient()
    const nombre = `intervenciones/${Date.now()}-${file.name}`

    const { error } = await supabase.storage.from('fotos').upload(nombre, file)
    if (error) { setSubiendo(false); return }

    const { data } = supabase.storage.from('fotos').getPublicUrl(nombre)
    setFotoIntervencion(data.publicUrl)
    setSubiendo(false)
  }

  function agregarIntervencion() {
    if (!form.descripcion.trim()) return
    const nueva: IntervencionCamino = {
      id: String(Date.now()),
      camino_id: camino.id,
      tipo_intervencion: form.tipo_intervencion,
      descripcion: form.descripcion,
      foto_url: fotoIntervencion || undefined,
      fecha: new Date().toISOString(),
    }
    setIntervenciones((prev) => [nueva, ...prev])
    setForm({ tipo_intervencion: 'mantenimiento', descripcion: '' })
    setFotoIntervencion(null)
    setMostrarForm(false)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
      {/* Foto del camino */}
      {camino.foto_url ? (
        <div className="w-full h-48 overflow-hidden rounded-t-2xl">
          <Image
            src={camino.foto_url}
            alt={camino.nombre}
            width={800}
            height={192}
            unoptimized
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="w-full h-24 bg-gray-50 rounded-t-2xl flex items-center justify-center border-b border-gray-100">
          <p className="text-gray-300 text-sm">Sin foto</p>
        </div>
      )}

      <div className="p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{camino.nombre}</h2>
            <p className="text-gray-400 text-sm mt-0.5">{camino.tramo_inicio} → {camino.tramo_fin}</p>
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">×</button>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Superficie</p>
            <p className="text-gray-900 text-sm mt-0.5 capitalize">{camino.tipo_superficie}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Condición</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ring-1 mt-1 inline-block ${CONDICION_COLORES[camino.condicion]}`}>
              {camino.condicion}
            </span>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Longitud</p>
            <p className="text-gray-900 text-sm mt-0.5">
              {camino.longitud_metros ? `${camino.longitud_metros} m` : '—'}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-gray-400 text-xs">Intervenciones</p>
            <p className="text-gray-900 text-sm mt-0.5">{intervenciones.length}</p>
          </div>
        </div>

        {camino.observaciones && (
          <div className="bg-gray-50 rounded-lg p-3 mb-5">
            <p className="text-gray-400 text-xs mb-1">Observaciones</p>
            <p className="text-gray-700 text-sm">{camino.observaciones}</p>
          </div>
        )}

        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900">Historial</h3>
          <button
            onClick={() => setMostrarForm(!mostrarForm)}
            className="text-xs text-gray-500 hover:text-gray-900 font-medium"
          >
            + Registrar intervención
          </button>
        </div>

        {mostrarForm && (
          <div className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
            <select
              value={form.tipo_intervencion}
              onChange={(e) => setForm({ ...form, tipo_intervencion: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="mantenimiento">Mantenimiento</option>
              <option value="reparacion">Reparación</option>
              <option value="bacheo">Bacheo</option>
              <option value="pavimentacion">Pavimentación</option>
              <option value="otro">Otro</option>
            </select>
            <input
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              placeholder="Descripción de la intervención..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <div>
              <label className="block text-xs text-gray-400 mb-1">Foto de evidencia</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFotoIntervencion}
                className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-700"
              />
              {subiendo && <p className="text-xs text-gray-400 mt-1">Subiendo...</p>}
              {fotoIntervencion && (
                <Image
                  src={fotoIntervencion}
                  alt="Foto de intervención"
                  width={800}
                  height={96}
                  unoptimized
                  className="mt-2 w-full h-24 object-cover rounded-lg"
                />
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMostrarForm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs py-2 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={agregarIntervencion}
                className="flex-1 bg-gray-900 hover:bg-gray-700 text-white text-xs font-medium py-2 rounded-lg"
              >
                Guardar
              </button>
            </div>
          </div>
        )}

        {intervenciones.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">Sin intervenciones registradas</p>
        ) : (
          <div className="space-y-2">
            {intervenciones.map((int) => (
              <div key={int.id} className="bg-gray-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-700 font-medium capitalize">{int.tipo_intervencion}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(int.fecha).toLocaleDateString('es-MX')}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{int.descripcion}</p>
                {int.foto_url && (
                  <Image
                    src={int.foto_url}
                    alt={`Foto de intervención ${int.tipo_intervencion}`}
                    width={800}
                    height={96}
                    unoptimized
                    className="mt-2 w-full h-24 object-cover rounded-lg"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}