import Navbar from '@/components/Navbar'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="pt-16 min-h-screen" style={{ backgroundColor: '#f8fafc' }}>
        {children}
      </main>
    </>
  )
}