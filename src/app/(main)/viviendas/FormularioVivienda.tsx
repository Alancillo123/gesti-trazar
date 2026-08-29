'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getRolUsuario } from '@/lib/auth'
import { Vivienda } from '@/types/vivienda'

type ViviendaNueva = Omit<Vivienda, 'id' | 'created_at' | 'lat' | 'lng'> & {
  lat?: number | null
  lng?: number | null
  foto_url?: string | null
}

interface Props {
  onGuardar: (vivienda: ViviendaNueva) => void
  onCancelar: () => void
}

export default function FormularioVivienda({ onGuardar, onCancelar }: Props) {
  const [form, setForm] = useState({
    clave_catastral: '',
    direccion: '',
    colonia: '',
    titular_nombre: '',
    titular_telefono: '',
    titular_curp: '',
    titular_email: '',
    estatus: 'activa' as Vivienda['estatus'],
    num_habitantes: '',
    observaciones: '',
    lat: '',
    lng: '',
  })
  const [fotoFile, setFotoFile] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [esAdmin, setEsAdmin] = useState(false)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    getRolUsuario().then(rol => setEsAdmin(rol === 'admin'))
  }, [])

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function handleFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setFotoFile(file)
    const reader = new FileReader()
    reader.onload = (ev) => setFotoPreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  async function handleGuardar() {
    if (!form.direccion.trim() || !form.titular_nombre.trim()) {
      setError('La dirección y el titular son obligatorios')
      return
    }
    setGuardando(true)
    const supabase = createClient()
    let foto_url = null

    if (fotoFile && esAdmin) {
      const ext = fotoFile.name.split('.').pop()
      const path = `viviendas/${Date.now()}.${ext}`
      const { data: uploadData } = await supabase.storage.from('fotos').upload(path, fotoFile)
      if (uploadData) {
        const { data: urlData } = supabase.storage.from('fotos').getPublicUrl(path)
        foto_url = urlData.publicUrl
      }
    }

    onGuardar({
      ...form,
      clave_catastral: form.clave_catastral || undefined,
      colonia: form.colonia || undefined,
      titular_telefono: form.titular_telefono || undefined,
      titular_curp: form.titular_curp || undefined,
      titular_email: form.titular_email || undefined,
      num_habitantes: form.num_habitantes ? Number(form.num_habitantes) : undefined,
      observaciones: form.observaciones || undefined,
      lat: form.lat ? Number(form.lat) : null,
      lng: form.lng ? Number(form.lng) : null,
      foto_url,
    })
    setGuardando(false)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-semibold text-gray-900">Nueva vivienda</h2>
        <button onClick={onCancelar} className="text-gray-400 hover:text-gray-900 text-xl leading-none">x</button>
      </div>

      <div className="space-y-4">

        {/* Foto — solo admin */}
        {esAdmin && (
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">
              Foto de la vivienda <span className="text-xs text-red-400 ml-1">👑 Solo admin</span>
            </label>
            <label className="block w-full border-2 border-dashed border-gray-200 rounded-xl overflow-hidden cursor-pointer hover:border-gray-300 transition-colors">
              <input type="file" accept="image/*" onChange={handleFoto} className="hidden"/>
              {fotoPreview ? (
                <Image src={fotoPreview} alt="Vista previa de la vivienda" width={640} height={240} className="w-full h-36 object-cover" unoptimized/>
              ) : (
                <div className="h-28 flex flex-col items-center justify-center gap-2">
                  <span className="text-2xl">📷</span>
                  <p className="text-xs text-gray-400">Click para agregar foto</p>
                </div>
              )}
            </label>
          </div>
        )}

        {/* Datos vivienda */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Datos de la vivienda</p>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Clave catastral</label>
                <input name="clave_catastral" value={form.clave_catastral} onChange={handleChange}
                  placeholder="001-002-003"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Estatus</label>
                <select name="estatus" value={form.estatus} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="activa">Activa</option>
                  <option value="deshabitada">Deshabitada</option>
                  <option value="en_construccion">En construccion</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Dirección *</label>
              <input name="direccion" value={form.direccion} onChange={handleChange}
                placeholder="Ej. Calle Hidalgo #23"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Colonia</label>
                <input name="colonia" value={form.colonia} onChange={handleChange}
                  placeholder="Ej. Centro"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">No. habitantes</label>
                <input name="num_habitantes" type="number" value={form.num_habitantes} onChange={handleChange}
                  placeholder="Ej. 4"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Latitud</label>
                <input name="lat" type="number" step="0.000001" value={form.lat} onChange={handleChange}
                  placeholder="Ej. 20.197234"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Longitud</label>
                <input name="lng" type="number" step="0.000001" value={form.lng} onChange={handleChange}
                  placeholder="Ej. -98.241567"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Observaciones</label>
              <textarea name="observaciones" value={form.observaciones} onChange={handleChange}
                placeholder="Notas adicionales..." rows={2}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"/>
            </div>
          </div>
        </div>

        {/* Titular */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Titular / Responsable</p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre completo *</label>
              <input name="titular_nombre" value={form.titular_nombre} onChange={handleChange}
                placeholder="Nombre del responsable"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Teléfono</label>
                <input name="titular_telefono" value={form.titular_telefono} onChange={handleChange}
                  placeholder="771 123 4567"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1.5">Email</label>
                <input name="titular_email" type="email" value={form.titular_email} onChange={handleChange}
                  placeholder="correo@ejemplo.com"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"/>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">CURP</label>
              <input name="titular_curp" value={form.titular_curp} onChange={handleChange}
                placeholder="AAAA000000AAAAAA00"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"/>
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-xs">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button onClick={onCancelar}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm py-2.5 rounded-xl">
            Cancelar
          </button>
          <button onClick={handleGuardar} disabled={guardando}
            className="flex-1 text-white text-sm font-medium py-2.5 rounded-xl disabled:opacity-50"
            style={{ backgroundColor: '#2d6080' }}>
            {guardando ? 'Guardando...' : 'Guardar vivienda'}
          </button>
        </div>
      </div>
    </div>
  )
}