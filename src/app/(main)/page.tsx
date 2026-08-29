'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Registro = {
  created_at: string
  tipo: string
  icono: string
  nombre: string
  sub: string
}

type Stats = {
  luminarias: number
  viviendas: number
  tuberias: number
  caminos: number
  predios: number
  elementos: number
  fotos: number
  puntos_emlid: number
}

const SERVICIOS = [
  ['📐', 'Levantamientos Topográficos', 'Levantamientos de precisión con tecnología RTK y equipos de última generación para obtener datos exactos del terreno.', '#2d6080'],
  ['🗺️', 'Deslindes de Parcelas', 'Delimitación y marcación de linderos con coordenadas georreferenciadas y documentación oficial.', '#10b981'],
  ['📍', 'Replanteo de Puntos Ejidales', 'Localización y replanteo de puntos de control ejidal con precisión RTK para trámites y regularización.', '#f59e0b'],
  ['📏', 'Trazo y Nivelación de Edificaciones', 'Trazo preciso de edificaciones, nivelación de terrenos y control de cotas para construcción.', '#8b5cf6'],
  ['🏘️', 'Planificación para Subdivisión de Predios', 'Diseño y planificación de subdivisión conforme a normativa, con planos y memorias descriptivas.', '#ef4444'],
  ['🚁', 'Vuelos con Dron', 'Fotografía aérea y videografía profesional para levantamientos fotogramétricos, ortofotos y video.', '#0369a1'],
  ['🏛️', 'Diseño Arquitectónico', 'Proyectos arquitectónicos funcionales y estéticos adaptados a cada necesidad, de vivienda a comercial.', '#92400e'],
  ['🔨', 'Remodelaciones', 'Planificación y supervisión de remodelaciones residenciales y comerciales con control de obra.', '#374151'],
  ['💰', 'Generadores de Presupuesto de Obra', 'Presupuestos detallados, análisis de precios unitarios y programas de trabajo.', '#065f46'],
] as const

// Carrusel — 7 fotos en /public/
const SLIDES = [
  { src: '/1.jpeg', titulo: 'Trazando tus sueños', sub: 'TRÁ-ZAR Ingeniería Civil y Arquitectura', pos: 'center' },
  { src: '/2.jpeg', titulo: 'Tecnología GNSS RTK Emlid', sub: 'Precisión centimétrica en cada levantamiento', pos: 'center' },
  { src: '/3.jpeg', titulo: 'Equipo TRÁ-ZAR en campo', sub: 'Profesionales comprometidos con tu proyecto', pos: 'top' },
  { src: '/4.jpeg', titulo: 'Ingeniería de precisión', sub: 'Cada punto, cada medida, con exactitud', pos: 'top' },
  { src: '/5.jpeg', titulo: 'TRÁ-ZAR en terreno', sub: 'Presentes donde el proyecto lo requiere', pos: 'top' },
  { src: '/6.jpeg', titulo: 'Cotiza tu Levantamiento', sub: 'Precios accesibles · Entrega rápida · Calidad garantizada', pos: 'center' },
  { src: '/7.jpeg', titulo: 'Servicios Topográficos', sub: 'Levantamientos · Deslindes · Replanteos · Subdivisiones', pos: 'center' },
] as const

const TECNOLOGIAS = [
  { nombre: 'Emlid Flow', desc: 'Receptor GNSS RTK', icon: '📡', color: '#2d6080' },
  { nombre: 'Mapbox GL', desc: 'Mapas interactivos', icon: '🗺️', color: '#4a8fa8' },
  { nombre: 'Supabase', desc: 'Base de datos cloud', icon: '🗄️', color: '#10b981' },
  { nombre: 'Next.js', desc: 'Framework web', icon: '⚡', color: '#374151' },
  { nombre: 'RTK Fix', desc: 'Precisión centimétrica', icon: '📍', color: '#f59e0b' },
  { nombre: 'DXF / KML', desc: 'Formatos topográficos', icon: '📐', color: '#8b5cf6' },
  { nombre: 'Estacion Total South N3', desc: 'Medición de alta precisión', icon: '🔭', color: '#0369a1' },
  { nombre: 'Nivel Fijo', desc: 'Nivelación de terrenos', icon: '📏', color: '#065f46' },
  { nombre: 'DJI Inspire 4E', desc: 'Dron profesional con camara', icon: '🚁', color: '#374151' },
]

