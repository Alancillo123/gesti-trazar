'use client'

import { useState } from 'react'
import { Vivienda, Habitante } from '@/types/vivienda'

interface Props {
  vivienda: Vivienda
  onCerrar: () => void
}

const ESTATUS_ESTILOS: Record<string, string> = {
  activa: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  deshabitada: 'bg-gray-100 text-gray-500 ring-gray-200',
  en_construccion: 'bg-amber-50 text-amber-700 ring-amber-200',
}

export default function TarjetaVivienda({ vivienda, onCerrar }: Props) {
  const [habitantes, setHabitantes] = useState<Habitante[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [form, setForm] = useState({ nombre: '', edad: '', parentesco: '' })

  function agregarHabitante() {
    if (!form.nombre.trim()) return
    const nuevo: Habitante = {
      id: String(Date.now()),
      vivienda_id: vivienda.id,
      nombre: form.nombre,
      edad: form.edad ? Number(form.edad) : undefined,
      parentesco: form.parentesco || undefined,
      created_at: new Date().toISOString(),
    }
    setHabitantes((prev) => [...prev, nuevo])
    setForm({ nombre: '', edad: '', parentesco: '' })
    setMostrarForm(false)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-mono text-xs text-gray-400">{vivienda.clave_catastral || 'Sin clave'}</p>
            <h2 className="text-base font-semibold text-gray-900 mt-0.5">{vivienda.direccion}</h2>
            {vivienda.colonia && <p className="text-xs text-gray-400 mt-0.5">{vivienda.colonia}</p>}
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">×</button>
        </div>
      </div>

      <div className="p-6">
        {/* Info titular */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">Titular</p>
            <p className="text-gray-900 text-sm font-medium">{vivienda.titular_nombre}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">Estatus</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ring-1 inline-block ${ESTATUS_ESTILOS[vivienda.estatus]}`}>
              {vivienda.estatus.replace('_', ' ')}
            </span>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">Teléfono</p>
            <p className="text-gray-900 text-sm">{vivienda.titular_telefono || '—'}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <p className="text-gray-400 text-xs mb-1">Habitantes</p>
            <p className="text-gray-900 text-sm font-medium">{habitantes.length}</p>
          </div>
        </div>

        {/* Habitantes */}
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900">Habitantes</h3>
          <button
            onClick={() => setMostrarForm(!mostrarForm)}
            className="text-xs font-medium transition-colors"
            style={{ color: '#2d6080' }}
          >
            + Agregar habitante
          </button>
        </div>

        {mostrarForm && (
          <div className="bg-gray-50 rounded-xl p-4 mb-4 space-y-3">
            <input
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Nombre completo *"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={form.edad}
                onChange={(e) => setForm({ ...form, edad: e.target.value })}
                placeholder="Edad"
                type="number"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                value={form.parentesco}
                onChange={(e) => setForm({ ...form, parentesco: e.target.value })}
                placeholder="Parentesco"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMostrarForm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs py-2 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={agregarHabitante}
                className="flex-1 text-white text-xs font-medium py-2 rounded-lg"
                style={{ backgroundColor: '#2d6080' }}
              >
                Guardar
              </button>
            </div>
          </div>
        )}

        {habitantes.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">Sin habitantes registrados</p>
        ) : (
          <div className="space-y-2">
            {habitantes.map((hab) => (
              <div key={hab.id} className="bg-gray-50 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">{hab.nombre}</p>
                  <p className="text-xs text-gray-400">{hab.parentesco || '—'} {hab.edad ? `· ${hab.edad} años` : ''}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}