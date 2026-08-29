import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Gesti by TRA-ZAR',
  description: 'Plataforma Integral Gesti by TRA-ZAR',
  icons: {
    icon: [{ url: '/favicon.ico.jpg', type: 'image/jpeg' }],
    shortcut: ['/favicon.ico.jpg'],
    apple: ['/favicon.ico.jpg'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <body className="bg-gray-50 text-gray-900">
        {children}
        <div
          className="w-full px-4 py-3 text-center"
          style={{ backgroundColor: '#15384d', borderTop: '1px solid rgba(74,143,168,0.35)' }}
        >
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.55)' }}>
            © 2026 TRA-ZAR Ingenieria Civil y Arquitectura · Todos los derechos reservados
          </p>
        </div>
      </body>
    </html>
  )
}