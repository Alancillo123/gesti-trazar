'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ElementoHidraulico, MaterialTubo, TipoElemento, TipoRed, Tuberia } from '@/types/agua'
import { crearElemento, crearTuberia, getElementos, getTuberias } from '@/lib/agua'
import { getArchivosEmlid, guardarLineasEmlid, guardarPuntosEmlid } from '@/lib/emlid'
import ImportarEmlid from '@/components/ImportarEmlid'

type Tab = 'tuberias' | 'elementos' | 'archivos'
type FiltroRed = TipoRed | 'todos'
type Archivo = { nombre: string; puntos: number; lineas: number; fecha: string }

const ESTATUS: Record<string, [string, string, string, string]> = {
  activo: ['bg-emerald-50', 'text-emerald-700', 'bg-emerald-500', 'border-emerald-200'],
  inactivo: ['bg-gray-100', 'text-gray-500', 'bg-gray-400', 'border-gray-200'],
  en_reparacion: ['bg-amber-50', 'text-amber-700', 'bg-amber-400', 'border-amber-200'],
  en_mantenimiento: ['bg-amber-50', 'text-amber-700', 'bg-amber-400', 'border-amber-200'],
}
const ICONOS: Record<TipoElemento, string> = { valvula: '🔵', compuerta: '🟤', hidrante: '🔴', caja_valvulas: '🟦', pozo_visita: '⚫', descarga: '🟠', otro: '⚪' }
const COLORES: Record<MaterialTubo, string> = { pvc: '#2d6080', concreto: '#6b7280', asbesto_cemento: '#92400e', hierro_ductil: '#374151', polietileno: '#059669', otro: '#8b5cf6' }
const INPUT = 'w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

function tuberiaInicial() {
  return { nombre: '', tipo_red: 'agua_potable' as TipoRed, material: 'pvc' as MaterialTubo, diametro_mm: '', longitud_metros: '', anio_instalacion: '', estatus: 'activo' as Tuberia['estatus'], observaciones: '', coordenadas: [] as [number, number][] }
}
function elementoInicial() {
  return { nombre: '', tipo_elemento: 'valvula' as TipoElemento, tipo_red: 'agua_potable' as TipoRed, descripcion: '', estatus: 'activo' as ElementoHidraulico['estatus'], lat: 0, lng: 0 }
}

