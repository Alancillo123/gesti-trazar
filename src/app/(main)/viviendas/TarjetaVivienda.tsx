'use client'

import { useState, useEffect } from 'react'
import { Vivienda, Habitante } from '@/types/vivienda'
import { Cobro } from '@/types/cobro'
import { createClient } from '@/lib/supabase/client'

interface Props {
  vivienda: Vivienda
  onCerrar: () => void
}

type TabKey = 'info' | 'habitantes' | 'cobros'

const ESTATUS_ESTILOS: Record<string, string> = {
  activa: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  deshabitada: 'bg-gray-100 text-gray-500 ring-gray-200',
  en_construccion: 'bg-amber-50 text-amber-700 ring-amber-200',
}

const PARENTESCO_OPCIONES = ['Titular', 'Cónyuge', 'Hijo/a', 'Padre/Madre', 'Abuelo/a', 'Nieto/a', 'Hermano/a', 'Otro']

export default function TarjetaVivienda({ vivienda, onCerrar }: Props) {
  const [habitantes, setHabitantes] = useState<Habitante[]>([])
  const [cobros, setCobros] = useState<Cobro[]>([])
  const [mostrarForm, setMostrarForm] = useState(false)
  const [tab, setTab] = useState<TabKey>('info')
  const [form, setForm] = useState({
    nombre: '',
    edad: '',
    parentesco: 'Hijo/a',
    genero: '',
    ocupacion: '',
    curp: '',
  })
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let cancelado = false

    async function cargarDatos() {
      const supabase = createClient()
      const [habRes, cobRes] = await Promise.all([
        supabase.from('habitantes').select('*').eq('vivienda_id', vivienda.id).order('created_at'),
        supabase.from('cobros').select('*').eq('vivienda_id', vivienda.id).order('created_at', { ascending: false }),
      ])
      if (!cancelado) {
        setHabitantes((habRes.data ?? []) as Habitante[])
        setCobros((cobRes.data ?? []) as Cobro[])
      }
    }

    void cargarDatos()
    return () => {
      cancelado = true
    }
  }, [vivienda.id])

  async function agregarHabitante() {
    if (!form.nombre.trim()) return
    setGuardando(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from('habitantes')
      .insert([{
        vivienda_id: vivienda.id,
        nombre: form.nombre,
        edad: form.edad ? Number(form.edad) : null,
        parentesco: form.parentesco,
        genero: form.genero || null,
        ocupacion: form.ocupacion || null,
        curp: form.curp || null,
      }])
      .select()
      .single()

    if (!error && data) {
      setHabitantes((prev) => [...prev, data])
      setForm({ nombre: '', edad: '', parentesco: 'Hijo/a', genero: '', ocupacion: '', curp: '' })
      setMostrarForm(false)
    }
    setGuardando(false)
  }

  const cobrosPendientes = cobros.filter((c) => c.estatus === 'pendiente' || c.estatus === 'vencido').length

  return (
    <div className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">🏠</span>
              <h2 className="text-base font-bold text-gray-900">{vivienda.direccion}</h2>
            </div>
            <div className="flex items-center gap-2">
              {vivienda.colonia && <p className="text-xs text-gray-400">{vivienda.colonia}</p>}
              {vivienda.clave_catastral && (
                <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                  {vivienda.clave_catastral}
                </span>
              )}
              <span className={`text-xs px-2 py-0.5 rounded-full ring-1 ${ESTATUS_ESTILOS[vivienda.estatus]}`}>
                {vivienda.estatus.replace('_', ' ')}
              </span>
            </div>
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">x</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          {([
            { key: 'info', label: 'Información', icon: '📋' },
            { key: 'habitantes', label: `Habitantes (${habitantes.length})`, icon: '👥' },
            { key: 'cobros', label: `Cobros (${cobros.length})`, icon: '💰' },
          ] as Array<{ key: TabKey; label: string; icon: string }>).map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={
                tab === t.key
                  ? { backgroundColor: '#2d6080', color: 'white' }
                  : { color: '#6b7280', backgroundColor: '#f9fafb' }
              }
            >
              <span>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 overflow-y-auto p-6">

        {/* Tab Info */}
        {tab === 'info' && (
          <div className="space-y-4">
            {/* Titular */}
            <div className="bg-gray-50 rounded-2xl p-4">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Titular / Responsable</p>
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-xl flex-shrink-0">
                  👤
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-gray-900">{vivienda.titular_nombre}</p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {vivienda.titular_telefono && (
                      <div>
                        <p className="text-xs text-gray-400">Teléfono</p>
                        <p className="text-xs font-medium text-gray-700">{vivienda.titular_telefono}</p>
                      </div>
                    )}
                    {vivienda.titular_email && (
                      <div>
                        <p className="text-xs text-gray-400">Email</p>
                        <p className="text-xs font-medium text-gray-700">{vivienda.titular_email}</p>
                      </div>
                    )}
                    {vivienda.titular_curp && (
                      <div className="col-span-2">
                        <p className="text-xs text-gray-400">CURP</p>
                        <p className="text-xs font-mono font-medium text-gray-700">{vivienda.titular_curp}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Resumen */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">{habitantes.length}</p>
                <p className="text-xs text-gray-400 mt-0.5">Habitantes</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-gray-900">{cobros.length}</p>
                <p className="text-xs text-gray-400 mt-0.5">Cobros</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-red-500">{cobrosPendientes}</p>
                <p className="text-xs text-gray-400 mt-0.5">Pendientes</p>
              </div>
            </div>

            {vivienda.observaciones && (
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-100">
                <p className="text-xs font-medium text-amber-700 mb-1">Observaciones</p>
                <p className="text-xs text-amber-600">{vivienda.observaciones}</p>
              </div>
            )}
          </div>
        )}

        {/* Tab Habitantes */}
        {tab === 'habitantes' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-gray-900">{habitantes.length} habitantes registrados</p>
              <button
                onClick={() => setMostrarForm(!mostrarForm)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all text-white"
                style={{ backgroundColor: '#2d6080' }}
              >
                + Agregar habitante
              </button>
            </div>

            {mostrarForm && (
              <div className="bg-gray-50 rounded-2xl p-4 mb-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Nombre *</label>
                    <input
                      value={form.nombre}
                      onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                      placeholder="Nombre completo"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Parentesco</label>
                    <select
                      value={form.parentesco}
                      onChange={(e) => setForm({ ...form, parentesco: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {PARENTESCO_OPCIONES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Edad</label>
                    <input
                      type="number"
                      value={form.edad}
                      onChange={(e) => setForm({ ...form, edad: e.target.value })}
                      placeholder="Años"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Género</label>
                    <select
                      value={form.genero}
                      onChange={(e) => setForm({ ...form, genero: e.target.value })}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">—</option>
                      <option value="masculino">Masculino</option>
                      <option value="femenino">Femenino</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Ocupación</label>
                    <input
                      value={form.ocupacion}
                      onChange={(e) => setForm({ ...form, ocupacion: e.target.value })}
                      placeholder="Ej. Estudiante"
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">CURP</label>
                  <input
                    value={form.curp}
                    onChange={(e) => setForm({ ...form, curp: e.target.value })}
                    placeholder="AAAA000000AAAAAA00"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    disabled={guardando}
                    className="flex-1 text-white text-xs font-medium py-2 rounded-lg disabled:opacity-50"
                    style={{ backgroundColor: '#2d6080' }}
                  >
                    {guardando ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}

            {habitantes.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">Sin habitantes registrados</p>
            ) : (
              <div className="space-y-2">
                {habitantes.map((hab) => (
                  <div key={hab.id} className="bg-gray-50 rounded-xl p-4 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-lg flex-shrink-0">
                      {hab.genero === 'femenino' ? '👩' : hab.genero === 'masculino' ? '👨' : '👤'}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900">{hab.nombre}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400">{hab.parentesco}</span>
                        {hab.edad && <span className="text-xs text-gray-400">{hab.edad} años</span>}
                        {hab.ocupacion && <span className="text-xs text-gray-400">{hab.ocupacion}</span>}
                      </div>
                      {hab.curp && (
                        <p className="text-xs font-mono text-gray-300 mt-0.5">{hab.curp}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Cobros */}
        {tab === 'cobros' && (
          <div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-emerald-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-emerald-600">{cobros.filter(c => c.estatus === 'pagado').length}</p>
                <p className="text-xs text-gray-400">Pagados</p>
              </div>
              <div className="bg-amber-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-amber-500">{cobros.filter(c => c.estatus === 'pendiente').length}</p>
                <p className="text-xs text-gray-400">Pendientes</p>
              </div>
              <div className="bg-red-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-red-500">{cobros.filter(c => c.estatus === 'vencido').length}</p>
                <p className="text-xs text-gray-400">Vencidos</p>
              </div>
            </div>

            {cobros.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">Sin cobros registrados</p>
            ) : (
              <div className="space-y-2">
                {cobros.map((cobro) => (
                  <div key={cobro.id} className="bg-gray-50 rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900 capitalize">
                        {cobro.concepto?.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-gray-400">{new Date(cobro.fecha_emision).toLocaleDateString('es-MX')}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">${cobro.monto?.toLocaleString('es-MX')}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        cobro.estatus === 'pagado' ? 'bg-emerald-100 text-emerald-700' :
                        cobro.estatus === 'vencido' ? 'bg-red-100 text-red-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {cobro.estatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}