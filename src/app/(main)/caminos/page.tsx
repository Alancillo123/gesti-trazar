'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Camino } from '@/types/camino'
import { getCaminos } from '@/lib/caminos'
import ImportarEmlid from '@/components/ImportarEmlid'
import { guardarPuntosEmlid, guardarLineasEmlid, getArchivosEmlid } from '@/lib/emlid'

const CONDICION_ESTILOS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  bueno:   { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' },
  regular: { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-500',   border: 'border-amber-200' },
  malo:    { bg: 'bg-orange-50',  text: 'text-orange-700',  dot: 'bg-orange-500',  border: 'border-orange-200' },
  critico: { bg: 'bg-red-50',     text: 'text-red-700',     dot: 'bg-red-500',     border: 'border-red-200' },
}

const SUPERFICIE_ICONOS: Record<string, string> = {
  asfalto: '⬛', concreto: '⬜', terraceria: '🟫', adoquin: '🔶', otro: '◽',
}

export default function CaminosPage() {
  const router = useRouter()
  const [caminos, setCaminos] = useState<Camino[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroCondicion, setFiltroCondicion] = useState('todos')
  const [seleccionado, setSeleccionado] = useState<Camino | null>(null)
  const [mostrarImportar, setMostrarImportar] = useState(false)
  const [archivosImportados, setArchivosImportados] = useState<{ nombre: string; puntos: number; lineas: number; fecha: string }[]>([])

  useEffect(() => {
    let activo = true

    const cargarDatos = async () => {
      try {
        const [cams, archivos] = await Promise.all([
          getCaminos(),
          getArchivosEmlid('caminos'),
        ])
        if (activo) {
          setCaminos(cams)
          setArchivosImportados(archivos)
        }
      } catch {
        console.error('Error al cargar datos')
      } finally {
        if (activo) setCargando(false)
      }
    }

    void cargarDatos()

    return () => {
      activo = false
    }
  }, [])

  const filtrados = caminos.filter((c) => {
    const coincide =
      c.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.tramo_inicio.toLowerCase().includes(busqueda.toLowerCase()) ||
      c.tramo_fin.toLowerCase().includes(busqueda.toLowerCase())
    const condicion = filtroCondicion === 'todos' || c.condicion === filtroCondicion
    return coincide && condicion
  })

  const conteo = {
    bueno: caminos.filter(c => c.condicion === 'bueno').length,
    regular: caminos.filter(c => c.condicion === 'regular').length,
    malo: caminos.filter(c => c.condicion === 'malo').length,
    critico: caminos.filter(c => c.condicion === 'critico').length,
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f8fafc' }}>
      <div className="max-w-7xl mx-auto px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Modulo</p>
            <h1 className="text-2xl font-bold text-gray-900">Caminos e Infraestructura</h1>
            <p className="text-gray-400 text-sm mt-1">Registro y seguimiento de tramos viales</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setMostrarImportar(true)}
              className="flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-all"
            >
              📂 Importar Emlid
            </button>
            <button
              onClick={() => router.push('/ops')}
              className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all"
              style={{ backgroundColor: '#2d6080' }}
            >
              🗺️ Trazar en mapa
            </button>
          </div>
        </div>

        {/* Banner mapa */}
        <div
          className="rounded-2xl p-4 mb-6 flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)' }}
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛣️</span>
            <div>
              <p className="text-white font-semibold text-sm">Trazar caminos en el mapa central</p>
              <p className="text-white/50 text-xs mt-0.5">Selecciona la capa Caminos y traza directamente sobre el mapa satelital</p>
            </div>
          </div>
          <button
            onClick={() => router.push('/ops')}
            className="text-white text-xs font-medium px-4 py-2 rounded-xl transition-all flex-shrink-0"
            style={{ backgroundColor: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }}
          >
            Ir al mapa
          </button>
        </div>

        {/* Contadores */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Buen estado', value: conteo.bueno, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
            { label: 'Regular', value: conteo.regular, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' },
            { label: 'Malo', value: conteo.malo, color: 'text-orange-500', bg: 'bg-orange-50', border: 'border-orange-100' },
            { label: 'Critico', value: conteo.critico, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100' },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => setFiltroCondicion(filtroCondicion === item.label.toLowerCase().replace(' ', '') ? 'todos' : item.label.toLowerCase().split(' ')[0])}
              className={`${item.bg} border ${item.border} rounded-2xl p-4 text-left transition-all hover:shadow-sm`}
            >
              <p className="text-xs text-gray-400 mb-1">{item.label}</p>
              <p className={`text-3xl font-bold ${item.color}`}>{item.value}</p>
            </button>
          ))}
        </div>

        <div className="flex gap-4">
          {/* Lista principal */}
          <div className="flex-1">
            {/* Filtros */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Buscar por nombre o tramo..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <select
                value={filtroCondicion}
                onChange={(e) => setFiltroCondicion(e.target.value)}
                className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none"
              >
                <option value="todos">Todas las condiciones</option>
                <option value="bueno">Bueno</option>
                <option value="regular">Regular</option>
                <option value="malo">Malo</option>
                <option value="critico">Critico</option>
              </select>
            </div>

            {/* Cards de caminos */}
            {cargando ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin" />
              </div>
            ) : filtrados.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
                <p className="text-4xl mb-3">🛣️</p>
                <p className="text-gray-500 font-medium">No se encontraron caminos</p>
                <p className="text-gray-400 text-sm mt-1">Traza caminos desde el mapa principal</p>
                <button
                  onClick={() => router.push('/ops')}
                  className="mt-4 text-white text-sm font-medium px-4 py-2 rounded-xl"
                  style={{ backgroundColor: '#2d6080' }}
                >
                  Ir al mapa
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filtrados.map((cam) => {
                  const est = CONDICION_ESTILOS[cam.condicion] ?? CONDICION_ESTILOS.regular
                  return (
                    <div
                      key={cam.id}
                      className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-md transition-all cursor-pointer group"
                      onClick={() => setSeleccionado(seleccionado?.id === cam.id ? null : cam)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${est.bg}`}
                          >
                            {SUPERFICIE_ICONOS[cam.tipo_superficie] ?? '◽'}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                              {cam.nombre}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {cam.tramo_inicio} → {cam.tramo_fin}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${est.bg} ${est.text} border ${est.border}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                                {cam.condicion}
                              </span>
                              <span className="text-xs text-gray-400 capitalize">{cam.tipo_superficie}</span>
                              {cam.longitud_metros && (
                                <span className="text-xs text-gray-400">{cam.longitud_metros} m</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <svg
                          className={`w-4 h-4 text-gray-300 transition-transform ${seleccionado?.id === cam.id ? 'rotate-180' : ''}`}
                          fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>

                      {/* Detalle expandido */}
                      {seleccionado?.id === cam.id && (
                        <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5">Superficie</p>
                            <p className="text-sm font-medium text-gray-700 capitalize">{cam.tipo_superficie}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5">Longitud</p>
                            <p className="text-sm font-medium text-gray-700">{cam.longitud_metros ? cam.longitud_metros + ' m' : '—'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-400 mb-0.5">Condicion</p>
                            <p className={`text-sm font-medium capitalize ${est.text}`}>{cam.condicion}</p>
                          </div>
                          {cam.observaciones && (
                            <div className="col-span-3">
                              <p className="text-xs text-gray-400 mb-0.5">Observaciones</p>
                              <p className="text-sm text-gray-600">{cam.observaciones}</p>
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

          {/* Panel lateral archivos Emlid */}
          {archivosImportados.length > 0 && (
            <div className="w-64 flex-shrink-0">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                Archivos Emlid
              </p>
              <div className="space-y-2">
                {archivosImportados.map((arch, i) => (
                  <div key={i} className="bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                    <div className="flex items-start gap-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-sm flex-shrink-0">
                        📄
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">{arch.nombre}</p>
                        <p className="text-xs text-gray-400">{arch.puntos} pts · {arch.lineas} lin</p>
                        <p className="text-xs text-gray-300">{arch.fecha}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal importar */}
      {mostrarImportar && (
        <ImportarEmlid
          onImportar={async (puntos, lineas, archivoNombre) => {
            try {
              await guardarPuntosEmlid('caminos', puntos, archivoNombre)
              await guardarLineasEmlid('caminos', lineas, archivoNombre)
              setArchivosImportados((prev) => [...prev, {
                nombre: archivoNombre ?? 'Sin nombre',
                puntos: puntos.length,
                lineas: lineas.length,
                fecha: new Date().toLocaleDateString('es-MX'),
              }])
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