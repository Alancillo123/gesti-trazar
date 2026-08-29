'use client'

import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Camino } from '@/types/camino'
import { PuntoEmlid, LineaEmlid } from '@/components/ImportarEmlid'

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const CONDICION_COLORES: Record<string, string> = {
  bueno: '#10b981',
  regular: '#f59e0b',
  malo: '#f97316',
  critico: '#ef4444',
}

interface Props {
  caminos: Camino[]
  puntosEmlid?: PuntoEmlid[]
  lineasEmlid?: LineaEmlid[]
}

function crearIconoEmlid() {
  return L.divIcon({
    html: `<div style="width:8px;height:8px;background:#2d6080;border:2px solid white;border-radius:50%;box-shadow:0 0 4px rgba(0,0,0,0.3)"></div>`,
    className: '',
    iconSize: [8, 8],
    iconAnchor: [4, 4],
  })
}

export default function MapaCaminos({ caminos, puntosEmlid = [], lineasEmlid = [] }: Props) {
  const centro: [number, number] = puntosEmlid.length > 0
    ? [puntosEmlid[0].lat, puntosEmlid[0].lng]
    : [20.1010, -98.7110]

  return (
    <div className="w-full h-96 rounded-2xl overflow-hidden border border-gray-100">
      <MapContainer center={centro} zoom={puntosEmlid.length > 0 ? 16 : 15} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Caminos registrados */}
        {caminos.map((camino) => (
          <Marker key={camino.id} position={centro}>
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{camino.nombre}</p>
                <p className="text-gray-500 text-xs">{camino.tramo_inicio} → {camino.tramo_fin}</p>
                <p className="mt-1">
                  <span style={{ color: CONDICION_COLORES[camino.condicion] }} className="font-medium capitalize">
                    {camino.condicion}
                  </span>
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Líneas de Emlid por código */}
        {lineasEmlid.map((linea, i) => (
          <Polyline
            key={`linea-${i}`}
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

        {/* Puntos de Emlid */}
        {puntosEmlid.map((punto, i) => (
          <Marker key={`emlid-${i}`} position={[punto.lat, punto.lng]} icon={crearIconoEmlid()}>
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
      </MapContainer>
    </div>
  )
}