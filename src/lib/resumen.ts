import { createClient } from '@/lib/supabase/client'

export interface ResumenModulos {
  luminarias: { operativas: number; fallas: number }
  caminos: { buenos: number; criticos: number }
  cobros: { pagados: number; pendientes: number; vencidos: number }
  viviendas: { activas: number; total: number }
  agua: { tuberias: number; elementos: number }
}

export async function getResumen(): Promise<ResumenModulos> {
  const supabase = createClient()

  const [lum, cam, cob, viv, tub, elem] = await Promise.all([
    supabase.from('luminarias').select('estatus'),
    supabase.from('caminos').select('condicion'),
    supabase.from('cobros').select('estatus'),
    supabase.from('viviendas').select('estatus'),
    supabase.from('tuberias').select('id'),
    supabase.from('elementos_hidraulicos').select('id'),
  ])

  const luminarias = lum.data ?? []
  const caminos = cam.data ?? []
  const cobros = cob.data ?? []
  const viviendas = viv.data ?? []

  return {
    luminarias: {
      operativas: luminarias.filter((l) => l.estatus === 'operativa').length,
      fallas: luminarias.filter((l) => l.estatus === 'falla' || l.estatus === 'fuera_de_servicio').length,
    },
    caminos: {
      buenos: caminos.filter((c) => c.condicion === 'bueno').length,
      criticos: caminos.filter((c) => c.condicion === 'critico' || c.condicion === 'malo').length,
    },
    cobros: {
      pagados: cobros.filter((c) => c.estatus === 'pagado').length,
      pendientes: cobros.filter((c) => c.estatus === 'pendiente').length,
      vencidos: cobros.filter((c) => c.estatus === 'vencido').length,
    },
    viviendas: {
      activas: viviendas.filter((v) => v.estatus === 'activa').length,
      total: viviendas.length,
    },
    agua: {
      tuberias: tub.data?.length ?? 0,
      elementos: elem.data?.length ?? 0,
    },
  }
}
