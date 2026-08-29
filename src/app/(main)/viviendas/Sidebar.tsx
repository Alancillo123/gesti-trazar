'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

const nav = [
  { href: '/', label: 'Dashboard', icon: '⊞', desc: 'Panel principal' },
  { href: '/luminarias', label: 'Luminaria', icon: '💡', desc: 'Gestión de unidades' },
  { href: '/caminos', label: 'Caminos', icon: '🛣️', desc: 'Tramos viales' },
  { href: '/cobros', label: 'Cobros', icon: '💰', desc: 'Pagos y adeudos' },
  { href: '/viviendas', label: 'Viviendas', icon: '🏠', desc: 'Padrón de viviendas' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-60 flex flex-col z-40"
      style={{ backgroundColor: '#0e1c26' }}
    >
      {/* Logo */}
      <div className="px-5 py-5" style={{ borderBottom: '1px solid #1e3a4a' }}>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0"
            style={{ border: '1px solid #2d6080' }}
          >
            <Image
              src="/tzr.jpg"
              alt="Logo"
              width={36}
              height={36}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-white text-sm font-semibold leading-tight">Gesti by TRA-ZAR</h1>
            <p className="text-xs" style={{ color: '#4a8fa8' }}>Ingeniería y Arquitectura</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <p
          className="text-xs font-medium uppercase tracking-widest px-3 mb-3"
          style={{ color: '#2d6080' }}
        >
          Módulos
        </p>
        {nav.map((item) => {
          const active = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all"
              style={
                active
                  ? { backgroundColor: '#2d6080', color: 'white' }
                  : { color: '#6aa3bc' }
              }
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.backgroundColor = '#1a3344'
                  e.currentTarget.style.color = 'white'
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.color = '#6aa3bc'
                }
              }}
            >
              <span className="text-base w-5 text-center">{item.icon}</span>
              <div>
                <p className="text-sm leading-tight">{item.label}</p>
                <p className="text-xs leading-tight opacity-60">{item.desc}</p>
              </div>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 space-y-1" style={{ borderTop: '1px solid #1e3a4a' }}>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all"
          style={{ color: '#4a8fa8' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#1a3344'
            e.currentTarget.style.color = 'white'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent'
            e.currentTarget.style.color = '#4a8fa8'
          }}
        >
          <span className="text-base w-5 text-center">🚪</span>
          <div>
            <p className="text-sm leading-tight">Cerrar sesión</p>
            <p className="text-xs leading-tight opacity-60">Salir del sistema</p>
          </div>
        </button>
        <div className="px-3 pt-2">
          <p className="text-xs" style={{ color: '#1e3a4a' }}>v1.0 · 2026 · Gesti by TRA-ZAR</p>
        </div>
      </div>
    </aside>
  )
}