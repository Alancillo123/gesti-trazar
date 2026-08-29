'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Image from 'next/image'

const DATOS_RTK = [
  'N: 2245729.939 m', 'E: 587739.228 m', 'Z: 1146.136 m',
  'UTM: Zona 14N', 'PDOP: 1.2', 'FIX: RTK', 'SAT: 24',
  'RMS: 0.008 m', 'HRMS: 0.005 m', 'VRMS: 0.011 m',
]

const PUNTOS_TOPO = [
  { x: 20, y: 30, label: 'PT-001', delay: 0 },
  { x: 60, y: 15, label: 'PT-002', delay: 0.4 },
  { x: 80, y: 55, label: 'PT-003', delay: 0.8 },
  { x: 35, y: 70, label: 'PT-004', delay: 1.2 },
  { x: 70, y: 80, label: 'PT-005', delay: 1.6 },
  { x: 15, y: 50, label: 'BASE',   delay: 2.0 },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [datoRTK, setDatoRTK] = useState(0)
  const [puntosVisibles, setPuntosVisibles] = useState<number[]>([])

  useEffect(() => {
    PUNTOS_TOPO.forEach((_, i) => {
      setTimeout(() => setPuntosVisibles((prev) => [...prev, i]), i * 500)
    })
    const rtk = setInterval(() => setDatoRTK((prev) => (prev + 1) % DATOS_RTK.length), 1200)
    return () => clearInterval(rtk)
  }, [])

  async function handleLogin() {
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError('Correo o contrasena incorrectos')
      setLoading(false)
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <main className="min-h-screen flex">
      {/* Panel izquierdo animado */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #1a3a52 50%, #2d6080 100%)' }}
      >
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {[10,20,30,40,50,60,70,80,90].map((v) => (
            <g key={v}>
              <line x1={v} y1="0" x2={v} y2="100" stroke="rgba(45,96,128,0.15)" strokeWidth="0.3" />
              <line x1="0" y1={v} x2="100" y2={v} stroke="rgba(45,96,128,0.15)" strokeWidth="0.3" />
            </g>
          ))}
          <ellipse cx="50" cy="50" rx="35" ry="20" fill="none" stroke="rgba(45,96,128,0.2)" strokeWidth="0.3">
            <animate attributeName="rx" values="35;37;35" dur="4s" repeatCount="indefinite" />
          </ellipse>
          <ellipse cx="50" cy="50" rx="25" ry="14" fill="none" stroke="rgba(45,96,128,0.25)" strokeWidth="0.3">
            <animate attributeName="rx" values="25;27;25" dur="4s" begin="0.5s" repeatCount="indefinite" />
          </ellipse>
          <ellipse cx="50" cy="50" rx="15" ry="8" fill="none" stroke="rgba(74,143,168,0.3)" strokeWidth="0.3">
            <animate attributeName="rx" values="15;17;15" dur="4s" begin="1s" repeatCount="indefinite" />
          </ellipse>

          {PUNTOS_TOPO.slice(0,-1).map((p, i) => {
            const next = PUNTOS_TOPO[(i+1) % (PUNTOS_TOPO.length-1)]
            return puntosVisibles.length >= 3 ? (
              <line key={i} x1={p.x} y1={p.y} x2={next.x} y2={next.y}
                stroke="rgba(45,96,128,0.35)" strokeWidth="0.3" strokeDasharray="1.5,1">
                <animate attributeName="stroke-opacity" values="0.2;0.6;0.2" dur="3s" begin={`${i*0.3}s`} repeatCount="indefinite" />
              </line>
            ) : null
          })}

          {PUNTOS_TOPO.map((punto, i) => (
            puntosVisibles.includes(i) && (
              <g key={i}>
                <circle cx={punto.x} cy={punto.y} r="1.5" fill="none" stroke="#4a8fa8" strokeWidth="0.2">
                  <animate attributeName="r" values="0.5;3;0.5" dur="2.5s" begin={`${punto.delay}s`} repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.8;0;0.8" dur="2.5s" begin={`${punto.delay}s`} repeatCount="indefinite" />
                </circle>
                <circle cx={punto.x} cy={punto.y} r="0.8"
                  fill={punto.label === 'BASE' ? '#4a8fa8' : '#2d6080'}
                  stroke="rgba(255,255,255,0.5)" strokeWidth="0.2">
                  <animate attributeName="opacity" values="0;1" dur="0.3s" begin={`${punto.delay}s`} fill="freeze" />
                </circle>
                <text x={punto.x+1.2} y={punto.y-1.2} fontSize="2.2" fill="rgba(74,143,168,0.7)" fontFamily="monospace">
                  <animate attributeName="opacity" values="0;0.8" dur="0.3s" begin={`${punto.delay+0.2}s`} fill="freeze" />
                  {punto.label}
                </text>
              </g>
            )
          ))}
        </svg>

        <div className="relative z-10 flex flex-col justify-between h-full p-12">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden ring-2 ring-white/20 bg-white">
              <Image src="/tzr.jpg" alt="Logo" width={40} height={40} className="w-full h-full object-cover" />
            </div>
            <div>
              <p className="text-white font-bold text-sm tracking-wide">Gesti by TRÁ-ZAR</p>
              <p className="text-xs" style={{ color: '#4a8fa8' }}>Ingenieria Civil y Arquitectura</p>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1.5 mb-6">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-ping" />
              <p className="text-white/70 text-xs font-medium">Sistema activo · RTK Fix</p>
            </div>
            <h1 className="text-4xl font-bold text-white leading-tight mb-3">
              Plataforma<br />
              <span style={{ color: '#4a8fa8' }}>Gesti by TRÁ-ZAR</span>
            </h1>
            <p className="text-white/40 text-sm leading-relaxed max-w-xs">
              Topografia, infraestructura y servicios comunitarios digitalizados.
            </p>
            <div className="mt-8 bg-black/30 rounded-xl px-4 py-3 border border-white/10 font-mono">
              <p className="text-white/30 text-xs mb-1">{'// datos en tiempo real'}</p>
              <p className="text-green-400 text-sm font-mono transition-all duration-500">
                {DATOS_RTK[datoRTK]}
              </p>
            </div>
          </div>

          <p className="text-white/15 text-xs">© 2026 Gesti by TRÁ-ZAR · Todos los derechos reservados</p>
        </div>
      </div>

      {/* Panel derecho */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8" style={{ backgroundColor: '#f8fafc' }}>
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center mb-8 lg:hidden">
            <div className="w-16 h-16 rounded-2xl overflow-hidden mb-3 shadow-lg bg-white">
              <Image src="/tzr.jpg" alt="Logo" width={64} height={64} className="w-full h-full object-cover" />
            </div>
            <h1 className="text-lg font-bold text-gray-900">Gesti by TRÁ-ZAR</h1>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Bienvenido</h2>
            <p className="text-gray-400 text-sm mt-1">Ingresa tus credenciales para continuar</p>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                Correo electronico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-all"
                onFocus={(e) => e.target.style.borderColor = '#2d6080'}
                onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-widest mb-2">
                Contrasena
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none transition-all"
                onFocus={(e) => e.target.style.borderColor = '#2d6080'}
                onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                <span className="text-sm">⚠️</span>
                <p className="text-red-600 text-xs">{error}</p>
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full text-white text-sm font-bold py-3.5 rounded-xl transition-all disabled:opacity-50 hover:opacity-90"
              style={{ backgroundColor: '#2d6080', boxShadow: '0 4px 20px rgba(45,96,128,0.3)' }}
            >
              {loading ? 'Iniciando sesion...' : 'Iniciar sesion'}
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-300">Plataforma Integral Gesti by TRÁ-ZAR · v1.0</p>
          </div>
        </div>
      </div>
    </main>
  )
}