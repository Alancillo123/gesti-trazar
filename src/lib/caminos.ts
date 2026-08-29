import { createClient } from '@/lib/supabase/client'
import { Camino, IntervencionCamino } from '@/types/camino'

const supabase = createClient()

export async function getCaminos(): Promise<Camino[]> {
  const { data, error } = await supabase
    .from('caminos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearCamino(camino: Omit<Camino, 'id' | 'created_at'>): Promise<Camino> {
  const { data, error } = await supabase
    .from('caminos')
    .insert([camino])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getIntervencionesCamino(camino_id: string): Promise<IntervencionCamino[]> {
  const { data, error } = await supabase
    .from('intervenciones_camino')
    .select('*')
    .eq('camino_id', camino_id)
    .order('fecha', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearIntervencionCamino(intervencion: Omit<IntervencionCamino, 'id'>): Promise<IntervencionCamino> {
  const { data, error } = await supabase
    .from('intervenciones_camino')
    .insert([intervencion])
    .select()
    .single()

  if (error) throw error
  return data
}