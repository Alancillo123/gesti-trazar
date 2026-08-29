'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getRolUsuario, RolSistema } from '@/lib/auth'

interface Props {
  rolRequerido: RolSistema
  children: React.ReactNode
}

export default function RolGuard({ rolRequerido, children }: Props) {
  const router = useRouter()
  const [verificando, setVerificando] = useState(true)
  const [permitido, setPermitido] = useState(false)

  useEffect(() => {
    getRolUsuario().then((rol) => {
      if (!rol) { router.push('/login'); return }
      if (rolRequerido === 'admin' && rol !== 'admin') {
        setPermitido(false)
      } else {
        setPermitido(true)
      }
      setVerificando(false)
    })
  }, [rolRequerido, router])

  if (verificando) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#f8fafc' }}>
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-400">Verificando acceso...</p>
      </div>
    </div>
  )

  if (!permitido) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#f8fafc' }}>
      <div className="text-center bg-white border border-gray-100 rounded-2xl p-8 shadow-sm max-w-sm">
        <p className="text-3xl mb-3">🔒</p>
        <h2 className="text-lg font-bold text-gray-900 mb-2">Acceso restringido</h2>
        <p className="text-sm text-gray-400 mb-4">No tienes permisos para ver esta seccion.</p>
        <button
          onClick={() => router.push('/')}
          className="text-white text-sm font-medium px-4 py-2 rounded-xl"
          style={{ backgroundColor: '#2d6080' }}
        >
          Volver al inicio
        </button>
      </div>
    </div>
  )

  return <>{children}</>
}
