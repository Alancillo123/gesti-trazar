export type EstatusLuminaria = 'operativa' | 'falla' | 'mantenimiento' | 'fuera_de_servicio'

export type TipoIntervencion = 'mantenimiento' | 'reparacion' | 'instalacion' | 'retiro'

export interface Luminaria {
  id: string
  codigo: string
  ubicacion: string
  tipo: string
  estatus: EstatusLuminaria
  foto_url?: string
  registrado_por?: string
  created_at: string
}

export interface IntervencionLuminaria {
  id: string
  luminaria_id: string
  tipo_intervencion: TipoIntervencion
  descripcion?: string
  foto_url?: string
  realizado_por?: string
  fecha: string
}