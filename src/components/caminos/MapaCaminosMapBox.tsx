'use client'

import { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { PuntoEmlid, LineaEmlid } from '@/components/ImportarEmlid'

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN!

const TIPO_COLORES: Record<string, string> = {
  asfalto: '#6b7280',
  concreto: '#9ca3af',
  terraceria: '#92400e',
  adoquin: '#b45309',
  otro: '#4a8fa8',
}

export interface AnotacionCamino {
  id: string
  lat: number
  lng: number
  nota: string
  tipo_superficie: string
}

interface Props {
  puntosEmlid?: PuntoEmlid[]
  lineasEmlid?: LineaEmlid[]
  anotaciones?: AnotacionCamino[]
  modoAnotacion?: boolean
  onAgregarAnotacion?: (lat: number, lng: number) => void
}

export default function MapaCaminosMapBox({
  puntosEmlid = [],
  lineasEmlid = [],
  anotaciones = [],
  modoAnotacion = false,
  onAgregarAnotacion,
}: Props) {
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<mapboxgl.Map | null>(null)
  const marcadores = useRef<mapboxgl.Marker[]>([])
  const marcadoresAnotacion = useRef<mapboxgl.Marker[]>([])
  const modoAnotacionRef = useRef(modoAnotacion)
  const onAgregarAnotacionRef = useRef(onAgregarAnotacion)

  useEffect(() => {
    modoAnotacionRef.current = modoAnotacion
    onAgregarAnotacionRef.current = onAgregarAnotacion
  }, [modoAnotacion, onAgregarAnotacion])

  function renderizarDatos() {
    if (!map.current) return

    marcadores.current.forEach((m) => m.remove())
    marcadores.current = []
    marcadoresAnotacion.current.forEach((m) => m.remove())
    marcadoresAnotacion.current = []

    const style = map.current.getStyle()
    if (style?.layers) {
      style.layers.forEach((layer) => {
        if (layer.id.startsWith('linea-')) {
          if (map.current!.getLayer(layer.id)) map.current!.removeLayer(layer.id)
        }
      })
    }
    if (style?.sources) {
      Object.keys(style.sources).forEach((id) => {
        if (id.startsWith('linea-')) {
          if (map.current!.getSource(id)) map.current!.removeSource(id)
        }
      })
    }

    lineasEmlid.forEach((linea, i) => {
      const sourceId = `linea-emlid-${i}`
      const layerId = `linea-layer-${i}`
      const capaId = `linea-capa-${i}`

      if (!map.current!.getSource(sourceId)) {
        map.current!.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: { codigo: linea.codigo },
            geometry: {
              type: 'LineString',
              coordinates: linea.puntos.map(([lat, lng]) => [lng, lat]),
            },
          },
        })

        map.current!.addLayer({
          id: capaId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': '#000',
            'line-width': 6,
            'line-opacity': 0.2,
            'line-blur': 3,
          },
        })

        map.current!.addLayer({
          id: layerId,
          type: 'line',
          source: sourceId,
          paint: {
            'line-color': linea.color,
            'line-width': 3.5,
            'line-opacity': 0.95,
          },
        })

        map.current!.on('click', layerId, () => {
          new mapboxgl.Popup()
            .setLngLat(linea.puntos[Math.floor(linea.puntos.length / 2)] as [number, number])
            .setHTML(`
              <div style="font-family:sans-serif;padding:6px">
                <p style="font-weight:bold;margin:0 0 4px;color:${linea.color}">${linea.codigo}</p>
                <p style="color:#666;font-size:12px;margin:0">${linea.puntos.length} puntos de control</p>
              </div>
            `)
            .addTo(map.current!)
        })

        map.current!.on('mouseenter', layerId, () => {
          map.current!.getCanvas().style.cursor = 'pointer'
        })
        map.current!.on('mouseleave', layerId, () => {
          map.current!.getCanvas().style.cursor = modoAnotacionRef.current ? 'crosshair' : ''
        })
      }
    })

    puntosEmlid.forEach((punto) => {
      const el = document.createElement('div')
      el.style.cssText = `
        width: 10px; height: 10px;
        background: #2d6080;
        border: 2px solid white;
        border-radius: 50%;
        box-shadow: 0 0 6px rgba(45,96,128,0.8);
        cursor: pointer;
      `
      const popup = new mapboxgl.Popup({ offset: 12 }).setHTML(`
        <div style="font-family:sans-serif;padding:4px">
          <p style="font-weight:bold;margin:0 0 4px">${punto.nombre}</p>
          ${punto.codigo ? `<p style="color:#666;font-size:12px;margin:0">Código: ${punto.codigo}</p>` : ''}
          ${punto.elevacion ? `<p style="color:#666;font-size:12px;margin:0">Elev: ${punto.elevacion.toFixed(2)} m</p>` : ''}
          <p style="color:#999;font-size:11px;margin:4px 0 0">${punto.lat.toFixed(6)}, ${punto.lng.toFixed(6)}</p>
        </div>
      `)
      const marker = new mapboxgl.Marker(el)
        .setLngLat([punto.lng, punto.lat])
        .setPopup(popup)
        .addTo(map.current!)
      marcadores.current.push(marker)
    })

    anotaciones.forEach((anot) => {
      const color = TIPO_COLORES[anot.tipo_superficie] ?? '#4a8fa8'
      const el = document.createElement('div')
      el.style.cssText = `
        width: 28px; height: 28px;
        background: ${color};
        border: 2px solid white;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
      `
      const inner = document.createElement('div')
      inner.style.cssText = `
        width: 8px; height: 8px;
        background: white;
        border-radius: 50%;
        transform: rotate(45deg);
      `
      el.appendChild(inner)

      const popup = new mapboxgl.Popup({ offset: 20 }).setHTML(`
        <div style="font-family:sans-serif;padding:6px;min-width:160px">
          <p style="font-weight:bold;margin:0 0 4px;color:${color};text-transform:capitalize">${anot.tipo_superficie}</p>
          ${anot.nota ? `<p style="color:#444;font-size:12px;margin:0;line-height:1.4">${anot.nota}</p>` : ''}
        </div>
      `)

      const marker = new mapboxgl.Marker(el)
        .setLngLat([anot.lng, anot.lat])
        .setPopup(popup)
        .addTo(map.current!)
      marcadoresAnotacion.current.push(marker)
    })

    if (puntosEmlid.length > 0) {
      const bounds = new mapboxgl.LngLatBounds()
      puntosEmlid.forEach((p) => bounds.extend([p.lng, p.lat]))
      map.current!.fitBounds(bounds, { padding: 60, maxZoom: 17 })
    }
  }

  useEffect(() => {
    if (!mapContainer.current || map.current) return

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/satellite-streets-v12',
      center: [-98.7110, 20.1010],
      zoom: 13,
    })

    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right')
    map.current.addControl(new mapboxgl.ScaleControl(), 'bottom-left')

    map.current.on('click', (e) => {
      if (modoAnotacionRef.current && onAgregarAnotacionRef.current) {
        onAgregarAnotacionRef.current(e.lngLat.lat, e.lngLat.lng)
      }
    })

    map.current.on('load', () => {
      renderizarDatos()
    })

    return () => {
      map.current?.remove()
      map.current = null
    }
  // La función se usa dentro del listener de carga del mapa inicializado aquí.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!map.current) return
    if (map.current.isStyleLoaded()) {
      renderizarDatos()
    } else {
      map.current.on('load', renderizarDatos)
    }
  // renderizarDatos usa la instancia del mapa y se mantiene estable durante el ciclo del componente.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puntosEmlid, lineasEmlid, anotaciones])

  useEffect(() => {
    if (!map.current) return
    map.current.getCanvas().style.cursor = modoAnotacion ? 'crosshair' : ''
  }, [modoAnotacion])

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-gray-200 relative" style={{ height: '550px' }}>
      {modoAnotacion && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs text-gray-600 shadow-md">
          📍 Click en el mapa para agregar una anotación
        </div>
      )}
      <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />
    </div>
  )
}