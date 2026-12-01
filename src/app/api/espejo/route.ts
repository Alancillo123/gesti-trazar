// Copia (espeja) a MongoDB Atlas un registro que GESTI ya guardó en Supabase.
// Si Atlas falla, responde error pero NO afecta el guardado principal.
import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { createClient } from '@/lib/supabase/server'

const PERMITIDAS = ['luminarias', 'predios', 'caminos', 'tuberias', 'elementos_hidraulicos', 'alertas']

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { coleccion, pg_id, datos } = await req.json()
  if (!PERMITIDAS.includes(coleccion)) {
    return NextResponse.json({ error: 'Colección no permitida' }, { status: 400 })
  }
  if (pg_id === undefined || pg_id === null || typeof datos !== 'object' || datos === null) {
    return NextResponse.json({ error: 'Faltan pg_id o datos' }, { status: 400 })
  }

  try {
    const client = await clientPromise
    await client
      .db('gesti')
      .collection(coleccion)
      .updateOne(
        { pg_id: String(pg_id) },
        { $set: { ...datos, pg_id: String(pg_id), actualizado: new Date() } },
        { upsert: true }
      )
    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error('Espejo a Atlas falló:', e)
    return NextResponse.json({ ok: false }, { status: 502 })
  }
}
