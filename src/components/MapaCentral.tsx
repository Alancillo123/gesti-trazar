'use client'
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element, react-hooks/exhaustive-deps */

import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'
import 'mapbox-gl/dist/mapbox-gl.css'
import { createClient } from '@/lib/supabase/client'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

interface Capa { id: string; label: string; icon: string; color: string; activa: boolean }
interface ElementoSeleccionado { tipo: string; datos: any }
export interface MapaCentralProps {
  initialLat?: number
  initialLng?: number
  initialZoom?: number
}

const CAPAS_INICIALES: Capa[] = [
  { id: 'luminarias', label: 'Luminarias', icon: '💡', color: '#f59e0b', activa: true },
  { id: 'caminos', label: 'Caminos', icon: '🛣️', color: '#10b981', activa: true },
  { id: 'agua_potable', label: 'Agua Potable', icon: '💧', color: '#2d6080', activa: true },
  { id: 'drenaje', label: 'Drenaje', icon: '🟤', color: '#92400e', activa: true },
  { id: 'elementos', label: 'Valvulas/Elementos', icon: '🔧', color: '#8b5cf6', activa: true },
  { id: 'viviendas', label: 'Padron de Viviendas', icon: '🏠', color: '#ef4444', activa: true },
  { id: 'predios', label: 'Predios', icon: '📐', color: '#f97316', activa: true },
]

const USO_COLORES: Record<string,string> = {
  habitacional:'#2d6080', comercial:'#f59e0b', agricola:'#10b981',
  industrial:'#6b7280', mixto:'#8b5cf6', otro:'#ef4444',
}

type ModoEdicion = 'tuberia'|'elemento'|'vivienda'|'luminaria'|'predio_polygon'|'predio_line'|'predio_point'|null

function calcArea(coords:[number,number][]): number {
  if (coords.length<3) return 0
  let a=0
  for (let i=0;i<coords.length;i++) {
    const j=(i+1)%coords.length
    const xi=coords[i][0]*111320*Math.cos(coords[i][1]*Math.PI/180)
    const yi=coords[i][1]*110540
    const xj=coords[j][0]*111320*Math.cos(coords[j][1]*Math.PI/180)
    const yj=coords[j][1]*110540
    a+=xi*yj-xj*yi
  }
  return Math.abs(a/2)
}

function calcDist(a:[number,number], b:[number,number]): number {
  const dx=(b[0]-a[0])*111320*Math.cos(a[1]*Math.PI/180)
  const dy=(b[1]-a[1])*110540
  return Math.sqrt(dx*dx+dy*dy)
}

function calcPerim(coords:[number,number][]): number {
  let p=0
  for (let i=0;i<coords.length-1;i++) p+=calcDist(coords[i],coords[i+1])
  return p
}

function midpoint(a:[number,number], b:[number,number]):[number,number] {
  return [(a[0]+b[0])/2,(a[1]+b[1])/2]
}

function fmtDist(m:number): string {
  return m>=1000?(m/1000).toFixed(3)+' km':m.toFixed(1)+' m'
}

function fmtArea(m2:number): string {
  return m2>=10000?(m2/10000).toFixed(4)+' ha':m2.toFixed(1)+' m²'
}

