import { createClient } from '@/lib/supabase/client'
import { Luminaria, IntervencionLuminaria } from '@/types/luminaria'

const supabase = createClient()

export async function getLuminarias(): Promise<Luminaria[]> {
  const { data, error } = await supabase
    .from('luminarias')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearLuminaria(luminaria: Omit<Luminaria, 'id' | 'created_at'>): Promise<Luminaria> {
  const { data, error } = await supabase
    .from('luminarias')
    .insert([luminaria])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getIntervenciones(luminaria_id: string): Promise<IntervencionLuminaria[]> {
  const { data, error } = await supabase
    .from('intervenciones_luminaria')
    .select('*')
    .eq('luminaria_id', luminaria_id)
    .order('fecha', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearIntervencion(intervencion: Omit<IntervencionLuminaria, 'id'>): Promise<IntervencionLuminaria> {
  const { data, error } = await supabase
    .from('intervenciones_luminaria')
    .insert([intervencion])
    .select()
    .single()

  if (error) throw error
  return data
}