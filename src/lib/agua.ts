import { createClient } from '@/lib/supabase/client'
import { Tuberia, ElementoHidraulico } from '@/types/agua'

const supabase = createClient()

export async function getTuberias(): Promise<Tuberia[]> {
  const { data, error } = await supabase
    .from('tuberias')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function crearTuberia(tuberia: Omit<Tuberia, 'id' | 'created_at'>): Promise<Tuberia> {
  const { data, error } = await supabase
    .from('tuberias')
    .insert([{ ...tuberia, coordenadas: tuberia.coordenadas }])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function getElementos(): Promise<ElementoHidraulico[]> {
  const { data, error } = await supabase
    .from('elementos_hidraulicos')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function crearElemento(elemento: Omit<ElementoHidraulico, 'id' | 'created_at'>): Promise<ElementoHidraulico> {
  const { data, error } = await supabase
    .from('elementos_hidraulicos')
    .insert([elemento])
    .select()
    .single()
  if (error) throw error
  return data
}
