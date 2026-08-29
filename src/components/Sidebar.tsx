'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getResumen, ResumenModulos } from '@/lib/resumen'

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [resumen, setResumen] = useState<ResumenModulos | null>(null)

  useEffect(() => {
    getResumen().then(setResumen).catch(console.error)
    const intervalo = setInterval(() => {
      getResumen().then(setResumen).catch(console.error)
    }, 30000)
    return () => clearInterval(intervalo)
  }, [])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const nav = [
    {
      href: '/',
      label: 'HQ Gesti by TRA-ZAR',
      desc: 'Centro de operaciones',
      icon: '⊞',
      badge: null,
      alerta: false,
    },
    {
      href: '/luminarias',
      label: 'Luminaria',
      desc: resumen
        ? `${resumen.luminarias.operativas} op · ${resumen.luminarias.fallas} fallas`
        : 'Cargando...',
      icon: '💡',
      badge: resumen?.luminarias.fallas ?? null,
      alerta: (resumen?.luminarias.fallas ?? 0) > 0,
    },
    {
      href: '/caminos',
      label: 'Caminos',
      desc: resumen
        ? `${resumen.caminos.buenos} buenos · ${resumen.caminos.criticos} críticos`
        : 'Cargando...',
      icon: '🛣️',
      badge: resumen?.caminos.criticos ?? null,
      alerta: (resumen?.caminos.criticos ?? 0) > 0,
    },
    {
      href: '/cobros',
      label: 'Cobros',
      desc: resumen
        ? `${resumen.cobros.pendientes} pendientes · ${resumen.cobros.vencidos} vencidos`
        : 'Cargando...',
      icon: '💰',
      badge: (resumen?.cobros.pendientes ?? 0) + (resumen?.cobros.vencidos ?? 0) || null,
      alerta: (resumen?.cobros.vencidos ?? 0) > 0,
    },
    {
      href: '/viviendas',
      label: 'Viviendas',
      desc: resumen
        ? `${resumen.viviendas.activas} de ${resumen.viviendas.total} activas`
        : 'Cargando...',
      icon: '🏠',
      badge: null,
      alerta: false,
    },
    {
      href: '/agua',
      label: 'Agua y Drenaje',
      desc: resumen
        ? `${resumen.agua.tuberias} tuberías · ${resumen.agua.elementos} elementos`
        : 'Cargando...',
      icon: '💧',
      badge: null,
      alerta: false,
    },
  ]

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-60 flex flex-col z-40"
      style={{ background: 'linear-gradient(180deg, #0e1c26 0%, #1a3a52 60%, #2d6080 100%)' }}
    >
      {/* Logo */}
      <div className="px-5 py-5" style={{ borderBottom: '1px solid rgba(45,96,128,0.3)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 ring-1 ring-white/20 bg-white">
            <Image src="/tzr.jpg" alt="Logo" width={36} height={36} className="w-full h-full object-cover" />
          </div>
          <div>
            <h1 className="text-white text-sm font-bold leading-tight">Gesti by TRA-ZAR</h1>
            <p className="text-xs" style={{ color: '#4a8fa8' }}>Ingeniería y Arquitectura</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-xs font-semibold uppercase tracking-widest px-3 mb-3" style={{ color: 'rgba(74,143,168,0.5)' }}>
          Módulos
        </p>
        {nav.map((item) => {
          const active = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative"
              style={
                active
                  ? { backgroundColor: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.2)' }
                  : { border: '1px solid transparent' }
              }
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm leading-tight font-medium ${active ? 'text-white' : 'text-blue-100/80'}`}>
                  {item.label}
                </p>
                <p className="text-xs leading-tight truncate mt-0.5" style={{ color: 'rgba(74,143,168,0.7)' }}>
                  {item.desc}
                </p>
              </div>
              {/* Badge de alerta */}
              {item.badge !== null && item.badge > 0 && (
                <span
                  className="flex-shrink-0 text-xs font-bold px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: item.alerta ? 'rgba(239,68,68,0.2)' : 'rgba(245,158,11,0.2)',
                    color: item.alerta ? '#ef4444' : '#f59e0b',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4" style={{ borderTop: '1px solid rgba(45,96,128,0.3)' }}>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
          style={{ color: 'rgba(74,143,168,0.7)' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)'
            e.currentTarget.style.color = 'white'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
            e.currentTarget.style.color = 'rgba(74,143,168,0.7)'
          }}
        >
          <span className="text-base w-5 text-center">🚪</span>
          <div>
            <p className="text-sm leading-tight">Cerrar sesión</p>
            <p className="text-xs opacity-60 leading-tight">Salir del sistema</p>
          </div>
        </button>
        <p className="text-xs px-3 mt-3" style={{ color: 'rgba(45,96,128,0.4)' }}>
          v1.0 · 2026 · Gesti by TRA-ZAR
        </p>
      </div>
    </aside>
  )
}