'use client'

import { useState, useEffect } from 'react'
import { Cobro, EstatusCobro, ConceptoCobro } from '@/types/cobro'
import { Vivienda } from '@/types/vivienda'
import { createClient } from '@/lib/supabase/client'

interface Props {
  onGuardar: (cobro: Omit<Cobro, 'id' | 'created_at'>) => void
  onCancelar: () => void
}

type ViviendaOption = Pick<Vivienda, 'id' | 'titular_nombre' | 'direccion' | 'colonia'>

export default function FormularioCobro({ onGuardar, onCancelar }: Props) {
  const [viviendas, setViviendas] = useState<ViviendaOption[]>([])
  const [viviendaSeleccionada, setViviendaSeleccionada] = useState<ViviendaOption | null>(null)
  const [busquedaVivienda, setBusquedaVivienda] = useState('')
  const [mostrarLista, setMostrarLista] = useState(false)
  const [form, setForm] = useState({
    vivienda_id: '',
    direccion: '',
    titular: '',
    concepto: 'cuota_mantenimiento' as ConceptoCobro,
    concepto_otro: '',
    monto: '',
    estatus: 'pendiente' as EstatusCobro,
    fecha_emision: new Date().toISOString().split('T')[0],
    fecha_pago: '',
    observaciones: '',
  })
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelado = false

    async function cargarViviendas() {
      const supabase = createClient()
      const { data } = await supabase
        .from('viviendas')
        .select('id, titular_nombre, direccion, colonia')
        .eq('estatus', 'activa')
        .order('titular_nombre')

      if (!cancelado) {
        setViviendas((data ?? []) as ViviendaOption[])
      }
    }

    void cargarViviendas()
    return () => {
      cancelado = true
    }
  }, [])

  const viviendasFiltradas = viviendas.filter((v) =>
    v.titular_nombre.toLowerCase().includes(busquedaVivienda.toLowerCase()) ||
    v.direccion.toLowerCase().includes(busquedaVivienda.toLowerCase())
  )

  function seleccionarVivienda(viv: ViviendaOption) {
    setViviendaSeleccionada(viv)
    setForm({ ...form, vivienda_id: viv.id, titular: viv.titular_nombre, direccion: viv.direccion })
    setBusquedaVivienda(viv.titular_nombre)
    setMostrarLista(false)
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleGuardar() {
    if (!form.titular.trim() || !form.monto || !form.direccion.trim()) {
      setError('El titular, direccion y monto son obligatorios')
      return
    }
    onGuardar({
      ...form,
      concepto: form.concepto === 'otro' && form.concepto_otro.trim()
        ? form.concepto_otro.trim()
        : form.concepto,
      vivienda_id: form.vivienda_id || String(Date.now()),
      monto: Number(form.monto),
      fecha_pago: form.fecha_pago || undefined,
      observaciones: form.observaciones || undefined,
    })
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-900">Nuevo cobro</h2>
        <button onClick={onCancelar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">x</button>
      </div>

      <div className="space-y-4">

        {/* Buscar vivienda del padron */}
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">
            Buscar en padron de viviendas
          </label>
          <div className="relative">
            <input
              value={busquedaVivienda}
              onChange={(e) => {
                setBusquedaVivienda(e.target.value)
                setMostrarLista(true)
                if (!e.target.value) {
                  setViviendaSeleccionada(null)
                  setForm({ ...form, vivienda_id: '', titular: '', direccion: '' })
                }
              }}
              onFocus={() => setMostrarLista(true)}
              placeholder="Buscar por nombre o direccion..."
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {mostrarLista && busquedaVivienda && viviendasFiltradas.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-10 bg-white border border-gray-200 rounded-xl shadow-lg mt-1 max-h-48 overflow-y-auto">
                {viviendasFiltradas.slice(0, 8).map((viv) => (
                  <div
                    key={viv.id}
                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0"
                    onClick={() => seleccionarVivienda(viv)}
                  >
                    <p className="text-sm font-medium text-gray-900">{viv.titular_nombre}</p>
                    <p className="text-xs text-gray-400">{viv.direccion}{viv.colonia ? ` · ${viv.colonia}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          {viviendaSeleccionada && (
            <div className="mt-2 px-3 py-2 bg-blue-50 rounded-lg border border-blue-100 flex items-center gap-2">
              <span className="text-sm">✓</span>
              <div>
                <p className="text-xs font-medium text-blue-700">{viviendaSeleccionada.titular_nombre}</p>
                <p className="text-xs text-blue-500">{viviendaSeleccionada.direccion}</p>
              </div>
            </div>
          )}
        </div>

        {/* Si no esta en padron, llenar manual */}
        {!viviendaSeleccionada && (
          <>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Direccion *</label>
              <input
                name="direccion"
                value={form.direccion}
                onChange={handleChange}
                placeholder="Ej. Calle Hidalgo #23"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Titular *</label>
              <input
                name="titular"
                value={form.titular}
                onChange={handleChange}
                placeholder="Nombre del responsable"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Concepto</label>
            <select
              name="concepto"
              value={form.concepto}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="cuota_mantenimiento">Mantenimiento</option>
              <option value="servicio_agua">Agua</option>
              <option value="limpieza">Limpieza</option>
              <option value="alumbrado">Alumbrado</option>
              <option value="otro">Otro</option>
            </select>
            {form.concepto === 'otro' && (
              <div className="mt-3">
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Especifica el concepto *</label>
                <input
                  name="concepto_otro"
                  value={form.concepto_otro}
                  onChange={handleChange}
                  placeholder="Ej. Reparacion de banqueta"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Monto *</label>
            <input
              name="monto"
              type="number"
              value={form.monto}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Fecha emision</label>
            <input
              name="fecha_emision"
              type="date"
              value={form.fecha_emision}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus</label>
            <select
              name="estatus"
              value={form.estatus}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="pendiente">Pendiente</option>
              <option value="pagado">Pagado</option>
              <option value="vencido">Vencido</option>
            </select>
          </div>
        </div>

        {form.estatus === 'pagado' && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Fecha de pago</label>
            <input
              name="fecha_pago"
              type="date"
              value={form.fecha_pago}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
          <textarea
            name="observaciones"
            value={form.observaciones}
            onChange={handleChange}
            placeholder="Notas adicionales..."
            rows={2}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancelar}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2.5 rounded-xl"
          >
            Cancelar
          </button>
          <button
            onClick={handleGuardar}
            className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl"
            style={{ backgroundColor: '#2d6080' }}
          >
            Guardar cobro
          </button>
        </div>
      </div>
    </div>
  )
}