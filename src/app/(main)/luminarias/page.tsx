'use client'
/* eslint-disable @next/next/no-img-element */

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import ImportarEmlid from '@/components/ImportarEmlid'
import { guardarPuntosEmlid, guardarLineasEmlid } from '@/lib/emlid'
import { espejarEnMongo } from '@/lib/espejo'

interface Luminaria {
  id: string
  codigo: string
  ubicacion: string
  tipo: string
  estatus: string
  foto_url?: string
  registrado_por?: string
  lat?: number | null
  lng?: number | null
  created_at: string
}

const ESTATUS_ESTILOS: Record<string, { bg: string; text: string; dot: string; border: string; label: string }> = {
  operativa:       { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200', label: 'Operativa' },
  falla:           { bg: 'bg-red-50',     text: 'text-red-700',     dot: 'bg-red-500',     border: 'border-red-200',     label: 'Falla' },
  mantenimiento:   { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   border: 'border-amber-200',   label: 'Mantenimiento' },
  fuera_de_servicio: { bg: 'bg-gray-100', text: 'text-gray-500',   dot: 'bg-gray-400',    border: 'border-gray-200',    label: 'Fuera de servicio' },
}

const TIPO_ICONOS: Record<string, string> = {
  led: '🟡',
  sodio: '🟠',
  mercurio: '🔵',
  fluorescente: '⚪',
  otro: '💡',
}

export default function LuminariasPage() {
  const [luminarias, setLuminarias] = useState<Luminaria[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstatus, setFiltroEstatus] = useState('todos')
  const [seleccionada, setSeleccionada] = useState<Luminaria | null>(null)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [mostrarImportar, setMostrarImportar] = useState(false)
  const [vista, setVista] = useState<'grid' | 'lista'>('grid')
  const [form, setForm] = useState({
    codigo: '', ubicacion: '', tipo: 'led', estatus: 'operativa', registrado_por: '',
    lat: '', lng: '',
  })
  const [fotoFile, setFotoFile] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    let activo = true

    const cargarLuminarias = async () => {
      try {
        const supabase = createClient()
        const { data } = await supabase.from('luminarias').select('*').order('created_at', { ascending: false })
        if (activo) {
          setLuminarias(data ?? [])
        }
      } catch {
        console.error('Error al cargar luminarias')
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    void cargarLuminarias()

    return () => {
      activo = false
    }
  }, [])

  const filtradas = luminarias.filter((l) => {
    const coincide =
      l.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
      l.ubicacion.toLowerCase().includes(busqueda.toLowerCase()) ||
      (l.tipo?.toLowerCase().includes(busqueda.toLowerCase()) ?? false)
    const estatus = filtroEstatus === 'todos' || l.estatus === filtroEstatus
    return coincide && estatus
  })

  const conteo = {
    total: luminarias.length,
    operativa: luminarias.filter(l => l.estatus === 'operativa').length,
    falla: luminarias.filter(l => l.estatus === 'falla').length,
    mantenimiento: luminarias.filter(l => l.estatus === 'mantenimiento').length,
    fuera_de_servicio: luminarias.filter(l => l.estatus === 'fuera_de_servicio').length,
  }

  function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFotoFile(file)
    const reader = new FileReader()
    reader.onload = (ev) => setFotoPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  async function guardarLuminaria() {
    if (!form.codigo.trim() || !form.ubicacion.trim()) return
    setGuardando(true)
    const supabase = createClient()
    let foto_url = null

    if (fotoFile) {
      const ext = fotoFile.name.split('.').pop()
      const path = `luminarias/${Date.now()}.${ext}`
      const { data: uploadData } = await supabase.storage.from('fotos').upload(path, fotoFile)
      if (uploadData) {
        const { data: urlData } = supabase.storage.from('fotos').getPublicUrl(path)
        foto_url = urlData.publicUrl
      }
    }

    const { data } = await supabase.from('luminarias').insert([{
      ...form,
      foto_url,
      lat: form.lat ? Number(form.lat) : null,
      lng: form.lng ? Number(form.lng) : null,
    }]).select().single()
    if (data) {
      setLuminarias((prev) => [data, ...prev])
      // Copia el registro a MongoDB Atlas (no bloquea ni rompe el guardado si falla)
      espejarEnMongo('luminarias', data.id, {
        codigo: data.codigo,
        ubicacion_texto: data.ubicacion,
        tipo: data.tipo,
        estatus: data.estatus,
        registrado_por: data.registrado_por ?? null,
        foto_url: data.foto_url ?? null,
        ubicacion: data.lat != null && data.lng != null
          ? { type: 'Point', coordinates: [data.lng, data.lat] }
          : null,
      })
    }
    setMostrarFormulario(false)
    setForm({ codigo: '', ubicacion: '', tipo: 'led', estatus: 'operativa', registrado_por: '', lat: '', lng: '' })
    setFotoFile(null)
    setFotoPreview(null)
    setGuardando(false)
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f8fafc' }}>
      <div className="max-w-7xl mx-auto px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Modulo</p>
            <h1 className="text-2xl font-bold text-gray-900">Luminaria Publica</h1>
            <p className="text-gray-400 text-sm mt-1">Catalogacion y seguimiento de unidades de alumbrado</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setMostrarImportar(true)}
              className="flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-all">
              📂 Importar Emlid
            </button>
            <button onClick={() => setMostrarFormulario(true)}
              className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:opacity-90"
              style={{ backgroundColor: '#2d6080', boxShadow: '0 4px 12px rgba(45,96,128,0.3)' }}>
              + Nueva luminaria
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="rounded-2xl p-5 text-white relative overflow-hidden col-span-1"
            style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)' }}>
            <div className="absolute right-0 bottom-0 w-24 h-24 rounded-full opacity-10 bg-white" style={{ transform: 'translate(30%,30%)' }} />
            <p className="text-3xl font-bold">{conteo.total}</p>
            <p className="text-white/60 text-xs mt-1">Total luminarias</p>
            <div className="mt-3 h-1 rounded-full bg-white/10">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: conteo.total > 0 ? (conteo.operativa/conteo.total*100)+'%' : '0%' }} />
            </div>
            <p className="text-white/40 text-xs mt-1">{conteo.total > 0 ? ((conteo.operativa/conteo.total)*100).toFixed(0) : 0}% operativas</p>
          </div>

          {[
            { key: 'operativa', label: 'Operativas', icon: '✅', color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)' },
            { key: 'falla', label: 'Con falla', icon: '⚠️', color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' },
            { key: 'mantenimiento', label: 'Mantenimiento', icon: '🔧', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
          ].map((item) => (
            <button key={item.key}
              onClick={() => setFiltroEstatus(filtroEstatus === item.key ? 'todos' : item.key)}
              className="rounded-2xl p-5 text-left transition-all hover:shadow-md"
              style={{
                backgroundColor: item.bg,
                border: '1px solid ' + (filtroEstatus === item.key ? item.color : item.border),
                boxShadow: filtroEstatus === item.key ? '0 0 0 2px ' + item.color + '30' : '',
              }}>
              <div className="flex items-start justify-between mb-2">
                <p className="text-2xl font-bold" style={{ color: item.color }}>{conteo[item.key as keyof typeof conteo]}</p>
                <span className="text-xl">{item.icon}</span>
              </div>
              <p className="text-xs text-gray-500">{item.label}</p>
              <div className="mt-3 h-1 rounded-full bg-gray-100">
                <div className="h-full rounded-full transition-all" style={{
                  width: conteo.total > 0 ? (conteo[item.key as keyof typeof conteo]/conteo.total*100)+'%' : '0%',
                  backgroundColor: item.color,
                }} />
              </div>
            </button>
          ))}
        </div>

        {/* Filtros */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input type="text" placeholder="Buscar por codigo, ubicacion o tipo..."
              value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={filtroEstatus} onChange={(e) => setFiltroEstatus(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none">
            <option value="todos">Todos los estatus</option>
            <option value="operativa">Operativa</option>
            <option value="falla">Falla</option>
            <option value="mantenimiento">Mantenimiento</option>
            <option value="fuera_de_servicio">Fuera de servicio</option>
          </select>
          <div className="flex bg-white border border-gray-200 rounded-xl overflow-hidden">
            <button onClick={() => setVista('grid')} className="px-3 py-2 transition-all"
              style={vista === 'grid' ? { backgroundColor: '#2d6080', color: 'white' } : { color: '#6b7280' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <rect x="3" y="3" width="8" height="8" rx="1"/>
                <rect x="13" y="3" width="8" height="8" rx="1"/>
                <rect x="3" y="13" width="8" height="8" rx="1"/>
                <rect x="13" y="13" width="8" height="8" rx="1"/>
              </svg>
            </button>
            <button onClick={() => setVista('lista')} className="px-3 py-2 transition-all"
              style={vista === 'lista' ? { backgroundColor: '#2d6080', color: 'white' } : { color: '#6b7280' }}>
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
            <p className="text-4xl mb-3">💡</p>
            <p className="text-gray-500 font-medium">No se encontraron luminarias</p>
            <button onClick={() => setMostrarFormulario(true)}
              className="mt-4 text-white text-sm font-medium px-4 py-2 rounded-xl" style={{ backgroundColor: '#2d6080' }}>
              + Nueva luminaria
            </button>
          </div>
        ) : vista === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtradas.map((lum) => {
              const est = ESTATUS_ESTILOS[lum.estatus] ?? ESTATUS_ESTILOS.operativa
              return (
                <div key={lum.id}
                  className="bg-white border border-gray-100 rounded-2xl overflow-hidden hover:shadow-lg transition-all cursor-pointer group"
                  onClick={() => setSeleccionada(lum)}>
                  {/* Foto o placeholder */}
                  <div className="h-36 relative overflow-hidden" style={{ backgroundColor: 'rgba(45,96,128,0.06)' }}>
                    {lum.foto_url ? (
                      <img src={lum.foto_url} alt={lum.codigo} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                        <span className="text-4xl opacity-30">{TIPO_ICONOS[lum.tipo] ?? '💡'}</span>
                        <p className="text-xs text-gray-300">Sin foto</p>
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${est.bg} ${est.text} border ${est.border} flex items-center gap-1`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                        {est.label}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-bold text-gray-900">{lum.codigo}</p>
                      <span className="text-sm">{TIPO_ICONOS[lum.tipo] ?? '💡'}</span>
                    </div>
                    <p className="text-xs text-gray-400 truncate">{lum.ubicacion}</p>
                    <p className="text-xs text-gray-300 mt-1 capitalize">{lum.tipo}</p>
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
                  <th className="text-left px-5 py-3">Codigo</th>
                  <th className="text-left px-5 py-3">Ubicacion</th>
                  <th className="text-left px-5 py-3">Tipo</th>
                  <th className="text-left px-5 py-3">Estatus</th>
                  <th className="text-left px-5 py-3">Registrado por</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((lum) => {
                  const est = ESTATUS_ESTILOS[lum.estatus] ?? ESTATUS_ESTILOS.operativa
                  return (
                    <tr key={lum.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => setSeleccionada(lum)}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          {lum.foto_url ? (
                            <img src={lum.foto_url} alt={lum.codigo} className="w-7 h-7 rounded-lg object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-sm flex-shrink-0">💡</div>
                          )}
                          <p className="text-gray-900 font-medium">{lum.codigo}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-gray-500 text-xs">{lum.ubicacion}</td>
                      <td className="px-5 py-3 text-gray-400 text-xs capitalize">{lum.tipo}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${est.bg} ${est.text} border ${est.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                          {est.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-400 text-xs">{lum.registrado_por || '—'}</td>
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

      {/* Modal detalle */}
      {seleccionada && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            {seleccionada.foto_url ? (
              <div className="h-48 overflow-hidden">
                <img src={seleccionada.foto_url} alt={seleccionada.codigo} className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-5xl" style={{ backgroundColor: 'rgba(45,96,128,0.06)' }}>
                💡
              </div>
            )}
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">{seleccionada.codigo}</h2>
                  <p className="text-sm text-gray-400">{seleccionada.ubicacion}</p>
                </div>
                <button onClick={() => setSeleccionada(null)} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Tipo</p>
                  <p className="text-sm font-medium text-gray-700 capitalize">{seleccionada.tipo}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Estatus</p>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${ESTATUS_ESTILOS[seleccionada.estatus]?.bg} ${ESTATUS_ESTILOS[seleccionada.estatus]?.text}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${ESTATUS_ESTILOS[seleccionada.estatus]?.dot}`} />
                    {ESTATUS_ESTILOS[seleccionada.estatus]?.label}
                  </span>
                </div>
                {seleccionada.registrado_por && (
                  <div className="col-span-2">
                    <p className="text-xs text-gray-400 mb-0.5">Registrado por</p>
                    <p className="text-sm font-medium text-gray-700">{seleccionada.registrado_por}</p>
                  </div>
                )}
                <div className="col-span-2">
                  <p className="text-xs text-gray-400 mb-0.5">Fecha registro</p>
                  <p className="text-sm font-medium text-gray-700">{new Date(seleccionada.created_at).toLocaleDateString('es-MX')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal nueva luminaria */}
      {mostrarFormulario && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-base font-semibold text-gray-900">Nueva luminaria</h2>
                <button onClick={() => setMostrarFormulario(false)} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
              </div>
              <div className="space-y-4">
                {/* Foto */}
                <label className="block w-full border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-gray-300 transition-colors">
                  <input type="file" accept="image/*" onChange={handleFoto} className="hidden" />
                  {fotoPreview ? (
                    <img src={fotoPreview} alt="Preview" className="w-full h-40 object-cover" />
                  ) : (
                    <div className="h-32 flex flex-col items-center justify-center gap-2">
                      <span className="text-3xl">📷</span>
                      <p className="text-xs text-gray-400">Toca para agregar foto</p>
                    </div>
                  )}
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Codigo *</label>
                    <input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                      placeholder="Ej. LUM-001"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Tipo</label>
                    <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="led">LED</option>
                      <option value="sodio">Sodio</option>
                      <option value="mercurio">Mercurio</option>
                      <option value="fluorescente">Fluorescente</option>
                      <option value="otro">Otro</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Ubicacion *</label>
                  <input value={form.ubicacion} onChange={(e) => setForm({ ...form, ubicacion: e.target.value })}
                    placeholder="Ej. Av. Juarez #23 esq. Hidalgo"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus</label>
                    <select value={form.estatus} onChange={(e) => setForm({ ...form, estatus: e.target.value })}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="operativa">Operativa</option>
                      <option value="falla">Falla</option>
                      <option value="mantenimiento">Mantenimiento</option>
                      <option value="fuera_de_servicio">Fuera de servicio</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Registrado por</label>
                    <input value={form.registrado_por} onChange={(e) => setForm({ ...form, registrado_por: e.target.value })}
                      placeholder="Nombre del tecnico"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Latitud</label>
                    <input type="number" step="0.000001" value={form.lat}
                      onChange={(e) => setForm({ ...form, lat: e.target.value })}
                      placeholder="Ej. 20.197234"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Longitud</label>
                    <input type="number" step="0.000001" value={form.lng}
                      onChange={(e) => setForm({ ...form, lng: e.target.value })}
                      placeholder="Ej. -98.241567"
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button onClick={() => setMostrarFormulario(false)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2.5 rounded-xl">
                    Cancelar
                  </button>
                  <button onClick={guardarLuminaria} disabled={guardando}
                    className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl disabled:opacity-50"
                    style={{ backgroundColor: '#2d6080' }}>
                    {guardando ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal importar */}
      {mostrarImportar && (
        <ImportarEmlid
          onImportar={async (puntos, lineas, archivoNombre) => {
            try {
              await guardarPuntosEmlid('luminarias', puntos, archivoNombre)
              await guardarLineasEmlid('luminarias', lineas, archivoNombre)
            } catch {
              console.error('Error al guardar datos Emlid')
            }
          }}
          onCerrar={() => setMostrarImportar(false)}
        />
      )}
    </div>
  )
}