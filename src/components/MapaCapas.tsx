'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */

import mapboxgl from 'mapbox-gl'
import { createClient } from '@/lib/supabase/client'

const USO_COLORES: Record<string,string> = {
  habitacional:'#2d6080', comercial:'#f59e0b', agricola:'#10b981',
  industrial:'#6b7280', mixto:'#8b5cf6', otro:'#ef4444',
}

// Crear imagen SVG como sprite para Mapbox
function svgToImage(svg: string, size=32): Promise<HTMLImageElement> {
  return new Promise((resolve)=>{
    const img = new Image(size, size)
    const blob = new Blob([svg], {type:'image/svg+xml'})
    img.onload = ()=>{ URL.revokeObjectURL(img.src); resolve(img) }
    img.src = URL.createObjectURL(blob)
  })
}

// SVGs de iconos
const ICONOS: Record<string,string> = {
  lum_ok: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#10b981" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white" opacity="0.9"/><rect x="14.5" y="16" width="3" height="5" rx="1" fill="white" opacity="0.9"/><line x1="16" y1="21" x2="16" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="24" x2="19" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`,
  lum_falla: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#ef4444" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white" opacity="0.9"/><rect x="14.5" y="16" width="3" height="5" rx="1" fill="white" opacity="0.9"/><line x1="16" y1="21" x2="16" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="24" x2="19" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`,
  lum_mant: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#f59e0b" stroke="white" stroke-width="2"/><circle cx="16" cy="12" r="4" fill="white" opacity="0.9"/><rect x="14.5" y="16" width="3" height="5" rx="1" fill="white" opacity="0.9"/><line x1="16" y1="21" x2="16" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="24" x2="19" y2="24" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`,
  viv_activa: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#10b981" stroke="white" stroke-width="2"/><path d="M16 7 L23 13 L23 23 L9 23 L9 13 Z" fill="white" opacity="0.9"/><rect x="13" y="17" width="6" height="6" rx="0.5" fill="#10b981"/></svg>`,
  viv_desh: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#6b7280" stroke="white" stroke-width="2"/><path d="M16 7 L23 13 L23 23 L9 23 L9 13 Z" fill="white" opacity="0.9"/><rect x="13" y="17" width="6" height="6" rx="0.5" fill="#6b7280"/></svg>`,
  viv_const: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#f59e0b" stroke="white" stroke-width="2"/><path d="M16 7 L23 13 L23 23 L9 23 L9 13 Z" fill="white" opacity="0.9"/><rect x="13" y="17" width="6" height="6" rx="0.5" fill="#f59e0b"/></svg>`,
  elem_valvula: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#2d6080" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="6" fill="none" stroke="white" stroke-width="2"/><line x1="16" y1="6" x2="16" y2="10" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="16" y1="22" x2="16" y2="26" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="16" x2="10" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/><line x1="22" y1="16" x2="26" y2="16" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`,
  elem_hidrante: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#ef4444" stroke="white" stroke-width="2"/><rect x="12" y="10" width="8" height="12" rx="2" fill="white"/><rect x="10" y="13" width="3" height="3" rx="0.5" fill="white"/><rect x="19" y="13" width="3" height="3" rx="0.5" fill="white"/></svg>`,
  elem_pozo: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#374151" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="7" fill="none" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="white"/></svg>`,
  elem_otro: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#6b7280" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="4" fill="white"/></svg>`,
  emlid_pt: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#2d6080" stroke="white" stroke-width="2"/><circle cx="8" cy="8" r="2" fill="white"/></svg>`,
  foto_campo: `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="#1a1a2e" stroke="white" stroke-width="2"/><rect x="10" y="13" width="16" height="12" rx="2" fill="white" opacity="0.9"/><circle cx="18" cy="19" r="4" fill="#2d6080"/><circle cx="18" cy="19" r="2" fill="white"/><rect x="20" y="11" width="4" height="3" rx="1" fill="white" opacity="0.7"/></svg>`,
}

async function cargarSprites(map: mapboxgl.Map) {
  for (const [nombre, svg] of Object.entries(ICONOS)) {
    if (map.hasImage(nombre)) continue
    const size = nombre === 'emlid_pt' ? 16 : nombre === 'foto_campo' ? 36 : 32
    const img = await svgToImage(svg, size)
    if (!map.hasImage(nombre)) map.addImage(nombre, img)
  }
}

