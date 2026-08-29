import { createClient } from '@/lib/supabase/client'

export type RolSistema = 'admin' | 'campo'

export async function getRolUsuario(): Promise<RolSistema | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  console.log('user id:', user.id)

  const { data, error } = await supabase
    .from('perfiles')
    .select('rol_sistema')
    .eq('user_id', user.id)
    .single()

  console.log('perfil data:', data, 'error:', error)

  return (data?.rol_sistema as RolSistema) ?? 'campo'
}
