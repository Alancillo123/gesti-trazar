'use client'

import { useState } from 'react'
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Tuberia, ElementoHidraulico } from '@/types/agua'
import { PuntoEmlid, LineaEmlid } from '@/components/ImportarEmlid'

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const COLORES_RED: Record<string, string> = {
  agua_potable: '#2d6080',
  drenaje: '#7c4a1e',
}

const ICONOS_ELEMENTO: Record<string, string> = {
  valvula: '🔵',
  compuerta: '🟤',
  hidrante: '🔴',
  caja_valvulas: '🟦',
  pozo_visita: '⚫',
  descarga: '🟠',
  otro: '⚪',
}

interface Props {
  tuberias: Tuberia[]
  elementos: ElementoHidraulico[]
  modoEdicion?: 'tuberia' | 'elemento' | null
  puntosLinea?: [number, number][]
  puntosEmlid?: PuntoEmlid[]
  lineasEmlid?: LineaEmlid[]
  onAgregarPunto?: (lat: number, lng: number) => void
}

function CapturadorClicks({
  onClic,
  onMover,
}: {
  onClic: (lat: number, lng: number) => void
  onMover?: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(e) {
      onClic(e.latlng.lat, e.latlng.lng)
    },
    mousemove(e) {
      onMover?.(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

export default function MapaAgua({ tuberias, elementos, modoEdicion, puntosLinea = [], puntosEmlid = [], lineasEmlid = [], onAgregarPunto }: Props) {
  const centro: [number, number] = [20.1010, -98.7110]
  const [cursor, setCursor] = useState<[number, number] | null>(null)

  function crearIconoElemento(tipo: string) {
    return L.divIcon({
      html: `<div style="font-size:20px;line-height:1">${ICONOS_ELEMENTO[tipo] ?? '⚪'}</div>`,
      className: '',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    })
  }

  function crearIconoPunto() {
    return L.divIcon({
      html: `<div style="width:10px;height:10px;background:#2d6080;border:2px solid white;border-radius:50%;box-shadow:0 0 4px rgba(0,0,0,0.3)"></div>`,
      className: '',
      iconSize: [10, 10],
      iconAnchor: [5, 5],
    })
  }

  // Línea preview mientras traza
  const lineaPreview: [number, number][] =
    modoEdicion === 'tuberia' && puntosLinea.length > 0 && cursor
      ? [...puntosLinea, cursor]
      : puntosLinea

  return (
    <div className="w-full h-[500px] rounded-2xl overflow-hidden border border-gray-100 relative">
      {modoEdicion && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-white border border-gray-200 rounded-xl px-4 py-2 text-xs text-gray-600 shadow-md">
          {modoEdicion === 'tuberia'
            ? `🖊️ Haz click para agregar puntos (${puntosLinea.length} puntos) — presiona "Terminar" cuando acabes`
            : '📍 Haz click en el mapa para colocar el elemento'}
        </div>
      )}
      <MapContainer
        key="mapa-agua"
        center={centro}
        zoom={15}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {modoEdicion && onAgregarPunto && (
          <CapturadorClicks
            onClic={onAgregarPunto}
            onMover={(lat, lng) => modoEdicion === 'tuberia' && setCursor([lat, lng])}
          />
        )}

        {/* Línea en tiempo real mientras traza */}
        {modoEdicion === 'tuberia' && lineaPreview.length > 1 && (
          <Polyline
            positions={lineaPreview}
            color="#2d6080"
            weight={3}
            opacity={0.6}
            dashArray="8 6"
          />
        )}

        {/* Puntos de la línea en construcción */}
        {modoEdicion === 'tuberia' && puntosLinea.map((punto, i) => (
          <Marker key={`punto-${i}`} position={punto} icon={crearIconoPunto()} />
        ))}

        {/* Tuberías guardadas */}
        {tuberias.map((tub) => (
          <Polyline
            key={tub.id}
            positions={tub.coordenadas}
            color={COLORES_RED[tub.tipo_red]}
            weight={4}
            opacity={0.8}
          >
            <Popup>
              <div className="text-sm min-w-[180px]">
                <p className="font-semibold text-gray-900 mb-2">{tub.nombre}</p>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">
                    <span className="font-medium">Red:</span> {tub.tipo_red.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-gray-500">
                    <span className="font-medium">Material:</span> {tub.material.replace('_', ' ')}
                  </p>
                  {tub.diametro_mm && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Diámetro:</span> {tub.diametro_mm} mm
                    </p>
                  )}
                  {tub.longitud_metros && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Longitud:</span> {tub.longitud_metros} m
                    </p>
                  )}
                  {tub.anio_instalacion && (
                    <p className="text-xs text-gray-500">
                      <span className="font-medium">Año:</span> {tub.anio_instalacion}
                    </p>
                  )}
                  <p className="text-xs mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-white text-xs ${
                      tub.estatus === 'activo' ? 'bg-emerald-500' :
                      tub.estatus === 'inactivo' ? 'bg-gray-400' : 'bg-amber-500'
                    }`}>
                      {tub.estatus.replace('_', ' ')}
                    </span>
                  </p>
                  {tub.observaciones && (
                    <p className="text-xs text-gray-400 mt-1">{tub.observaciones}</p>
                  )}
                </div>
              </div>
            </Popup>
          </Polyline>
        ))}

        {/* Líneas de Emlid */}
        {(lineasEmlid ?? []).map((linea, i) => (
          <Polyline
            key={`linea-emlid-${i}`}
            positions={linea.puntos}
            color={linea.color}
            weight={3}
            opacity={0.8}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold" style={{ color: linea.color }}>{linea.codigo}</p>
                <p className="text-xs text-gray-500">{linea.puntos.length} puntos</p>
              </div>
            </Popup>
          </Polyline>
        ))}

        {/* Puntos importados de Emlid */}
        {puntosEmlid.map((punto, i) => (
          <Marker key={`emlid-${i}`} position={[punto.lat, punto.lng]} icon={crearIconoPunto()}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold text-gray-900">{punto.nombre}</p>
                {punto.codigo && <p className="text-xs text-gray-500">Código: {punto.codigo}</p>}
                {punto.elevacion && <p className="text-xs text-gray-500">Elevación: {punto.elevacion.toFixed(2)} m</p>}
                <p className="text-xs text-gray-400 mt-1">{punto.lat.toFixed(6)}, {punto.lng.toFixed(6)}</p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Elementos hidráulicos */}
        {elementos.map((elem) => (
          <Marker
            key={elem.id}
            position={[elem.lat, elem.lng]}
            icon={crearIconoElemento(elem.tipo_elemento)}
          >
            <Popup>
              <div className="text-sm min-w-[160px]">
                <p className="font-semibold text-gray-900 mb-2">{elem.nombre}</p>
                <div className="space-y-1">
                  <p className="text-xs text-gray-500">
                    <span className="font-medium">Tipo:</span> {elem.tipo_elemento.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-gray-500">
                    <span className="font-medium">Red:</span> {elem.tipo_red.replace('_', ' ')}
                  </p>
                  {elem.descripcion && (
                    <p className="text-xs text-gray-400">{elem.descripcion}</p>
                  )}
                  <p className="text-xs mt-1">
                    <span className={`px-2 py-0.5 rounded-full text-white text-xs ${
                      elem.estatus === 'activo' ? 'bg-emerald-500' :
                      elem.estatus === 'inactivo' ? 'bg-gray-400' : 'bg-amber-500'
                    }`}>
                      {elem.estatus.replace('_', ' ')}
                    </span>
                  </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}