export async function cargarCapasWebGL(
  map: mapboxgl.Map,
  onElementoClick: (tipo:string, datos:any) => void,
  onFotoClick: (foto:any) => void
) {
  const supabase = createClient()
  await cargarSprites(map)

  // ── LUMINARIAS ──────────────────────────────────────────────────
  const { data: luminarias } = await supabase.from('luminarias').select('*')
  if (luminarias?.length) {
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: luminarias
        .filter(l => l.lat && l.lng)
        .map(l => ({
          type: 'Feature',
          properties: { ...l, _tipo: 'luminaria' },
          geometry: { type: 'Point', coordinates: [l.lng, l.lat] }
        }))
    }
    map.addSource('src-luminarias', { type: 'geojson', data: geojson })
    map.addLayer({
      id: 'layer-luminarias',
      type: 'symbol',
      source: 'src-luminarias',
      layout: {
        'icon-image': ['case',
          ['==', ['get', 'estatus'], 'operativa'], 'lum_ok',
          ['==', ['get', 'estatus'], 'falla'], 'lum_falla',
          'lum_mant'
        ],
        'icon-size': 0.85,
        'icon-allow-overlap': true,
        'icon-anchor': 'center',
      },
      metadata: { capa: 'luminarias' }
    })
    map.on('click', 'layer-luminarias', (e) => {
      const props = e.features?.[0]?.properties
      if (props) onElementoClick('luminaria', props)
    })
    map.on('mouseenter', 'layer-luminarias', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'layer-luminarias', () => { map.getCanvas().style.cursor = '' })
  }

  // ── VIVIENDAS ───────────────────────────────────────────────────
  const { data: viviendas } = await supabase.from('viviendas').select('*')
  if (viviendas?.length) {
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: viviendas
        .filter(v => v.lat && v.lng)
        .map(v => ({
          type: 'Feature',
          properties: { ...v, _tipo: 'vivienda' },
          geometry: { type: 'Point', coordinates: [v.lng, v.lat] }
        }))
    }
    map.addSource('src-viviendas', { type: 'geojson', data: geojson })
    map.addLayer({
      id: 'layer-viviendas',
      type: 'symbol',
      source: 'src-viviendas',
      layout: {
        'icon-image': ['case',
          ['==', ['get', 'estatus'], 'activa'], 'viv_activa',
          ['==', ['get', 'estatus'], 'deshabitada'], 'viv_desh',
          'viv_const'
        ],
        'icon-size': 0.85,
        'icon-allow-overlap': true,
        'icon-anchor': 'center',
      },
      metadata: { capa: 'viviendas' }
    })
    map.on('click', 'layer-viviendas', (e) => {
      const props = e.features?.[0]?.properties
      if (props) onElementoClick('vivienda', props)
    })
    map.on('mouseenter', 'layer-viviendas', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'layer-viviendas', () => { map.getCanvas().style.cursor = '' })
  }

  // ── ELEMENTOS HIDRAULICOS ────────────────────────────────────────
  const { data: elementos } = await supabase.from('elementos_hidraulicos').select('*')
  if (elementos?.length) {
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: elementos
        .filter(e => e.lat && e.lng)
        .map(e => ({
          type: 'Feature',
          properties: { ...e, _tipo: 'elemento' },
          geometry: { type: 'Point', coordinates: [e.lng, e.lat] }
        }))
    }
    map.addSource('src-elementos', { type: 'geojson', data: geojson })
    map.addLayer({
      id: 'layer-elementos',
      type: 'symbol',
      source: 'src-elementos',
      layout: {
        'icon-image': ['case',
          ['==', ['get', 'tipo_elemento'], 'valvula'], 'elem_valvula',
          ['==', ['get', 'tipo_elemento'], 'hidrante'], 'elem_hidrante',
          ['==', ['get', 'tipo_elemento'], 'pozo_visita'], 'elem_pozo',
          'elem_otro'
        ],
        'icon-size': 0.85,
        'icon-allow-overlap': true,
        'icon-anchor': 'center',
      },
      metadata: { capa: 'elementos' }
    })
    map.on('click', 'layer-elementos', (e) => {
      const props = e.features?.[0]?.properties
      if (props) onElementoClick('elemento', props)
    })
    map.on('mouseenter', 'layer-elementos', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'layer-elementos', () => { map.getCanvas().style.cursor = '' })
  }

  // ── PUNTOS EMLID ────────────────────────────────────────────────
  const { data: puntosEmlid } = await supabase.from('puntos_emlid').select('*')
  if (puntosEmlid?.length) {
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: puntosEmlid.map(p => ({
        type: 'Feature',
        properties: { ...p, _tipo: 'punto_emlid' },
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] }
      }))
    }
    map.addSource('src-emlid', { type: 'geojson', data: geojson })
    map.addLayer({
      id: 'layer-emlid',
      type: 'symbol',
      source: 'src-emlid',
      layout: {
        'icon-image': 'emlid_pt',
        'icon-size': 1,
        'icon-allow-overlap': true,
      },
      metadata: { capa: 'caminos' }
    })
    map.on('click', 'layer-emlid', (e) => {
      const props = e.features?.[0]?.properties
      if (props) onElementoClick('punto_emlid', { ...props, modulo: props.modulo })
    })
  }

  // ── TUBERIAS (líneas) ───────────────────────────────────────────
  const { data: tuberias } = await supabase.from('tuberias').select('*')
  if (tuberias?.length) {
    const agua = tuberias.filter(t => t.tipo_red === 'agua_potable' && t.coordenadas?.length >= 2)
    const drenaje = tuberias.filter(t => t.tipo_red === 'drenaje' && t.coordenadas?.length >= 2)

    if (agua.length) {
      map.addSource('src-agua', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: agua.map(t => ({
            type: 'Feature',
            properties: { ...t, _tipo: 'tuberia' },
            geometry: { type: 'LineString', coordinates: t.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
          }))
        }
      })
      map.addLayer({ id: 'layer-agua', type: 'line', source: 'src-agua', paint: { 'line-color': '#2d6080', 'line-width': 3, 'line-opacity': 0.9 }, metadata: { capa: 'agua_potable' } })
      map.on('click', 'layer-agua', (e) => { const p = e.features?.[0]?.properties; if (p) onElementoClick('tuberia', p) })
      map.on('mouseenter', 'layer-agua', () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', 'layer-agua', () => { map.getCanvas().style.cursor = '' })
    }

    if (drenaje.length) {
      map.addSource('src-drenaje', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: drenaje.map(t => ({
            type: 'Feature',
            properties: { ...t, _tipo: 'tuberia' },
            geometry: { type: 'LineString', coordinates: t.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
          }))
        }
      })
      map.addLayer({ id: 'layer-drenaje', type: 'line', source: 'src-drenaje', paint: { 'line-color': '#92400e', 'line-width': 3, 'line-opacity': 0.9 }, metadata: { capa: 'drenaje' } })
      map.on('click', 'layer-drenaje', (e) => { const p = e.features?.[0]?.properties; if (p) onElementoClick('tuberia', p) })
      map.on('mouseenter', 'layer-drenaje', () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', 'layer-drenaje', () => { map.getCanvas().style.cursor = '' })
    }
  }

  // ── CAMINOS ─────────────────────────────────────────────────────
  const { data: caminos } = await supabase.from('caminos').select('*')
  if (caminos?.length) {
    const validos = caminos.filter(c => c.coordenadas?.length >= 2)
    if (validos.length) {
      map.addSource('src-caminos', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: validos.map(c => ({
            type: 'Feature',
            properties: { ...c, _tipo: 'camino' },
            geometry: { type: 'LineString', coordinates: c.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
          }))
        }
      })
      map.addLayer({
        id: 'layer-caminos', type: 'line', source: 'src-caminos',
        paint: {
          'line-color': ['case',
            ['==', ['get', 'condicion'], 'bueno'], '#10b981',
            ['==', ['get', 'condicion'], 'regular'], '#f59e0b',
            ['==', ['get', 'condicion'], 'malo'], '#f97316',
            '#ef4444'
          ],
          'line-width': 3, 'line-opacity': 0.9
        },
        metadata: { capa: 'caminos' }
      })
      map.on('click', 'layer-caminos', (e) => { const p = e.features?.[0]?.properties; if (p) onElementoClick('camino', p) })
      map.on('mouseenter', 'layer-caminos', () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', 'layer-caminos', () => { map.getCanvas().style.cursor = '' })
    }
  }

  // ── LINEAS EMLID ────────────────────────────────────────────────
  const { data: lineasEmlid } = await supabase.from('lineas_emlid').select('*')
  if (lineasEmlid?.length) {
    map.addSource('src-lineas-emlid', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: lineasEmlid.map(l => ({
          type: 'Feature',
          properties: { ...l, _tipo: 'linea_emlid' },
          geometry: { type: 'LineString', coordinates: l.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
        }))
      }
    })
    map.addLayer({ id: 'layer-lineas-emlid', type: 'line', source: 'src-lineas-emlid', paint: { 'line-color': '#2d6080', 'line-width': 2, 'line-opacity': 0.7, 'line-dasharray': [2,2] } })
    map.on('click', 'layer-lineas-emlid', (e) => { const p = e.features?.[0]?.properties; if (p) onElementoClick('linea_emlid', p) })
  }

  // ── PREDIOS ─────────────────────────────────────────────────────
  const { data: predios } = await supabase.from('predios').select('*')
  predios?.forEach(predio => {
    if (!predio.coordenadas) return
    const color = USO_COLORES[predio.uso_suelo] ?? '#f97316'
    const sid = 'ps-' + predio.id
    if (map.getSource(sid)) return
    map.addSource(sid, { type: 'geojson', data: { type: 'Feature', properties: { ...predio, _tipo: 'predio' }, geometry: predio.coordenadas } })
    if (predio.coordenadas.type === 'Polygon') {
      map.addLayer({ id: 'pf-' + predio.id, type: 'fill', source: sid, paint: { 'fill-color': color, 'fill-opacity': 0.15 }, metadata: { capa: 'predios' } })
      map.addLayer({ id: 'pl-' + predio.id, type: 'line', source: sid, paint: { 'line-color': color, 'line-width': 2.5 }, metadata: { capa: 'predios' } })
      map.on('click', 'pf-' + predio.id, () => onElementoClick('predio', predio))
      map.on('mouseenter', 'pf-' + predio.id, () => { map.getCanvas().style.cursor = 'pointer' })
      map.on('mouseleave', 'pf-' + predio.id, () => { map.getCanvas().style.cursor = '' })
    } else if (predio.coordenadas.type === 'LineString') {
      map.addLayer({ id: 'pl-' + predio.id, type: 'line', source: sid, paint: { 'line-color': color, 'line-width': 2.5, 'line-dasharray': [2,1] }, metadata: { capa: 'predios' } })
      map.on('click', 'pl-' + predio.id, () => onElementoClick('predio', predio))
    } else if (predio.coordenadas.type === 'Point') {
      map.addLayer({ id: 'pp-' + predio.id, type: 'circle', source: sid, paint: { 'circle-color': color, 'circle-radius': 6, 'circle-stroke-color': 'white', 'circle-stroke-width': 2 }, metadata: { capa: 'predios' } })
      map.on('click', 'pp-' + predio.id, () => onElementoClick('predio', predio))
    }
  })

  // ── FOTOS DE CAMPO ──────────────────────────────────────────────
  const { data: fotos } = await supabase.from('fotos_campo').select('*')
  if (fotos?.length) {
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: fotos.map(f => ({
        type: 'Feature',
        properties: { ...f, _tipo: 'foto' },
        geometry: { type: 'Point', coordinates: [f.lng, f.lat] }
      }))
    }
    map.addSource('src-fotos', { type: 'geojson', data: geojson })
    map.addLayer({
      id: 'layer-fotos', type: 'symbol', source: 'src-fotos',
      layout: { 'icon-image': 'foto_campo', 'icon-size': 0.85, 'icon-allow-overlap': true },
    })
    map.on('click', 'layer-fotos', (e) => {
      const p = e.features?.[0]?.properties
      if (p) onFotoClick(p)
    })
    map.on('mouseenter', 'layer-fotos', () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'layer-fotos', () => { map.getCanvas().style.cursor = '' })
  }
}