export default function AguaPage() {
  const router = useRouter()
  const [tuberias, setTuberias] = useState<Tuberia[]>([])
  const [elementos, setElementos] = useState<ElementoHidraulico[]>([])
  const [archivos, setArchivos] = useState<Archivo[]>([])
  const [cargando, setCargando] = useState(true)
  const [tab, setTab] = useState<Tab>('tuberias')
  const [busqueda, setBusqueda] = useState('')
  const [filtroRed, setFiltroRed] = useState<FiltroRed>('todos')
  const [soloActivas, setSoloActivas] = useState(false)
  const [seleccionada, setSeleccionada] = useState<Tuberia | null>(null)
  const [mostrarImportar, setMostrarImportar] = useState(false)
  const [mostrarFormTuberia, setMostrarFormTuberia] = useState(false)
  const [mostrarFormElemento, setMostrarFormElemento] = useState(false)
  const [formTuberia, setFormTuberia] = useState(tuberiaInicial)
  const [formElemento, setFormElemento] = useState(elementoInicial)

  useEffect(() => {
    async function cargarDatos() {
      try {
        const [tubs, elems, imported] = await Promise.all([getTuberias(), getElementos(), getArchivosEmlid('agua')])
        setTuberias(tubs); setElementos(elems); setArchivos(imported)
      } catch { console.error('Error al cargar datos de agua') } finally { setCargando(false) }
    }
    void cargarDatos()
  }, [])

  async function guardarTuberia() {
    if (!formTuberia.nombre.trim()) return
    try {
      const nueva = await crearTuberia({ ...formTuberia, diametro_mm: formTuberia.diametro_mm ? Number(formTuberia.diametro_mm) : undefined, longitud_metros: formTuberia.longitud_metros ? Number(formTuberia.longitud_metros) : undefined, anio_instalacion: formTuberia.anio_instalacion ? Number(formTuberia.anio_instalacion) : undefined })
      setTuberias((actuales) => [...actuales, nueva]); setFormTuberia(tuberiaInicial()); setMostrarFormTuberia(false)
    } catch { console.error('Error al guardar tuberia') }
  }
  async function guardarElemento() {
    if (!formElemento.nombre.trim()) return
    try {
      const nuevo = await crearElemento(formElemento)
      setElementos((actuales) => [...actuales, nuevo]); setFormElemento(elementoInicial()); setMostrarFormElemento(false)
    } catch { console.error('Error al guardar elemento') }
  }
  function activarRed(red: FiltroRed) { setTab('tuberias'); setSoloActivas(false); setFiltroRed((actual) => actual === red ? 'todos' : red) }
  function activarActivas() { setTab('tuberias'); setSoloActivas((actual) => !actual) }

  const conteo = { agua: tuberias.filter((t) => t.tipo_red === 'agua_potable').length, drenaje: tuberias.filter((t) => t.tipo_red === 'drenaje').length, activas: tuberias.filter((t) => t.estatus === 'activo').length }
  const porcentaje = tuberias.length ? (conteo.activas / tuberias.length) * 100 : 0
  const filtradas = tuberias.filter((t) => t.nombre.toLowerCase().includes(busqueda.toLowerCase()) && (filtroRed === 'todos' || t.tipo_red === filtroRed) && (!soloActivas || t.estatus === 'activo'))

  return <div className="min-h-screen bg-slate-50"><main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row"><div><p className="mb-1 text-xs font-semibold uppercase tracking-widest text-gray-400">Modulo</p><h1 className="text-2xl font-bold text-gray-900">Agua Potable y Drenaje</h1><p className="mt-1 text-sm text-gray-400">Infraestructura hidraulica de la comunidad</p></div><div className="flex gap-2"><button onClick={() => setMostrarImportar(true)} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">📂 Importar Emlid</button><button onClick={() => router.push('/ops')} className="rounded-xl px-4 py-2.5 text-sm font-medium text-white" style={{ backgroundColor: '#2d6080' }}>🗺️ Ver en mapa</button></div></header>

    <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5"><div className="rounded-2xl p-5 text-white sm:col-span-2" style={{ background: 'linear-gradient(135deg, #0e1c26, #2d6080)' }}><div className="flex items-end justify-between"><div><p className="text-3xl font-bold">{tuberias.length}</p><p className="mt-1 text-xs text-white/60">Tuberias totales</p></div><span className="text-4xl opacity-30">〰</span></div><div className="mt-3 h-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${porcentaje}%` }} /></div><p className="mt-1 text-xs text-white/40">{porcentaje.toFixed(0)}% activas</p></div>
      <Stat label="Agua Potable" value={conteo.agua} icon="💧" color="#2d6080" background="rgba(45,96,128,.08)" active={filtroRed === 'agua_potable'} onClick={() => activarRed('agua_potable')} /><Stat label="Drenaje" value={conteo.drenaje} icon="🟤" color="#92400e" background="rgba(146,64,14,.08)" active={filtroRed === 'drenaje'} onClick={() => activarRed('drenaje')} /><Stat label="Elementos" value={elementos.length} icon="🔧" color="#8b5cf6" background="rgba(139,92,246,.08)" active={tab === 'elementos'} onClick={() => setTab('elementos')} /><Stat label="Activas" value={conteo.activas} icon="✅" color="#10b981" background="rgba(16,185,129,.08)" active={soloActivas} onClick={activarActivas} />
    </section>

    <section className="mb-6 flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center" style={{ background: 'linear-gradient(135deg, #0e1c26, #2d6080)' }}><div className="flex items-center gap-3"><span className="text-2xl">🗺️</span><div><p className="text-sm font-semibold text-white">Trazar tuberias y elementos en el mapa central</p><p className="mt-0.5 text-xs text-white/50">Selecciona la capa de Agua Potable, Drenaje o Valvulas para trazar directamente</p></div></div><button onClick={() => router.push('/ops')} className="shrink-0 rounded-xl border border-white/20 bg-white/15 px-4 py-2 text-xs font-medium text-white">Ir al mapa</button></section>

    <nav className="mb-5 flex flex-wrap gap-2">{([{ key: 'tuberias', label: 'Tuberias', count: tuberias.length, icon: '〰' }, { key: 'elementos', label: 'Elementos hidraulicos', count: elementos.length, icon: '🔧' }, { key: 'archivos', label: 'Archivos Emlid', count: archivos.length, icon: '📄' }] as const).map((item) => <button key={item.key} onClick={() => setTab(item.key)} className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium" style={tab === item.key ? { backgroundColor: '#2d6080', color: 'white' } : { backgroundColor: 'white', color: '#6b7280', border: '1px solid #e5e7eb' }}><span>{item.icon}</span>{item.label}<span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">{item.count}</span></button>)}</nav>

    {tab === 'tuberias' && <section><div className="mb-4 flex flex-col gap-3 lg:flex-row"><input type="search" placeholder="Buscar tuberia..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={`${INPUT} flex-1 bg-white`} /><select value={filtroRed} onChange={(e) => { setFiltroRed(e.target.value as FiltroRed); setSoloActivas(false) }} className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700"><option value="todos">Todas las redes</option><option value="agua_potable">Agua potable</option><option value="drenaje">Drenaje</option></select><button onClick={() => setMostrarFormTuberia(true)} className="rounded-xl px-4 py-2.5 text-xs font-medium text-white" style={{ backgroundColor: '#2d6080' }}>+ Nueva tuberia</button></div>
      {cargando ? <div className="py-20 text-center text-gray-400">Cargando...</div> : filtradas.length === 0 ? <Empty icon="💧" title="No hay tuberias registradas" text="Traza tuberias desde el mapa o agrega una manualmente" action={() => router.push('/ops')} label="Ir al mapa" /> : <div className="space-y-2">{filtradas.map((t) => <TuberiaCard key={t.id} tuberia={t} abierta={seleccionada?.id === t.id} onClick={() => setSeleccionada(seleccionada?.id === t.id ? null : t)} />)}</div>}</section>}
    {tab === 'elementos' && <section><div className="mb-4 flex justify-between"><p className="text-sm text-gray-500">{elementos.length} elementos registrados</p><button onClick={() => setMostrarFormElemento(true)} className="rounded-xl px-4 py-2 text-xs font-medium text-white" style={{ backgroundColor: '#8b5cf6' }}>+ Nuevo elemento</button></div>{elementos.length === 0 ? <Empty icon="🔧" title="No hay elementos registrados" text="Coloca elementos desde el mapa principal" action={() => router.push('/ops')} label="Ir al mapa" /> : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{elementos.map((e) => <ElementoCard key={e.id} elemento={e} />)}</div>}</section>}
    {tab === 'archivos' && <section>{archivos.length === 0 ? <Empty icon="📄" title="No hay archivos importados" text="Importa los puntos y lineas levantados con Emlid." action={() => setMostrarImportar(true)} label="Importar archivo Emlid" /> : <div className="grid gap-4 md:grid-cols-3">{archivos.map((a, index) => <article key={`${a.nombre}-${index}`} className="rounded-2xl border border-gray-100 bg-white p-4"><div className="mb-3 flex gap-3"><span className="text-2xl">📄</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-gray-900">{a.nombre}</p><p className="text-xs text-gray-300">{a.fecha}</p></div></div><div className="grid grid-cols-2 border-t border-gray-50 pt-3 text-center"><Count label="Puntos" value={a.puntos} color="#2d6080" /><Count label="Lineas" value={a.lineas} color="#8b5cf6" /></div></article>)}</div>}</section>}
  </main>
  {mostrarImportar && <ImportarEmlid onImportar={async (puntos, lineas, nombre) => { try { await guardarPuntosEmlid('agua', puntos, nombre); await guardarLineasEmlid('agua', lineas, nombre); setArchivos((actuales) => [...actuales, { nombre: nombre ?? 'Sin nombre', puntos: puntos.length, lineas: lineas.length, fecha: new Date().toLocaleDateString('es-MX') }]); setMostrarImportar(false) } catch { console.error('Error al guardar datos Emlid') } }} onCerrar={() => setMostrarImportar(false)} />}
  {mostrarFormTuberia && <Modal title="Nueva tuberia" close={() => setMostrarFormTuberia(false)}><div className="space-y-4"><Field label="Nombre *"><input value={formTuberia.nombre} onChange={(e) => setFormTuberia({ ...formTuberia, nombre: e.target.value })} className={INPUT} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Tipo de red"><select value={formTuberia.tipo_red} onChange={(e) => setFormTuberia({ ...formTuberia, tipo_red: e.target.value as TipoRed })} className={INPUT}><option value="agua_potable">Agua potable</option><option value="drenaje">Drenaje</option></select></Field><Field label="Material"><select value={formTuberia.material} onChange={(e) => setFormTuberia({ ...formTuberia, material: e.target.value as MaterialTubo })} className={INPUT}>{Object.keys(COLORES).map((material) => <option key={material} value={material}>{material.replace('_', ' ')}</option>)}</select></Field></div><div className="grid grid-cols-2 gap-3"><Field label="Diametro (mm)"><input type="number" value={formTuberia.diametro_mm} onChange={(e) => setFormTuberia({ ...formTuberia, diametro_mm: e.target.value })} className={INPUT} /></Field><Field label="Longitud (m)"><input type="number" value={formTuberia.longitud_metros} onChange={(e) => setFormTuberia({ ...formTuberia, longitud_metros: e.target.value })} className={INPUT} /></Field></div><Field label="Estatus"><select value={formTuberia.estatus} onChange={(e) => setFormTuberia({ ...formTuberia, estatus: e.target.value as Tuberia['estatus'] })} className={INPUT}><option value="activo">Activo</option><option value="inactivo">Inactivo</option><option value="en_reparacion">En reparacion</option></select></Field><Field label="Observaciones"><textarea value={formTuberia.observaciones} onChange={(e) => setFormTuberia({ ...formTuberia, observaciones: e.target.value })} className={INPUT} rows={2} /></Field><Buttons cancel={() => setMostrarFormTuberia(false)} save={guardarTuberia} color="#2d6080" /></div></Modal>}
  {mostrarFormElemento && <Modal title="Nuevo elemento hidraulico" close={() => setMostrarFormElemento(false)}><div className="space-y-4"><Field label="Nombre *"><input value={formElemento.nombre} onChange={(e) => setFormElemento({ ...formElemento, nombre: e.target.value })} className={INPUT} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Tipo"><select value={formElemento.tipo_elemento} onChange={(e) => setFormElemento({ ...formElemento, tipo_elemento: e.target.value as TipoElemento })} className={INPUT}>{Object.keys(ICONOS).map((tipo) => <option key={tipo} value={tipo}>{tipo.replace('_', ' ')}</option>)}</select></Field><Field label="Red"><select value={formElemento.tipo_red} onChange={(e) => setFormElemento({ ...formElemento, tipo_red: e.target.value as TipoRed })} className={INPUT}><option value="agua_potable">Agua potable</option><option value="drenaje">Drenaje</option></select></Field></div><p className="rounded-lg bg-gray-50 p-3 text-xs text-gray-400">Para colocar el elemento en el mapa, ve al mapa principal y usa la capa de Valvulas/Elementos.</p><Buttons cancel={() => setMostrarFormElemento(false)} save={guardarElemento} color="#8b5cf6" /></div></Modal>}
  </div>
}

function Stat({ label, value, icon, color, background, active, onClick }: { label: string; value: number; icon: string; color: string; background: string; active: boolean; onClick: () => void }) { return <button onClick={onClick} className="rounded-2xl p-4 text-left hover:shadow-md" style={{ backgroundColor: background, border: `1px solid ${active ? color : `${color}33`}`, boxShadow: active ? `0 0 0 2px ${color}30` : '' }}><div className="mb-1 flex justify-between"><b className="text-2xl" style={{ color }}>{value}</b><span>{icon}</span></div><p className="text-xs text-gray-500">{label}</p></button> }
function Badge({ value }: { value: string }) { const [bg, text, dot, border] = ESTATUS[value]; return <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${bg} ${text} ${border}`}><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{value.replace('_', ' ')}</span> }
function TuberiaCard({ tuberia, abierta, onClick }: { tuberia: Tuberia; abierta: boolean; onClick: () => void }) { return <article onClick={onClick} className="cursor-pointer rounded-2xl border bg-white" style={{ borderColor: abierta ? '#2d6080' : '#f3f4f6' }}><div className="flex items-center gap-4 p-4"><span className="rounded-xl bg-slate-50 p-2">{tuberia.tipo_red === 'agua_potable' ? '💧' : '🟤'}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-gray-900">{tuberia.nombre}</p><Badge value={tuberia.estatus} /></div><p className="mt-1 text-xs capitalize text-gray-400">{tuberia.material.replace('_', ' ')} {tuberia.diametro_mm && `· ${(tuberia.diametro_mm / 25.4).toFixed(1)}"`} {tuberia.longitud_metros && `· ${tuberia.longitud_metros} m`}</p></div><span className={`transition-transform ${abierta ? 'rotate-180' : ''}`}>⌄</span></div>{abierta && <div className="grid grid-cols-2 gap-4 border-t border-gray-50 px-4 pb-4 pt-3 text-sm sm:grid-cols-3"><Detail label="Material" value={tuberia.material.replace('_', ' ')} /><Detail label="Diametro" value={tuberia.diametro_mm ? `${(tuberia.diametro_mm / 25.4).toFixed(2)}"` : '—'} /><Detail label="Longitud" value={tuberia.longitud_metros ? `${tuberia.longitud_metros} m` : '—'} />{tuberia.anio_instalacion && <Detail label="Instalacion" value={String(tuberia.anio_instalacion)} />}{tuberia.observaciones && <div className="col-span-full"><p className="text-xs text-gray-400">Observaciones</p><p className="text-gray-600">{tuberia.observaciones}</p></div>}</div>}</article> }
function ElementoCard({ elemento }: { elemento: ElementoHidraulico }) { return <article className="rounded-2xl border border-gray-100 bg-white p-4"><div className="mb-3 flex justify-between"><div className="flex gap-3"><span className="text-xl">{ICONOS[elemento.tipo_elemento]}</span><div><p className="text-sm font-bold text-gray-900">{elemento.nombre}</p><p className="text-xs capitalize text-gray-400">{elemento.tipo_elemento.replace('_', ' ')}</p></div></div><Badge value={elemento.estatus} /></div><div className="flex justify-between border-t border-gray-50 pt-3 text-xs text-gray-400"><span className="capitalize">{elemento.tipo_red.replace('_', ' ')}</span><span className="font-mono">{elemento.lat.toFixed(4)}, {elemento.lng.toFixed(4)}</span></div></article> }
function Detail({ label, value }: { label: string; value: string }) { return <div><p className="text-xs text-gray-400">{label}</p><p className="capitalize font-medium text-gray-700">{value}</p></div> }
function Count({ label, value, color }: { label: string; value: number; color: string }) { return <div><p className="text-lg font-bold" style={{ color }}>{value}</p><p className="text-xs text-gray-400">{label}</p></div> }
function Empty({ icon, title, text, action, label }: { icon: string; title: string; text: string; action: () => void; label: string }) { return <div className="rounded-2xl border border-gray-100 bg-white py-20 text-center"><p className="text-4xl">{icon}</p><p className="mt-3 font-medium text-gray-500">{title}</p><p className="mt-1 text-sm text-gray-400">{text}</p><button onClick={action} className="mt-4 rounded-xl px-4 py-2 text-sm font-medium text-white" style={{ backgroundColor: '#2d6080' }}>{label}</button></div> }
function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) { return <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50 p-4"><div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex justify-between"><h2 className="font-semibold text-gray-900">{title}</h2><button onClick={close} className="text-xl text-gray-400">x</button></div>{children}</div></div> }
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block text-xs font-medium text-gray-500"><span className="mb-1.5 block">{label}</span>{children}</label> }
function Buttons({ cancel, save, color }: { cancel: () => void; save: () => void; color: string }) { return <div className="flex gap-3 pt-2"><button onClick={cancel} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm text-gray-700">Cancelar</button><button onClick={save} className="flex-1 rounded-xl py-2.5 text-sm font-medium text-white" style={{ backgroundColor: color }}>Guardar</button></div> }