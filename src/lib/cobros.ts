import { createClient } from '@/lib/supabase/client'
import { Cobro } from '@/types/cobro'

const supabase = createClient()

export async function getCobros(): Promise<Cobro[]> {
  const { data, error } = await supabase
    .from('cobros')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function crearCobro(cobro: Omit<Cobro, 'id' | 'created_at'>): Promise<Cobro> {
  const { data, error } = await supabase
    .from('cobros')
    .insert([cobro])
    .select()
    .single()

  if (error) throw error
  return data
}

export async function marcarPagado(id: string): Promise<void> {
  const { error } = await supabase
    .from('cobros')
    .update({
      estatus: 'pagado',
      fecha_pago: new Date().toISOString().split('T')[0],
    })
    .eq('id', id)

  if (error) throw error
}