'use client'

import { useState } from 'react'
import { toLatLon } from 'utm'

export interface PuntoEmlid {
  nombre: string
  lat: number
  lng: number
  elevacion?: number
  codigo?: string
  archivo_nombre?: string
}

export interface LineaEmlid {
  codigo: string
  descripcion: string
  puntos: [number, number][]
  color: string
  archivo_nombre?: string
}

interface Props {
  onImportar: (puntos: PuntoEmlid[], lineas: LineaEmlid[], archivoNombre?: string) => void
  onCerrar: () => void
}

function utmALatLng(x: number, y: number, zona: number = 14): { lat: number; lng: number } {
  try {
    const result = toLatLon(x, y, zona, 'N')
    return { lat: result.latitude, lng: result.longitude }
  } catch {
    return { lat: 0, lng: 0 }
  }
}

function esUTM(x: number, y: number): boolean {
  return Math.abs(x) > 180 || Math.abs(y) > 90
}

const COLORES_CODIGO: Record<string, string> = {
  'Eje': '#e11d48',
  'L-D': '#f97316',
  'H-C': '#eab308',
  'M-P': '#8b5cf6',
  'T-N': '#10b981',
  'P-C': '#2d6080',
  'C': '#06b6d4',
  'CO': '#6b7280',
  'A': '#84cc16',
}

