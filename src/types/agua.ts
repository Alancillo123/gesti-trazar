export type TipoRed = 'agua_potable' | 'drenaje'

export type MaterialTubo =
  | 'pvc'
  | 'concreto'
  | 'asbesto_cemento'
  | 'hierro_ductil'
  | 'polietileno'
  | 'otro'

export type TipoElemento =
  | 'valvula'
  | 'compuerta'
  | 'hidrante'
  | 'caja_valvulas'
  | 'pozo_visita'
  | 'descarga'
  | 'otro'

export interface Tuberia {
  id: string
  nombre: string
  tipo_red: TipoRed
  material: MaterialTubo
  diametro_mm?: number
  longitud_metros?: number
  anio_instalacion?: number
  estatus: 'activo' | 'inactivo' | 'en_reparacion'
  observaciones?: string
  // Coordenadas de la línea: array de [lat, lng]
  coordenadas: [number, number][]
  created_at: string
}

export interface ElementoHidraulico {
  id: string
  nombre: string
  tipo_elemento: TipoElemento
  tipo_red: TipoRed
  descripcion?: string
  estatus: 'activo' | 'inactivo' | 'en_mantenimiento'
  lat: number
  lng: number
  created_at: string
}