export function toggleCapaWebGL(map: mapboxgl.Map, capaId: string, activa: boolean) {
  const vis = activa ? 'visible' : 'none'
  const mapaCapas: Record<string,string[]> = {
    luminarias: ['layer-luminarias'],
    viviendas: ['layer-viviendas'],
    elementos: ['layer-elementos'],
    agua_potable: ['layer-agua'],
    drenaje: ['layer-drenaje'],
    caminos: ['layer-caminos', 'layer-emlid', 'layer-lineas-emlid'],
    predios: [], // se maneja por ids dinámicos abajo
  }
  const layers = mapaCapas[capaId] ?? []
  layers.forEach(lid => {
    if (map.getLayer(lid)) map.setLayoutProperty(lid, 'visibility', vis)
  })
  // Predios dinámicos
  if (capaId === 'predios') {
    map.getStyle()?.layers?.forEach(layer => {
      if (layer.id.startsWith('pf-') || layer.id.startsWith('pl-') || layer.id.startsWith('pp-')) {
        map.setLayoutProperty(layer.id, 'visibility', vis)
      }
    })
  }
}

export function agregarLuminariaMapa(map: mapboxgl.Map, luminaria: any) {
  const src = map.getSource('src-luminarias') as mapboxgl.GeoJSONSource | undefined
  if (!src) return
  const data = src['_data'] as GeoJSON.FeatureCollection ?? { type: 'FeatureCollection', features: [] }
  data.features.push({
    type: 'Feature',
    properties: { ...luminaria, _tipo: 'luminaria' },
    geometry: { type: 'Point', coordinates: [luminaria.lng, luminaria.lat] }
  })
  src.setData(data)
}

