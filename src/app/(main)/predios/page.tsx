'use client'

import { Fragment, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Geometry } from 'geojson'
import { createClient } from '@/lib/supabase/client'

interface Predio {
  id: string
  nombre: string
  propietario?: string
  clave_catastral?: string
  superficie_m2?: number
  perimetro_m?: number
  uso_suelo: string
  estatus: string
  coordenadas?: Geometry
  observaciones?: string
  created_at: string
}

const USO_COLORES: Record<string,string> = {
  habitacional:'#2d6080', comercial:'#f59e0b', agricola:'#10b981',
  industrial:'#6b7280', mixto:'#8b5cf6', otro:'#ef4444',
}
const USO_ICONOS: Record<string,string> = {
  habitacional:'🏠', comercial:'🏪', agricola:'🌾',
  industrial:'🏭', mixto:'🏘️', otro:'📍',
}

function fmtArea(m2:number): string {
  return m2>=10000?(m2/10000).toFixed(4)+' ha':m2.toFixed(2)+' m²'
}

function fmtDist(m:number): string {
  return m>=1000?(m/1000).toFixed(3)+' km':m.toFixed(2)+' m'
}

export default function PrediosPage() {
  const router = useRouter()
  const [predios, setPredios] = useState<Predio[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroUso, setFiltroUso] = useState('todos')
  const [seleccionado, setSeleccionado] = useState<Predio|null>(null)

  async function cargarPredios() {
    try {
      const s = createClient()
      const { data } = await s.from('predios').select('*').order('created_at',{ascending:false})
      setPredios(data??[])
    } catch { console.error('Error al cargar predios') } finally { setCargando(false) }
  }

  useEffect(()=>{
    const timer = window.setTimeout(() => { void cargarPredios() }, 0)
    return () => window.clearTimeout(timer)
  },[])

  const filtrados = predios.filter(p=>{
    const coincide =
      p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (p.propietario?.toLowerCase().includes(busqueda.toLowerCase())??false) ||
      (p.clave_catastral?.toLowerCase().includes(busqueda.toLowerCase())??false)
    const uso = filtroUso==='todos' || p.uso_suelo===filtroUso
    return coincide && uso
  })

  const superficieTotal = predios.reduce((sum,p)=>sum+(p.superficie_m2??0),0)

  const conteo = {
    total: predios.length,
    habitacional: predios.filter(p=>p.uso_suelo==='habitacional').length,
    agricola: predios.filter(p=>p.uso_suelo==='agricola').length,
    comercial: predios.filter(p=>p.uso_suelo==='comercial').length,
    industrial: predios.filter(p=>p.uso_suelo==='industrial').length,
  }

  return (
    <div className="min-h-screen" style={{backgroundColor:'#f8fafc'}}>
      <div className="max-w-7xl mx-auto px-8 py-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Modulo</p>
            <h1 className="text-2xl font-bold text-gray-900">Predios</h1>
            <p className="text-gray-400 text-sm mt-1">Registro catastral de predios de la comunidad</p>
          </div>
          <button onClick={()=>router.push('/ops')}
            className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-all hover:opacity-90"
            style={{backgroundColor:'#2d6080',boxShadow:'0 4px 12px rgba(45,96,128,0.3)'}}>
            🗺️ Trazar en mapa
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-5 gap-4 mb-6">
          <div className="col-span-2 rounded-2xl p-5 text-white relative overflow-hidden"
            style={{background:'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)'}}>
            <div className="absolute right-0 bottom-0 w-24 h-24 rounded-full opacity-10 bg-white" style={{transform:'translate(30%,30%)'}}/>
            <p className="text-3xl font-bold">{conteo.total}</p>
            <p className="text-white/60 text-xs mt-1">Total predios</p>
            {superficieTotal>0 && <p className="text-white/30 text-xs mt-2">{fmtArea(superficieTotal)} totales</p>}
          </div>
          {[
            {label:'Habitacional', value:conteo.habitacional, icon:'🏠', color:'#2d6080', key:'habitacional'},
            {label:'Agricola', value:conteo.agricola, icon:'🌾', color:'#10b981', key:'agricola'},
            {label:'Comercial', value:conteo.comercial, icon:'🏪', color:'#f59e0b', key:'comercial'},
            {label:'Industrial', value:conteo.industrial, icon:'🏭', color:'#6b7280', key:'industrial'},
          ].map((s,i)=>(
            <button key={i}
              onClick={()=>setFiltroUso(filtroUso===s.key?'todos':s.key)}
              className="rounded-2xl p-4 text-left transition-all hover:shadow-md"
              style={{backgroundColor:s.color+'10',border:'1px solid '+(filtroUso===s.key?s.color:s.color+'30'),boxShadow:filtroUso===s.key?'0 0 0 2px '+s.color+'30':''}}>
              <div className="flex items-start justify-between mb-1">
                <p className="text-2xl font-bold" style={{color:s.color}}>{s.value}</p>
                <span className="text-xl">{s.icon}</span>
              </div>
              <p className="text-xs text-gray-500">{s.label}</p>
            </button>
          ))}
        </div>

        {/* Banner ir al mapa */}
        <div className="rounded-2xl p-4 mb-6 flex items-center justify-between"
          style={{background:'linear-gradient(135deg, #0e1c26 0%, #2d6080 100%)'}}>
          <div className="flex items-center gap-3">
            <span className="text-2xl">📐</span>
            <div>
              <p className="text-white font-semibold text-sm">Trazar predios en el Centro de Operaciones</p>
              <p className="text-white/50 text-xs mt-0.5">Selecciona la capa Predios en el mapa para trazar polígonos, líneas y puntos con medición automática</p>
            </div>
          </div>
          <button onClick={()=>router.push('/ops')}
            className="text-white text-xs font-medium px-4 py-2 rounded-xl flex-shrink-0 transition-all"
            style={{backgroundColor:'rgba(255,255,255,0.15)',border:'1px solid rgba(255,255,255,0.2)'}}>
            Ir al mapa
          </button>
        </div>

        {/* Filtros */}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input type="text" placeholder="Buscar por nombre, propietario o clave catastral..."
              value={busqueda} onChange={e=>setBusqueda(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
          <select value={filtroUso} onChange={e=>setFiltroUso(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-700 focus:outline-none">
            <option value="todos">Todos los usos</option>
            <option value="habitacional">Habitacional</option>
            <option value="comercial">Comercial</option>
            <option value="agricola">Agricola</option>
            <option value="industrial">Industrial</option>
            <option value="mixto">Mixto</option>
            <option value="otro">Otro</option>
          </select>
        </div>

        {/* Lista */}
        {cargando ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin"/>
          </div>
        ) : filtrados.length===0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
            <p className="text-4xl mb-3">📐</p>
            <p className="text-gray-500 font-medium">No se encontraron predios</p>
            <p className="text-gray-400 text-sm mt-1">Traza predios desde el Centro de Operaciones</p>
            <button onClick={()=>router.push('/ops')}
              className="mt-4 text-white text-sm font-medium px-4 py-2 rounded-xl" style={{backgroundColor:'#2d6080'}}>
              Ir al mapa
            </button>
          </div>
        ) : (
          <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Predio</th>
                  <th className="text-left px-5 py-3">Propietario</th>
                  <th className="text-left px-5 py-3">Clave</th>
                  <th className="text-left px-5 py-3">Superficie</th>
                  <th className="text-left px-5 py-3">Perimetro</th>
                  <th className="text-left px-5 py-3">Uso</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map(predio=>{
                  const color = USO_COLORES[predio.uso_suelo]??'#2d6080'
                  const activo = seleccionado?.id===predio.id
                  return (
                    <Fragment key={predio.id}>
                      <tr key={predio.id}
                        className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                        style={activo?{backgroundColor:'rgba(45,96,128,0.04)'}:{}}
                        onClick={()=>setSeleccionado(activo?null:predio)}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0" style={{backgroundColor:color+'15'}}>{USO_ICONOS[predio.uso_suelo]??'📍'}</div>
                            <p className="text-gray-900 font-medium">{predio.nombre}</p>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-xs">{predio.propietario||'—'}</td>
                        <td className="px-5 py-3 text-gray-400 text-xs font-mono">{predio.clave_catastral||'—'}</td>
                        <td className="px-5 py-3">
                          {predio.superficie_m2?(
                            <div>
                              <p className="text-sm font-bold" style={{color}}>{fmtArea(predio.superficie_m2)}</p>
                              <p className="text-xs text-gray-400">{predio.superficie_m2.toFixed(2)} m²</p>
                            </div>
                          ):<span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-5 py-3 text-gray-500 text-sm">{predio.perimetro_m?fmtDist(predio.perimetro_m):'—'}</td>
                        <td className="px-5 py-3">
                          <span className="text-xs px-2 py-0.5 rounded-full capitalize" style={{backgroundColor:color+'15',color}}>{predio.uso_suelo}</span>
                        </td>
                        <td className="px-5 py-3">
                          <button onClick={e=>{ e.stopPropagation(); router.push('/ops') }}
                            className="text-xs font-medium hover:opacity-70" style={{color:'#2d6080'}}>
                            🗺️ Ver
                          </button>
                        </td>
                      </tr>
                      {activo && (
                        <tr key={predio.id+'-detail'} className="border-b border-gray-100">
                          <td colSpan={7} className="px-5 py-4 bg-gray-50">
                            <div className="grid grid-cols-4 gap-4">
                              {predio.superficie_m2&&(
                                <>
                                  <div><p className="text-xs text-gray-400 mb-0.5">En hectareas</p><p className="text-sm font-bold" style={{color}}>{(predio.superficie_m2/10000).toFixed(4)} ha</p></div>
                                  <div><p className="text-xs text-gray-400 mb-0.5">En acres</p><p className="text-sm font-bold" style={{color}}>{(predio.superficie_m2*0.000247105).toFixed(4)} acres</p></div>
                                  <div><p className="text-xs text-gray-400 mb-0.5">En m²</p><p className="text-sm font-bold" style={{color}}>{predio.superficie_m2.toFixed(2)} m²</p></div>
                                </>
                              )}
                              {predio.observaciones&&<div className="col-span-4"><p className="text-xs text-gray-400 mb-0.5">Observaciones</p><p className="text-sm text-gray-600">{predio.observaciones}</p></div>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}