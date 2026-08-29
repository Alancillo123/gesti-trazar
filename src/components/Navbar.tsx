'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getRolUsuario, RolSistema } from '@/lib/auth'

const nav = [
  { href: '/', label: 'Inicio', icon: '🏠', soloAdmin: false },
  { href: '/ops', label: 'Centro de Ops', icon: '🗺️', soloAdmin: false },
  { href: '/luminarias', label: 'Luminarias', icon: '💡', soloAdmin: false },
  { href: '/caminos', label: 'Caminos', icon: '🛣️', soloAdmin: false },
  { href: '/cobros', label: 'Cobros', icon: '💰', soloAdmin: true },
  { href: '/viviendas', label: 'Viviendas', icon: '🏠', soloAdmin: false },
  { href: '/agua', label: 'Agua y Drenaje', icon: '💧', soloAdmin: false },
  { href: '/predios', label: 'Predios', icon: '📐', soloAdmin: false },
]

const PUNTOS = [
  { x: '8%',  y: '30%', delay: 0   },
  { x: '18%', y: '65%', delay: 0.6 },
  { x: '32%', y: '25%', delay: 1.2 },
  { x: '48%', y: '70%', delay: 0.3 },
  { x: '62%', y: '20%', delay: 0.9 },
  { x: '75%', y: '60%', delay: 1.5 },
  { x: '88%', y: '35%', delay: 0.5 },
  { x: '95%', y: '75%', delay: 1.1 },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [pantallaCompleta, setPantallaCompleta] = useState(false)
  const [rol, setRol] = useState<RolSistema | null>(null)
  const [hora, setHora] = useState('')
  const [menuAbierto, setMenuAbierto] = useState(false)

  useEffect(() => {
    getRolUsuario().then(setRol).catch(console.error)
    const handleFullscreen = () => setPantallaCompleta(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handleFullscreen)
    const tick = () => {
      const now = new Date()
      setHora(now.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    }
    tick()
    const interval = setInterval(tick, 1000)
    // Cerrar dropdown al hacer click fuera
    const cerrarMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest('#menu-usuario')) setMenuAbierto(false)
    }
    document.addEventListener('mousedown', cerrarMenu)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreen)
      document.removeEventListener('mousedown', cerrarMenu)
      clearInterval(interval)
    }
  }, [])

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  async function togglePantallaCompleta() {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  }

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-4"
      style={{
        background: 'linear-gradient(90deg, #0a1520 0%, #0e1c26 30%, #1a3a52 65%, #2d6080 100%)',
        borderBottom: '1px solid rgba(45,96,128,0.5)',
      }}
    >
      {/* SVG topográfico de fondo */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1200 64"
        preserveAspectRatio="none" style={{ opacity: 0.12 }}>
        <path d="M0 45 Q150 20 300 40 Q450 58 600 35 Q750 12 900 38 Q1050 55 1200 30"
          fill="none" stroke="#4a8fa8" strokeWidth="0.8">
          <animate attributeName="d"
            values="M0 45 Q150 20 300 40 Q450 58 600 35 Q750 12 900 38 Q1050 55 1200 30;M0 48 Q150 25 300 38 Q450 52 600 38 Q750 18 900 35 Q1050 50 1200 33;M0 45 Q150 20 300 40 Q450 58 600 35 Q750 12 900 38 Q1050 55 1200 30"
            dur="6s" repeatCount="indefinite"/>
        </path>
        <path d="M0 55 Q200 35 400 50 Q600 62 800 45 Q1000 28 1200 48"
          fill="none" stroke="#4a8fa8" strokeWidth="0.6">
          <animate attributeName="d"
            values="M0 55 Q200 35 400 50 Q600 62 800 45 Q1000 28 1200 48;M0 52 Q200 38 400 53 Q600 60 800 42 Q1000 32 1200 45;M0 55 Q200 35 400 50 Q600 62 800 45 Q1000 28 1200 48"
            dur="8s" repeatCount="indefinite"/>
        </path>
        <path d="M0 32 Q100 15 250 28 Q400 42 550 22 Q700 5 850 25 Q1000 42 1200 18"
          fill="none" stroke="#2d6080" strokeWidth="0.5">
          <animate attributeName="d"
            values="M0 32 Q100 15 250 28 Q400 42 550 22 Q700 5 850 25 Q1000 42 1200 18;M0 35 Q100 18 250 25 Q400 38 550 25 Q700 8 850 22 Q1000 38 1200 22;M0 32 Q100 15 250 28 Q400 42 550 22 Q700 5 850 25 Q1000 42 1200 18"
            dur="10s" repeatCount="indefinite"/>
        </path>
        <path d="M0 18 Q180 8 360 20 Q540 32 720 12 Q900 -2 1080 15 Q1140 20 1200 10"
          fill="none" stroke="#2d6080" strokeWidth="0.4"/>
        {[100,200,300,400,500,600,700,800,900,1000,1100].map(x=>(
          <line key={x} x1={x} y1="0" x2={x} y2="64" stroke="#2d6080" strokeWidth="0.3" strokeDasharray="2,4"/>
        ))}
        {PUNTOS.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3" fill="none" stroke="#4a8fa8" strokeWidth="0.5">
              <animate attributeName="r" values="1;4;1" dur="3s" begin={`${p.delay}s`} repeatCount="indefinite"/>
              <animate attributeName="opacity" values="0.8;0;0.8" dur="3s" begin={`${p.delay}s`} repeatCount="indefinite"/>
            </circle>
            <circle cx={p.x} cy={p.y} r="1" fill="#4a8fa8">
              <animate attributeName="opacity" values="0.4;1;0.4" dur="3s" begin={`${p.delay}s`} repeatCount="indefinite"/>
            </circle>
          </g>
        ))}
      </svg>

      {/* Logo */}
      <Link href="/" className="flex items-center gap-2.5 flex-shrink-0 group relative z-10">
        <div className="w-8 h-8 rounded-lg overflow-hidden ring-1 ring-white/20 bg-white transition-all group-hover:ring-white/50 shadow-lg">
          <Image src="/tzr.jpg" alt="Logo" width={32} height={32} className="w-full h-full object-cover" />
        </div>
        <div className="hidden sm:block">
          <p className="text-white font-bold text-sm leading-tight tracking-wide">Gesti by TRÁ-ZAR</p>
          <p className="text-xs leading-tight" style={{ color: '#4a8fa8' }}>Plataforma Comunitaria</p>
        </div>
      </Link>

      <div className="w-px h-6 mx-4 hidden sm:block relative z-10" style={{ backgroundColor: 'rgba(45,96,128,0.5)' }} />

      {/* Nav links */}
      <div className="flex-1 flex items-center justify-center gap-0.5 relative z-10">
        {nav.filter(item => !item.soloAdmin || rol === 'admin').map((item) => {
          const active = pathname === item.href
          return (
            <Link key={item.href} href={item.href}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all relative"
              style={active
                ? { backgroundColor: 'rgba(74,143,168,0.25)', border: '1px solid rgba(74,143,168,0.4)', boxShadow: '0 0 12px rgba(74,143,168,0.15)' }
                : { border: '1px solid transparent' }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.07)' }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.backgroundColor = 'transparent' }}>
              {active && (
                <div className="absolute inset-0 rounded-lg"
                  style={{ background: 'linear-gradient(135deg, rgba(74,143,168,0.1) 0%, transparent 100%)' }}/>
              )}
              <span className="text-sm">{item.icon}</span>
              <span className="text-xs font-medium hidden lg:block"
                style={{ color: active ? '#7dd3f0' : 'rgba(74,143,168,0.75)' }}>
                {item.label}
              </span>
              {active && (
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                  style={{ backgroundColor: '#4a8fa8' }}/>
              )}
            </Link>
          )
        })}
      </div>

      {/* Derecha */}
      <div className="flex items-center gap-2 flex-shrink-0 relative z-10">

        {/* Reloj */}
        {hora && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg"
            style={{ backgroundColor: 'rgba(0,0,0,0.2)', border: '1px solid rgba(45,96,128,0.3)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0"/>
            <span className="text-xs font-mono" style={{ color: '#4a8fa8' }}>{hora}</span>
          </div>
        )}

        {/* Badge de rol + dropdown */}
        {rol && (
          <div id="menu-usuario" className="relative hidden sm:block">
            <button
              onClick={() => setMenuAbierto(!menuAbierto)}
              className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full transition-all select-none"
              style={rol === 'admin'
                ? { backgroundColor: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }
                : { backgroundColor: 'rgba(45,96,128,0.2)', color: '#4a8fa8', border: '1px solid rgba(45,96,128,0.3)' }}>
              {rol === 'admin' ? '👑 Admin' : '🔧 Campo'}
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                style={{ transition: 'transform 0.2s', transform: menuAbierto ? 'rotate(180deg)' : 'rotate(0deg)', opacity: 0.6 }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            {/* Dropdown */}
            {menuAbierto && (
              <div className="absolute right-0 top-full mt-2 w-48 rounded-xl overflow-hidden shadow-2xl"
                style={{ backgroundColor: 'rgba(10,21,32,0.97)', border: '1px solid rgba(45,96,128,0.4)', backdropFilter: 'blur(12px)', zIndex: 99999 }}>

                {/* Info */}
                <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(45,96,128,0.25)' }}>
                  <p className="text-xs font-bold text-white">{rol === 'admin' ? '👑 Administrador' : '🔧 Campo'}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(74,143,168,0.5)' }}>TRÁ-ZAR · Sesión activa</p>
                </div>

                {/* Pantalla completa */}
                <button onClick={() => { togglePantallaCompleta(); setMenuAbierto(false) }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs transition-all text-left"
                  style={{ color: 'rgba(74,143,168,0.8)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.06)'; (e.currentTarget as HTMLElement).style.color = 'white' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(74,143,168,0.8)' }}>
                  {pantallaCompleta ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/>
                      <path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>
                    </svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M3 8V5a2 2 0 0 1 2-2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/>
                      <path d="M21 16v3a2 2 0 0 1-2 2h-3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/>
                    </svg>
                  )}
                  {pantallaCompleta ? 'Salir de pantalla completa' : 'Pantalla completa'}
                </button>

                {/* Cerrar sesión */}
                <div style={{ borderTop: '1px solid rgba(45,96,128,0.2)' }}>
                  <button onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-xs transition-all text-left"
                    style={{ color: 'rgba(239,68,68,0.7)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239,68,68,0.08)'; (e.currentTarget as HTMLElement).style.color = '#ef4444' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(239,68,68,0.7)' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                      <polyline points="16 17 21 12 16 7"/>
                      <line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                    Cerrar sesión
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pantalla completa standalone — solo si no hay rol */}
        {!rol && (
          <button onClick={togglePantallaCompleta}
            className="flex items-center justify-center w-8 h-8 rounded-lg transition-all"
            style={{ color: 'rgba(74,143,168,0.8)', border: '1px solid rgba(45,96,128,0.3)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.08)'; (e.currentTarget as HTMLElement).style.color = 'white' }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'rgba(74,143,168,0.8)' }}>
            {pantallaCompleta ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/>
                <path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 8V5a2 2 0 0 1 2-2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/>
                <path d="M21 16v3a2 2 0 0 1-2 2h-3"/><path d="M8 21H5a2 2 0 0 1-2-2v-3"/>
              </svg>
            )}
          </button>
        )}
      </div>
    </nav>
  )
}