export function agregarViviendaMapa(map: mapboxgl.Map, vivienda: any) {
  const src = map.getSource('src-viviendas') as mapboxgl.GeoJSONSource | undefined
  if (!src) return
  const data = src['_data'] as GeoJSON.FeatureCollection ?? { type: 'FeatureCollection', features: [] }
  data.features.push({
    type: 'Feature',
    properties: { ...vivienda, _tipo: 'vivienda' },
    geometry: { type: 'Point', coordinates: [vivienda.lng, vivienda.lat] }
  })
  src.setData(data)
}

export function agregarFotoMapa(map: mapboxgl.Map, foto: any) {
  const src = map.getSource('src-fotos') as mapboxgl.GeoJSONSource | undefined
  if (src) {
    const data = src['_data'] as GeoJSON.FeatureCollection ?? { type: 'FeatureCollection', features: [] }
    data.features.push({ type: 'Feature', properties: { ...foto, _tipo: 'foto' }, geometry: { type: 'Point', coordinates: [foto.lng, foto.lat] } })
    src.setData(data)
  }
}

export function agregarTuberiaMapa(map: mapboxgl.Map, tuberia: any) {
  const capaId = tuberia.tipo_red === 'agua_potable' ? 'src-agua' : 'src-drenaje'
  const src = map.getSource(capaId) as mapboxgl.GeoJSONSource | undefined
  if (!src) return
  const data = src['_data'] as GeoJSON.FeatureCollection ?? { type: 'FeatureCollection', features: [] }
  data.features.push({
    type: 'Feature',
    properties: { ...tuberia, _tipo: 'tuberia' },
    geometry: { type: 'LineString', coordinates: tuberia.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
  })
  src.setData(data)
}

export function agregarCaminoMapa(map: mapboxgl.Map, camino: any) {
  const src = map.getSource('src-caminos') as mapboxgl.GeoJSONSource | undefined
  if (!src) return
  const data = src['_data'] as GeoJSON.FeatureCollection ?? { type: 'FeatureCollection', features: [] }
  data.features.push({
    type: 'Feature',
    properties: { ...camino, _tipo: 'camino' },
    geometry: { type: 'LineString', coordinates: camino.coordenadas.map(([lat,lng]:[number,number]) => [lng,lat]) }
  })
  src.setData(data)
}

export function cargarPredioPorId(map: mapboxgl.Map, predio: any, onClick: (tipo:string,datos:any)=>void) {
  if (!predio.coordenadas) return
  const color = USO_COLORES[predio.uso_suelo] ?? '#f97316'
  const sid = 'ps-' + predio.id
  if (map.getSource(sid)) {
    const src = map.getSource(sid) as mapboxgl.GeoJSONSource
    src.setData({ type: 'Feature', properties: predio, geometry: predio.coordenadas })
    return
  }
  map.addSource(sid, { type: 'geojson', data: { type: 'Feature', properties: predio, geometry: predio.coordenadas } })
  if (predio.coordenadas.type === 'Polygon') {
    map.addLayer({ id: 'pf-'+predio.id, type: 'fill', source: sid, paint: { 'fill-color': color, 'fill-opacity': 0.15 }, metadata: { capa: 'predios' } })
    map.addLayer({ id: 'pl-'+predio.id, type: 'line', source: sid, paint: { 'line-color': color, 'line-width': 2.5 }, metadata: { capa: 'predios' } })
    map.on('click', 'pf-'+predio.id, () => onClick('predio', predio))
    map.on('mouseenter', 'pf-'+predio.id, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', 'pf-'+predio.id, () => { map.getCanvas().style.cursor = '' })
  } else if (predio.coordenadas.type === 'LineString') {
    map.addLayer({ id: 'pl-'+predio.id, type: 'line', source: sid, paint: { 'line-color': color, 'line-width': 2.5, 'line-dasharray': [2,1] }, metadata: { capa: 'predios' } })
    map.on('click', 'pl-'+predio.id, () => onClick('predio', predio))
  } else if (predio.coordenadas.type === 'Point') {
    map.addLayer({ id: 'pp-'+predio.id, type: 'circle', source: sid, paint: { 'circle-color': color, 'circle-radius': 6, 'circle-stroke-color': 'white', 'circle-stroke-width': 2 }, metadata: { capa: 'predios' } })
    map.on('click', 'pp-'+predio.id, () => onClick('predio', predio))
  }
}