'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import type { MapaCentralProps } from '@/components/MapaCentral'

const MapaCentral = dynamic<MapaCentralProps>(() => import('@/components/MapaCentral'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: '#0e1c26' }}>
      <p className="text-white/50 text-sm">Cargando mapa...</p>
    </div>
  ),
})

function OpsContent() {
  const params = useSearchParams()
  const lat = params.get('lat') ? Number(params.get('lat')) : undefined
  const lng = params.get('lng') ? Number(params.get('lng')) : undefined
  const zoom = params.get('zoom') ? Number(params.get('zoom')) : undefined

  return (
    <div style={{ position: 'fixed', top: '64px', left: 0, right: 0, bottom: 0 }}>
      <MapaCentral initialLat={lat} initialLng={lng} initialZoom={zoom} />
    </div>
  )
}

export default function OpsPage() {
  return <Suspense><OpsContent /></Suspense>
}
