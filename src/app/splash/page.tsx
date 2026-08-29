'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function SplashPage() {
  const router = useRouter()
  const [fase, setFase] = useState<'logo' | 'texto' | 'salir'>('logo')

  useEffect(() => {
    const t1 = setTimeout(() => setFase('texto'), 800)
    const t2 = setTimeout(() => setFase('salir'), 2500)
    const t3 = setTimeout(() => router.push('/login'), 3200)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [router])

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0e1c26 0%, #1a3a52 50%, #2d6080 100%)' }}
    >
      {/* Animación topográfica de fondo */}
      <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 100 100" preserveAspectRatio="none">
        {[10,20,30,40,50,60,70,80,90].map((v) => (
          <g key={v}>
            <line x1={v} y1="0" x2={v} y2="100" stroke="#4a8fa8" strokeWidth="0.2" />
            <line x1="0" y1={v} x2="100" y2={v} stroke="#4a8fa8" strokeWidth="0.2" />
          </g>
        ))}
        <ellipse cx="50" cy="50" rx="30" ry="18" fill="none" stroke="#4a8fa8" strokeWidth="0.4">
          <animate attributeName="rx" values="30;33;30" dur="4s" repeatCount="indefinite" />
        </ellipse>
        <ellipse cx="50" cy="50" rx="20" ry="12" fill="none" stroke="#4a8fa8" strokeWidth="0.4">
          <animate attributeName="rx" values="20;22;20" dur="4s" begin="0.5s" repeatCount="indefinite" />
        </ellipse>
        <ellipse cx="50" cy="50" rx="10" ry="6" fill="none" stroke="#4a8fa8" strokeWidth="0.4">
          <animate attributeName="rx" values="10;11;10" dur="4s" begin="1s" repeatCount="indefinite" />
        </ellipse>
      </svg>

      {/* Contenido central */}
      <div
        className="flex flex-col items-center gap-6 relative z-10 transition-all duration-700"
        style={{
          opacity: fase === 'salir' ? 0 : 1,
          transform: fase === 'salir' ? 'scale(0.95)' : 'scale(1)',
        }}
      >
        {/* Logo */}
        <div
          className="transition-all duration-700"
          style={{
            opacity: fase === 'logo' ? 0 : 1,
            transform: fase === 'logo' ? 'scale(0.5)' : 'scale(1)',
          }}
        >
          <div
            className="w-28 h-28 rounded-3xl overflow-hidden shadow-2xl"
            style={{ border: '3px solid rgba(74,143,168,0.4)', backgroundColor: 'white' }}
          >
            <Image src="/tzr.jpg" alt="Gesti by TRÁ-ZAR" width={112} height={112} className="w-full h-full object-cover" />
          </div>
        </div>

        {/* Texto */}
        <div
          className="text-center transition-all duration-500"
          style={{
            opacity: fase === 'texto' || fase === 'salir' ? 1 : 0,
            transform: fase === 'texto' || fase === 'salir' ? 'translateY(0)' : 'translateY(16px)',
          }}
        >
          <h1 className="text-3xl font-bold text-white tracking-wide">Gesti by TRÁ-ZAR</h1>
          <p className="text-sm mt-1" style={{ color: '#4a8fa8' }}>Ingenieria Civil y Arquitectura</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className="h-px w-12" style={{ backgroundColor: 'rgba(74,143,168,0.4)' }} />
            <p className="text-xs" style={{ color: 'rgba(74,143,168,0.6)' }}>Plataforma comunitaria Gesti by TRÁ-ZAR</p>
            <div className="h-px w-12" style={{ backgroundColor: 'rgba(74,143,168,0.4)' }} />
          </div>
        </div>

        {/* Barra de carga */}
        <div
          className="transition-all duration-500"
          style={{ opacity: fase === 'texto' || fase === 'salir' ? 1 : 0 }}
        >
          <div className="w-48 h-0.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(74,143,168,0.2)' }}>
            <div
              className="h-full rounded-full transition-all duration-1500"
              style={{
                width: fase === 'texto' ? '100%' : '0%',
                backgroundColor: '#4a8fa8',
                transitionDuration: '1500ms',
              }}
            />
          </div>
        </div>

      </div>

      {/* Leyenda inferior */}
      <p
        className="text-xs absolute left-1/2 -translate-x-1/2 bottom-8 text-center px-4"
        style={{ color: 'rgba(74,143,168,0.38)' }}
      >
        Gesti by TRÁ-ZAR · v1.0 · 2026 · Todos los derechos reservados
      </p>
    </main>
  )
}
