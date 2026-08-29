'use client'

import { useState, useEffect } from 'react'
import { Vivienda } from '@/types/vivienda'
import { createClient } from '@/lib/supabase/client'
import TarjetaVivienda from './TarjetaVivienda'
import FormularioVivienda from './FormularioVivienda'

const ESTATUS_ESTILOS: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  activa:          { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Activa' },
  deshabitada:     { bg: 'bg-gray-100',   text: 'text-gray-500',   dot: 'bg-gray-400',    label: 'Deshabitada' },
  en_construccion: { bg: 'bg-amber-50',   text: 'text-amber-700',  dot: 'bg-amber-500',   label: 'En construccion' },
}

export default function ViviendasPage() {
  const [viviendas, setViviendas] = useState<Vivienda[]>([])
  const [cargando, setCargando] = useState(true)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstatus, setFiltroEstatus] = useState('todos')
  const [seleccionada, setSeleccionada] = useState<Vivienda | null>(null)
  const [vista, setVista] = useState<'grid' | 'lista'>('grid')

  useEffect(() => {
    let activo = true

    const cargarViviendas = async () => {
      try {
        const supabase = createClient()
        const { data } = await supabase.from('viviendas').select('*').order('created_at', { ascending: false })
        if (activo) {
          setViviendas(data ?? [])
        }
      } catch {
        console.error('Error al cargar viviendas')
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    void cargarViviendas()

    return () => {
      activo = false
    }
  }, [])

  const filtradas = viviendas.filter((v) => {
    const coincide =
      v.titular_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      v.direccion.toLowerCase().includes(busqueda.toLowerCase()) ||
      (v.colonia?.toLowerCase().includes(busqueda.toLowerCase()) ?? false) ||
      (v.clave_catastral?.toLowerCase().includes(busqueda.toLowerCase()) ?? false)
    const estatus = filtroEstatus === 'todos' || v.estatus === filtroEstatus
    return coincide && estatus
  })

  const conteo = {
    total: viviendas.length,
    activa: viviendas.filter(v => v.estatus === 'activa').length,
    deshabitada: viviendas.filter(v => v.estatus === 'deshabitada').length,
    en_construccion: viviendas.filter(v => v.estatus === 'en_construccion').length,
  }

  async function agregarVivienda(nueva: Omit<Vivienda, 'id' | 'created_at'>) {
    try {
      const supabase = createClient()
      const { data } = await supabase.from('viviendas').insert([nueva]).select().single()
      if (data) setViviendas((prev) => [data, ...prev])
      setMostrarFormulario(false)
    } catch {
      console.error('Error al guardar vivienda')
    }
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f8fafc' }}>
      <div className="max-w-7xl mx-auto px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Modulo</p>
            <h1 className="text-2xl font-bold text-gray-900">Padron de Viviendas</h1>
            <p className="text-gray-400 text-sm mt-1">Censo comunitario · {conteo.total} viviendas registradas</p>
          </div>
          <button
            onClick={() => setMostrarFormulario(true)}
            className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:opacity-90"
            style={{ backgroundColor: '#2d6080', boxShadow: '0 4px 12px rgba(45,96,128,0.3)' }}
          >
            + Nueva vivienda
          </button>
        </div>

        {/* Stats visuales */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div
            className="rounded-2xl p-5 text-white relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)' }}
          >
            <div className="absolute right-0 top-0 w-20 h-20 rounded-full opacity-10" style={{ background: 'white', transform: 'translate(30%, -30%)' }} />
            <p className="text-3xl font-bold">{conteo.total}</p>
            <p className="text-white/60 text-xs mt-1">Total viviendas</p>
            <p className="text-white/40 text-xs mt-3">Padron comunitario</p>
          </div>
          {[
            { label: 'Activas', value: conteo.activa, color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', icon: '🏠' },
            { label: 'Deshabitadas', value: conteo.deshabitada, color: '#6b7280', bg: 'rgba(107,114,128,0.08)', border: 'rgba(107,114,128,0.2)', icon: '🔒' },
            { label: 'En construccion', value: conteo.en_construccion, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: '🏗️' },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => setFiltroEstatus(filtroEstatus === item.label.toLowerCase().split(' ')[0] ? 'todos' : item.label.toLowerCase().split(' ')[0])}
              className="rounded-2xl p-5 text-left transition-all hover:shadow-md"
              style={{ backgroundColor: item.bg, border: '1px solid ' + item.border }}
            >
              <div className="flex items-start justify-between mb-2">
                <p className="text-2xl font-bold" style={{ color: item.color }}>{item.value}</p>
                <span className="text-xl">{item.icon}</span>
              </div>
              <p className="text-xs text-gray-500">{item.label}</p>
              <div className="mt-3 h-1 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{
                  width: conteo.total ? (item.value / conteo.total * 100) + '%' : '0%',
                  backgroundColor: item.color,
                }} />
              </div>
            </button>
          ))}
        </div>

        {/* Filtros y vista */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Buscar por titular, direccion, colonia o clave catastral..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={filtroEstatus}
            onChange={(e) => setFiltroEstatus(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none"
          >
            <option value="todos">Todos los estatus</option>
            <option value="activa">Activa</option>
            <option value="deshabitada">Deshabitada</option>
            <option value="en_construccion">En construccion</option>
          </select>
          {/* Toggle vista */}
          <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button
              onClick={() => setVista('grid')}
              className="px-3 py-2 transition-all"
              style={vista === 'grid' ? { backgroundColor: '#2d6080', color: 'white' } : { color: '#6b7280' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="3" y="3" width="8" height="8" rx="1"/>
                <rect x="13" y="3" width="8" height="8" rx="1"/>
                <rect x="3" y="13" width="8" height="8" rx="1"/>
                <rect x="13" y="13" width="8" height="8" rx="1"/>
              </svg>
            </button>
            <button
              onClick={() => setVista('lista')}
              className="px-3 py-2 transition-all"
              style={vista === 'lista' ? { backgroundColor: '#2d6080', color: 'white' } : { color: '#6b7280' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="8" y1="6" x2="21" y2="6"/>
                <line x1="8" y1="12" x2="21" y2="12"/>
                <line x1="8" y1="18" x2="21" y2="18"/>
                <circle cx="3" cy="6" r="1" fill="currentColor"/>
                <circle cx="3" cy="12" r="1" fill="currentColor"/>
                <circle cx="3" cy="18" r="1" fill="currentColor"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Contenido */}
        {cargando ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin" />
          </div>
        ) : filtradas.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <p className="text-4xl mb-3">🏠</p>
            <p className="text-gray-500 font-medium">No se encontraron viviendas</p>
            <p className="text-gray-400 text-sm mt-1">Agrega la primera vivienda al padron</p>
            <button
              onClick={() => setMostrarFormulario(true)}
              className="mt-4 text-white text-sm font-medium px-4 py-2 rounded-xl"
              style={{ backgroundColor: '#2d6080' }}
            >
              + Nueva vivienda
            </button>
          </div>
        ) : vista === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtradas.map((viv) => {
              const est = ESTATUS_ESTILOS[viv.estatus]
              return (
                <div
                  key={viv.id}
                  className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-lg transition-all cursor-pointer group relative overflow-hidden"
                  onClick={() => setSeleccionada(viv)}
                >
                  {/* Decorativo */}
                  <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-5 -translate-y-8 translate-x-8"
                    style={{ backgroundColor: '#2d6080' }} />

                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
                      style={{ backgroundColor: 'rgba(45,96,128,0.08)' }}>
                      🏠
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full ${est.bg} ${est.text} flex items-center gap-1`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                      {est.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900 mb-0.5 group-hover:text-blue-700 transition-colors">
                    {viv.titular_nombre}
                  </h3>
                  <p className="text-xs text-gray-400 mb-3">{viv.direccion}</p>

                  {viv.colonia && (
                    <p className="text-xs text-gray-400 mb-3">
                      <span className="font-medium text-gray-500">Colonia:</span> {viv.colonia}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                    {viv.clave_catastral ? (
                      <span className="text-xs font-mono text-gray-400 bg-gray-50 px-2 py-0.5 rounded">
                        {viv.clave_catastral}
                      </span>
                    ) : <span />}
                    <div className="flex items-center gap-2">
                      {viv.titular_telefono && (
                        <span className="text-xs text-gray-400">{viv.titular_telefono}</span>
                      )}
                      {viv.lat && viv.lng && (
                        <a
                          href={`/ops?lat=${viv.lat}&lng=${viv.lng}&zoom=18`}
                          className="text-xs font-medium px-2 py-1 rounded-lg transition-all"
                          style={{ backgroundColor: 'rgba(45,96,128,0.08)', color: '#2d6080' }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          🗺️ Ver en mapa
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Titular</th>
                  <th className="text-left px-5 py-3">Direccion</th>
                  <th className="text-left px-5 py-3">Colonia</th>
                  <th className="text-left px-5 py-3">Clave</th>
                  <th className="text-left px-5 py-3">Telefono</th>
                  <th className="text-left px-5 py-3">Estatus</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((viv) => {
                  const est = ESTATUS_ESTILOS[viv.estatus]
                  return (
                    <tr key={viv.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => setSeleccionada(viv)}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-sm flex-shrink-0">👤</div>
                          <p className="text-gray-900 font-medium text-sm">{viv.titular_nombre}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-500 text-xs">{viv.direccion}</td>
                      <td className="px-5 py-3 text-gray-400 text-xs">{viv.colonia || '—'}</td>
                      <td className="px-5 py-3 font-mono text-xs text-gray-400">{viv.clave_catastral || '—'}</td>
                      <td className="px-5 py-3 text-gray-400 text-xs">{viv.titular_telefono || '—'}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${est.bg} ${est.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                          {est.label}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button className="text-xs font-medium hover:opacity-70" style={{ color: '#2d6080' }}>Ver</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal formulario */}
      {mostrarFormulario && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <FormularioVivienda onGuardar={agregarVivienda} onCancelar={() => setMostrarFormulario(false)} />
        </div>
      )}

      {/* Modal detalle */}
      {seleccionada && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <TarjetaVivienda vivienda={seleccionada} onCerrar={() => setSeleccionada(null)} />
        </div>
      )}
    </div>
  )
}