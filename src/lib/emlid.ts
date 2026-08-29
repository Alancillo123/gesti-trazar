import { createClient } from '@/lib/supabase/client'
import { PuntoEmlid, LineaEmlid } from '@/components/ImportarEmlid'

const supabase = createClient()

export async function guardarPuntosEmlid(modulo: string, puntos: PuntoEmlid[], archivoNombre?: string): Promise<void> {
  const { error } = await supabase.from('puntos_emlid').insert(
    puntos.map((p) => ({
      modulo,
      nombre: p.nombre,
      lat: p.lat,
      lng: p.lng,
      elevacion: p.elevacion,
      codigo: p.codigo,
      archivo_nombre: archivoNombre,
    }))
  )
  if (error) throw error
}

export async function guardarLineasEmlid(modulo: string, lineas: LineaEmlid[], archivoNombre?: string): Promise<void> {
  const { error } = await supabase.from('lineas_emlid').insert(
    lineas.map((l) => ({
      modulo,
      codigo: l.codigo,
      color: l.color,
      coordenadas: l.puntos,
      archivo_nombre: archivoNombre,
    }))
  )
  if (error) throw error
}

export async function getPuntosEmlid(modulo: string): Promise<PuntoEmlid[]> {
  const { data, error } = await supabase
    .from('puntos_emlid')
    .select('*')
    .eq('modulo', modulo)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map((d) => ({
    nombre: d.nombre,
    lat: d.lat,
    lng: d.lng,
    elevacion: d.elevacion,
    codigo: d.codigo,
    archivo_nombre: d.archivo_nombre,
  }))
}

export async function getLineasEmlid(modulo: string): Promise<LineaEmlid[]> {
  const { data, error } = await supabase
    .from('lineas_emlid')
    .select('*')
    .eq('modulo', modulo)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map((d) => ({
    codigo: d.codigo,
    descripcion: d.codigo,
    puntos: d.coordenadas,
    color: d.color,
    archivo_nombre: d.archivo_nombre,
  }))
}

export async function getArchivosEmlid(modulo: string): Promise<{ nombre: string; puntos: number; lineas: number; fecha: string }[]> {
  const [puntosData, lineasData] = await Promise.all([
    supabase.from('puntos_emlid').select('archivo_nombre, created_at').eq('modulo', modulo),
    supabase.from('lineas_emlid').select('archivo_nombre, created_at').eq('modulo', modulo),
  ])

  const archivos: Record<string, { puntos: number; lineas: number; fecha: string }> = {}

  puntosData.data?.forEach((p) => {
    const nombre = p.archivo_nombre ?? 'Sin nombre'
    if (!archivos[nombre]) archivos[nombre] = { puntos: 0, lineas: 0, fecha: p.created_at }
    archivos[nombre].puntos++
  })

  lineasData.data?.forEach((l) => {
    const nombre = l.archivo_nombre ?? 'Sin nombre'
    if (!archivos[nombre]) archivos[nombre] = { puntos: 0, lineas: 0, fecha: l.created_at }
    archivos[nombre].lineas++
  })

  return Object.entries(archivos).map(([nombre, data]) => ({
    nombre,
    ...data,
    fecha: new Date(data.fecha).toLocaleDateString('es-MX'),
  }))
}