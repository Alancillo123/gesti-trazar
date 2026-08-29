export interface Vivienda {
  id: string
  clave_catastral?: string
  direccion: string
  colonia?: string
  titular_nombre: string
  titular_telefono?: string
  titular_curp?: string
  titular_email?: string
  foto_url?: string | null
  estatus: 'activa' | 'deshabitada' | 'en_construccion'
  num_habitantes?: number
  observaciones?: string
  registrado_por?: string
  lat?: number | null
  lng?: number | null
  created_at: string
}

export interface Habitante {
  id: string
  vivienda_id: string
  nombre: string
  edad?: number
  parentesco?: string
  genero?: 'masculino' | 'femenino' | 'otro'
  ocupacion?: string
  curp?: string
  created_at: string
}