function CoordenadasCursor({ mapRef }: { mapRef: React.MutableRefObject<mapboxgl.Map|null> }) {
  const [coords, setCoords] = useState<{lat:number;lng:number}|null>(null)
  useEffect(()=>{
    const m=mapRef.current; if (!m) return
    const handler=(e:mapboxgl.MapMouseEvent)=>setCoords({lat:e.lngLat.lat,lng:e.lngLat.lng})
    m.on('mousemove',handler)
    return ()=>{ m.off('mousemove',handler) }
  },[mapRef])
  if (!coords) return null
  return (
    <div className="px-3 py-1.5 rounded-lg text-xs font-mono shadow-lg"
      style={{backgroundColor:'rgba(14,28,38,0.85)',color:'#4a8fa8',backdropFilter:'blur(8px)',border:'1px solid rgba(45,96,128,0.3)'}}>
      {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
    </div>
  )
}

function MiniMapa({ mapRef }: { mapRef: React.MutableRefObject<mapboxgl.Map|null> }) {
  const miniContainer = useRef<HTMLDivElement>(null)
  const miniMap = useRef<mapboxgl.Map|null>(null)
  const marcadorRef = useRef<mapboxgl.Marker|null>(null)
  const [minimizado, setMinimizado] = useState(false)

  // Inicializar mini mapa UNA sola vez — el contenedor siempre está en el DOM
  useEffect(()=>{
    if (!miniContainer.current || miniMap.current) return
    miniMap.current = new mapboxgl.Map({
      container: miniContainer.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: [-98.7110, 20.1010],
      zoom: 8,
      interactive: false,
      attributionControl: false,
    })
    const el = document.createElement('div')
    el.style.cssText = 'width:12px;height:12px;background:#ef4444;border:2px solid white;border-radius:50%;box-shadow:0 0 8px rgba(239,68,68,0.8);'
    marcadorRef.current = new mapboxgl.Marker({element:el, anchor:'center'})
      .setLngLat([-98.7110, 20.1010])
      .addTo(miniMap.current)

    // Esperar a que el mapa principal esté listo y sincronizar
    const intentarSync = () => {
      const main = mapRef.current
      if (!main) { setTimeout(intentarSync, 300); return }
      const sync = () => {
        if (!miniMap.current) return
        const c = main.getCenter()
        miniMap.current.setCenter([c.lng, c.lat])
        miniMap.current.setZoom(Math.max(0, main.getZoom() - 5))
        marcadorRef.current?.setLngLat([c.lng, c.lat])
      }
      main.on('move', sync)
      main.on('zoom', sync)
      sync()
    }
    intentarSync()

    return ()=>{ miniMap.current?.remove(); miniMap.current=null }
  },[])

  // Cuando se expande, forzar resize para que Mapbox recalcule el canvas
  useEffect(()=>{
    if (!minimizado && miniMap.current) {
      setTimeout(()=>miniMap.current?.resize(), 50)
    }
  },[minimizado])

  return (
    <div className="absolute z-20 rounded-xl shadow-2xl transition-all overflow-hidden"
      style={{bottom:'80px', right:'16px', border:'2px solid rgba(45,96,128,0.5)'}}>
      <button onClick={()=>setMinimizado(!minimizado)}
        className="absolute top-1 right-1 z-10 w-5 h-5 rounded-md flex items-center justify-center text-white"
        style={{backgroundColor:'rgba(14,28,38,0.8)', fontSize:'10px'}}>
        {minimizado ? '⬆' : '⬇'}
      </button>
      {/* Contenedor siempre montado — solo se oculta con display:none */}
      <div ref={miniContainer}
        style={{width:'160px', height:'120px', display: minimizado ? 'none' : 'block'}}/>
      {minimizado && (
        <div className="px-3 py-1.5 flex items-center gap-2"
          style={{backgroundColor:'rgba(14,28,38,0.9)'}}>
          <div className="w-2 h-2 rounded-full bg-red-400"/>
          <p className="text-xs" style={{color:'rgba(74,143,168,0.8)'}}>Mini mapa</p>
        </div>
      )}
      {!minimizado && (
        <div className="absolute bottom-0 left-0 right-0 px-2 py-1 text-center"
          style={{backgroundColor:'rgba(14,28,38,0.7)', backdropFilter:'blur(4px)', pointerEvents:'none'}}>
          <p style={{color:'rgba(74,143,168,0.8)', fontSize:'9px', fontWeight:600}}>CONTEXTO</p>
        </div>
      )}
    </div>
  )
}

export default function MapaCentral({ initialLat, initialLng, initialZoom }: MapaCentralProps) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map|null>(null)
  const draw = useRef<any>(null)
  const marcadores = useRef<mapboxgl.Marker[]>([])
  const labelMarkers = useRef<mapboxgl.Marker[]>([])
  const modoEdicionRef = useRef<ModoEdicion>(null)
  const puntosLineaRef = useRef<[number,number][]>([])

  const [capas, setCapas] = useState<Capa[]>(CAPAS_INICIALES)
  const [estiloMapa, setEstiloMapa] = useState<'streets'|'satellite'>('satellite')
  const [terreno3D, setTerreno3D] = useState(true)
  const [elementoSeleccionado, setElementoSeleccionado] = useState<ElementoSeleccionado|null>(null)
  const [modoEdicion, setModoEdicion] = useState<ModoEdicion>(null)
  const [puntosLinea, setPuntosLinea] = useState<[number,number][]>([])
  const [posElemento, setPosElemento] = useState<{lat:number;lng:number}|null>(null)
  const [medidasPredio, setMedidasPredio] = useState<{a:number;p:number;v:number}|null>(null)
  const [featurePredio, setFeaturePredio] = useState<any>(null)
  const [predioEditando, setPredioEditando] = useState<any>(null)
  const [mostrarFormPredio, setMostrarFormPredio] = useState(false)
  const [mostrarFormTuberia, setMostrarFormTuberia] = useState(false)
  const [mostrarFormElemento, setMostrarFormElemento] = useState(false)
  const [mostrarFormVivienda, setMostrarFormVivienda] = useState(false)
  const [posVivienda, setPosVivienda] = useState<{lat:number;lng:number}|null>(null)
  const [mostrarFormLuminaria, setMostrarFormLuminaria] = useState(false)
  const [posLuminaria, setPosLuminaria] = useState<{lat:number;lng:number}|null>(null)
  const [mostrarFormCamino, setMostrarFormCamino] = useState(false)
  const [busquedaDir, setBusquedaDir] = useState('')
  const [resultadosBusqueda, setResultadosBusqueda] = useState<any[]>([])
  const [buscando, setBuscando] = useState(false)
  const busquedaTimeout = useRef<any>(null)

  // Regla de pendiente
  const [toolPendiente, setToolPendiente] = useState(false)
  const toolPendienteRef = useRef(false)
  const [puntosPendiente, setPuntosPendiente] = useState<{lat:number;lng:number;elev:number}[]>([])
  const puntosPendienteRef = useRef<{lat:number;lng:number;elev:number}[]>([])
  const pendienteMarkers = useRef<mapboxgl.Marker[]>([])
  const [resultadoPendiente, setResultadoPendiente] = useState<{distancia:number;desnivel:number;pendiente:number;grados:number}|null>(null)
  const [capaSeleccionada, setCapaSeleccionada] = useState<string|null>(null)

  // Herramienta de medicion
  const [panelMedicion, setPanelMedicion] = useState(false)
  const [panelCapas, setPanelCapas] = useState(false)
  const [panelOrtofoto, setPanelOrtofoto] = useState(false)
  const [ortofotos, setOrtofotos] = useState<{id:string;nombre:string;opacidad:number;visible:boolean;dbId?:string}[]>([])

  // Fotos de campo
  const [panelFotos, setPanelFotos] = useState(false)
  const [fotoVisor, setFotoVisor] = useState<{url:string;nombre:string;descripcion?:string;lat:number;lng:number;registrado_por?:string;created_at:string}|null>(null)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const fotoMarkers = useRef<mapboxgl.Marker[]>([])
  const [modeFoto, setModeFoto] = useState(false)
  const modeFotoRef = useRef(false)
  const [toolMedicion, setToolMedicion] = useState<'punto'|'linea'|'area'|null>(null)
  const toolMedicionRef = useRef<'punto'|'linea'|'area'|null>(null)
  const [puntosMedicion, setPuntosMedicion] = useState<{lat:number;lng:number;nombre:string}[]>([])
  const puntosMedicionRef = useRef<{lat:number;lng:number;nombre:string}[]>([])
  const medicionMarkers = useRef<mapboxgl.Marker[]>([])
  const [medicionInfo, setMedicionInfo] = useState<{distancia:number;area:number;puntos:number}|null>(null)
  const [perfilElevacion, setPerfilElevacion] = useState<{distancia:number;elevacion:number}[]|null>(null)
  const [cargandoPerfil, setCargandoPerfil] = useState(false)

  const [formTuberia, setFormTuberia] = useState({nombre:'',tipo_red:'agua_potable',material:'pvc',diametro_pulgadas:'',condicion:'buena',profundidad_metros:'',estatus:'activo',observaciones:''})
  const [formElemento, setFormElemento] = useState({nombre:'',tipo_elemento:'valvula',tipo_red:'agua_potable',descripcion:'',estatus:'activo'})
  const [formVivienda, setFormVivienda] = useState({titular_nombre:'',direccion:'',colonia:'',clave_catastral:'',estatus:'activa',titular_telefono:''})
  const [formLuminaria, setFormLuminaria] = useState({codigo:'',ubicacion:'',tipo:'led',estatus:'operativa',registrado_por:''})
  const [formCamino, setFormCamino] = useState({nombre:'',tramo_inicio:'',tramo_fin:'',tipo_superficie:'asfalto',condicion:'bueno',longitud_metros:'',observaciones:''})
  const [formPredio, setFormPredio] = useState({nombre:'',propietario:'',clave_catastral:'',uso_suelo:'habitacional',estatus:'activo',observaciones:''})

  useEffect(()=>{ modoEdicionRef.current=modoEdicion },[modoEdicion])
  useEffect(()=>{ puntosLineaRef.current=puntosLinea },[puntosLinea])
  useEffect(()=>{ toolMedicionRef.current=toolMedicion },[toolMedicion])
  useEffect(()=>{ puntosMedicionRef.current=puntosMedicion },[puntosMedicion])
  useEffect(()=>{ toolPendienteRef.current=toolPendiente },[toolPendiente])
  useEffect(()=>{ puntosPendienteRef.current=puntosPendiente },[puntosPendiente])
  useEffect(()=>{ modeFotoRef.current=modeFoto },[modeFoto])

  useEffect(()=>{
    if (!mapContainer.current||map.current) return
    const params = new URLSearchParams(window.location.search)
    const initLat = params.get('lat'), initLng = params.get('lng')
    const initZoom = params.get('zoom'), initPitch = params.get('pitch'), initBearing = params.get('bearing')
    const hasInitialCoords = typeof initialLat === 'number' && typeof initialLng === 'number'
    const center: [number, number] = hasInitialCoords
      ? [initialLng, initialLat]
      : (initLng && initLat ? [parseFloat(initLng), parseFloat(initLat)] : [-98.7110, 20.1010])
    const zoom = typeof initialZoom === 'number' ? initialZoom : (initZoom ? parseFloat(initZoom) : 13)
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center,
      zoom,
      pitch: initPitch ? parseFloat(initPitch) : 45,
      bearing: initBearing ? parseFloat(initBearing) : -17,
      antialias: true,
    })
    draw.current = new MapboxDraw({ displayControlsDefault:false, controls:{}, defaultMode:'simple_select' })
    map.current.addControl(new mapboxgl.NavigationControl({showCompass:true}),'top-right')
    map.current.addControl(new mapboxgl.ScaleControl({unit:'metric'}),'bottom-right')
    map.current.addControl(draw.current)

    map.current.on('click',(e)=>{
      const modo=modoEdicionRef.current
      const toolMed=toolMedicionRef.current
      // Modo foto de campo
      if (modeFotoRef.current) {
        const input = document.createElement('input')
        input.type = 'file'; input.accept = 'image/*'
        input.onchange = async (ev) => {
          const file = (ev.target as HTMLInputElement).files?.[0]
          if (!file) return
          setSubiendoFoto(true)
          const supabase = createClient()
          const ext = file.name.split('.').pop()
          const path = `fotos-campo/${Date.now()}.${ext}`
          const { error: upErr } = await supabase.storage.from('fotos-campo').upload(path, file)
          if (upErr) { alert('Error al subir foto: '+upErr.message); setSubiendoFoto(false); return }
          const { data: urlData } = supabase.storage.from('fotos-campo').getPublicUrl(path)
          const url = urlData.publicUrl
          const { data } = await supabase.from('fotos_campo').insert([{
            url, nombre: file.name, lat: e.lngLat.lat, lng: e.lngLat.lng,
          }]).select().single()
          if (data) agregarMarcadorFoto(data)
          setSubiendoFoto(false)
          setModeFoto(false); modeFotoRef.current=false
        }
        input.click()
        return
      }

      // Herramienta pendiente
      if (toolPendienteRef.current) {
        if (puntosPendienteRef.current.length>=2) return // solo 2 puntos
        const elev = map.current?.queryTerrainElevation
          ? (map.current.queryTerrainElevation([e.lngLat.lng,e.lngLat.lat],{exaggerated:false})??0)
          : 0
        const nuevo={lat:e.lngLat.lat,lng:e.lngLat.lng,elev}
        puntosPendienteRef.current=[...puntosPendienteRef.current,nuevo]
        setPuntosPendiente([...puntosPendienteRef.current])
        // Marcador
        const num=puntosPendienteRef.current.length
        const el=document.createElement('div')
        el.style.cssText=`width:28px;height:28px;background:${num===1?'#10b981':'#ef4444'};border:2px solid white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:white;box-shadow:0 2px 8px rgba(0,0,0,0.4);cursor:pointer;`
        el.textContent=num===1?'A':'B'
        const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([e.lngLat.lng,e.lngLat.lat]).addTo(map.current!)
        pendienteMarkers.current.push(mk)
        if (puntosPendienteRef.current.length===2) {
          const p0=puntosPendienteRef.current[0], p1=puntosPendienteRef.current[1]
          const dist=calcDist([p0.lat,p0.lng],[p1.lat,p1.lng])
          const desnivel=Math.abs(p1.elev-p0.elev)
          const pendPct=dist>0?(desnivel/dist)*100:0
          const grados=Math.atan2(desnivel,dist)*(180/Math.PI)
          setResultadoPendiente({distancia:dist,desnivel,pendiente:pendPct,grados})
          // Línea entre puntos
          if (map.current?.getSource('pendiente-linea')) {
            (map.current.getSource('pendiente-linea') as mapboxgl.GeoJSONSource).setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[p0.lng,p0.lat],[p1.lng,p1.lat]]}})
          } else {
            map.current?.addSource('pendiente-linea',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[p0.lng,p0.lat],[p1.lng,p1.lat]]}}})
            map.current?.addLayer({id:'pendiente-layer',type:'line',source:'pendiente-linea',paint:{'line-color':'#ef4444','line-width':2.5,'line-dasharray':[3,2]}})
          }
          setToolPendiente(false); toolPendienteRef.current=false
        }
        return
      }

      if (toolMed==='punto'||toolMed==='linea'||toolMed==='area') {        const nuevo={lat:e.lngLat.lat,lng:e.lngLat.lng,nombre:'PT-'+(puntosMedicionRef.current.length+1).toString().padStart(3,'0')}
        puntosMedicionRef.current=[...puntosMedicionRef.current,nuevo]
        setPuntosMedicion([...puntosMedicionRef.current])
        // Marcador visual
        const el=document.createElement('div')
        el.style.cssText='width:10px;height:10px;background:#f59e0b;border:2px solid white;border-radius:50%;box-shadow:0 0 6px rgba(245,158,11,0.6);'
        const label=document.createElement('div')
        label.style.cssText='position:absolute;top:-18px;left:50%;transform:translateX(-50%);background:rgba(14,28,38,0.9);color:#f59e0b;font-size:9px;font-weight:700;padding:1px 4px;border-radius:4px;white-space:nowrap;font-family:monospace;'
        label.textContent=nuevo.nombre
        const wrap=document.createElement('div')
        wrap.style.cssText='position:relative;'
        wrap.appendChild(el); wrap.appendChild(label)
        const mk=new mapboxgl.Marker({element:wrap,anchor:'center'}).setLngLat([e.lngLat.lng,e.lngLat.lat]).addTo(map.current!)
        medicionMarkers.current.push(mk)
        actualizarLineaMedicion(puntosMedicionRef.current,[e.lngLat.lng,e.lngLat.lat])
        calcInfoMedicion(puntosMedicionRef.current,toolMed)
        if (toolMed==='punto') { setToolMedicion(null); toolMedicionRef.current=null }
        return
      }
      if (modo==='tuberia') {
        const nuevo:[number,number]=[e.lngLat.lat,e.lngLat.lng]
        puntosLineaRef.current=[...puntosLineaRef.current,nuevo]
        setPuntosLinea([...puntosLineaRef.current])
        const el=document.createElement('div')
        el.style.cssText='width:10px;height:10px;background:#2d6080;border:2px solid white;border-radius:50%;'
        new mapboxgl.Marker(el).setLngLat([e.lngLat.lng,e.lngLat.lat]).addTo(map.current!)
        actualizarLineaPreview(puntosLineaRef.current)
      } else if (modo==='elemento') {
        setPosElemento({lat:e.lngLat.lat,lng:e.lngLat.lng})
        setModoEdicion(null); setMostrarFormElemento(true)
      } else if (modo==='vivienda') {
        setPosVivienda({lat:e.lngLat.lat,lng:e.lngLat.lng})
        setModoEdicion(null); setMostrarFormVivienda(true)
      } else if (modo==='luminaria') {
        setPosLuminaria({lat:e.lngLat.lat,lng:e.lngLat.lng})
        setModoEdicion(null); setMostrarFormLuminaria(true)
      }
    })

    map.current.on('mousemove',(e)=>{
      const modo=modoEdicionRef.current
      if (modo!=='tuberia'||puntosLineaRef.current.length===0) return
      const pts=puntosLineaRef.current
      const ultimo=pts[pts.length-1]
      const cursor:[number,number]=[e.lngLat.lat,e.lngLat.lng]
      const dx=(cursor[1]-ultimo[1])*111320*Math.cos(ultimo[0]*Math.PI/180)
      const dy=(cursor[0]-ultimo[0])*110540
      const distSegmento=Math.sqrt(dx*dx+dy*dy)
      let total=0
      for (let i=0;i<pts.length-1;i++) {
        const dx2=(pts[i+1][1]-pts[i][1])*111320*Math.cos(pts[i][0]*Math.PI/180)
        const dy2=(pts[i+1][0]-pts[i][0])*110540
        total+=Math.sqrt(dx2*dx2+dy2*dy2)
      }
      total+=distSegmento
      actualizarLineaPreview([...pts,cursor])
      labelMarkers.current.forEach(m=>m.remove()); labelMarkers.current=[]
      for (let i=0;i<pts.length-1;i++) {
        const dx2=(pts[i+1][1]-pts[i][1])*111320*Math.cos(pts[i][0]*Math.PI/180)
        const dy2=(pts[i+1][0]-pts[i][0])*110540
        const d=Math.sqrt(dx2*dx2+dy2*dy2)
        const mid:[number,number]=[(pts[i][1]+pts[i+1][1])/2,(pts[i][0]+pts[i+1][0])/2]
        const el=document.createElement('div')
        el.style.cssText='background:rgba(14,28,38,0.9);color:white;font-size:10px;font-weight:600;padding:2px 6px;border-radius:6px;white-space:nowrap;border:1px solid rgba(45,96,128,0.5);pointer-events:none;'
        el.textContent=d>=1000?(d/1000).toFixed(3)+' km':d.toFixed(1)+' m'
        labelMarkers.current.push(new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat(mid).addTo(map.current!))
      }
      const midActivo:[number,number]=[(ultimo[1]+cursor[1])/2,(ultimo[0]+cursor[0])/2]
      const elActivo=document.createElement('div')
      elActivo.style.cssText='background:rgba(45,96,128,0.9);color:white;font-size:10px;font-weight:600;padding:2px 6px;border-radius:6px;white-space:nowrap;border:1px solid rgba(255,255,255,0.3);pointer-events:none;'
      elActivo.textContent=distSegmento>=1000?(distSegmento/1000).toFixed(3)+' km':distSegmento.toFixed(1)+' m'
      labelMarkers.current.push(new mapboxgl.Marker({element:elActivo,anchor:'center'}).setLngLat(midActivo).addTo(map.current!))
      const elTotal=document.createElement('div')
      elTotal.style.cssText='background:#10b981;color:white;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;white-space:nowrap;pointer-events:none;'
      elTotal.textContent='∑ '+(total>=1000?(total/1000).toFixed(3)+' km':total.toFixed(1)+' m')
      labelMarkers.current.push(new mapboxgl.Marker({element:elTotal,anchor:'center'}).setLngLat([cursor[1],cursor[0]]).addTo(map.current!))
    })

    map.current.on('load',()=>{
      map.current!.addSource('mapbox-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14})
      map.current!.setTerrain({source:'mapbox-dem',exaggeration:1.5})
      map.current!.setFog({color:'rgb(186,210,235)','high-color':'rgb(36,92,223)','horizon-blend':0.02,'space-color':'rgb(11,11,25)','star-intensity':0.6})
      cargarTodasLasCapas()
      cargarFotosCampo()
    })

    map.current.on('draw.render',()=>{
      const data=draw.current?.getAll()
      if (!data?.features?.length){limpiarLabels();return}
      const f=data.features[data.features.length-1]
      if (f) actualizarLabelsPredio(f)
    })
    map.current.on('draw.create',(e:any)=>{
      const f=e.features[0]; calcMedidasPredio(f); setFeaturePredio(f); setModoEdicion(null); setMostrarFormPredio(true)
    })
    map.current.on('draw.update',(e:any)=>{
      calcMedidasPredio(e.features[0]); setFeaturePredio(e.features[0])
    })
    return ()=>{ map.current?.remove(); map.current=null }
  },[])

  function limpiarLabels() {
    labelMarkers.current.forEach(m=>m.remove()); labelMarkers.current=[]
  }

  function actualizarLabelsPredio(feature:any) {
    limpiarLabels()
    if (!map.current||!feature?.geometry) return
    const {type,coordinates}=feature.geometry
    if (type==='Polygon'||type==='LineString') {
      const coords:[number,number][]=type==='Polygon'?coordinates[0]:coordinates
      for (let i=0;i<coords.length-1;i++) {
        const dist=calcDist(coords[i],coords[i+1])
        const mid=midpoint(coords[i],coords[i+1])
        const el=document.createElement('div')
        el.style.cssText='background:rgba(14,28,38,0.9);color:white;font-size:10px;font-weight:600;padding:2px 6px;border-radius:6px;white-space:nowrap;border:1px solid rgba(45,96,128,0.5);pointer-events:none;'
        el.textContent=fmtDist(dist)
        labelMarkers.current.push(new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat(mid).addTo(map.current!))
      }
      if (coords.length>=2) {
        const total=calcPerim(coords)
        const el=document.createElement('div')
        el.style.cssText='background:#2d6080;color:white;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;white-space:nowrap;pointer-events:none;'
        el.textContent='∑ '+fmtDist(total)
        labelMarkers.current.push(new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat(coords[coords.length-1]).addTo(map.current!))
      }
      if (type==='Polygon'&&coords.length>=3) {
        const a=calcArea(coords)
        const cx=coords.reduce((s,c)=>s+c[0],0)/coords.length
        const cy=coords.reduce((s,c)=>s+c[1],0)/coords.length
        const el=document.createElement('div')
        el.style.cssText='background:rgba(16,185,129,0.9);color:white;font-size:11px;font-weight:700;padding:4px 10px;border-radius:8px;white-space:nowrap;pointer-events:none;'
        el.textContent=fmtArea(a)
        labelMarkers.current.push(new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([cx,cy]).addTo(map.current!))
      }
    }
  }

  function calcMedidasPredio(f:any) {
    if (!f?.geometry) return
    const {type,coordinates}=f.geometry
    if (type==='Polygon') {
      const c=coordinates[0] as [number,number][]
      setMedidasPredio({a:calcArea(c),p:calcPerim([...c,c[0]]),v:c.length-1})
    } else if (type==='LineString') {
      const c=coordinates as [number,number][]
      setMedidasPredio({a:0,p:calcPerim(c),v:c.length})
    } else {
      setMedidasPredio({a:0,p:0,v:1})
    }
  }

  function activarTrazadoPredio(modo:'predio_polygon'|'predio_line'|'predio_point') {
    if (!draw.current) return
    draw.current.deleteAll(); limpiarLabels()
    setFeaturePredio(null); setMedidasPredio(null); setMostrarFormPredio(false)
    setModoEdicion(modo)
    if (modo==='predio_polygon') draw.current.changeMode('draw_polygon')
    else if (modo==='predio_line') draw.current.changeMode('draw_line_string')
    else draw.current.changeMode('draw_point')
  }

  function terminarPredio() {
    if (!draw.current) return
    const all=draw.current.getAll()
    if (!all.features.length) return
    const f=all.features[all.features.length-1]
    draw.current.changeMode('simple_select')
    calcMedidasPredio(f); setFeaturePredio(f); setModoEdicion(null); setMostrarFormPredio(true)
  }

  function limpiarPredio() {
    draw.current?.deleteAll(); draw.current?.changeMode('simple_select'); limpiarLabels()
    setFeaturePredio(null); setMedidasPredio(null); setModoEdicion(null); setMostrarFormPredio(false); setPredioEditando(null)
    setFormPredio({nombre:'',propietario:'',clave_catastral:'',uso_suelo:'habitacional',estatus:'activo',observaciones:''})
  }

  function editarPredio(predio:any) {
    if (!draw.current||!predio.coordenadas) return
    draw.current.deleteAll()
    const feature={type:'Feature' as const,properties:{},geometry:predio.coordenadas}
    draw.current.add(feature)
    setFeaturePredio(feature); calcMedidasPredio(feature); setPredioEditando(predio)
    setFormPredio({
      nombre:predio.nombre??'',propietario:predio.propietario??'',
      clave_catastral:predio.clave_catastral??'',uso_suelo:predio.uso_suelo??'habitacional',
      estatus:predio.estatus??'activo',observaciones:predio.observaciones??'',
    })
    setElementoSeleccionado(null); setMostrarFormPredio(true)
  }

  async function guardarPredio() {
    if (!formPredio.nombre.trim()||!featurePredio) return
    const supabase=createClient()
    const geom=featurePredio.geometry
    let sup=null,per=null
    if (geom.type==='Polygon'){sup=calcArea(geom.coordinates[0]);per=calcPerim([...geom.coordinates[0],geom.coordinates[0][0]])}
    else if (geom.type==='LineString'){per=calcPerim(geom.coordinates)}
    const valores={
      nombre:formPredio.nombre,propietario:formPredio.propietario||null,
      clave_catastral:formPredio.clave_catastral||null,uso_suelo:formPredio.uso_suelo,
      estatus:formPredio.estatus,observaciones:formPredio.observaciones||null,
      superficie_m2:sup,perimetro_m:per,coordenadas:geom,
    }
    const consulta=predioEditando
      ?supabase.from('predios').update(valores).eq('id',predioEditando.id).select().single()
      :supabase.from('predios').insert([valores]).select().single()
    const {data}=await consulta
    if (data) {
      const source=map.current?.getSource('ps-'+data.id) as mapboxgl.GeoJSONSource|undefined
      if (source) source.setData({type:'Feature',properties:{},geometry:data.coordenadas})
      else cargarPredioPorId(data)
      limpiarPredio()
    }
  }

  function cargarPredioPorId(predio:any) {
    if (!map.current) return
    const color=USO_COLORES[predio.uso_suelo]??'#f97316'
    const sid='ps-'+predio.id
    if (map.current.getSource(sid)) return
    map.current.addSource(sid,{type:'geojson',data:{type:'Feature',properties:{},geometry:predio.coordenadas}})
    if (predio.coordenadas.type==='Polygon') {
      map.current.addLayer({id:'pf-'+predio.id,type:'fill',source:sid,paint:{'fill-color':color,'fill-opacity':0.15},metadata:{capa:'predios'}})
      map.current.addLayer({id:'pl-'+predio.id,type:'line',source:sid,paint:{'line-color':color,'line-width':2.5},metadata:{capa:'predios'}})
      map.current.on('click','pf-'+predio.id,()=>setElementoSeleccionado({tipo:'predio',datos:predio}))
    } else if (predio.coordenadas.type==='LineString') {
      map.current.addLayer({id:'pl-'+predio.id,type:'line',source:sid,paint:{'line-color':color,'line-width':2.5,'line-dasharray':[2,1]},metadata:{capa:'predios'}})
      map.current.on('click','pl-'+predio.id,()=>setElementoSeleccionado({tipo:'predio',datos:predio}))
    } else if (predio.coordenadas.type==='Point') {
      const el=document.createElement('div')
      el.dataset.capa='predios'
      el.style.cssText='width:24px;height:24px;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:18px;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.textContent='📐'
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'predio',datos:predio}))
      const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat(predio.coordenadas.coordinates as [number,number]).addTo(map.current)
      marcadores.current.push(mk)
    }
  }

  function actualizarLineaPreview(puntos:[number,number][]) {
    if (!map.current||puntos.length<2) return
    const coords=puntos.map(([lat,lng])=>[lng,lat])
    const geojson:any={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords}}
    if (map.current.getSource('preview-linea')) {
      (map.current.getSource('preview-linea') as mapboxgl.GeoJSONSource).setData(geojson)
    } else {
      map.current.addSource('preview-linea',{type:'geojson',data:geojson})
      // Sombra/glow debajo
      map.current.addLayer({id:'preview-glow',type:'line',source:'preview-linea',paint:{
        'line-color':'#2d6080','line-width':10,'line-opacity':0.18,'line-blur':6
      }})
      // Línea sólida principal
      map.current.addLayer({id:'preview-layer',type:'line',source:'preview-linea',paint:{
        'line-color':'#4a8fa8','line-width':3,'line-opacity':0.95
      }})
      // Borde blanco fino encima
      map.current.addLayer({id:'preview-border',type:'line',source:'preview-linea',paint:{
        'line-color':'#ffffff','line-width':1,'line-opacity':0.35
      }})
    }
  }

  function limpiarPreview() {
    if (!map.current) return
    for (const id of ['preview-border','preview-layer','preview-glow']) {
      if (map.current.getLayer(id)) map.current.removeLayer(id)
    }
    if (map.current.getSource('preview-linea')) map.current.removeSource('preview-linea')
    limpiarLabels()
  }

  function actualizarLineaMedicion(puntos:{lat:number;lng:number}[], cursorCoord?:[number,number]) {
    if (!map.current||puntos.length<2) return
    const m=map.current
    const coords=puntos.map(p=>[p.lng,p.lat])

    // Línea con cursor live si se pasa
    const coordsConCursor=cursorCoord?[...coords,cursorCoord]:coords
    const lineaGeojson:any={type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coordsConCursor}}

    // ── Glow / sombra ──────────────────────────────────────────────
    if (m.getSource('medicion-glow')) {
      (m.getSource('medicion-glow') as mapboxgl.GeoJSONSource).setData(lineaGeojson)
    } else {
      m.addSource('medicion-glow',{type:'geojson',data:lineaGeojson})
      m.addLayer({id:'medicion-glow-layer',type:'line',source:'medicion-glow',paint:{
        'line-color':'#f59e0b','line-width':14,'line-opacity':0.15,'line-blur':8
      }})
    }

    // ── Línea sólida principal ──────────────────────────────────────
    if (m.getSource('medicion-linea')) {
      (m.getSource('medicion-linea') as mapboxgl.GeoJSONSource).setData(lineaGeojson)
    } else {
      m.addSource('medicion-linea',{type:'geojson',data:lineaGeojson})
      // Borde externo blanco semitransparente
      m.addLayer({id:'medicion-borde',type:'line',source:'medicion-linea',paint:{
        'line-color':'#ffffff','line-width':5,'line-opacity':0.25
      }})
      // Línea central amarilla sólida
      m.addLayer({id:'medicion-layer',type:'line',source:'medicion-linea',paint:{
        'line-color':'#f59e0b','line-width':2.5,'line-opacity':1
      }})
      // Trazo punteado encima para el efecto de "ruta activa"
      m.addLayer({id:'medicion-dash',type:'line',source:'medicion-linea',paint:{
        'line-color':'#ffffff','line-width':1.5,'line-opacity':0.6,
        'line-dasharray':[4,6]
      }})
    }

    // ── Relleno de área (se actualiza en tiempo real con cursor) ───
    const tool=toolMedicionRef.current
    if (tool==='area'&&coordsConCursor.length>=3) {
      const cerrado=[...coordsConCursor,coordsConCursor[0]]
      const areaGeojson:any={type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[cerrado]}}
      if (m.getSource('medicion-area')) {
        (m.getSource('medicion-area') as mapboxgl.GeoJSONSource).setData(areaGeojson)
      } else {
        m.addSource('medicion-area',{type:'geojson',data:areaGeojson})
        // Relleno semitransparente
        m.addLayer({id:'medicion-area-layer',type:'fill',source:'medicion-area',paint:{
          'fill-color':'#f59e0b','fill-opacity':0.12
        }})
        // Borde del área
        m.addLayer({id:'medicion-area-border',type:'line',source:'medicion-area',paint:{
          'line-color':'#f59e0b','line-width':1.5,'line-opacity':0.5,'line-dasharray':[3,3]
        }})
      }
    }
  }

  function calcInfoMedicion(puntos:{lat:number;lng:number}[],tool:string) {
    if (puntos.length<2) { setMedicionInfo({distancia:0,area:0,puntos:puntos.length}); return }
    let dist=0
    for (let i=0;i<puntos.length-1;i++) dist+=calcDist([puntos[i].lat,puntos[i].lng],[puntos[i+1].lat,puntos[i+1].lng])
    let a=0
    if (tool==='area'&&puntos.length>=3) {
      const coords=puntos.map(p=>[p.lng,p.lat] as [number,number])
      a=calcArea(coords.map(c=>[c[0],c[1]] as [number,number]))
    }
    setMedicionInfo({distancia:dist,area:a,puntos:puntos.length})
  }

  async function calcularPerfilElevacion(puntos:{lat:number;lng:number}[]) {
    if (!map.current||puntos.length<2) return
    setCargandoPerfil(true)
    try {
      // Interpolar puntos a lo largo de la línea (max 100 muestras)
      const NUM_MUESTRAS = Math.min(100, puntos.length * 10)
      const muestras: [number,number][] = []
      const distancias: number[] = []
      let distAcum = 0

      for (let i = 0; i < puntos.length - 1; i++) {
        const p0 = puntos[i], p1 = puntos[i+1]
        const segDist = calcDist([p0.lat,p0.lng],[p1.lat,p1.lng])
        const pasos = Math.max(2, Math.round(NUM_MUESTRAS * segDist / 1000))
        for (let j = 0; j < pasos; j++) {
          const t = j / pasos
          const lat = p0.lat + (p1.lat - p0.lat) * t
          const lng = p0.lng + (p1.lng - p0.lng) * t
          muestras.push([lng, lat])
          distancias.push(distAcum + segDist * t)
        }
        distAcum += segDist
      }
      // Último punto
      const last = puntos[puntos.length-1]
      muestras.push([last.lng, last.lat])
      distancias.push(distAcum)

      // Obtener elevación usando Mapbox Terrain RGB
      const perfil: {distancia:number;elevacion:number}[] = []
      for (let i = 0; i < muestras.length; i++) {
        const [lng, lat] = muestras[i]
        // Usar queryTerrainElevation si está disponible
        if (map.current.queryTerrainElevation) {
          const elev = map.current.queryTerrainElevation([lng, lat], { exaggerated: false })
          perfil.push({ distancia: distancias[i], elevacion: elev ?? 0 })
        } else {
          perfil.push({ distancia: distancias[i], elevacion: 0 })
        }
      }
      setPerfilElevacion(perfil)
    } catch(e) { console.error('Error perfil elevacion',e) }
    finally { setCargandoPerfil(false) }
  }

  function limpiarMedicion() {
    medicionMarkers.current.forEach(m=>m.remove()); medicionMarkers.current=[]
    for (const id of ['medicion-dash','medicion-layer','medicion-borde','medicion-glow-layer','medicion-area-border','medicion-area-layer']) {
      if (map.current?.getLayer(id)) map.current.removeLayer(id)
    }
    for (const id of ['medicion-glow','medicion-linea','medicion-area']) {
      if (map.current?.getSource(id)) map.current.removeSource(id)
    }
    setPuntosMedicion([]); puntosMedicionRef.current=[]
    setMedicionInfo(null); setToolMedicion(null); toolMedicionRef.current=null
    setPerfilElevacion(null)
  }

  function activarToolMedicion(tool:'punto'|'linea'|'area') {
    limpiarMedicion()
    setToolMedicion(tool); toolMedicionRef.current=tool
    setPanelMedicion(true)
  }

  function exportarKML() {
    const puntos=puntosMedicionRef.current
    if (puntos.length===0) return
    const tool=toolMedicionRef.current??'punto'
    let placemarks=puntos.map(p=>`
    <Placemark>
      <name>${p.nombre}</name>
      <Style><IconStyle><Icon><href>http://maps.google.com/mapfiles/kml/shapes/placemark_circle.png</href></Icon><color>ff00aaff</color><scale>1.2</scale></IconStyle></Style>
      <Point><coordinates>${p.lng},${p.lat},0</coordinates></Point>
    </Placemark>`).join('')

    if ((tool==='linea'||tool==='area')&&puntos.length>=2) {
      const coords=puntos.map(p=>`${p.lng},${p.lat},0`).join(' ')
      const coordsCerradas=tool==='area'?coords+' '+`${puntos[0].lng},${puntos[0].lat},0`:coords
      placemarks+=`
    <Placemark>
      <name>${tool==='area'?'Area medida':'Linea medida'}</name>
      <Style><LineStyle><color>ff00aaff</color><width>2</width></LineStyle>${tool==='area'?'<PolyStyle><color>1900aaff</color></PolyStyle>':''}</Style>
      ${tool==='area'?`<Polygon><outerBoundaryIs><LinearRing><coordinates>${coordsCerradas}</coordinates></LinearRing></outerBoundaryIs></Polygon>`:`<LineString><coordinates>${coords}</coordinates></LineString>`}
    </Placemark>`
    }

    const kml=`<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Medicion PIGC - ${new Date().toLocaleDateString('es-MX')}</name>
    <description>Exportado desde Gesti by TRA-ZAR</description>
    ${placemarks}
  </Document>
</kml>`

    const blob=new Blob([kml],{type:'application/vnd.google-earth.kml+xml'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url; a.download=`medicion-trazar-${Date.now()}.kml`
    a.click(); URL.revokeObjectURL(url)
  }

  async function terminarLinea() {
    if (puntosLinea.length<2) return
    setModoEdicion(null)
    if (capaSeleccionada==='caminos') setMostrarFormCamino(true)
    else setMostrarFormTuberia(true)
  }

  async function guardarTuberia() {
    if (!formTuberia.nombre.trim()||puntosLinea.length<2) return
    const supabase=createClient()
    const diametro_mm=formTuberia.diametro_pulgadas?Math.round(parseFloat(formTuberia.diametro_pulgadas)*25.4):null
    const {data}=await supabase.from('tuberias').insert([{
      nombre:formTuberia.nombre,tipo_red:formTuberia.tipo_red,material:formTuberia.material,
      diametro_mm,estatus:formTuberia.estatus,coordenadas:puntosLinea,
      observaciones:[formTuberia.observaciones,formTuberia.condicion?'Condicion: '+formTuberia.condicion:'',formTuberia.profundidad_metros?'Profundidad: '+formTuberia.profundidad_metros+' m':''].filter(Boolean).join(' | '),
    }]).select().single()
    if (data&&map.current) {
      const color=formTuberia.tipo_red==='agua_potable'?'#2d6080':'#92400e'
      const idx=Date.now()
      map.current.addSource('linea-'+idx,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:puntosLinea.map(([lat,lng])=>[lng,lat])}}})
      map.current.addLayer({id:'layer-'+idx,type:'line',source:'linea-'+idx,paint:{'line-color':color,'line-width':3,'line-opacity':0.9}})
      map.current.on('click','layer-'+idx,()=>setElementoSeleccionado({tipo:'tuberia',datos:data}))
      const svgTub=formTuberia.tipo_red==='agua_potable'
        ?`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#2d6080" stroke="white" stroke-width="1.5"/><path d="M12 5C12 5 7 10 7 13.5C7 16.5 9.2 19 12 19C14.8 19 17 16.5 17 13.5C17 10 12 5 12 5Z" fill="white" opacity="0.9"/></svg>`
        :`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#92400e" stroke="white" stroke-width="1.5"/><rect x="7" y="10" width="10" height="4" rx="1" fill="white" opacity="0.9"/><path d="M10 10L10 7M14 10L14 7" stroke="white" stroke-width="1.5" stroke-linecap="round"/></svg>`
      const primerPunto=puntosLinea[0]
      const elInicio=document.createElement('div')
      elInicio.dataset.capa=formTuberia.tipo_red==='agua_potable'?'agua_potable':'drenaje'
      elInicio.style.cssText='width:24px;height:24px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      elInicio.innerHTML=svgTub
      elInicio.addEventListener('click',()=>setElementoSeleccionado({tipo:'tuberia',datos:data}))
      const mk=new mapboxgl.Marker({element:elInicio,anchor:'center'}).setLngLat([primerPunto[1],primerPunto[0]]).addTo(map.current)
      marcadores.current.push(mk)
    }
    limpiarPreview(); setPuntosLinea([]); puntosLineaRef.current=[]
    setMostrarFormTuberia(false)
    setFormTuberia({nombre:'',tipo_red:formTuberia.tipo_red,material:'pvc',diametro_pulgadas:'',condicion:'buena',profundidad_metros:'',estatus:'activo',observaciones:''})
  }

  async function guardarCamino() {
    if (!formCamino.nombre.trim()||puntosLinea.length<2) return
    const supabase=createClient()
    const {data}=await supabase.from('caminos').insert([{
      nombre:formCamino.nombre,tramo_inicio:formCamino.tramo_inicio||'Inicio',
      tramo_fin:formCamino.tramo_fin||'Fin',tipo_superficie:formCamino.tipo_superficie,
      condicion:formCamino.condicion,longitud_metros:formCamino.longitud_metros?Number(formCamino.longitud_metros):null,
      observaciones:formCamino.observaciones,coordenadas:puntosLinea,
    }]).select().single()
    if (data&&map.current) {
      const idx=Date.now()
      map.current.addSource('camino-'+idx,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:puntosLinea.map(([lat,lng])=>[lng,lat])}}})
      map.current.addLayer({id:'camino-layer-'+idx,type:'line',source:'camino-'+idx,paint:{'line-color':'#10b981','line-width':3,'line-opacity':0.9}})
      map.current.on('click','camino-layer-'+idx,()=>setElementoSeleccionado({tipo:'camino',datos:data}))
      const primerPunto=puntosLinea[0]
      const elCamino=document.createElement('div')
      elCamino.dataset.capa='caminos'
      elCamino.style.cssText='width:26px;height:26px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      elCamino.innerHTML=`<svg width="26" height="26" viewBox="0 0 26 26" fill="none"><circle cx="13" cy="13" r="12" fill="${formCamino.condicion==='bueno'?'#10b981':formCamino.condicion==='regular'?'#f59e0b':formCamino.condicion==='malo'?'#f97316':'#ef4444'}" stroke="white" stroke-width="1.5"/><path d="M7 17 L10 9 L13 14 L16 9 L19 17" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
      elCamino.addEventListener('click',()=>setElementoSeleccionado({tipo:'camino',datos:data}))
      const mk=new mapboxgl.Marker({element:elCamino,anchor:'center'}).setLngLat([primerPunto[1],primerPunto[0]]).addTo(map.current)
      marcadores.current.push(mk)
    }
    limpiarPreview(); setPuntosLinea([]); puntosLineaRef.current=[]
    setMostrarFormCamino(false)
    setFormCamino({nombre:'',tramo_inicio:'',tramo_fin:'',tipo_superficie:'asfalto',condicion:'bueno',longitud_metros:'',observaciones:''})
  }

  async function guardarElemento() {
    if (!formElemento.nombre.trim()||!posElemento) return
    const supabase=createClient()
    const {data}=await supabase.from('elementos_hidraulicos').insert([{
      nombre:formElemento.nombre,tipo_elemento:formElemento.tipo_elemento,tipo_red:formElemento.tipo_red,
      descripcion:formElemento.descripcion,estatus:formElemento.estatus,lat:posElemento.lat,lng:posElemento.lng,
    }]).select().single()
    if (data&&map.current) {
      const iconos:Record<string,string>={valvula:'🔵',compuerta:'🟤',hidrante:'🔴',caja_valvulas:'🟦',pozo_visita:'⚫',descarga:'🟠',otro:'⚪'}
      const el=document.createElement('div')
      el.style.cssText='font-size:18px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3));'
      el.innerHTML=iconos[formElemento.tipo_elemento]??'⚪'
      el.dataset.capa='elementos'
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'elemento',datos:data}))
      const mk=new mapboxgl.Marker(el).setLngLat([posElemento.lng,posElemento.lat]).addTo(map.current)
      marcadores.current.push(mk)
    }
    setMostrarFormElemento(false); setPosElemento(null)
    setFormElemento({nombre:'',tipo_elemento:'valvula',tipo_red:'agua_potable',descripcion:'',estatus:'activo'})
  }

  async function guardarViviendaMapa() {
    if (!formVivienda.titular_nombre.trim()||!formVivienda.direccion.trim()||!posVivienda) return
    const supabase=createClient()
    const {data}=await supabase.from('viviendas').insert([{
      titular_nombre:formVivienda.titular_nombre,direccion:formVivienda.direccion,
      colonia:formVivienda.colonia||null,clave_catastral:formVivienda.clave_catastral||null,
      estatus:formVivienda.estatus,titular_telefono:formVivienda.titular_telefono||null,
      lat:posVivienda.lat,lng:posVivienda.lng,
    }]).select().single()
    if (data&&map.current) {
      const color=data.estatus==='activa'?'#10b981':data.estatus==='deshabitada'?'#6b7280':'#f59e0b'
      const svg=`<svg width="30" height="30" viewBox="0 0 30 30" fill="none"><circle cx="15" cy="15" r="13" fill="${color}" stroke="white" stroke-width="2"/><path d="M15 7 L22 13 L22 22 L8 22 L8 13 Z" fill="white" opacity="0.9"/><rect x="12" y="16" width="6" height="6" rx="0.5" fill="${color}"/></svg>`
      const el=document.createElement('div')
      el.dataset.capa='viviendas'
      el.style.cssText='width:30px;height:30px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.innerHTML=svg
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'vivienda',datos:data}))
      const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([posVivienda.lng,posVivienda.lat]).addTo(map.current)
      marcadores.current.push(mk)
    }
    setMostrarFormVivienda(false); setPosVivienda(null)
    setFormVivienda({titular_nombre:'',direccion:'',colonia:'',clave_catastral:'',estatus:'activa',titular_telefono:''})
  }

  async function guardarLuminariaMapa() {
    if (!formLuminaria.codigo.trim()||!posLuminaria) return
    const supabase=createClient()
    const {data,error}=await supabase.from('luminarias').insert([{
      codigo:formLuminaria.codigo,
      ubicacion:formLuminaria.ubicacion||'Sin ubicacion',
      tipo:formLuminaria.tipo,
      estatus:formLuminaria.estatus,
      registrado_por:formLuminaria.registrado_por||null,
      lat:posLuminaria.lat,
      lng:posLuminaria.lng,
    }]).select().single()
    if (error) { alert('Error: '+error.message); return }
    if (data&&map.current) {
      const lat=posLuminaria.lat; const lng=posLuminaria.lng
      const color=data.estatus==='operativa'?'#10b981':data.estatus==='falla'?'#ef4444':'#f59e0b'
      const svg=`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="${color}" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white" opacity="0.9"/><rect x="14.5" y="16" width="3" height="6" rx="1" fill="white" opacity="0.9"/><line x1="16" y1="22" x2="16" y2="25" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="25" x2="19" y2="25" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`
      const el=document.createElement('div')
      el.dataset.capa='luminarias'
      el.style.cssText='width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.innerHTML=svg
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'luminaria',datos:data}))
      const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([lng,lat]).addTo(map.current)
      marcadores.current.push(mk)
    }
    setMostrarFormLuminaria(false); setPosLuminaria(null)
    setFormLuminaria({codigo:'',ubicacion:'',tipo:'led',estatus:'operativa',registrado_por:''})
  }

  async function cargarTodasLasCapas() {
    const supabase=createClient()
    const {data:luminarias}=await supabase.from('luminarias').select('*')
    luminarias?.forEach(lum=>agregarMarcador(lum))
    const {data:puntosEmlid}=await supabase.from('puntos_emlid').select('*')
    puntosEmlid?.forEach(p=>agregarMarcadorEmlid(p,p.modulo))
    const {data:lineasEmlid}=await supabase.from('lineas_emlid').select('*')
    lineasEmlid?.forEach((l,i)=>agregarLineaEmlid(l,i))
    const {data:elementos}=await supabase.from('elementos_hidraulicos').select('*')
    elementos?.forEach(elem=>agregarMarcadorElemento(elem))
    const {data:tuberias}=await supabase.from('tuberias').select('*')
    tuberias?.forEach((tub,i)=>{
      if (!tub.coordenadas||tub.coordenadas.length<2) return
      const color=tub.tipo_red==='agua_potable'?'#2d6080':'#92400e'
      const sid='tuberia-'+i,lid='tuberia-layer-'+i
      if (map.current?.getSource(sid)) return
      map.current?.addSource(sid,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:tub.coordenadas.map(([lat,lng]:[number,number])=>[lng,lat])}}})
      map.current?.addLayer({id:lid,type:'line',source:sid,paint:{'line-color':color,'line-width':3,'line-opacity':0.9}})
      map.current?.on('click',lid,()=>setElementoSeleccionado({tipo:'tuberia',datos:tub}))
      const p0=tub.coordenadas[0] as [number,number]
      const svgTub=tub.tipo_red==='agua_potable'
        ?`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#2d6080" stroke="white" stroke-width="1.5"/><path d="M12 5C12 5 7 10 7 13.5C7 16.5 9.2 19 12 19C14.8 19 17 16.5 17 13.5C17 10 12 5 12 5Z" fill="white" opacity="0.9"/></svg>`
        :`<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#92400e" stroke="white" stroke-width="1.5"/><rect x="7" y="10" width="10" height="4" rx="1" fill="white" opacity="0.9"/></svg>`
      const el=document.createElement('div')
      el.style.cssText='width:24px;height:24px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.innerHTML=svgTub; el.dataset.capa=tub.tipo_red==='agua_potable'?'agua_potable':'drenaje'
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'tuberia',datos:tub}))
      const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([p0[1],p0[0]]).addTo(map.current!)
      marcadores.current.push(mk)
    })
    const {data:cams}=await supabase.from('caminos').select('*')
    cams?.forEach((cam,i)=>{
      if (!cam.coordenadas||cam.coordenadas.length<2) return
      const sid='camino-map-'+i,lid='camino-layer-map-'+i
      if (map.current?.getSource(sid)) return
      map.current?.addSource(sid,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:cam.coordenadas.map(([lat,lng]:[number,number])=>[lng,lat])}}})
      map.current?.addLayer({id:lid,type:'line',source:sid,paint:{'line-color':'#10b981','line-width':3,'line-opacity':0.9}})
      map.current?.on('click',lid,()=>setElementoSeleccionado({tipo:'camino',datos:cam}))
      const p0=cam.coordenadas[0] as [number,number]
      const el=document.createElement('div')
      el.dataset.capa='caminos'
      el.style.cssText='width:26px;height:26px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.innerHTML=`<svg width="26" height="26" viewBox="0 0 26 26" fill="none"><circle cx="13" cy="13" r="12" fill="${cam.condicion==='bueno'?'#10b981':cam.condicion==='regular'?'#f59e0b':'#ef4444'}" stroke="white" stroke-width="1.5"/><path d="M7 17 L10 9 L13 14 L16 9 L19 17" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
      el.addEventListener('click',()=>setElementoSeleccionado({tipo:'camino',datos:cam}))
      const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([p0[1],p0[0]]).addTo(map.current!)
      marcadores.current.push(mk)
    })
    const {data:predios}=await supabase.from('predios').select('*')
    predios?.forEach(predio=>cargarPredioPorId(predio))

    // Ortofotos guardadas
    const {data:ortos}=await supabase.from('ortofotos').select('*').order('created_at',{ascending:true})
    ortos?.forEach(orto=>{
      if (!orto.url||!orto.coordenadas) return
      const id='ortofoto-'+orto.id
      try {
        map.current?.addSource(id,{type:'image',url:orto.url,coordinates:orto.coordenadas})
        map.current?.addLayer({id:id+'-layer',type:'raster',source:id,paint:{'raster-opacity':(orto.opacidad??80)/100},layout:{visibility:orto.visible!==false?'visible':'none'}})
      } catch(e){ console.error('Error cargando ortofoto',e) }
      setOrtofotos(prev=>[...prev,{id,nombre:orto.nombre??'Ortofoto',opacidad:orto.opacidad??80,visible:orto.visible!==false,dbId:orto.id}])
    })

    const { data: viviendas } = await supabase.from('viviendas').select('*')
    viviendas?.forEach((viv: any) => {
      if (!viv.lat || !viv.lng) return
      const color = viv.estatus === 'activa' ? '#10b981' : viv.estatus === 'deshabitada' ? '#6b7280' : '#f59e0b'
      const svg = `<svg width="30" height="30" viewBox="0 0 30 30" fill="none"><circle cx="15" cy="15" r="13" fill="${color}" stroke="white" stroke-width="2"/><path d="M15 7 L22 13 L22 22 L8 22 L8 13 Z" fill="white" opacity="0.9"/><rect x="12" y="16" width="6" height="6" rx="0.5" fill="${color}"/></svg>`
      const el = document.createElement('div')
      el.dataset.capa = 'viviendas'
      el.style.cssText = 'width:30px;height:30px;cursor:pointer;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
      el.innerHTML = svg
      el.addEventListener('click', () => setElementoSeleccionado({ tipo: 'vivienda', datos: viv }))
      const mk = new mapboxgl.Marker({ element: el, anchor: 'center' }).setLngLat([viv.lng, viv.lat]).addTo(map.current!)
      marcadores.current.push(mk)
    })
  }

  function agregarMarcador(lum:any) {
    if (!map.current) return
    const color=lum.estatus==='operativa'?'#10b981':lum.estatus==='falla'?'#ef4444':'#f59e0b'
    const svg=`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="${color}" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white" opacity="0.9"/><rect x="14.5" y="16" width="3" height="6" rx="1" fill="white" opacity="0.9"/><line x1="16" y1="22" x2="16" y2="25" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="25" x2="19" y2="25" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`
    const el=document.createElement('div')
    el.dataset.capa='luminarias'
    el.style.cssText='width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
    el.innerHTML=svg
    el.addEventListener('click',()=>setElementoSeleccionado({tipo:'luminaria',datos:lum}))
    const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat(lum.lng&&lum.lat?[lum.lng,lum.lat]:[-98.7110+(Math.random()-0.5)*0.01,20.1010+(Math.random()-0.5)*0.01]).addTo(map.current!)
    marcadores.current.push(mk)
  }

  function agregarMarcadorEmlid(punto:any,modulo:string) {
    if (!map.current) return
    const color=modulo==='caminos'?'#10b981':'#2d6080'
    const el=document.createElement('div')
    el.dataset.capa=modulo==='agua'?'agua_potable':modulo
    el.style.cssText='width:14px;height:14px;cursor:pointer;filter:drop-shadow(0 1px 3px rgba(0,0,0,0.4));'
    el.innerHTML=`<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5" fill="${color}" stroke="white" stroke-width="2"/><circle cx="7" cy="7" r="2" fill="white"/></svg>`
    el.addEventListener('click',()=>setElementoSeleccionado({tipo:'punto_emlid',datos:{...punto,modulo}}))
    const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([punto.lng,punto.lat]).addTo(map.current!)
    marcadores.current.push(mk)
  }

  function agregarLineaEmlid(linea:any,idx:number) {
    if (!map.current||!map.current.isStyleLoaded()) return
    const sid='linea-central-'+idx,lid='layer-central-'+idx
    if (map.current.getSource(sid)) return
    map.current.addSource(sid,{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:linea.coordenadas.map(([lat,lng]:[number,number])=>[lng,lat])}}})
    map.current.addLayer({id:lid,type:'line',source:sid,paint:{'line-color':linea.color??'#2d6080','line-width':3,'line-opacity':0.9}})
    map.current.on('click',lid,()=>setElementoSeleccionado({tipo:'linea_emlid',datos:linea}))
  }

  function agregarMarcadorElemento(elem:any) {
    if (!map.current) return
    const svgPorTipo:Record<string,string>={
      valvula:`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="#2d6080" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="none" stroke="white" stroke-width="2"/><line x1="16" y1="6" x2="16" y2="10" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="16" y1="22" x2="16" y2="26" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="16" x2="10" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="22" y1="16" x2="26" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`,
      hidrante:`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="#ef4444" stroke="white" stroke-width="2"/><rect x="12" y="10" width="8" height="12" rx="2" fill="white"/><rect x="10" y="13" width="3" height="3" rx="0.5" fill="white"/><rect x="19" y="13" width="3" height="3" rx="0.5" fill="white"/></svg>`,
      pozo_visita:`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="#374151" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="7" fill="none" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="white"/></svg>`,
      otro:`<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="14" fill="#6b7280" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="4" fill="white"/></svg>`,
    }
    const el=document.createElement('div')
    el.dataset.capa='elementos'
    el.style.cssText='width:32px;height:32px;cursor:pointer;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));'
    el.innerHTML=svgPorTipo[elem.tipo_elemento]??svgPorTipo['otro']
    el.addEventListener('click',()=>setElementoSeleccionado({tipo:'elemento',datos:elem}))
    const mk=new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([elem.lng,elem.lat]).addTo(map.current!)
    marcadores.current.push(mk)
  }

  function toggleCapa(capaId:string) {
    const capa=capas.find(c=>c.id===capaId)
    const nuevaActiva=!capa?.activa
    setCapas(prev=>prev.map(c=>c.id===capaId?{...c,activa:nuevaActiva}:c))
    marcadores.current.forEach(marker=>{
      const el=marker.getElement()
      if (el.dataset.capa===capaId) el.style.display=nuevaActiva?'block':'none'
    })
    if (map.current) {
      map.current.getStyle()?.layers?.forEach(layer=>{
        const lid=layer.id
        const meta=(layer as any).metadata
        if (meta?.capa===capaId){map.current!.setLayoutProperty(lid,'visibility',nuevaActiva?'visible':'none');return}
        if (capaId==='agua_potable'&&lid.startsWith('tuberia-')&&lid.includes('-layer-')){map.current!.setLayoutProperty(lid,'visibility',nuevaActiva?'visible':'none');return}
        if (capaId==='drenaje'&&lid.startsWith('tuberia-')&&lid.includes('-layer-')){map.current!.setLayoutProperty(lid,'visibility',nuevaActiva?'visible':'none');return}
        if (capaId==='caminos'&&(lid.startsWith('camino-layer-')||lid.startsWith('layer-central-'))){map.current!.setLayoutProperty(lid,'visibility',nuevaActiva?'visible':'none');return}
        if (capaId==='predios'&&(lid.startsWith('pf-')||lid.startsWith('pl-'))){map.current!.setLayoutProperty(lid,'visibility',nuevaActiva?'visible':'none');return}
      })
    }
  }

  function cambiarEstilo() {
    if (!map.current) return
    const nuevo=estiloMapa==='satellite'?'mapbox://styles/mapbox/streets-v12':'mapbox://styles/mapbox/satellite-streets-v12'
    map.current.setStyle(nuevo)
    map.current.once('style.load',()=>{
      if (terreno3D){
        map.current!.addSource('mapbox-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14})
        map.current!.setTerrain({source:'mapbox-dem',exaggeration:1.5})
      }
      cargarTodasLasCapas()
    })
    setEstiloMapa(estiloMapa==='satellite'?'streets':'satellite')
  }

  function toggle3D() {
    if (!map.current) return
    if (terreno3D){
      map.current.setTerrain(null)
      map.current.easeTo({pitch:0,bearing:0,duration:1000})
    } else {
      if (!map.current.getSource('mapbox-dem')) map.current.addSource('mapbox-dem',{type:'raster-dem',url:'mapbox://mapbox.mapbox-terrain-dem-v1',tileSize:512,maxzoom:14})
      map.current.setTerrain({source:'mapbox-dem',exaggeration:1.5})
      map.current.easeTo({pitch:45,bearing:-17,duration:1000})
    }
    setTerreno3D(!terreno3D)
  }

  async function importarOrtofoto(file: File) {
    if (!map.current) return
    const supabase = createClient()
    const esTiff = file.name.toLowerCase().endsWith('.tif') || file.name.toLowerCase().endsWith('.tiff')

    let url: string
    let coords: [[number, number], [number, number], [number, number], [number, number]]

    if (esTiff) {
      // Leer GeoTIFF y extraer coordenadas reales
      try {
        const GeoTIFF = await import('geotiff')
        const arrayBuffer = await file.arrayBuffer()
        const tiff = await GeoTIFF.fromArrayBuffer(arrayBuffer)
        const image = await tiff.getImage()
        const bbox = image.getBoundingBox() // [minX, minY, maxX, maxY] en WGS84
        const [minLng, minLat, maxLng, maxLat] = bbox
        coords = [
          [minLng, maxLat], // top-left
          [maxLng, maxLat], // top-right
          [maxLng, minLat], // bottom-right
          [minLng, minLat], // bottom-left
        ]
        // Renderizar el GeoTIFF como imagen PNG para mostrarlo
        const canvas = document.createElement('canvas')
        const width = image.getWidth()
        const height = image.getHeight()
        // Limitar resolución para rendimiento
        const scale = Math.min(1, 2048 / Math.max(width, height))
        canvas.width = Math.round(width * scale)
        canvas.height = Math.round(height * scale)
        const ctx = canvas.getContext('2d')!
        const rasters = await image.readRasters({ interleave: true, width: canvas.width, height: canvas.height })
        const data = rasters as Uint8Array
        const imageData = ctx.createImageData(canvas.width, canvas.height)
        const samplesPerPixel = image.getSamplesPerPixel()
        for (let i = 0; i < canvas.width * canvas.height; i++) {
          if (samplesPerPixel >= 3) {
            imageData.data[i*4]   = data[i*samplesPerPixel]     // R
            imageData.data[i*4+1] = data[i*samplesPerPixel+1]   // G
            imageData.data[i*4+2] = data[i*samplesPerPixel+2]   // B
            imageData.data[i*4+3] = samplesPerPixel>=4 ? data[i*samplesPerPixel+3] : 255 // A
          } else {
            // Escala de grises
            const v = data[i]
            imageData.data[i*4]=imageData.data[i*4+1]=imageData.data[i*4+2]=v
            imageData.data[i*4+3]=255
          }
        }
        ctx.putImageData(imageData, 0, 0)
        url = canvas.toDataURL('image/png')
      } catch(e) {
        alert('Error leyendo GeoTIFF. Verifica que el archivo tenga coordenadas WGS84 válidas.')
        console.error(e)
        return
      }
    } else {
      // PNG/JPG — anclar al área visible del mapa
      url = await new Promise(res=>{ const r=new FileReader(); r.onload=e=>res(e.target?.result as string); r.readAsDataURL(file) })
      const center = map.current.getCenter()
      const zoom = map.current.getZoom()
      const deg = 360 / Math.pow(2, zoom) * 0.5
      coords = [
        [center.lng-deg, center.lat+deg*0.6],
        [center.lng+deg, center.lat+deg*0.6],
        [center.lng+deg, center.lat-deg*0.6],
        [center.lng-deg, center.lat-deg*0.6],
      ]
    }

    // Subir a Supabase Storage
    const ext = esTiff ? 'png' : (file.name.split('.').pop()??'jpg')
    const path = `ortofotos/${Date.now()}.${ext}`
    const blob = await (await fetch(url)).blob()
    const { error: uploadError } = await supabase.storage.from('ortofotos').upload(path, blob, { contentType: 'image/'+ext })
    if (uploadError) { alert('Error al subir: '+uploadError.message); return }

    const { data: urlData } = supabase.storage.from('ortofotos').getPublicUrl(path)
    const publicUrl = urlData.publicUrl

    // Guardar en tabla
    const { data } = await supabase.from('ortofotos').insert([{
      url: publicUrl, nombre: file.name, opacidad: 80, coordenadas: coords, visible: true,
    }]).select().single()
    if (!data) return

    const id = 'ortofoto-' + data.id
    map.current.addSource(id, { type:'image', url: publicUrl, coordinates: coords })
    map.current.addLayer({ id: id+'-layer', type:'raster', source: id, paint:{'raster-opacity':0.8} })
    setOrtofotos(prev=>[...prev,{id, nombre:file.name, opacidad:80, visible:true, dbId:data.id}])

    // Volar a la ortofoto
    if (esTiff) {
      const bounds = new mapboxgl.LngLatBounds(coords[3] as any, coords[1] as any)
      map.current.fitBounds(bounds, { padding:40, duration:1500 })
    }
  }

  async function cambiarOpacidadOrtofoto(id: string, opacidad: number) {
    if (!map.current) return
    map.current.setPaintProperty(id+'-layer','raster-opacity',opacidad/100)
    setOrtofotos(prev=>prev.map(o=>o.id===id?{...o,opacidad}:o))
    // Actualizar en BD
    const orto = ortofotos.find(o=>o.id===id)
    if (orto?.dbId) {
      const supabase = createClient()
      await supabase.from('ortofotos').update({opacidad}).eq('id',orto.dbId)
    }
  }

  async function toggleVisibilidadOrtofoto(id: string) {
    if (!map.current) return
    const orto = ortofotos.find(o=>o.id===id)
    if (!orto) return
    const nuevaVis = !orto.visible
    map.current.setLayoutProperty(id+'-layer','visibility',nuevaVis?'visible':'none')
    setOrtofotos(prev=>prev.map(o=>o.id===id?{...o,visible:nuevaVis}:o))
    if (orto.dbId) {
      const supabase = createClient()
      await supabase.from('ortofotos').update({visible:nuevaVis}).eq('id',orto.dbId)
    }
  }

  async function eliminarOrtofoto(id: string) {
    if (!map.current) return
    const orto = ortofotos.find(o=>o.id===id)
    if (map.current.getLayer(id+'-layer')) map.current.removeLayer(id+'-layer')
    if (map.current.getSource(id)) map.current.removeSource(id)
    setOrtofotos(prev=>prev.filter(o=>o.id!==id))
    if (orto?.dbId) {
      const supabase = createClient()
      await supabase.from('ortofotos').delete().eq('id',orto.dbId)
    }
  }

  function agregarMarcadorFoto(foto:any) {
    if (!map.current) return
    const el = document.createElement('div')
    el.style.cssText = 'width:36px;height:36px;cursor:pointer;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.5));'
    el.innerHTML = `<svg width="36" height="36" viewBox="0 0 36 36" fill="none">
      <circle cx="18" cy="18" r="16" fill="#1a1a2e" stroke="white" stroke-width="2"/>
      <rect x="10" y="13" width="16" height="12" rx="2" fill="white" opacity="0.9"/>
      <circle cx="18" cy="19" r="4" fill="#2d6080"/>
      <circle cx="18" cy="19" r="2" fill="white"/>
      <rect x="20" y="11" width="4" height="3" rx="1" fill="white" opacity="0.7"/>
    </svg>`
    el.addEventListener('click',()=>setFotoVisor(foto))
    const mk = new mapboxgl.Marker({element:el,anchor:'center'}).setLngLat([foto.lng,foto.lat]).addTo(map.current!)
    fotoMarkers.current.push(mk)
  }

  async function cargarFotosCampo() {
    const supabase = createClient()
    const { data } = await supabase.from('fotos_campo').select('*').order('created_at',{ascending:false})
    data?.forEach(foto=>agregarMarcadorFoto(foto))
  }

  function activarPendiente() {
    // Limpiar anterior
    pendienteMarkers.current.forEach(m=>m.remove()); pendienteMarkers.current=[]
    if (map.current?.getLayer('pendiente-layer')) map.current.removeLayer('pendiente-layer')
    if (map.current?.getSource('pendiente-linea')) map.current.removeSource('pendiente-linea')
    setPuntosPendiente([]); puntosPendienteRef.current=[]
    setResultadoPendiente(null)
    setToolPendiente(true); toolPendienteRef.current=true
  }

  function limpiarPendiente() {
    pendienteMarkers.current.forEach(m=>m.remove()); pendienteMarkers.current=[]
    if (map.current?.getLayer('pendiente-layer')) map.current.removeLayer('pendiente-layer')
    if (map.current?.getSource('pendiente-linea')) map.current.removeSource('pendiente-linea')
    setPuntosPendiente([]); puntosPendienteRef.current=[]
    setResultadoPendiente(null)
    setToolPendiente(false); toolPendienteRef.current=false
  }

  async function buscarDireccion(query: string) {
    if (!query.trim()) { setResultadosBusqueda([]); return }

    // Si son coordenadas directas (lat,lng)
    const coordMatch = query.match(/^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/)
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1])
      const lng = parseFloat(coordMatch[2])
      if (lat>=-90&&lat<=90&&lng>=-180&&lng<=180) {
        map.current?.flyTo({ center:[lng,lat], zoom:17, duration:1500 })
        setResultadosBusqueda([])
        setBusquedaDir('')
        return
      }
    }

    setBuscando(true)
    try {
      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
      if (!token) {
        console.warn('Falta NEXT_PUBLIC_MAPBOX_TOKEN para geocodificación.')
        setResultadosBusqueda([])
        return
      }

      const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${token}&language=es&country=mx&proximity=-98.7110,20.1010&limit=5`
      const res = await fetch(url)

      if (!res.ok) {
        const text = await res.text()
        console.error('Mapbox respondió con error:', text)
        setResultadosBusqueda([])
        return
      }

      const text = await res.text()
      if (!text.trim()) {
        setResultadosBusqueda([])
        return
      }

      let data: any
      try {
        data = JSON.parse(text)
      } catch {
        console.error('Mapbox devolvió contenido no JSON:', text.slice(0, 200))
        setResultadosBusqueda([])
        return
      }

      setResultadosBusqueda(data.features ?? [])
    } catch(e) { console.error('Error en buscarDireccion:', e) }
    finally { setBuscando(false) }
  }

  function irAResultado(feature: any) {
    if (!map.current) return
    const [lng, lat] = feature.center
    map.current.flyTo({ center:[lng,lat], zoom:16, duration:1500 })
    setResultadosBusqueda([])
    setBusquedaDir(feature.place_name)
  }

  function irAMiUbicacion() {
    if (!navigator.geolocation||!map.current) return
    navigator.geolocation.getCurrentPosition(p=>{
      map.current!.flyTo({center:[p.coords.longitude,p.coords.latitude],zoom:17,duration:1500})
    })
  }

  function getLinkModulo(capaId:string): string {
    const links:Record<string,string>={luminarias:'/luminarias',caminos:'/caminos',agua_potable:'/agua',drenaje:'/agua',elementos:'/agua',viviendas:'/viviendas',predios:'/predios'}
    return links[capaId]??'/'
  }

  function renderInfoPanel() {
    if (!elementoSeleccionado) return null
    const {tipo,datos}=elementoSeleccionado
    const filas:{label:string;valor:string}[]=[]
    let titulo='',subtitulo='',color='#2d6080',icono='📍',linkModulo='/'

    if (tipo==='luminaria'){
      titulo=datos.codigo;subtitulo='Luminaria';icono='💡';linkModulo='/luminarias'
      color=datos.estatus==='operativa'?'#10b981':datos.estatus==='falla'?'#ef4444':'#f59e0b'
      filas.push({label:'Ubicacion',valor:datos.ubicacion},{label:'Tipo',valor:datos.tipo??'---'},{label:'Estatus',valor:datos.estatus},{label:'Registrada',valor:new Date(datos.created_at).toLocaleDateString('es-MX')})
    } else if (tipo==='punto_emlid'){
      titulo=datos.nombre;subtitulo='Punto '+datos.modulo;icono='📍'
      color=datos.modulo==='caminos'?'#10b981':'#2d6080';linkModulo=datos.modulo==='caminos'?'/caminos':'/agua'
      filas.push({label:'Latitud',valor:Number(datos.lat).toFixed(6)},{label:'Longitud',valor:Number(datos.lng).toFixed(6)},{label:'Elevacion',valor:datos.elevacion?Number(datos.elevacion).toFixed(3)+' m':'---'})
    } else if (tipo==='linea_emlid'){
      titulo=datos.codigo;subtitulo='Linea '+datos.modulo;icono='〰';color=datos.color??'#2d6080'
      linkModulo=datos.modulo==='caminos'?'/caminos':'/agua'
      filas.push({label:'Modulo',valor:datos.modulo},{label:'Puntos',valor:(datos.coordenadas?.length??0)+' puntos'})
    } else if (tipo==='elemento'){
      titulo=datos.nombre;subtitulo=datos.tipo_elemento?.replace('_',' ');icono='🔧';color='#8b5cf6';linkModulo='/agua'
      filas.push({label:'Tipo',valor:datos.tipo_elemento?.replace('_',' ')??'---'},{label:'Red',valor:datos.tipo_red?.replace('_',' ')??'---'},{label:'Estatus',valor:datos.estatus??'---'})
    } else if (tipo==='tuberia'){
      titulo=datos.nombre;subtitulo=datos.tipo_red?.replace('_',' ');icono='〰';linkModulo='/agua'
      color=datos.tipo_red==='agua_potable'?'#2d6080':'#92400e'
      const din=datos.diametro_mm?(datos.diametro_mm/25.4).toFixed(2)+'"':'---'
      filas.push({label:'Red',valor:datos.tipo_red?.replace('_',' ')??'---'},{label:'Material',valor:datos.material?.replace('_',' ')??'---'},{label:'Diametro',valor:din},{label:'Estatus',valor:datos.estatus??'---'})
      if (datos.observaciones) filas.push({label:'Notas',valor:datos.observaciones})
    } else if (tipo==='camino'){
      titulo=datos.nombre;subtitulo=datos.tipo_superficie??'Camino';icono='🛣️';linkModulo='/caminos'
      color=datos.condicion==='bueno'?'#10b981':datos.condicion==='critico'?'#ef4444':'#f59e0b'
      filas.push({label:'Tramo',valor:(datos.tramo_inicio??'')+' - '+(datos.tramo_fin??'')},{label:'Superficie',valor:datos.tipo_superficie??'---'},{label:'Condicion',valor:datos.condicion??'---'},{label:'Longitud',valor:datos.longitud_metros?datos.longitud_metros+' m':'---'})
    } else if (tipo==='vivienda'){
      titulo=datos.titular_nombre;subtitulo='Vivienda · '+datos.estatus;icono='🏠';linkModulo='/viviendas'
      color=datos.estatus==='activa'?'#10b981':datos.estatus==='deshabitada'?'#6b7280':'#f59e0b'
      filas.push({label:'Direccion',valor:datos.direccion},{label:'Colonia',valor:datos.colonia??'---'},{label:'Telefono',valor:datos.titular_telefono??'---'},{label:'Estatus',valor:datos.estatus})
      if (datos.clave_catastral) filas.push({label:'Clave catastral',valor:datos.clave_catastral})
    } else if (tipo==='predio'){
      titulo=datos.nombre;subtitulo=datos.uso_suelo?.replace('_',' ')??'Predio';icono='📐';linkModulo='/predios'
      color=USO_COLORES[datos.uso_suelo]??'#f97316'
      if (datos.superficie_m2) filas.push({label:'Superficie',valor:datos.superficie_m2>=10000?(datos.superficie_m2/10000).toFixed(4)+' ha':datos.superficie_m2.toFixed(2)+' m²'})
      if (datos.perimetro_m) filas.push({label:'Perimetro',valor:datos.perimetro_m.toFixed(2)+' m'})
      if (datos.superficie_m2) filas.push({label:'En m²',valor:datos.superficie_m2.toFixed(2)+' m²'},{label:'En acres',valor:(datos.superficie_m2*0.000247105).toFixed(4)+' acres'})
      if (datos.propietario) filas.push({label:'Propietario',valor:datos.propietario})
      if (datos.clave_catastral) filas.push({label:'Clave catastral',valor:datos.clave_catastral})
      filas.push({label:'Uso suelo',valor:datos.uso_suelo??'---'},{label:'Estatus',valor:datos.estatus??'---'})
      if (datos.observaciones) filas.push({label:'Observaciones',valor:datos.observaciones})
    }

    return (
      <div className="absolute bottom-20 right-4 z-20 rounded-2xl overflow-hidden shadow-2xl"
        style={{width:'270px',backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(12px)',border:'1px solid rgba(45,96,128,0.4)'}}>
        <div className="px-4 py-3 flex items-start justify-between" style={{borderBottom:'1px solid rgba(45,96,128,0.3)',backgroundColor:color+'20'}}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base flex-shrink-0" style={{backgroundColor:color+'30'}}>{icono}</div>
            <div>
              <p className="text-white font-bold text-sm leading-tight">{titulo}</p>
              <p className="text-xs capitalize" style={{color}}>{subtitulo}</p>
            </div>
          </div>
          <button onClick={()=>setElementoSeleccionado(null)} className="text-white/40 hover:text-white text-lg leading-none">x</button>
        </div>
        {(tipo==='luminaria'||tipo==='vivienda')&&datos.foto_url&&(
          <div className="h-32 overflow-hidden"><img src={datos.foto_url} alt={titulo} className="w-full h-full object-cover"/></div>
        )}
        <div className="px-4 py-3 space-y-2.5 max-h-64 overflow-y-auto">
          {filas.map((f,i)=>(
            <div key={i}>
              <p className="text-xs font-semibold uppercase tracking-wide mb-0.5" style={{color:'rgba(74,143,168,0.6)'}}>{f.label}</p>
              <p className="text-sm text-white">{f.valor}</p>
            </div>
          ))}
        </div>
        <div className="px-4 py-3 space-y-2" style={{borderTop:'1px solid rgba(45,96,128,0.3)'}}>
          {tipo==='predio'&&(
            <>
              <button onClick={()=>editarPredio(datos)}
                className="w-full text-center text-xs font-medium py-2 rounded-xl"
                style={{backgroundColor:'rgba(45,96,128,0.2)',color:'#4a8fa8',border:'1px solid rgba(45,96,128,0.4)'}}>
                ✏️ Editar predio
              </button>
              <button onClick={async()=>{
                if (!confirm('¿Eliminar este predio?')) return
                const supabase=createClient()
                await supabase.from('predios').delete().eq('id',datos.id)
                if (map.current?.getLayer('pf-'+datos.id)) map.current.removeLayer('pf-'+datos.id)
                if (map.current?.getLayer('pl-'+datos.id)) map.current.removeLayer('pl-'+datos.id)
                if (map.current?.getSource('ps-'+datos.id)) map.current.removeSource('ps-'+datos.id)
                setElementoSeleccionado(null)
              }} className="w-full text-center text-xs font-medium py-2 rounded-xl"
                style={{backgroundColor:'rgba(239,68,68,0.15)',color:'#ef4444',border:'1px solid rgba(239,68,68,0.3)'}}>
                🗑️ Eliminar predio
              </button>
            </>
          )}
          <a href={linkModulo} className="block w-full text-center text-xs font-medium py-2 rounded-xl"
            style={{backgroundColor:'rgba(45,96,128,0.3)',color:'#4a8fa8',border:'1px solid rgba(45,96,128,0.4)'}}>
            Ver en modulo
          </a>
        </div>
      </div>
    )
  }

  const esTrazandoPredio=modoEdicion==='predio_polygon'||modoEdicion==='predio_line'||modoEdicion==='predio_point'
  const esTrazandoLinea=modoEdicion==='tuberia'

  return (
    <div style={{width:'100%',height:'100%',position:'relative',overflow:'hidden'}}>
      <div ref={mapContainer} style={{width:'100%',height:'100%'}}/>

      {/* BOTON CAPAS */}
      <div className="absolute top-4 left-4 z-20">
        <button onClick={()=>setPanelCapas(!panelCapas)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-2xl text-sm font-medium transition-all"
          style={{backgroundColor:'rgba(14,28,38,0.9)',color:'white',backdropFilter:'blur(12px)',border:'1px solid rgba(45,96,128,0.4)'}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>
          </svg>
          Capas
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{transform:panelCapas?'rotate(180deg)':'rotate(0deg)',transition:'transform 0.2s'}}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {panelCapas&&(
          <div className="absolute top-12 left-0 rounded-2xl shadow-2xl overflow-hidden"
            style={{width:'280px',backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(16px)',border:'1px solid rgba(45,96,128,0.4)'}}>
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-widest mb-2 px-1" style={{color:'rgba(74,143,168,0.6)'}}>Capas del mapa</p>
              <div className="space-y-0.5">
                {capas.map(capa=>(
                  <div key={capa.id}>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all"
                      style={capaSeleccionada===capa.id?{backgroundColor:'rgba(255,255,255,0.12)',border:'1px solid rgba(255,255,255,0.15)'}:{border:'1px solid transparent'}}
                      onClick={()=>setCapaSeleccionada(capaSeleccionada===capa.id?null:capa.id)}
                      onMouseEnter={e=>{ if(capaSeleccionada!==capa.id) e.currentTarget.style.backgroundColor='rgba(255,255,255,0.06)' }}
                      onMouseLeave={e=>{ if(capaSeleccionada!==capa.id) e.currentTarget.style.backgroundColor='transparent' }}>
                      <span className="text-base flex-shrink-0">{capa.icon}</span>
                      <span className="flex-1 text-xs" style={{color:capa.activa?'rgba(255,255,255,0.85)':'rgba(255,255,255,0.3)'}}>{capa.label}</span>
                      <button onClick={e=>{e.stopPropagation();toggleCapa(capa.id)}}
                        className="w-8 h-4 rounded-full transition-all flex-shrink-0 relative"
                        style={{backgroundColor:capa.activa?capa.color:'rgba(255,255,255,0.15)'}}>
                        <div className="absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all" style={{left:capa.activa?'17px':'2px'}}/>
                      </button>
                    </div>
                    {capaSeleccionada===capa.id&&(
                      <div className="mt-1 ml-2 space-y-1">
                        {(capa.id==='agua_potable'||capa.id==='drenaje'||capa.id==='caminos')&&(
                          <div className="space-y-1 mb-2 px-1">
                            <button onClick={()=>{setModoEdicion(modoEdicion==='tuberia'?null:'tuberia');setPuntosLinea([]);puntosLineaRef.current=[];limpiarPreview()}}
                              className="w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
                              style={modoEdicion==='tuberia'?{backgroundColor:capa.color,color:'white'}:{backgroundColor:capa.color+'25',color:capa.color,border:'1px solid '+capa.color+'50'}}>
                              {modoEdicion==='tuberia'?'⏹ Trazando...':capa.id==='caminos'?'🛣️ Trazar camino':'〰 Trazar '+(capa.id==='agua_potable'?'agua':'drenaje')}
                            </button>
                            {modoEdicion==='tuberia'&&puntosLinea.length>=2&&(
                              <button onClick={terminarLinea} className="w-full px-2 py-1.5 rounded-lg text-xs font-medium bg-emerald-500 text-white">
                                ✓ Hecho ({puntosLinea.length} pts)
                              </button>
                            )}
                          </div>
                        )}
                        {capa.id==='elementos'&&(
                          <div className="mb-2 px-1">
                            <button onClick={()=>setModoEdicion(modoEdicion==='elemento'?null:'elemento')}
                              className="w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
                              style={modoEdicion==='elemento'?{backgroundColor:capa.color,color:'white'}:{backgroundColor:capa.color+'25',color:capa.color,border:'1px solid '+capa.color+'50'}}>
                              {modoEdicion==='elemento'?'📍 Click en mapa...':'🔧 Colocar elemento'}
                            </button>
                          </div>
                        )}
                        {capa.id==='luminarias'&&(
                          <div className="mb-2 px-1">
                            <button onClick={()=>setModoEdicion(modoEdicion==='luminaria'?null:'luminaria')}
                              className="w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
                              style={modoEdicion==='luminaria'?{backgroundColor:capa.color,color:'white'}:{backgroundColor:capa.color+'25',color:capa.color,border:'1px solid '+capa.color+'50'}}>
                              {modoEdicion==='luminaria'?'📍 Click en mapa...':'💡 Agregar luminaria'}
                            </button>
                          </div>
                        )}
                        {capa.id==='viviendas'&&(
                          <div className="mb-2 px-1">
                            <button onClick={()=>setModoEdicion(modoEdicion==='vivienda'?null:'vivienda')}
                              className="w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
                              style={modoEdicion==='vivienda'?{backgroundColor:capa.color,color:'white'}:{backgroundColor:capa.color+'25',color:capa.color,border:'1px solid '+capa.color+'50'}}>
                              {modoEdicion==='vivienda'?'📍 Click en mapa...':'🏠 Agregar vivienda'}
                            </button>
                          </div>
                        )}
                        {capa.id==='predios'&&(
                          <div className="mb-2 px-1 space-y-1">
                            {([
                              {modo:'predio_polygon' as ModoEdicion,label:'⬡ Trazar polígono'},
                              {modo:'predio_line' as ModoEdicion,label:'╱ Trazar lindero'},
                              {modo:'predio_point' as ModoEdicion,label:'● Punto de control'},
                            ]).map(t=>(
                              <button key={t.modo as string}
                                onClick={()=>activarTrazadoPredio(t.modo as any)}
                                className="w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-all"
                                style={modoEdicion===t.modo?{backgroundColor:capa.color,color:'white'}:{backgroundColor:capa.color+'25',color:capa.color,border:'1px solid '+capa.color+'50'}}>
                                {t.label}
                              </button>
                            ))}
                            {esTrazandoPredio&&(
                              <button onClick={terminarPredio} className="w-full px-2 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-white">
                                ✓ Hecho
                              </button>
                            )}
                          </div>
                        )}
                        <div className="px-1 mb-1">
                          <a href={getLinkModulo(capa.id)}
                            className="flex items-center gap-1.5 text-xs font-medium py-1.5 px-2 rounded-lg transition-all"
                            style={{color:capa.color}}
                            onMouseEnter={e=>e.currentTarget.style.backgroundColor='rgba(255,255,255,0.06)'}
                            onMouseLeave={e=>e.currentTarget.style.backgroundColor='transparent'}>
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                            </svg>
                            Ver en modulo
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTON FOTOS DE CAMPO */}
      <div className="absolute top-4 z-20" style={{left:'calc(11rem + 440px)'}}>
        <button onClick={()=>setPanelFotos(!panelFotos)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-2xl text-sm font-medium transition-all"
          style={{backgroundColor:panelFotos?'rgba(16,185,129,0.2)':'rgba(14,28,38,0.9)',color:panelFotos?'#10b981':'white',backdropFilter:'blur(12px)',border:panelFotos?'1px solid rgba(16,185,129,0.5)':'1px solid rgba(45,96,128,0.4)'}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="13" r="4"/>
          </svg>
          Fotos campo
        </button>

        {panelFotos&&(
          <div className="absolute top-12 left-0 rounded-2xl shadow-2xl overflow-hidden"
            style={{width:'220px',backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(16px)',border:'1px solid rgba(16,185,129,0.3)'}}>
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3 px-1" style={{color:'rgba(16,185,129,0.7)'}}>
                Fotos de campo
              </p>
              <button
                onClick={()=>{ setModeFoto(!modeFoto); modeFotoRef.current=!modeFoto }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all mb-2"
                style={modeFoto
                  ?{backgroundColor:'rgba(16,185,129,0.2)',color:'#10b981',border:'1px solid rgba(16,185,129,0.4)'}
                  :{backgroundColor:'rgba(16,185,129,0.1)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)'}}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
                {modeFoto?'📍 Click en mapa para foto':'📷 Agregar foto en mapa'}
              </button>
              {subiendoFoto&&(
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="w-3 h-3 border border-green-400/30 border-t-green-400 rounded-full animate-spin"/>
                  <p className="text-xs" style={{color:'rgba(16,185,129,0.7)'}}>Subiendo foto...</p>
                </div>
              )}
              <p className="text-xs px-1 mt-1" style={{color:'rgba(255,255,255,0.2)'}}>
                Las fotos aparecen como marcadores 📷 en el mapa
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Hint foto */}
      {modeFoto&&(
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-xl px-4 py-2 text-xs shadow-xl pointer-events-none"
          style={{backgroundColor:'rgba(16,185,129,0.15)',color:'#10b981',border:'1px solid rgba(16,185,129,0.3)',backdropFilter:'blur(8px)'}}>
          📷 Click en el mapa donde tomaste la foto — se abrirá el selector de archivo
        </div>
      )}

      {/* VISOR DE FOTO */}
      {fotoVisor&&(
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4"
          style={{backgroundColor:'rgba(0,0,0,0.85)',backdropFilter:'blur(8px)'}}
          onClick={()=>setFotoVisor(null)}>
          <div className="relative max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl"
            onClick={e=>e.stopPropagation()}
            style={{backgroundColor:'#0e1c26',border:'1px solid rgba(45,96,128,0.4)'}}>
            <img src={fotoVisor.url} alt={fotoVisor.nombre} className="w-full max-h-[70vh] object-contain"/>
            <div className="px-5 py-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-white font-bold">{fotoVisor.nombre}</p>
                  {fotoVisor.descripcion&&<p className="text-sm mt-1" style={{color:'rgba(74,143,168,0.7)'}}>{fotoVisor.descripcion}</p>}
                  <div className="flex items-center gap-4 mt-2">
                    <p className="text-xs font-mono" style={{color:'rgba(74,143,168,0.5)'}}>
                      {fotoVisor.lat.toFixed(6)}, {fotoVisor.lng.toFixed(6)}
                    </p>
                    {fotoVisor.registrado_por&&<p className="text-xs" style={{color:'rgba(74,143,168,0.5)'}}>por {fotoVisor.registrado_por}</p>}
                    <p className="text-xs" style={{color:'rgba(74,143,168,0.5)'}}>{new Date(fotoVisor.created_at).toLocaleDateString('es-MX')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={fotoVisor.url} download target="_blank"
                    className="px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
                    style={{backgroundColor:'rgba(45,96,128,0.3)',color:'#4a8fa8',border:'1px solid rgba(45,96,128,0.4)'}}>
                    ⬇️ Descargar
                  </a>
                  <button onClick={()=>setFotoVisor(null)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium"
                    style={{backgroundColor:'rgba(239,68,68,0.15)',color:'#ef4444',border:'1px solid rgba(239,68,68,0.3)'}}>
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTON MEDICION */}
      <div className="absolute top-4 left-44 z-20">
        <button onClick={()=>setPanelMedicion(!panelMedicion)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-2xl text-sm font-medium transition-all"
          style={{backgroundColor:panelMedicion?'rgba(245,158,11,0.2)':'rgba(14,28,38,0.9)',color:panelMedicion?'#f59e0b':'white',backdropFilter:'blur(12px)',border:panelMedicion?'1px solid rgba(245,158,11,0.5)':'1px solid rgba(45,96,128,0.4)'}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18"/><line x1="8" y1="3" x2="8" y2="21"/>
          </svg>
          Medir
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            style={{transform:panelMedicion?'rotate(180deg)':'rotate(0deg)',transition:'transform 0.2s'}}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {panelMedicion&&(
          <div className="absolute top-12 left-0 rounded-2xl shadow-2xl overflow-hidden"
            style={{width:'240px',backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(16px)',border:'1px solid rgba(245,158,11,0.3)'}}>
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3 px-1" style={{color:'rgba(245,158,11,0.7)'}}>
                Herramienta de medición
              </p>

              {/* Herramientas */}
              <div className="space-y-1 mb-3">
                {[
                  {key:'punto' as const, label:'Punto de control', icon:'📍', desc:'Click para colocar'},
                  {key:'linea' as const, label:'Medir distancia', icon:'📏', desc:'Click para trazar ruta'},
                  {key:'area' as const, label:'Medir area', icon:'⬡', desc:'Click para trazar area'},
                ].map(t=>(                  <button key={t.key}
                    onClick={()=>activarToolMedicion(t.key)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all text-left"
                    style={toolMedicion===t.key
                      ?{backgroundColor:'rgba(245,158,11,0.2)',color:'#f59e0b',border:'1px solid rgba(245,158,11,0.4)'}
                      :{color:'rgba(255,255,255,0.7)',border:'1px solid transparent'}}
                    onMouseEnter={e=>{ if(toolMedicion!==t.key) e.currentTarget.style.backgroundColor='rgba(255,255,255,0.06)' }}
                    onMouseLeave={e=>{ if(toolMedicion!==t.key) e.currentTarget.style.backgroundColor='transparent' }}>
                    <span className="text-base">{t.icon}</span>
                    <div>
                      <p>{t.label}</p>
                      <p className="text-xs mt-0.5" style={{color:'rgba(255,255,255,0.3)',fontSize:'10px'}}>{t.desc}</p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Info medicion */}
              {medicionInfo&&puntosMedicion.length>0&&(
                <div className="rounded-xl p-3 mb-3" style={{backgroundColor:'rgba(245,158,11,0.08)',border:'1px solid rgba(245,158,11,0.2)'}}>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{color:'rgba(245,158,11,0.6)'}}>Mediciones</p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-xs" style={{color:'rgba(255,255,255,0.4)'}}>Puntos</span>
                      <span className="text-xs font-bold text-white">{medicionInfo.puntos}</span>
                    </div>
                    {medicionInfo.distancia>0&&(
                      <div className="flex justify-between">
                        <span className="text-xs" style={{color:'rgba(255,255,255,0.4)'}}>Distancia</span>
                        <span className="text-xs font-bold" style={{color:'#f59e0b'}}>
                          {medicionInfo.distancia>=1000?(medicionInfo.distancia/1000).toFixed(3)+' km':medicionInfo.distancia.toFixed(2)+' m'}
                        </span>
                      </div>
                    )}
                    {medicionInfo.area>0&&(
                      <div className="flex justify-between">
                        <span className="text-xs" style={{color:'rgba(255,255,255,0.4)'}}>Area</span>
                        <span className="text-xs font-bold" style={{color:'#f59e0b'}}>
                          {medicionInfo.area>=10000?(medicionInfo.area/10000).toFixed(4)+' ha':medicionInfo.area.toFixed(2)+' m²'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Lista de puntos */}
                  <div className="mt-2 max-h-28 overflow-y-auto space-y-1">
                    {puntosMedicion.map((p,i)=>(
                      <div key={i} className="flex items-center justify-between">
                        <span className="text-xs font-mono" style={{color:'#f59e0b'}}>{p.nombre}</span>
                        <span className="text-xs font-mono" style={{color:'rgba(255,255,255,0.3)',fontSize:'9px'}}>
                          {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div className="space-y-1.5">
                {puntosMedicion.length>0&&(
                  <button onClick={exportarKML}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all"
                    style={{backgroundColor:'rgba(245,158,11,0.2)',color:'#f59e0b',border:'1px solid rgba(245,158,11,0.4)'}}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Exportar KML para Emlid
                  </button>
                )}
                {puntosMedicion.length>=2&&toolMedicion==='linea'&&(
                  <button onClick={()=>calcularPerfilElevacion(puntosMedicion)}
                    disabled={cargandoPerfil}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
                    style={{backgroundColor:'rgba(74,143,168,0.2)',color:'#4a8fa8',border:'1px solid rgba(74,143,168,0.4)'}}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                    </svg>
                    {cargandoPerfil?'Calculando...':'Ver perfil de elevación'}
                  </button>
                )}
                <button onClick={limpiarMedicion}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium transition-all"
                  style={{color:'rgba(255,255,255,0.4)',border:'1px solid rgba(255,255,255,0.1)'}}>
                  🗑️ Limpiar medición
                </button>

                {/* Pendiente */}
                <div style={{borderTop:'1px solid rgba(45,96,128,0.3)',paddingTop:'10px',marginTop:'4px'}}>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2 px-1" style={{color:'rgba(74,143,168,0.5)'}}>Pendiente</p>
                  <button onClick={activarPendiente}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all text-left"
                    style={toolPendiente
                      ?{backgroundColor:'rgba(239,68,68,0.2)',color:'#ef4444',border:'1px solid rgba(239,68,68,0.4)'}
                      :{color:'rgba(255,255,255,0.7)',border:'1px solid transparent'}}
                    onMouseEnter={e=>{ if(!toolPendiente) e.currentTarget.style.backgroundColor='rgba(255,255,255,0.06)' }}
                    onMouseLeave={e=>{ if(!toolPendiente) e.currentTarget.style.backgroundColor='transparent' }}>
                    <span className="text-base">📐</span>
                    <div>
                      <p>Regla de pendiente</p>
                      <p className="text-xs mt-0.5" style={{color:'rgba(255,255,255,0.3)',fontSize:'10px'}}>Click en punto A y punto B</p>
                    </div>
                  </button>
                  {resultadoPendiente&&(
                    <div className="mt-2 rounded-xl p-3" style={{backgroundColor:'rgba(239,68,68,0.08)',border:'1px solid rgba(239,68,68,0.2)'}}>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="text-center">
                          <p className="text-xs" style={{color:'rgba(239,68,68,0.6)'}}>Pendiente</p>
                          <p className="text-lg font-bold" style={{color:'#ef4444'}}>{resultadoPendiente.pendiente.toFixed(1)}%</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs" style={{color:'rgba(239,68,68,0.6)'}}>Grados</p>
                          <p className="text-lg font-bold" style={{color:'#ef4444'}}>{resultadoPendiente.grados.toFixed(1)}°</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs" style={{color:'rgba(255,255,255,0.4)'}}>Desnivel</p>
                          <p className="text-sm font-bold text-white">{resultadoPendiente.desnivel.toFixed(1)} m</p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs" style={{color:'rgba(255,255,255,0.4)'}}>Distancia</p>
                          <p className="text-sm font-bold text-white">{resultadoPendiente.distancia>=1000?(resultadoPendiente.distancia/1000).toFixed(3)+' km':resultadoPendiente.distancia.toFixed(1)+' m'}</p>
                        </div>
                      </div>
                      <div className="mt-2 pt-2" style={{borderTop:'1px solid rgba(239,68,68,0.2)'}}>
                        <p className="text-xs text-center" style={{color:'rgba(255,255,255,0.4)'}}>
                          {resultadoPendiente.pendiente<5?'🟢 Terreno plano':resultadoPendiente.pendiente<15?'🟡 Pendiente suave':resultadoPendiente.pendiente<30?'🟠 Pendiente moderada':'🔴 Pendiente pronunciada'}
                        </p>
                      </div>
                      <button onClick={limpiarPendiente} className="w-full mt-2 text-xs py-1.5 rounded-lg transition-all" style={{color:'rgba(255,255,255,0.3)',border:'1px solid rgba(255,255,255,0.08)'}}>
                        Limpiar pendiente
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTON ORTOFOTO */}
      <div className="absolute top-4 z-20" style={{left:'calc(11rem + 220px)'}}>
        <button onClick={()=>setPanelOrtofoto(!panelOrtofoto)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl shadow-2xl text-sm font-medium transition-all"
          style={{backgroundColor:panelOrtofoto?'rgba(139,92,246,0.2)':'rgba(14,28,38,0.9)',color:panelOrtofoto?'#8b5cf6':'white',backdropFilter:'blur(12px)',border:panelOrtofoto?'1px solid rgba(139,92,246,0.5)':'1px solid rgba(45,96,128,0.4)'}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
            <polyline points="21 15 16 10 5 21"/>
          </svg>
          Ortofoto
          {ortofotos.length>0&&(
            <span className="w-4 h-4 rounded-full text-white flex items-center justify-center font-bold"
              style={{backgroundColor:'#8b5cf6',fontSize:'9px'}}>{ortofotos.length}</span>
          )}
        </button>

        {panelOrtofoto&&(
          <div className="absolute top-12 left-0 rounded-2xl shadow-2xl overflow-hidden"
            style={{width:'260px',backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(16px)',border:'1px solid rgba(139,92,246,0.3)'}}>
            <div className="p-3">
              <p className="text-xs font-semibold uppercase tracking-widest mb-3 px-1" style={{color:'rgba(139,92,246,0.7)'}}>
                Ortofotos / Imágenes
              </p>

              {/* Botón importar */}
              <label className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all mb-3"
                style={{backgroundColor:'rgba(139,92,246,0.15)',color:'#8b5cf6',border:'2px dashed rgba(139,92,246,0.4)'}}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Subir imagen / ortofoto
                <input type="file" accept="image/*,.tif,.tiff" className="hidden"
                  onChange={e=>{ if(e.target.files?.[0]) importarOrtofoto(e.target.files[0]); e.target.value='' }}/>
              </label>

              <p className="text-xs px-1 mb-3" style={{color:'rgba(255,255,255,0.25)'}}>
                GeoTIFF del DJI se georreferencia automáticamente. PNG/JPG se ancla al área visible.
              </p>

              {/* Lista ortofotos */}
              {ortofotos.length===0 ? (
                <p className="text-xs text-center py-4" style={{color:'rgba(255,255,255,0.2)'}}>Sin imágenes importadas</p>
              ) : (
                <div className="space-y-3">
                  {ortofotos.map(orto=>(
                    <div key={orto.id} className="rounded-xl p-3" style={{backgroundColor:'rgba(139,92,246,0.08)',border:'1px solid rgba(139,92,246,0.2)'}}>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-medium text-white truncate flex-1 mr-2">{orto.nombre}</p>
                        <div className="flex items-center gap-1.5">
                          <button onClick={()=>toggleVisibilidadOrtofoto(orto.id)}
                            className="text-xs px-1.5 py-0.5 rounded-lg transition-all"
                            style={orto.visible?{backgroundColor:'rgba(139,92,246,0.3)',color:'#8b5cf6'}:{color:'rgba(255,255,255,0.3)',border:'1px solid rgba(255,255,255,0.1)'}}>
                            {orto.visible?'👁️':'🚫'}
                          </button>
                          <button onClick={()=>eliminarOrtofoto(orto.id)}
                            className="text-xs px-1.5 py-0.5 rounded-lg transition-all"
                            style={{color:'rgba(239,68,68,0.7)',border:'1px solid rgba(239,68,68,0.2)'}}>
                            🗑️
                          </button>
                        </div>
                      </div>
                      {/* Slider opacidad */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs" style={{color:'rgba(139,92,246,0.6)'}}>Opacidad</span>
                        <input type="range" min="0" max="100" value={orto.opacidad}
                          onChange={e=>cambiarOpacidadOrtofoto(orto.id,Number(e.target.value))}
                          className="flex-1 h-1 rounded-full appearance-none cursor-pointer"
                          style={{accentColor:'#8b5cf6'}}/>
                        <span className="text-xs font-bold" style={{color:'#8b5cf6',minWidth:'30px'}}>{orto.opacidad}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* BARRA DE BUSQUEDA */}
      <div className="absolute top-4 z-20" style={{left:'50%',transform:'translateX(-50%)',width:'340px'}}>
        <div className="relative">
          <div className="flex items-center gap-2 px-3 py-2 rounded-2xl shadow-2xl"
            style={{backgroundColor:'rgba(14,28,38,0.95)',backdropFilter:'blur(12px)',border:'1px solid rgba(45,96,128,0.4)'}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a8fa8" strokeWidth="2.5" className="flex-shrink-0">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              value={busquedaDir}
              onChange={e=>{
                setBusquedaDir(e.target.value)
                clearTimeout(busquedaTimeout.current)
                busquedaTimeout.current=setTimeout(()=>buscarDireccion(e.target.value),400)
              }}
              onKeyDown={e=>{ if(e.key==='Enter') buscarDireccion(busquedaDir) }}
              placeholder="Buscar dirección o coordenadas..."
              className="flex-1 bg-transparent text-sm outline-none placeholder-white/20"
              style={{color:'white',fontSize:'13px'}}
            />
            {buscando&&<div className="w-3 h-3 border border-white/20 border-t-blue-400 rounded-full animate-spin flex-shrink-0"/>}
            {busquedaDir&&!buscando&&(
              <button onClick={()=>{ setBusquedaDir(''); setResultadosBusqueda([]) }}
                className="text-white/30 hover:text-white flex-shrink-0 text-sm">x</button>
            )}
          </div>

          {/* Resultados */}
          {resultadosBusqueda.length>0&&(
            <div className="absolute top-12 left-0 right-0 rounded-2xl overflow-hidden shadow-2xl"
              style={{backgroundColor:'rgba(14,28,38,0.97)',backdropFilter:'blur(16px)',border:'1px solid rgba(45,96,128,0.4)'}}>
              {resultadosBusqueda.map((r,i)=>(
                <button key={i}
                  onClick={()=>irAResultado(r)}
                  className="w-full flex items-start gap-3 px-4 py-3 text-left transition-all"
                  style={{borderBottom:i<resultadosBusqueda.length-1?'1px solid rgba(45,96,128,0.2)':''}}
                  onMouseEnter={e=>e.currentTarget.style.backgroundColor='rgba(45,96,128,0.2)'}
                  onMouseLeave={e=>e.currentTarget.style.backgroundColor='transparent'}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a8fa8" strokeWidth="2" className="flex-shrink-0 mt-0.5">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                  </svg>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-xs font-medium truncate">{r.text}</p>
                    <p className="text-xs truncate mt-0.5" style={{color:'rgba(74,143,168,0.6)'}}>{r.place_name}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {toolPendiente&&(
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-xl px-4 py-2 text-xs shadow-xl pointer-events-none"
          style={{backgroundColor:'rgba(239,68,68,0.15)',color:'#ef4444',border:'1px solid rgba(239,68,68,0.3)',backdropFilter:'blur(8px)'}}>
          {puntosPendiente.length===0?'📐 Click en el punto A (inicio)':'📐 Click en el punto B (fin) para calcular la pendiente'}
        </div>
      )}

      {/* Hint medicion */}
      {toolMedicion&&(
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-xl px-4 py-2 text-xs shadow-xl pointer-events-none"
          style={{backgroundColor:'rgba(245,158,11,0.15)',color:'#f59e0b',border:'1px solid rgba(245,158,11,0.3)',backdropFilter:'blur(8px)'}}>
          {toolMedicion==='punto'?'📍 Click en el mapa para colocar el punto de control'
           :toolMedicion==='linea'?'📏 Click para agregar puntos · Los metros aparecen en tiempo real'
           :'⬡ Click para trazar el área · Mínimo 3 puntos'}
        </div>
      )}

      {/* Controles flotantes */}
      <div style={{position:'absolute',bottom:'80px',left:'16px',zIndex:20,display:'flex',flexDirection:'column',gap:'6px'}}>
        <button onClick={cambiarEstilo}
          style={{width:'36px',height:'36px',borderRadius:'10px',backgroundColor:'rgba(14,28,38,0.9)',backdropFilter:'blur(8px)',border:'1px solid rgba(45,96,128,0.4)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',boxShadow:'0 2px 8px rgba(0,0,0,0.3)'}}>
          {estiloMapa==='satellite'
            ?<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="3" fill="#e8f4fd"/><path d="M2 9Q6 7 9 10Q12 13 16 11Q19 9 22 11" stroke="#4a90d9" strokeWidth="1.5" fill="none"/><path d="M2 15Q5 13 8 16Q11 19 15 16Q18 13 22 15" stroke="#5cb85c" strokeWidth="1.5" fill="none"/></svg>
            :<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="2" y="2" width="20" height="20" rx="3" fill="#1a1a2e"/><rect x="4" y="4" width="7" height="5" rx="0.5" fill="#4a5568" opacity="0.8"/><rect x="13" y="4" width="7" height="8" rx="0.5" fill="#718096" opacity="0.6"/></svg>
          }
        </button>
        <button onClick={toggle3D}
          style={{width:'36px',height:'36px',borderRadius:'10px',backgroundColor:terreno3D?'#2d6080':'rgba(14,28,38,0.9)',backdropFilter:'blur(8px)',border:'1px solid rgba(45,96,128,0.4)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',boxShadow:'0 2px 8px rgba(0,0,0,0.3)'}}>
          <span style={{fontSize:'11px',fontWeight:'bold',color:'white'}}>3D</span>
        </button>
        <button onClick={irAMiUbicacion}
          style={{width:'36px',height:'36px',borderRadius:'10px',backgroundColor:'rgba(14,28,38,0.9)',backdropFilter:'blur(8px)',border:'1px solid rgba(45,96,128,0.4)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',boxShadow:'0 2px 8px rgba(0,0,0,0.3)'}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" opacity="0.8">
            <circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
          </svg>
        </button>

        {/* Compartir vista */}
        <button onClick={()=>{
          if (!map.current) return
          const {lng,lat} = map.current.getCenter()
          const zoom = map.current.getZoom().toFixed(2)
          const pitch = map.current.getPitch().toFixed(1)
          const bearing = map.current.getBearing().toFixed(1)
          const url = `${window.location.origin}/ops?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}&zoom=${zoom}&pitch=${pitch}&bearing=${bearing}`
          navigator.clipboard.writeText(url).then(()=>{
            const btn = document.getElementById('btn-compartir')
            if (btn) { btn.textContent='✓ Copiado'; setTimeout(()=>{ btn.textContent='🔗' },2000) }
          })
        }}
        id="btn-compartir"
        style={{width:'36px',height:'36px',borderRadius:'10px',backgroundColor:'rgba(14,28,38,0.9)',backdropFilter:'blur(8px)',border:'1px solid rgba(45,96,128,0.4)',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',boxShadow:'0 2px 8px rgba(0,0,0,0.3)',color:'white',fontSize:'15px'}}
        title="Compartir esta vista">
          🔗
        </button>
      </div>

      <div style={{position:'absolute',bottom:'36px',left:'16px',zIndex:20}}>
        <CoordenadasCursor mapRef={map}/>
      </div>

      {/* MINI MAPA DE CONTEXTO */}
      <MiniMapa mapRef={map}/>

      {(esTrazandoPredio||esTrazandoLinea||modoEdicion==='elemento'||modoEdicion==='vivienda'||modoEdicion==='luminaria')&&(
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs text-gray-600 shadow-xl">
          {esTrazandoPredio?'Click para agregar vértices · Presiona ✓ Hecho para terminar'
           :esTrazandoLinea?'🖊️ Click para agregar puntos · Presiona ✓ Hecho cuando acabes'
           :modoEdicion==='vivienda'?'🏠 Click en el mapa para colocar la vivienda'
           :modoEdicion==='luminaria'?'💡 Click en el mapa para colocar la luminaria'
           :'📍 Click en el mapa para colocar el elemento'}
        </div>
      )}

      {/* PERFIL DE ELEVACION */}
      {perfilElevacion&&perfilElevacion.length>0&&(
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 rounded-2xl shadow-2xl overflow-hidden"
          style={{width:'520px',backgroundColor:'rgba(14,28,38,0.96)',backdropFilter:'blur(16px)',border:'1px solid rgba(45,96,128,0.4)'}}>
          <div className="px-4 py-3 flex items-center justify-between" style={{borderBottom:'1px solid rgba(45,96,128,0.3)'}}>
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a8fa8" strokeWidth="2.5">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              <p className="text-white font-bold text-sm">Perfil de elevación</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs" style={{color:'rgba(74,143,168,0.7)'}}>
                <span className="text-white font-bold">{Math.round(Math.max(...perfilElevacion.map(p=>p.elevacion)))} m</span> máx ·{' '}
                <span className="text-white font-bold">{Math.round(Math.min(...perfilElevacion.map(p=>p.elevacion)))} m</span> mín ·{' '}
                <span className="text-white font-bold">{Math.round(Math.max(...perfilElevacion.map(p=>p.elevacion))-Math.min(...perfilElevacion.map(p=>p.elevacion)))} m</span> desnivel
              </div>
              <button onClick={()=>setPerfilElevacion(null)} className="text-white/40 hover:text-white text-lg leading-none">x</button>
            </div>
          </div>
          <div className="px-4 py-3">
            {(() => {
              const W=480, H=100
              const elevs=perfilElevacion.map(p=>p.elevacion)
              const dists=perfilElevacion.map(p=>p.distancia)
              const minE=Math.min(...elevs), maxE=Math.max(...elevs)
              const rangoE=maxE-minE||1
              const maxD=Math.max(...dists)||1
              const pts=perfilElevacion.map((p,i)=>{
                const x=(p.distancia/maxD)*W
                const y=H-((p.elevacion-minE)/rangoE)*(H-10)-5
                return `${i===0?'M':'L'}${x.toFixed(1)},${y.toFixed(1)}`
              }).join(' ')
              const areaPath=pts+` L${W},${H} L0,${H} Z`
              // Etiquetas Y
              const numTicks=4
              const ticks=Array.from({length:numTicks+1},(_,i)=>({
                y:H-((i/numTicks)*(H-10))-5,
                label:Math.round(minE+(i/numTicks)*rangoE)+' m'
              }))
              return (
                <svg width="100%" viewBox={`0 0 ${W} ${H+20}`} style={{overflow:'visible'}}>
                  {/* Grid horizontal */}
                  {ticks.map((t,i)=>(
                    <g key={i}>
                      <line x1={0} y1={t.y} x2={W} y2={t.y} stroke="rgba(45,96,128,0.25)" strokeWidth="0.5" strokeDasharray="3,3"/>
                      <text x={-4} y={t.y+3} fontSize="8" fill="rgba(74,143,168,0.6)" textAnchor="end">{t.label}</text>
                    </g>
                  ))}
                  {/* Etiquetas X distancia */}
                  {[0,0.25,0.5,0.75,1].map((f,i)=>(
                    <text key={i} x={f*W} y={H+14} fontSize="8" fill="rgba(74,143,168,0.5)" textAnchor="middle">
                      {(f*maxD>=1000?(f*maxD/1000).toFixed(1)+'km':(f*maxD).toFixed(0)+'m')}
                    </text>
                  ))}
                  {/* Area rellena */}
                  <path d={areaPath} fill="url(#elevGrad)" opacity="0.4"/>
                  {/* Línea del perfil */}
                  <path d={pts} fill="none" stroke="#4a8fa8" strokeWidth="1.5"/>
                  {/* Gradiente */}
                  <defs>
                    <linearGradient id="elevGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#4a8fa8" stopOpacity="0.8"/>
                      <stop offset="100%" stopColor="#4a8fa8" stopOpacity="0.05"/>
                    </linearGradient>
                  </defs>
                </svg>
              )
            })()}
          </div>
        </div>
      )}

      {elementoSeleccionado&&renderInfoPanel()}

      {/* MODAL PREDIO */}
      {mostrarFormPredio&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">{predioEditando?'✏️ Editar predio':'💾 Guardar predio'}</h2>
              <button onClick={limpiarPredio} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            {medidasPredio&&(
              <div className="rounded-xl p-4 mb-4 grid gap-3" style={{gridTemplateColumns:medidasPredio.a>0?'1fr 1fr 1fr':'1fr 1fr',backgroundColor:'rgba(45,96,128,0.06)',border:'1px solid rgba(45,96,128,0.15)'}}>
                {medidasPredio.a>0&&<div className="text-center"><p className="text-xs text-gray-400 mb-0.5">Superficie</p><p className="text-sm font-bold" style={{color:'#2d6080'}}>{medidasPredio.a.toFixed(2)} m²</p><p className="text-xs text-gray-300">{(medidasPredio.a/10000).toFixed(4)} ha</p></div>}
                {medidasPredio.p>0&&<div className="text-center"><p className="text-xs text-gray-400 mb-0.5">Perimetro</p><p className="text-sm font-bold" style={{color:'#2d6080'}}>{medidasPredio.p.toFixed(2)} m</p></div>}
                <div className="text-center"><p className="text-xs text-gray-400 mb-0.5">Vertices</p><p className="text-sm font-bold" style={{color:'#2d6080'}}>{medidasPredio.v}</p></div>
              </div>
            )}
            <div className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre del predio *</label>
                <input value={formPredio.nombre} onChange={e=>setFormPredio({...formPredio,nombre:e.target.value})} placeholder="Ej. Predio Ejidal Norte"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Propietario</label>
                <input value={formPredio.propietario} onChange={e=>setFormPredio({...formPredio,propietario:e.target.value})} placeholder="Nombre del propietario"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Clave catastral</label>
                  <input value={formPredio.clave_catastral} onChange={e=>setFormPredio({...formPredio,clave_catastral:e.target.value})} placeholder="001-002-003"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Uso de suelo</label>
                  <select value={formPredio.uso_suelo} onChange={e=>setFormPredio({...formPredio,uso_suelo:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="habitacional">🏠 Habitacional</option>
                    <option value="comercial">🏪 Comercial</option>
                    <option value="agricola">🌾 Agricola</option>
                    <option value="industrial">🏭 Industrial</option>
                    <option value="mixto">🏘️ Mixto</option>
                    <option value="otro">📍 Otro</option>
                  </select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
                <textarea value={formPredio.observaciones} onChange={e=>setFormPredio({...formPredio,observaciones:e.target.value})}
                  placeholder="Colindancias, notas, etc." rows={2}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/></div>
              <div className="flex gap-3 pt-2">
                <button onClick={limpiarPredio} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarPredio} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#2d6080'}}>{predioEditando?'Actualizar':'Guardar predio'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TUBERIA */}
      {mostrarFormTuberia&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">{formTuberia.tipo_red==='agua_potable'?'💧 Agua potable':'🟤 Drenaje'}</h2>
              <button onClick={()=>{setMostrarFormTuberia(false);limpiarPreview();setPuntosLinea([]);puntosLineaRef.current=[]}} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            {puntosLinea.length>=2&&(
              <div className="rounded-xl p-4 mb-4" style={{backgroundColor:'rgba(45,96,128,0.06)',border:'1px solid rgba(45,96,128,0.15)'}}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Mediciones</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-gray-400 mb-0.5">Longitud</p><p className="text-sm font-bold" style={{color:'#2d6080'}}>{fmtDist(calcPerim(puntosLinea))}</p></div>
                  <div><p className="text-xs text-gray-400 mb-0.5">Puntos</p><p className="text-sm font-bold" style={{color:'#2d6080'}}>{puntosLinea.length}</p></div>
                </div>
              </div>
            )}
            <div className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre *</label>
                <input value={formTuberia.nombre} onChange={e=>setFormTuberia({...formTuberia,nombre:e.target.value})} placeholder="Ej. Tuberia principal"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Tipo red</label>
                  <select value={formTuberia.tipo_red} onChange={e=>setFormTuberia({...formTuberia,tipo_red:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="agua_potable">Agua potable</option><option value="drenaje">Drenaje</option>
                  </select></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Material</label>
                  <select value={formTuberia.material} onChange={e=>setFormTuberia({...formTuberia,material:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="pvc">PVC</option><option value="concreto">Concreto</option><option value="hierro_ductil">Hierro ductil</option><option value="polietileno">Polietileno</option><option value="otro">Otro</option>
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Diametro</label>
                  <select value={formTuberia.diametro_pulgadas} onChange={e=>setFormTuberia({...formTuberia,diametro_pulgadas:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">—</option><option value="0.5">1/2&quot;</option><option value="1">1&quot;</option><option value="2">2&quot;</option><option value="3">3&quot;</option><option value="4">4&quot;</option><option value="6">6&quot;</option><option value="8">8&quot;</option>
                  </select></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Condicion</label>
                  <select value={formTuberia.condicion} onChange={e=>setFormTuberia({...formTuberia,condicion:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="buena">Buena</option><option value="regular">Regular</option><option value="mala">Mala</option><option value="critica">Critica</option>
                  </select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Profundidad (m)</label>
                <input type="number" step="0.1" value={formTuberia.profundidad_metros} onChange={e=>setFormTuberia({...formTuberia,profundidad_metros:e.target.value})} placeholder="1.20"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
                <textarea value={formTuberia.observaciones} onChange={e=>setFormTuberia({...formTuberia,observaciones:e.target.value})} rows={2}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/></div>
              <div className="flex gap-3 pt-2">
                <button onClick={()=>{setMostrarFormTuberia(false);limpiarPreview();setPuntosLinea([]);puntosLineaRef.current=[]}} className="flex-1 bg-gray-100 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarTuberia} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#2d6080'}}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CAMINO */}
      {mostrarFormCamino&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">🛣️ Nuevo camino</h2>
              <button onClick={()=>{setMostrarFormCamino(false);limpiarPreview();setPuntosLinea([]);puntosLineaRef.current=[]}} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            {puntosLinea.length>=2&&(
              <div className="rounded-xl p-4 mb-4" style={{backgroundColor:'rgba(16,185,129,0.06)',border:'1px solid rgba(16,185,129,0.2)'}}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">Mediciones</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-gray-400 mb-0.5">Longitud total</p><p className="text-sm font-bold" style={{color:'#10b981'}}>{fmtDist(calcPerim(puntosLinea))}</p></div>
                  <div><p className="text-xs text-gray-400 mb-0.5">Puntos</p><p className="text-sm font-bold" style={{color:'#10b981'}}>{puntosLinea.length}</p></div>
                </div>
              </div>
            )}
            <div className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre *</label>
                <input value={formCamino.nombre} onChange={e=>setFormCamino({...formCamino,nombre:e.target.value})} placeholder="Ej. Calle Hidalgo"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Tramo inicio</label>
                  <input value={formCamino.tramo_inicio} onChange={e=>setFormCamino({...formCamino,tramo_inicio:e.target.value})} placeholder="Ej. Av. Juarez"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Tramo fin</label>
                  <input value={formCamino.tramo_fin} onChange={e=>setFormCamino({...formCamino,tramo_fin:e.target.value})} placeholder="Ej. Calle Morelos"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Superficie</label>
                  <select value={formCamino.tipo_superficie} onChange={e=>setFormCamino({...formCamino,tipo_superficie:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="asfalto">Asfalto</option><option value="concreto">Concreto</option><option value="terraceria">Terraceria</option><option value="adoquin">Adoquin</option><option value="otro">Otro</option>
                  </select></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Condicion</label>
                  <select value={formCamino.condicion} onChange={e=>setFormCamino({...formCamino,condicion:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="bueno">Bueno</option><option value="regular">Regular</option><option value="malo">Malo</option><option value="critico">Critico</option>
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Ancho (m)</label>
                  <input type="number" step="0.1" value={formCamino.longitud_metros} onChange={e=>setFormCamino({...formCamino,longitud_metros:e.target.value})} placeholder="Ej. 6.0"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Año construccion</label>
                  <input type="number" placeholder="Ej. 2018"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
                <textarea value={formCamino.observaciones} onChange={e=>setFormCamino({...formCamino,observaciones:e.target.value})} rows={2}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/></div>
              <div className="flex gap-3 pt-2">
                <button onClick={()=>{setMostrarFormCamino(false);limpiarPreview();setPuntosLinea([]);puntosLineaRef.current=[]}} className="flex-1 bg-gray-100 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarCamino} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#10b981'}}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ELEMENTO */}
      {mostrarFormElemento&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">Nuevo elemento hidraulico</h2>
              <button onClick={()=>{setMostrarFormElemento(false);setPosElemento(null)}} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            <div className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre *</label>
                <input value={formElemento.nombre} onChange={e=>setFormElemento({...formElemento,nombre:e.target.value})} placeholder="Ej. Valvula principal"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Tipo</label>
                  <select value={formElemento.tipo_elemento} onChange={e=>setFormElemento({...formElemento,tipo_elemento:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="valvula">Valvula</option><option value="compuerta">Compuerta</option><option value="hidrante">Hidrante</option><option value="caja_valvulas">Caja valvulas</option><option value="pozo_visita">Pozo visita</option><option value="descarga">Descarga</option><option value="otro">Otro</option>
                  </select></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Red</label>
                  <select value={formElemento.tipo_red} onChange={e=>setFormElemento({...formElemento,tipo_red:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="agua_potable">Agua potable</option><option value="drenaje">Drenaje</option>
                  </select></div>
              </div>
              {posElemento&&<p className="text-xs text-gray-400 font-mono bg-gray-50 rounded-lg p-2">{posElemento.lat.toFixed(6)}, {posElemento.lng.toFixed(6)}</p>}
              <div className="flex gap-3 pt-2">
                <button onClick={()=>{setMostrarFormElemento(false);setPosElemento(null)}} className="flex-1 bg-gray-100 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarElemento} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#2d6080'}}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL VIVIENDA */}
      {mostrarFormVivienda&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">🏠 Nueva vivienda</h2>
              <button onClick={()=>{setMostrarFormVivienda(false);setPosVivienda(null)}} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            <div className="space-y-4">
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Titular *</label>
                <input value={formVivienda.titular_nombre} onChange={e=>setFormVivienda({...formVivienda,titular_nombre:e.target.value})} placeholder="Nombre del responsable"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Direccion *</label>
                <input value={formVivienda.direccion} onChange={e=>setFormVivienda({...formVivienda,direccion:e.target.value})} placeholder="Ej. Calle Hidalgo #23"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Colonia</label>
                  <input value={formVivienda.colonia} onChange={e=>setFormVivienda({...formVivienda,colonia:e.target.value})} placeholder="Centro"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus</label>
                  <select value={formVivienda.estatus} onChange={e=>setFormVivienda({...formVivienda,estatus:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="activa">Activa</option><option value="deshabitada">Deshabitada</option><option value="en_construccion">En construccion</option>
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Clave catastral</label>
                  <input value={formVivienda.clave_catastral} onChange={e=>setFormVivienda({...formVivienda,clave_catastral:e.target.value})} placeholder="001-002-003"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Telefono</label>
                  <input value={formVivienda.titular_telefono} onChange={e=>setFormVivienda({...formVivienda,titular_telefono:e.target.value})} placeholder="771 123 4567"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              </div>
              {posVivienda&&<p className="text-xs text-gray-400 font-mono bg-gray-50 rounded-lg p-2">{posVivienda.lat.toFixed(6)}, {posVivienda.lng.toFixed(6)}</p>}
              <div className="flex gap-3 pt-2">
                <button onClick={()=>{setMostrarFormVivienda(false);setPosVivienda(null)}} className="flex-1 bg-gray-100 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarViviendaMapa} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#ef4444'}}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LUMINARIA */}
      {mostrarFormLuminaria&&(
        <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{backgroundColor:'rgba(0,0,0,0.6)'}}>
          <div className="rounded-2xl p-6 w-full max-w-md shadow-2xl" style={{backgroundColor:'white'}}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-gray-900">💡 Nueva luminaria</h2>
              <button onClick={()=>{setMostrarFormLuminaria(false);setPosLuminaria(null)}} className="text-gray-400 hover:text-gray-900 text-xl">x</button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Codigo *</label>
                  <input value={formLuminaria.codigo} onChange={e=>setFormLuminaria({...formLuminaria,codigo:e.target.value})} placeholder="LUM-001"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Tipo</label>
                  <select value={formLuminaria.tipo} onChange={e=>setFormLuminaria({...formLuminaria,tipo:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="led">LED</option><option value="sodio">Sodio</option><option value="mercurio">Mercurio</option><option value="fluorescente">Fluorescente</option><option value="otro">Otro</option>
                  </select></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Ubicacion</label>
                <input value={formLuminaria.ubicacion} onChange={e=>setFormLuminaria({...formLuminaria,ubicacion:e.target.value})} placeholder="Av. Juarez esq. Hidalgo"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus</label>
                  <select value={formLuminaria.estatus} onChange={e=>setFormLuminaria({...formLuminaria,estatus:e.target.value})}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="operativa">Operativa</option><option value="falla">Falla</option><option value="mantenimiento">Mantenimiento</option><option value="fuera_de_servicio">Fuera de servicio</option>
                  </select></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1.5">Registrado por</label>
                  <input value={formLuminaria.registrado_por} onChange={e=>setFormLuminaria({...formLuminaria,registrado_por:e.target.value})} placeholder="Nombre del tecnico"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/></div>
              </div>
              {posLuminaria&&<p className="text-xs text-gray-400 font-mono bg-gray-50 rounded-lg p-2">{posLuminaria.lat.toFixed(6)}, {posLuminaria.lng.toFixed(6)}</p>}
              <div className="flex gap-3 pt-2">
                <button onClick={()=>{setMostrarFormLuminaria(false);setPosLuminaria(null)}} className="flex-1 bg-gray-100 text-gray-700 text-sm py-2.5 rounded-xl">Cancelar</button>
                <button onClick={guardarLuminariaMapa} className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl" style={{backgroundColor:'#f59e0b'}}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}