function useContador(target: number, activo: boolean) {
  const [valor, setValor] = useState(0)
  useEffect(() => {
    if (!activo || target === 0) return
    let actual = 0
    const timer = setInterval(() => {
      actual += target / 40
      if (actual >= target) { setValor(target); clearInterval(timer) }
      else setValor(Math.floor(actual))
    }, 30)
    return () => clearInterval(timer)
  }, [target, activo])
  return valor
}

function Telefono({ numero }: { numero: string }) {
  return (
    <a href={`tel:${numero.replace(/\s/g, '')}`} className="text-[#2d6080] font-medium hover:opacity-70 transition-opacity">
      📞 {numero}
    </a>
  )
}

export default function HomePage() {
  const router = useRouter()
  const statsRef = useRef<HTMLDivElement>(null)
  const [slide, setSlide] = useState(0)
  const [animando, setAnimando] = useState(false)
  const [statsActivos, setStatsActivos] = useState(false)
  const [stats, setStats] = useState<Stats>({ luminarias: 0, viviendas: 0, tuberias: 0, caminos: 0, predios: 0, elementos: 0, fotos: 0, puntos_emlid: 0 })
  const [registros, setRegistros] = useState<Registro[]>([])

  const luminarias   = useContador(stats.luminarias,   statsActivos)
  const viviendas    = useContador(stats.viviendas,    statsActivos)
  const tuberias     = useContador(stats.tuberias,     statsActivos)
  const caminos      = useContador(stats.caminos,      statsActivos)
  const predios      = useContador(stats.predios,      statsActivos)
  const elementos    = useContador(stats.elementos,    statsActivos)
  const fotos        = useContador(stats.fotos,        statsActivos)
  const puntosEmlid  = useContador(stats.puntos_emlid, statsActivos)

  const irA = useCallback((indice: number) => {
    if (animando || indice === slide) return
    setAnimando(true)
    setTimeout(() => {
      setSlide(indice)
      setAnimando(false)
    }, 300)
  }, [animando, slide])

  const siguiente = useCallback(() => { irA((slide + 1) % SLIDES.length) }, [irA, slide])
  const anterior = useCallback(() => { irA((slide - 1 + SLIDES.length) % SLIDES.length) }, [irA, slide])

  useEffect(() => {
    const carrusel = setInterval(siguiente, 5000)
    const observer = new IntersectionObserver(
      ([entry]) => setStatsActivos(entry.isIntersecting),
      { threshold: 0.3 }
    )
    if (statsRef.current) observer.observe(statsRef.current)

    async function cargarDatos() {
      const supabase = createClient()
      const [
        lum, viv, tub, cam, pred, elem, fot, pts,
        ultLum, ultViv, ultCam, ultPred, ultElem, ultFot,
      ] = await Promise.all([
        // Conteos
        supabase.from('luminarias').select('id', { count: 'exact', head: true }),
        supabase.from('viviendas').select('id', { count: 'exact', head: true }),
        supabase.from('tuberias').select('id', { count: 'exact', head: true }),
        supabase.from('caminos').select('id', { count: 'exact', head: true }),
        supabase.from('predios').select('id', { count: 'exact', head: true }),
        supabase.from('elementos_hidraulicos').select('id', { count: 'exact', head: true }),
        supabase.from('fotos_campo').select('id', { count: 'exact', head: true }),
        supabase.from('puntos_emlid').select('id', { count: 'exact', head: true }),
        // Últimos registros
        supabase.from('luminarias').select('codigo, ubicacion, created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('viviendas').select('titular_nombre, direccion, created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('caminos').select('nombre, condicion, created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('predios').select('nombre, uso_suelo, created_at').order('created_at', { ascending: false }).limit(2),
        supabase.from('elementos_hidraulicos').select('nombre, tipo_elemento, created_at').order('created_at', { ascending: false }).limit(1),
        supabase.from('fotos_campo').select('nombre, descripcion, created_at').order('created_at', { ascending: false }).limit(1),
      ])

      setStats({
        luminarias:   lum.count  ?? 0,
        viviendas:    viv.count  ?? 0,
        tuberias:     tub.count  ?? 0,
        caminos:      cam.count  ?? 0,
        predios:      pred.count ?? 0,
        elementos:    elem.count ?? 0,
        fotos:        fot.count  ?? 0,
        puntos_emlid: pts.count  ?? 0,
      })

      setRegistros([
        ...(ultLum.data  ?? []).map(r => ({ created_at: r.created_at, tipo: 'luminaria', icono: '💡', nombre: r.codigo,           sub: r.ubicacion })),
        ...(ultViv.data  ?? []).map(r => ({ created_at: r.created_at, tipo: 'vivienda',  icono: '🏠', nombre: r.titular_nombre,   sub: r.direccion })),
        ...(ultCam.data  ?? []).map(r => ({ created_at: r.created_at, tipo: 'camino',    icono: '🛣️', nombre: r.nombre,           sub: r.condicion })),
        ...(ultPred.data ?? []).map(r => ({ created_at: r.created_at, tipo: 'predio',    icono: '📐', nombre: r.nombre,           sub: r.uso_suelo })),
        ...(ultElem.data ?? []).map(r => ({ created_at: r.created_at, tipo: 'elemento',  icono: '🔧', nombre: r.nombre,           sub: r.tipo_elemento })),
        ...(ultFot.data  ?? []).map(r => ({ created_at: r.created_at, tipo: 'foto',      icono: '📷', nombre: r.nombre,           sub: r.descripcion ?? 'Foto de campo' })),
      ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 6))
    }
    cargarDatos()
    return () => { clearInterval(carrusel); observer.disconnect() }
  }, [siguiente])

  const s = SLIDES[slide]

  return (
    <main className="min-h-screen bg-[#f8fafc]">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden bg-[linear-gradient(135deg,#0e1c26_0%,#1a3a52_60%,#2d6080_100%)]">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(#4a8fa8 1px,transparent 1px),linear-gradient(90deg,#4a8fa8 1px,transparent 1px)', backgroundSize: '10% 10%' }} />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-8 py-20">
          <div className="flex flex-col lg:flex-row items-center gap-16">

            {/* Texto */}
            <div className="flex-1 text-center lg:text-left">
              <p className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 mb-6 text-white/70 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                Plataforma activa · v1.0 · 2026
              </p>
              <h1 className="text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
                TRÁ-ZAR<br />
                <span className="text-[#4a8fa8]">Ingeniería</span><br />
                <span className="text-3xl lg:text-4xl font-normal text-white/60">Civil y Arquitectura</span>
              </h1>
              <p className="text-white/50 text-lg leading-relaxed mb-8 max-w-lg">
                Soluciones integrales de ingeniería, topografía y arquitectura en Hidalgo, México. Precisión, tecnología y compromiso en cada proyecto.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                <button onClick={() => router.push('/ops')} className="text-white font-semibold px-6 py-3 rounded-xl bg-[#2d6080] hover:opacity-90 transition-opacity">
                  🗺️ Centro de Operaciones
                </button>
                <button onClick={() => document.getElementById('servicios')?.scrollIntoView({ behavior: 'smooth' })} className="text-white px-6 py-3 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 transition-colors">
                  Nuestros servicios
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 mt-6 justify-center lg:justify-start text-sm">
                <a href="tel:5545368809" className="text-white/60 hover:text-white transition-colors">📞 554 536 8809</a>
                <span className="hidden sm:block text-white/20">·</span>
                <a href="tel:7751032456" className="text-white/60 hover:text-white transition-colors">📞 775 103 2456</a>
              </div>
            </div>

            {/* Carrusel */}
            <div className="flex-1 w-full max-w-lg">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-[#0e1c26]" style={{ aspectRatio: '4/3' }}>

                {/* Imagen con transición */}
                <div className={`absolute inset-0 transition-opacity duration-300 ${animando ? 'opacity-0' : 'opacity-100'}`}>
                  <Image
                    src={s.src}
                    alt={s.titulo}
                    fill
                    className="object-cover"
                    style={{ objectPosition: s.pos }}
                    priority={slide === 0}
                  />
                </div>

                {/* Gradiente y texto */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e1c26]/90 via-transparent to-transparent" />
                <div className="absolute bottom-12 left-4 right-4">
                  <p className="text-white font-bold text-sm drop-shadow">{s.titulo}</p>
                  <p className="text-white/70 text-xs mt-0.5 drop-shadow">{s.sub}</p>
                </div>

                {/* Flechas */}
                <button onClick={anterior} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white transition-all" style={{ backgroundColor: 'rgba(14,28,38,0.6)', backdropFilter: 'blur(4px)' }}>‹</button>
                <button onClick={siguiente} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white transition-all" style={{ backgroundColor: 'rgba(14,28,38,0.6)', backdropFilter: 'blur(4px)' }}>›</button>

                {/* Dots */}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                  {SLIDES.map((_, i) => (
                    <button key={i} onClick={() => irA(i)} aria-label={`Slide ${i + 1}`}
                      className="rounded-full transition-all"
                      style={{ width: i === slide ? '20px' : '6px', height: '6px', backgroundColor: i === slide ? 'white' : 'rgba(255,255,255,0.35)' }}
                    />
                  ))}
                </div>

                {/* Contador */}
                <div className="absolute top-3 right-3 rounded-full px-2 py-0.5 text-white text-xs font-mono" style={{ backgroundColor: 'rgba(14,28,38,0.6)', backdropFilter: 'blur(4px)' }}>
                  {slide + 1} / {SLIDES.length}
                </div>
              </div>

              {/* Mini stats debajo del carrusel — solo los que tengan datos */}
              <div className="grid grid-cols-4 gap-3 mt-4">
                {([
                  ['💡', 'Luminarias',  stats.luminarias],
                  ['🏠', 'Viviendas',   stats.viviendas],
                  ['📐', 'Predios',     stats.predios],
                  ['🛣️', 'Caminos',     stats.caminos],
                ] as [string, string, number][]).map(([icono, label, valor]) => (
                  <div key={label} className="rounded-xl p-3 text-center bg-white/10 border border-white/10">
                    <p>{icono}</p>
                    <p className="text-white font-bold text-lg">{valor}</p>
                    <p className="text-white/50 text-xs">{label}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-white/40 animate-bounce">↓</div>
      </section>

      {/* ── STATS ────────────────────────────────────────────────── */}
      <section ref={statsRef} className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-center mb-4">
          <p className="section-kicker">En numeros</p>
          <h2 className="section-title">Infraestructura registrada</h2>
          <p className="text-gray-400 mt-3 max-w-2xl mx-auto text-sm">
            GESTI centraliza todo el levantamiento territorial de la comunidad: alumbrado público, viviendas, predios,
            caminos, red hidráulica y drenaje, elementos como válvulas e hidrantes, fotos de campo georreferenciadas
            y puntos de control RTK Emlid — todo en un solo sistema.
          </p>
        </div>

        {/* Stats principales — siempre visibles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {([
            [luminarias, 'Luminarias',  '💡', 'Alumbrado público',      '#f59e0b'],
            [viviendas,  'Viviendas',   '🏠', 'Padrón de familias',     '#8b5cf6'],
            [predios,    'Predios',      '📐', 'Catastro y linderos',    '#f97316'],
            [caminos,    'Caminos',      '🛣️', 'Tramos viales',          '#10b981'],
          ] as [number, string, string, string, string][]).map(([valor, label, icono, desc, color]) => (
            <div key={label} className="bg-white border border-gray-100 rounded-2xl p-6 text-center shadow-sm">
              <div className="text-2xl mb-3">{icono}</div>
              <p className="text-4xl font-bold mb-1" style={{ color }}>{valor}</p>
              <p className="text-sm font-semibold text-gray-700">{label}</p>
              <p className="text-xs text-gray-400">{desc}</p>
            </div>
          ))}
        </div>

        {/* Stats secundarios — módulos adicionales */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {([
            [tuberias,    'Tuberías',          '💧', 'Red hidráulica y drenaje', '#2d6080'],
            [elementos,   'Válvulas/Elementos', '🔧', 'Hidrantes, pozos y más',   '#8b5cf6'],
            [fotos,       'Fotos de campo',     '📷', 'Evidencia georreferenciada','#10b981'],
            [puntosEmlid, 'Puntos RTK',         '📡', 'Control geodésico Emlid',  '#4a8fa8'],
          ] as [number, string, string, string, string][]).map(([valor, label, icono, desc, color]) => (
            <div key={label} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm flex items-center gap-4">
              <div className="text-xl flex-shrink-0">{icono}</div>
              <div className="text-left">
                <p className="text-2xl font-bold leading-none" style={{ color }}>{valor}</p>
                <p className="text-xs font-semibold text-gray-700 mt-0.5">{label}</p>
                <p className="text-xs text-gray-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── ÚLTIMOS REGISTROS ────────────────────────────────────── */}
      {registros.length > 0 && (
        <section className="bg-[#f0f4f8]">
          <div className="max-w-7xl mx-auto px-8 py-16">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="section-kicker">En tiempo real</p>
                <h2 className="text-2xl font-bold text-gray-900">Ultimos registros</h2>
              </div>
              <button onClick={() => router.push('/ops')} className="text-sm text-[#2d6080] px-4 py-2 rounded-xl bg-[#2d6080]/10">Ver en mapa</button>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {registros.map((r, i) => (
                <div key={`${r.tipo}-${i}`} className="bg-white border border-gray-100 rounded-2xl p-4 flex items-center gap-4">
                  <div className="text-xl">{r.icono}</div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{r.nombre}</p>
                    <p className="text-xs text-gray-400 truncate">{r.sub}</p>
                    <p className="text-xs text-gray-300">{new Date(r.created_at).toLocaleDateString('es-MX')}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── SERVICIOS ────────────────────────────────────────────── */}
      <section id="servicios" className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-center mb-12">
          <p className="section-kicker">Nuestros servicios</p>
          <h2 className="section-title">Lo que hacemos</h2>
          <p className="text-gray-400 mt-3 max-w-xl mx-auto">Soluciones integrales de ingeniería civil, topografía y arquitectura con tecnología de punta.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICIOS.map(([icono, titulo, desc, color]) => (
            <article key={titulo} className="bg-white border border-gray-100 rounded-2xl p-5 hover:shadow-lg transition-shadow">
              <div className="text-2xl mb-4">{icono}</div>
              <h3 className="text-sm font-bold text-gray-900 mb-2">{titulo}</h3>
              <p className="text-xs text-gray-400 leading-relaxed">{desc}</p>
              <div className="h-1 w-10 mt-4 rounded-full" style={{ backgroundColor: color }} />
            </article>
          ))}
        </div>
      </section>

      {/* ── TECNOLOGÍAS ──────────────────────────────────────────── */}
      <section className="bg-[#f0f4f8]">
        <div className="max-w-7xl mx-auto px-8 py-16">
          <div className="text-center mb-10">
            <p className="section-kicker">Stack tecnológico</p>
            <h2 className="section-title">Herramientas que usamos</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {TECNOLOGIAS.map((t) => (
              <div key={t.nombre} className="bg-white border border-gray-100 rounded-2xl p-4 text-center">
                <div className="text-2xl mb-3">{t.icon}</div>
                <p className="text-sm font-bold text-gray-900">{t.nombre}</p>
                <p className="text-xs text-gray-400">{t.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── EQUIPO ───────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-8 py-20">
        <div className="text-center mb-12">
          <p className="section-kicker">Equipo</p>
          <h2 className="section-title">Nuestros ingenieros</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {([
            ['👷', 'Ing. Jose Armando Guzman Santos',  'Ingeniero Civil y Topografo',         '554 536 8809'],
            ['🏗️', 'Ing. Ulises Guadarrama Santos',    'Ingeniero Civil y Arquitecto',         '775 103 2456'],
          ] as const).map(([icono, nombre, rol, telefono]) => (
            <article key={nombre} className="bg-white border border-gray-100 rounded-2xl p-6">
              <div className="flex gap-4">
                <div className="text-3xl">{icono}</div>
                <div>
                  <p className="font-bold text-gray-900">{nombre}</p>
                  <p className="text-xs text-gray-400 mt-1">{rol}</p>
                  <p className="mt-3"><Telefono numero={telefono} /></p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ── CONTACTO ─────────────────────────────────────────────── */}
      <section className="bg-[#f0f4f8]">
        <div className="max-w-7xl mx-auto px-8 py-20">
          <div className="text-center mb-12">
            <p className="section-kicker">Contacto</p>
            <h2 className="section-title">Encontranos</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <article className="contact-card">
              <div className="text-2xl mb-4">📍</div>
              <p className="section-kicker">Oficinas</p>
              <p className="font-semibold">San Mateo Acaxochitlán, Hidalgo</p>
              <p className="text-xs text-gray-500 mt-2">Carretera San Pedro - Pahuatlan Km 5</p>
              <p className="text-xs text-gray-400 mt-1">Ref: a un costado del taller de herreria HYAS</p>
            </article>
            <article className="contact-card">
              <div className="text-2xl mb-4">📱</div>
              <p className="section-kicker">Telefonos</p>
              <div className="flex flex-col gap-3 mt-3">
                <Telefono numero="554 536 8809" />
                <Telefono numero="775 103 2456" />
              </div>
            </article>
            <article className="contact-card">
              <div className="text-2xl mb-4">🌐</div>
              <p className="section-kicker">Redes sociales</p>
              <div className="flex flex-col gap-3 mt-3">
                <a href="https://facebook.com/Tra-zar%20ingenieria%20y%20arquitectura%20civil" target="_blank" rel="noopener noreferrer" className="text-[#1877f2] font-medium">
                  Facebook: Tra-zar ingeniería y arquitectura civil
                </a>
                <a href="https://instagram.com/TRAZAR_MX" target="_blank" rel="noopener noreferrer" className="text-[#e1306c] font-medium">
                  Instagram: @TRAZAR_MX
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer className="bg-[linear-gradient(135deg,#0e1c26_0%,#2d6080_100%)] text-white">
        <div className="max-w-7xl mx-auto px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <Image src="/tzr.jpg" alt="Logo TRÁ-ZAR" width={48} height={48} className="rounded-xl mb-4" />
              <p className="font-bold">TRÁ-ZAR</p>
              <p className="text-white/50 text-xs">Ingeniería Civil y Arquitectura</p>
              <p className="text-white/40 text-sm leading-relaxed max-w-xs mt-4">
                Empresa de ingeniería civil, topografía y arquitectura con sede en San Mateo Acaxochitlán, Hidalgo.
              </p>
              <div className="flex gap-4 mt-4">
                <a href="https://facebook.com/Tra-zar%20ingenieria%20y%20arquitectura%20civil" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white">Facebook</a>
                <a href="https://instagram.com/TRAZAR_MX" target="_blank" rel="noopener noreferrer" className="text-white/60 hover:text-white">Instagram</a>
              </div>
            </div>
            <div>
              <p className="footer-heading">Modulos</p>
              {[['Centro de Operaciones', '/ops'], ['Luminarias', '/luminarias'], ['Caminos', '/caminos'], ['Agua y Drenaje', '/agua'], ['Padron de Viviendas', '/viviendas']].map(([label, href]) => (
                <a key={href} href={href} className="block text-sm text-white/50 hover:text-white mb-2 transition-colors">{label}</a>
              ))}
            </div>
            <div>
              <p className="footer-heading">Contacto</p>
              <p className="text-sm text-white/50">San Mateo Acaxochitlán, Hgo.</p>
              <p className="text-sm text-white/50 mt-2">Carr. San Pedro - Pahuatlan Km 5</p>
              <p className="mt-3"><a href="tel:5545368809" className="text-white/60 hover:text-white transition-colors">554 536 8809</a></p>
              <p><a href="tel:7751032456" className="text-white/60 hover:text-white transition-colors">775 103 2456</a></p>
            </div>
          </div>
          <div className="border-t border-white/10 mt-10 pt-6 flex flex-col md:flex-row justify-between gap-4">
            <p className="text-white/30 text-xs">© 2026 TRÁ-ZAR Ingeniería Civil y Arquitectura · Todos los derechos reservados · San Mateo Acaxochitlán, Hidalgo</p>
            <button onClick={() => router.push('/ops')} className="text-xs text-white/60 hover:text-white transition-colors">Entrar al sistema</button>
          </div>
        </div>
      </footer>

    </main>
  )
}