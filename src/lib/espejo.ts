// Úsalo DESPUÉS de guardar en Supabase. Nunca lanza error: si Atlas falla, GESTI sigue normal.
export async function espejarEnMongo(
  coleccion: string,
  pg_id: string | number,
  datos: Record<string, unknown>
) {
  try {
    await fetch('/api/espejo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coleccion, pg_id, datos }),
    })
  } catch {
    // se ignora a propósito
  }
}