export default function ImportarEmlid({ onImportar, onCerrar }: Props) {
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<PuntoEmlid[]>([])
  const [archivo, setArchivo] = useState<string>('')
  const [zonaUTM, setZonaUTM] = useState<number>(14)

  function generarLineas(puntos: PuntoEmlid[]): LineaEmlid[] {
    const grupos: Record<string, PuntoEmlid[]> = {}

    puntos.forEach((p) => {
      if (!p.codigo) return
      if (!grupos[p.codigo]) grupos[p.codigo] = []
      grupos[p.codigo].push(p)
    })

    const lineas = Object.entries(grupos)
      .filter(([, pts]) => pts.length >= 2)
      .map(([codigo, pts]) => ({
        codigo,
        descripcion: codigo,
        puntos: pts.map((p) => [p.lat, p.lng] as [number, number]),
        color: COLORES_CODIGO[codigo] ?? '#2d6080',
      }))

    if (lineas.length === 0 && puntos.length >= 3) {
      const coordenadas = puntos.map((p) => [p.lat, p.lng] as [number, number])
      coordenadas.push(coordenadas[0])
      lineas.push({
        codigo: 'Perímetro',
        descripcion: 'Perímetro',
        puntos: coordenadas,
        color: '#2d6080',
      })
    }

    return lineas
  }

  function parsearDXF(texto: string): PuntoEmlid[] {
    const puntos: PuntoEmlid[] = []
    const lineas = texto.split(/\r?\n/).map((l) => l.trim())
    const nombres: string[] = []
    const codigos: string[] = []

    let i = 0
    while (i < lineas.length) {
      const codigo = lineas[i]
      const valor = lineas[i + 1] ?? ''

      if (codigo === '0' && valor === 'POINT') {
        let x = 0, y = 0, z = 0
        i += 2
        while (i < lineas.length) {
          const c = lineas[i]
          const v = lineas[i + 1] ?? ''
          if (c === '0') break
          if (c === '10') x = parseFloat(v)
          if (c === '20') y = parseFloat(v)
          if (c === '30') z = parseFloat(v)
          i += 2
        }
        if (x !== 0 && y !== 0 && !isNaN(x) && !isNaN(y)) {
          const conv = utmALatLng(x, y, zonaUTM)
          if (conv.lat !== 0 && conv.lng !== 0) {
            puntos.push({
              nombre: String(puntos.length + 1),
              lat: conv.lat,
              lng: conv.lng,
              elevacion: isNaN(z) ? undefined : z,
            })
          }
        }
      } else if (codigo === '0' && valor === 'MTEXT') {
        let capa = '', textoMtext = ''
        i += 2
        while (i < lineas.length) {
          const c = lineas[i]
          const v = lineas[i + 1] ?? ''
          if (c === '0') break
          if (c === '8') capa = v
          if (c === '1') textoMtext = v
          i += 2
        }
        if (capa === 'Names' && textoMtext) nombres.push(textoMtext)
        if (capa === 'Codes' && textoMtext) codigos.push(textoMtext)
      } else {
        i += 2
      }
    }

    puntos.forEach((p, idx) => {
      if (nombres[idx]) p.nombre = nombres[idx]
      if (codigos[idx]) p.codigo = codigos[idx]
    })

    return puntos
  }

  function parsearCSV(texto: string): PuntoEmlid[] {
    const puntos: PuntoEmlid[] = []
    const lineas = texto.trim().split('\n')
    const primera = lineas[0].toLowerCase()
    const tieneEncabezado =
      primera.includes('name') || primera.includes('lat') ||
      primera.includes('norte') || primera.includes('point')

    const inicio = tieneEncabezado ? 1 : 0
    const encabezados = tieneEncabezado
      ? primera.split(',').map((h) => h.trim().replace(/"/g, ''))
      : []

    for (let i = inicio; i < lineas.length; i++) {
      const cols = lineas[i].split(',').map((c) => c.trim().replace(/"/g, ''))
      if (cols.length < 3) continue

      let nombre = '', lat = 0, lng = 0, elevacion = 0, codigo = ''

      if (tieneEncabezado) {
        encabezados.forEach((h, idx) => {
          const val = cols[idx] ?? ''
          if (h.includes('name') || h.includes('point') || h === 'nombre') nombre = val
          if (h === 'latitude' || h === 'lat' || h === 'y') lat = parseFloat(val)
          if (h === 'longitude' || h === 'lon' || h === 'lng' || h === 'x') lng = parseFloat(val)
          if (h.includes('elev') || h.includes('alt') || h === 'z' || h === 'height') elevacion = parseFloat(val)
          if (h === 'code' || h === 'codigo' || h === 'description') codigo = val
        })
      } else {
        nombre = cols[0]
        lng = parseFloat(cols[1])
        lat = parseFloat(cols[2])
        elevacion = parseFloat(cols[3])
        codigo = cols[4] ?? ''
      }

      if (esUTM(lng, lat)) {
        const conv = utmALatLng(lng, lat, zonaUTM)
        lat = conv.lat
        lng = conv.lng
      }

      if (nombre && !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0) {
        puntos.push({ nombre, lat, lng, elevacion: isNaN(elevacion) ? undefined : elevacion, codigo })
      }
    }

    return puntos
  }

  function parsearKML(texto: string): PuntoEmlid[] {
    const puntos: PuntoEmlid[] = []
    const parser = new DOMParser()
    const doc = parser.parseFromString(texto, 'text/xml')
    const placemarks = doc.querySelectorAll('Placemark')

    placemarks.forEach((pm) => {
      const nombre = pm.querySelector('name')?.textContent ?? 'Sin nombre'
      const coordsEl = pm.querySelector('coordinates')
      if (!coordsEl) return

      const coords = coordsEl.textContent?.trim().split(/\s+/)
      coords?.forEach((coord) => {
        const partes = coord.split(',')
        if (partes.length >= 2) {
          const lng = parseFloat(partes[0])
          const lat = parseFloat(partes[1])
          const elevacion = partes[2] ? parseFloat(partes[2]) : undefined
          if (!isNaN(lat) && !isNaN(lng)) {
            puntos.push({ nombre, lat, lng, elevacion })
          }
        }
      })
    })

    return puntos
  }

  function parsearGeoJSON(texto: string): PuntoEmlid[] {
    const puntos: PuntoEmlid[] = []
    type GeoJsonFeature = {
      properties?: Record<string, unknown>
      geometry?: {
        type?: string
        coordinates?: [number, number] | [number, number, number] | number[]
      }
    }

    const data = JSON.parse(texto) as { features?: GeoJsonFeature[] }
    const features = Array.isArray(data.features) ? data.features : []

    features.forEach((feature) => {
      const properties = feature.properties ?? {}
      const nombre = String(properties.name ?? properties.Name ?? properties.nombre ?? 'Sin nombre')
      const codigo = String(properties.code ?? properties.description ?? '')
      const geom = feature.geometry

      if (geom?.type === 'Point' && Array.isArray(geom.coordinates)) {
        const [lng, lat, elev] = geom.coordinates as [number, number, number?]
        if (!isNaN(lat) && !isNaN(lng)) {
          puntos.push({ nombre, lat, lng, elevacion: elev, codigo })
        }
      }
    })

    return puntos
  }

  async function handleArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setPreview([])
    setArchivo(file.name)
    const texto = await file.text()

    try {
      let puntos: PuntoEmlid[] = []
      const ext = file.name.split('.').pop()?.toLowerCase()

      if (ext === 'csv') puntos = parsearCSV(texto)
      else if (ext === 'kml' || ext === 'kmz') puntos = parsearKML(texto)
      else if (ext === 'geojson' || ext === 'json') puntos = parsearGeoJSON(texto)
      else if (ext === 'dxf') puntos = parsearDXF(texto)
      else {
        setError('Formato no soportado. Usa DXF, CSV, KML o GeoJSON.')
        return
      }

      if (puntos.length === 0) {
        setError('No se encontraron puntos válidos. Verifica la zona UTM si usas DXF.')
        return
      }

      setPreview(puntos)
    } catch {
      setError('Error al leer el archivo. Verifica que sea válido.')
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[2000] p-4" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto" style={{ backgroundColor: 'white' }}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Importar desde Emlid Flow</h2>
            <p className="text-xs text-gray-400 mt-0.5">Soporta DXF, CSV, KML y GeoJSON</p>
          </div>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-900 text-xl">×</button>
        </div>

        {/* Zona UTM */}
        <div className="mb-4 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
          <p className="text-xs font-medium text-blue-700 mb-2">Zona UTM (para archivos DXF)</p>
          <div className="flex gap-2 flex-wrap">
            {[13, 14, 15, 16].map((z) => (
              <button
                key={z}
                onClick={() => setZonaUTM(z)}
                className="px-3 py-1 rounded-lg text-xs font-medium transition-colors"
                style={
                  zonaUTM === z
                    ? { backgroundColor: '#2d6080', color: 'white' }
                    : { backgroundColor: 'white', border: '1px solid #bfdbfe', color: '#2d6080' }
                }
              >
                Zona {z}N
              </button>
            ))}
          </div>
          <p className="text-xs text-blue-400 mt-1">México centro/norte usa Zona 14N</p>
        </div>

        {/* Zona de carga */}
        <label className="block w-full border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-gray-300 transition-colors mb-4">
          <input
            type="file"
            accept=".csv,.kml,.kmz,.geojson,.json,.dxf"
            onChange={handleArchivo}
            className="hidden"
          />
          <p className="text-2xl mb-2">📂</p>
          <p className="text-sm font-medium text-gray-700">
            {archivo || 'Selecciona un archivo de Emlid Flow'}
          </p>
          <p className="text-xs text-gray-400 mt-1">DXF · CSV · KML · GeoJSON</p>
        </label>

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3 mb-4">
            <p className="text-red-600 text-xs">{error}</p>
          </div>
        )}

        {preview.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium text-gray-500 mb-2">
              ✅ {preview.length} puntos encontrados — preview:
            </p>
            <div className="bg-gray-50 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-400 uppercase">
                    <th className="text-left px-3 py-2">Nombre</th>
                    <th className="text-left px-3 py-2">Lat</th>
                    <th className="text-left px-3 py-2">Lng</th>
                    <th className="text-left px-3 py-2">Elev</th>
                    <th className="text-left px-3 py-2">Código</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.slice(0, 10).map((p, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="px-3 py-1.5 font-medium text-gray-800">{p.nombre}</td>
                      <td className="px-3 py-1.5 text-gray-500">{p.lat.toFixed(5)}</td>
                      <td className="px-3 py-1.5 text-gray-500">{p.lng.toFixed(5)}</td>
                      <td className="px-3 py-1.5 text-gray-500">{p.elevacion?.toFixed(2) ?? '—'}</td>
                      <td className="px-3 py-1.5 text-gray-400">{p.codigo || '—'}</td>
                    </tr>
                  ))}
                  {preview.length > 10 && (
                    <tr>
                      <td colSpan={5} className="px-3 py-2 text-gray-400 text-center">
                        ...y {preview.length - 10} puntos más
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={onCerrar}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2.5 rounded-xl"
          >
            Cancelar
          </button>
          <button
            onClick={() => { onImportar(preview, generarLineas(preview), archivo); onCerrar() }}
            disabled={preview.length === 0}
            className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl disabled:opacity-40 transition-colors"
            style={{ backgroundColor: '#2d6080' }}
          >
            Importar {preview.length > 0 ? `${preview.length} puntos` : ''}
          </button>
        </div>
      </div>
    </div>
  )
}