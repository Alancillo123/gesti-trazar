'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import RolGuard from '@/components/RolGuard'
import FormularioCobro from '@/components/cobros/FormularioCobro'
import { Cobro, EstatusCobro } from '@/types/cobro'

const ESTATUS_ESTILOS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  pagado:    { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' },
  pendiente: { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-400',   border: 'border-amber-200' },
  vencido:   { bg: 'bg-red-50',     text: 'text-red-700',     dot: 'bg-red-500',     border: 'border-red-200' },
}

const CONCEPTO_ICONOS: Record<string, string> = {
  cuota_mantenimiento: '🔧',
  servicio_agua: '💧',
  limpieza: '🧹',
  alumbrado: '💡',
  otro: '📋',
}

const CONCEPTO_LABELS: Record<string, string> = {
  cuota_mantenimiento: 'Mantenimiento',
  servicio_agua: 'Agua',
  limpieza: 'Limpieza',
  alumbrado: 'Alumbrado',
  otro: 'Otro',
}

export default function CobrosPage() {
  const [cobros, setCobros] = useState<Cobro[]>([])
  const [cargando, setCargando] = useState(true)
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstatus, setFiltroEstatus] = useState('todos')
  const [filtroConcepto, setFiltroConcepto] = useState('todos')
  const [seleccionado, setSeleccionado] = useState<Cobro | null>(null)

  useEffect(() => {
    let activo = true

    const cargarCobros = async () => {
      try {
        const supabase = createClient()
        const { data } = await supabase
          .from('cobros')
          .select('*')
          .order('created_at', { ascending: false })
        if (activo) {
          setCobros((data ?? []) as Cobro[])
        }
      } catch {
        console.error('Error al cargar cobros')
      } finally {
        if (activo) {
          setCargando(false)
        }
      }
    }

    void cargarCobros()

    return () => {
      activo = false
    }
  }, [])

  async function agregarCobro(nuevo: Omit<Cobro, 'id' | 'created_at'>) {
    try {
      const supabase = createClient()
      const { data } = await supabase.from('cobros').insert([nuevo]).select().single()
      if (data) setCobros((prev) => [data, ...prev])
      setMostrarFormulario(false)
    } catch {
      console.error('Error al guardar cobro')
    }
  }

  async function cambiarEstatus(id: string, nuevoEstatus: EstatusCobro) {
    const supabase = createClient()
    await supabase.from('cobros').update({
      estatus: nuevoEstatus,
      fecha_pago: nuevoEstatus === 'pagado' ? new Date().toISOString().split('T')[0] : null,
    }).eq('id', id)
    setCobros((prev) => prev.map((c) => c.id === id ? { ...c, estatus: nuevoEstatus } : c))
    if (seleccionado?.id === id) setSeleccionado((prev) => prev ? { ...prev, estatus: nuevoEstatus } : null)
  }

  const filtrados = cobros.filter((c) => {
    const coincide =
      c.titular?.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.direccion?.toLowerCase().includes(busqueda.toLowerCase())
    const estatus = filtroEstatus === 'todos' || c.estatus === filtroEstatus
    const concepto = filtroConcepto === 'todos' || c.concepto === filtroConcepto
    return coincide && estatus && concepto
  })

  const totalMonto = cobros.reduce((sum, c) => sum + (c.monto ?? 0), 0)
  const montoCobrado = cobros.filter(c => c.estatus === 'pagado').reduce((sum, c) => sum + (c.monto ?? 0), 0)
  const montoPendiente = cobros.filter(c => c.estatus !== 'pagado').reduce((sum, c) => sum + (c.monto ?? 0), 0)

  const conteo = {
    pagado: cobros.filter(c => c.estatus === 'pagado').length,
    pendiente: cobros.filter(c => c.estatus === 'pendiente').length,
    vencido: cobros.filter(c => c.estatus === 'vencido').length,
  }

  const porcentajeCobrado = totalMonto > 0 ? (montoCobrado / totalMonto) * 100 : 0

  return (
    <RolGuard rolRequerido="admin">
    <div className="min-h-screen" style={{ backgroundColor: '#f8fafc' }}>
      <div className="max-w-7xl mx-auto px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Modulo · Admin</p>
            <h1 className="text-2xl font-bold text-gray-900">Cobros Administrativos</h1>
            <p className="text-gray-400 text-sm mt-1">Control de pagos y adeudos comunitarios</p>
          </div>
          <button
            onClick={() => setMostrarFormulario(true)}
            className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:opacity-90"
            style={{ backgroundColor: '#2d6080', boxShadow: '0 4px 12px rgba(45,96,128,0.3)' }}
          >
            + Nuevo cobro
          </button>
        </div>

        {/* Stats principales */}
        <div className="grid grid-cols-3 gap-4 mb-4">
          {/* Total recaudado */}
          <div
            className="col-span-1 rounded-2xl p-6 text-white relative overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)' }}
          >
            <div className="absolute right-0 bottom-0 w-32 h-32 rounded-full opacity-10"
              style={{ background: 'white', transform: 'translate(30%, 30%)' }} />
            <p className="text-xs text-white/50 uppercase tracking-widest mb-2">Total recaudado</p>
            <p className="text-3xl font-bold mb-1">${montoCobrado.toLocaleString('es-MX')}</p>
            <p className="text-white/40 text-xs">de ${totalMonto.toLocaleString('es-MX')} total</p>
            <div className="mt-4 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-1000"
                style={{ width: porcentajeCobrado + '%' }}
              />
            </div>
            <p className="text-white/50 text-xs mt-1">{porcentajeCobrado.toFixed(1)}% cobrado</p>
          </div>

          {/* Pendiente */}
          <div className="rounded-2xl p-6 bg-amber-50 border border-amber-100 relative overflow-hidden">
            <div className="absolute right-3 top-3 text-3xl opacity-20">⏳</div>
            <p className="text-xs text-amber-600/60 uppercase tracking-widest mb-2">Por cobrar</p>
            <p className="text-3xl font-bold text-amber-700">${montoPendiente.toLocaleString('es-MX')}</p>
            <p className="text-amber-600/50 text-xs mt-1">{conteo.pendiente + conteo.vencido} cobros pendientes</p>
            <div className="flex items-center gap-3 mt-4">
              <div>
                <p className="text-lg font-bold text-amber-600">{conteo.pendiente}</p>
                <p className="text-xs text-amber-600/50">Pendientes</p>
              </div>
              <div className="w-px h-8 bg-amber-200" />
              <div>
                <p className="text-lg font-bold text-red-500">{conteo.vencido}</p>
                <p className="text-xs text-red-400/70">Vencidos</p>
              </div>
            </div>
          </div>

          {/* Pagados */}
          <div className="rounded-2xl p-6 bg-emerald-50 border border-emerald-100 relative overflow-hidden">
            <div className="absolute right-3 top-3 text-3xl opacity-20">✅</div>
            <p className="text-xs text-emerald-600/60 uppercase tracking-widest mb-2">Pagados</p>
            <p className="text-3xl font-bold text-emerald-700">{conteo.pagado}</p>
            <p className="text-emerald-600/50 text-xs mt-1">cobros completados</p>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-emerald-600/60 mb-1">
                <span>Progreso</span>
                <span>{cobros.length > 0 ? ((conteo.pagado / cobros.length) * 100).toFixed(0) : 0}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-1000"
                  style={{ width: cobros.length > 0 ? (conteo.pagado / cobros.length * 100) + '%' : '0%' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Buscar por titular o direccion..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select value={filtroEstatus} onChange={(e) => setFiltroEstatus(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none">
            <option value="todos">Todos los estatus</option>
            <option value="pagado">Pagado</option>
            <option value="pendiente">Pendiente</option>
            <option value="vencido">Vencido</option>
          </select>
          <select value={filtroConcepto} onChange={(e) => setFiltroConcepto(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none">
            <option value="todos">Todos los conceptos</option>
            <option value="cuota_mantenimiento">Mantenimiento</option>
            <option value="servicio_agua">Agua</option>
            <option value="limpieza">Limpieza</option>
            <option value="alumbrado">Alumbrado</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        <div className="flex gap-4">
          {/* Lista cobros */}
          <div className="flex-1">
            {cargando ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin" />
              </div>
            ) : filtrados.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
                <p className="text-4xl mb-3">💰</p>
                <p className="text-gray-500 font-medium">No se encontraron cobros</p>
                <button onClick={() => setMostrarFormulario(true)}
                  className="mt-4 text-white text-sm font-medium px-4 py-2 rounded-xl" style={{ backgroundColor: '#2d6080' }}>
                  + Nuevo cobro
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {filtrados.map((cobro) => {
                  const est = ESTATUS_ESTILOS[cobro.estatus] ?? ESTATUS_ESTILOS.pendiente
                  const activo = seleccionado?.id === cobro.id
                  return (
                    <div
                      key={cobro.id}
                      className="bg-white border rounded-2xl transition-all cursor-pointer"
                      style={{ borderColor: activo ? '#2d6080' : '#f3f4f6', boxShadow: activo ? '0 0 0 2px rgba(45,96,128,0.15)' : '' }}
                      onClick={() => setSeleccionado(activo ? null : cobro)}
                    >
                      <div className="flex items-center gap-4 p-4">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0"
                          style={{ backgroundColor: 'rgba(45,96,128,0.08)' }}
                        >
                          {CONCEPTO_ICONOS[cobro.concepto] ?? '📋'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-gray-900 truncate">{cobro.titular}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${est.bg} ${est.text} border ${est.border} flex items-center gap-1`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                              {cobro.estatus}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5 truncate">
                            {cobro.direccion} · {CONCEPTO_LABELS[cobro.concepto] ?? cobro.concepto}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-base font-bold text-gray-900">${cobro.monto?.toLocaleString('es-MX')}</p>
                          <p className="text-xs text-gray-400">{new Date(cobro.fecha_emision).toLocaleDateString('es-MX')}</p>
                        </div>
                      </div>

                      {/* Detalle expandido */}
                      {activo && (
                        <div className="px-4 pb-4 pt-0 border-t border-gray-50 mt-0">
                          <div className="grid grid-cols-3 gap-4 mb-4 pt-3">
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Concepto</p>
                              <p className="text-sm font-medium text-gray-700">{CONCEPTO_LABELS[cobro.concepto] ?? cobro.concepto}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Emision</p>
                              <p className="text-sm font-medium text-gray-700">{new Date(cobro.fecha_emision).toLocaleDateString('es-MX')}</p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-400 mb-0.5">Pago</p>
                              <p className="text-sm font-medium text-gray-700">
                                {cobro.fecha_pago ? new Date(cobro.fecha_pago).toLocaleDateString('es-MX') : '—'}
                              </p>
                            </div>
                            {cobro.observaciones && (
                              <div className="col-span-3">
                                <p className="text-xs text-gray-400 mb-0.5">Observaciones</p>
                                <p className="text-sm text-gray-600">{cobro.observaciones}</p>
                              </div>
                            )}
                          </div>
                          {cobro.estatus !== 'pagado' && (
                            <div className="flex gap-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); cambiarEstatus(cobro.id, 'pagado') }}
                                className="flex-1 text-xs font-medium py-2 rounded-xl text-white transition-all"
                                style={{ backgroundColor: '#10b981' }}
                              >
                                Marcar como pagado
                              </button>
                              {cobro.estatus === 'pendiente' && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); cambiarEstatus(cobro.id, 'vencido') }}
                                  className="flex-1 text-xs font-medium py-2 rounded-xl text-white bg-red-400 transition-all"
                                >
                                  Marcar vencido
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Panel resumen por concepto */}
          <div className="w-56 flex-shrink-0 space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Por concepto</p>
            {Object.entries(CONCEPTO_LABELS).map(([key, label]) => {
              const total = cobros.filter(c => c.concepto === key).length
              if (total === 0) return null
              const pagados = cobros.filter(c => c.concepto === key && c.estatus === 'pagado').length
              return (
                <div key={key} className="bg-white border border-gray-100 rounded-xl p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span>{CONCEPTO_ICONOS[key]}</span>
                    <p className="text-xs font-medium text-gray-700">{label}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                    <span>{pagados}/{total} pagados</span>
                    <span>{total > 0 ? ((pagados/total)*100).toFixed(0) : 0}%</span>
                  </div>
                  <div className="h-1 rounded-full bg-gray-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: total > 0 ? (pagados/total*100)+'%' : '0%' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Modal formulario */}
      {mostrarFormulario && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <FormularioCobro onGuardar={agregarCobro} onCancelar={() => setMostrarFormulario(false)} />
        </div>
      )}
    </div>
    </RolGuard>
  )
}