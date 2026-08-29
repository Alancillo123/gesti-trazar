export type EstatusCobro = 'pagado' | 'pendiente' | 'vencido'

export type ConceptoCobro = 'cuota_mantenimiento' | 'servicio_agua' | 'limpieza' | 'alumbrado' | 'otro'

export interface Cobro {
  id: string
  vivienda_id: string
  direccion: string
  titular: string
  concepto: string
  monto: number
  estatus: EstatusCobro
  fecha_emision: string
  fecha_pago?: string
  observaciones?: string
  registrado_por?: string
  created_at: string
}