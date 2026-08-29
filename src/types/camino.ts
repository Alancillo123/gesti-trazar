export type CondicionCamino = 'bueno' | 'regular' | 'malo' | 'critico'

export type TipoSuperficie = 'asfalto' | 'concreto' | 'terraceria' | 'adoquin' | 'otro'

export interface Camino {
  id: string
  nombre: string
  tramo_inicio: string
  tramo_fin: string
  longitud_metros?: number
  tipo_superficie: TipoSuperficie
  condicion: CondicionCamino
  foto_url?: string
  observaciones?: string
  registrado_por?: string
  created_at: string
}

export interface IntervencionCamino {
  id: string
  camino_id: string
  tipo_intervencion: string
  descripcion: string
  foto_url?: string
  realizado_por?: string
  fecha: string
}