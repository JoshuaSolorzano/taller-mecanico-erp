'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, MapPin, User, CheckCircle, ChevronRight, ChevronLeft, Wrench } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const PASOS = [
  { numero: 1, titulo: 'Tu Empresa', descripcion: 'Datos generales', icon: Building2 },
  { numero: 2, titulo: 'Primera Sucursal', descripcion: 'Sede principal', icon: MapPin },
  { numero: 3, titulo: 'Administrador', descripcion: 'Usuario inicial', icon: User },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [pasoActual, setPasoActual] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [completado, setCompletado] = useState(false)

  const [empresa, setEmpresa] = useState({
    nombre: '',
    razonSocial: '',
    ruc: '',
    telefono: '',
    email: '',
    direccion: '',
    ciudad: '',
    pais: 'Argentina',
  })

  const [sucursal, setSucursal] = useState({
    nombre: '',
    direccion: '',
    ciudad: '',
    telefono: '',
  })

  const [admin, setAdmin] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    passwordConfirm: '',
  })

  const validarPaso = () => {
    setError('')
    if (pasoActual === 1) {
      if (!empresa.nombre.trim()) {
        setError('El nombre de la empresa es requerido')
        return false
      }
    }
    if (pasoActual === 2) {
      if (!sucursal.nombre.trim()) {
        setError('El nombre de la sucursal es requerido')
        return false
      }
    }
    if (pasoActual === 3) {
      if (!admin.nombre.trim() || !admin.apellido.trim() || !admin.email.trim() || !admin.password) {
        setError('Todos los campos del administrador son requeridos')
        return false
      }
      if (admin.password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres')
        return false
      }
      if (admin.password !== admin.passwordConfirm) {
        setError('Las contraseñas no coinciden')
        return false
      }
    }
    return true
  }

  const siguiente = () => {
    if (validarPaso()) setPasoActual(p => p + 1)
  }

  const anterior = () => {
    setError('')
    setPasoActual(p => p - 1)
  }

  const handleSubmit = async () => {
    if (!validarPaso()) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresa, sucursal, admin: {
          nombre: admin.nombre,
          apellido: admin.apellido,
          email: admin.email,
          password: admin.password,
        }}),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Error al registrar la empresa')
        setLoading(false)
        return
      }

      setCompletado(true)
    } catch {
      setError('Error de conexión. Intenta nuevamente.')
      setLoading(false)
    }
  }

  if (completado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
        <Card className="w-full max-w-md shadow-2xl text-center">
          <CardContent className="pt-12 pb-10 space-y-6">
            <div className="mx-auto h-20 w-20 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">¡Empresa registrada!</h2>
              <p className="text-gray-500 mt-2">
                Tu empresa <strong>{empresa.nombre}</strong> fue configurada correctamente.
                Ya podés iniciar sesión con tu cuenta de administrador.
              </p>
            </div>
            <Button className="w-full" onClick={() => router.push('/login')}>
              Ir al inicio de sesión
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto h-14 w-14 rounded-full bg-primary flex items-center justify-center">
            <Wrench className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Registrar tu Empresa</h1>
          <p className="text-gray-500">Completá los 3 pasos para comenzar a usar el sistema</p>
        </div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2">
          {PASOS.map((paso, idx) => {
            const Icon = paso.icon
            const activo = paso.numero === pasoActual
            const completadoPaso = paso.numero < pasoActual
            return (
              <div key={paso.numero} className="flex items-center">
                <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activo ? 'bg-primary text-white' :
                  completadoPaso ? 'bg-green-100 text-green-700' :
                  'bg-gray-100 text-gray-400'
                }`}>
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{paso.titulo}</span>
                  <span className="sm:hidden">{paso.numero}</span>
                </div>
                {idx < PASOS.length - 1 && (
                  <ChevronRight className="h-4 w-4 text-gray-300 mx-1" />
                )}
              </div>
            )
          })}
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {(() => { const Icon = PASOS[pasoActual - 1].icon; return <Icon className="h-5 w-5 text-primary" /> })()}
              {PASOS[pasoActual - 1].titulo}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* Paso 1: Empresa */}
            {pasoActual === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label>Nombre de la empresa *</Label>
                  <Input value={empresa.nombre} onChange={e => setEmpresa({...empresa, nombre: e.target.value})} placeholder="Ej: Taller García" />
                </div>
                <div>
                  <Label>Razón social</Label>
                  <Input value={empresa.razonSocial} onChange={e => setEmpresa({...empresa, razonSocial: e.target.value})} placeholder="Nombre legal" />
                </div>
                <div>
                  <Label>CUIT / RUC</Label>
                  <Input value={empresa.ruc} onChange={e => setEmpresa({...empresa, ruc: e.target.value})} placeholder="20-12345678-9" />
                </div>
                <div>
                  <Label>Teléfono</Label>
                  <Input value={empresa.telefono} onChange={e => setEmpresa({...empresa, telefono: e.target.value})} placeholder="+54 11 1234-5678" />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={empresa.email} onChange={e => setEmpresa({...empresa, email: e.target.value})} placeholder="empresa@email.com" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Dirección</Label>
                  <Input value={empresa.direccion} onChange={e => setEmpresa({...empresa, direccion: e.target.value})} placeholder="Av. Corrientes 1234" />
                </div>
                <div>
                  <Label>Ciudad</Label>
                  <Input value={empresa.ciudad} onChange={e => setEmpresa({...empresa, ciudad: e.target.value})} placeholder="Buenos Aires" />
                </div>
                <div>
                  <Label>País</Label>
                  <Input value={empresa.pais} onChange={e => setEmpresa({...empresa, pais: e.target.value})} placeholder="Argentina" />
                </div>
              </div>
            )}

            {/* Paso 2: Sucursal */}
            {pasoActual === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label>Nombre de la sucursal *</Label>
                  <Input value={sucursal.nombre} onChange={e => setSucursal({...sucursal, nombre: e.target.value})} placeholder="Ej: Sede Central" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Dirección</Label>
                  <Input value={sucursal.direccion} onChange={e => setSucursal({...sucursal, direccion: e.target.value})} placeholder="Dirección de la sucursal" />
                </div>
                <div>
                  <Label>Ciudad</Label>
                  <Input value={sucursal.ciudad} onChange={e => setSucursal({...sucursal, ciudad: e.target.value})} placeholder="Ciudad" />
                </div>
                <div>
                  <Label>Teléfono</Label>
                  <Input value={sucursal.telefono} onChange={e => setSucursal({...sucursal, telefono: e.target.value})} placeholder="Teléfono directo" />
                </div>
                <div className="sm:col-span-2 bg-blue-50 rounded-lg p-3 text-sm text-blue-700">
                  Esta será la sucursal principal. Podrás agregar más sucursales después desde el panel de administración.
                </div>
              </div>
            )}

            {/* Paso 3: Admin */}
            {pasoActual === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Nombre *</Label>
                  <Input value={admin.nombre} onChange={e => setAdmin({...admin, nombre: e.target.value})} placeholder="Juan" />
                </div>
                <div>
                  <Label>Apellido *</Label>
                  <Input value={admin.apellido} onChange={e => setAdmin({...admin, apellido: e.target.value})} placeholder="García" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Email *</Label>
                  <Input type="email" value={admin.email} onChange={e => setAdmin({...admin, email: e.target.value})} placeholder="admin@tuempresa.com" />
                </div>
                <div>
                  <Label>Contraseña *</Label>
                  <Input type="password" value={admin.password} onChange={e => setAdmin({...admin, password: e.target.value})} placeholder="Mínimo 6 caracteres" />
                </div>
                <div>
                  <Label>Confirmar contraseña *</Label>
                  <Input type="password" value={admin.passwordConfirm} onChange={e => setAdmin({...admin, passwordConfirm: e.target.value})} placeholder="Repetir contraseña" />
                </div>
                <div className="sm:col-span-2 bg-amber-50 rounded-lg p-3 text-sm text-amber-700">
                  Este usuario tendrá acceso de <strong>Administrador</strong> a toda la empresa.
                </div>
              </div>
            )}

            {/* Navegación */}
            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={pasoActual === 1 ? () => router.push('/login') : anterior}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                {pasoActual === 1 ? 'Volver al login' : 'Anterior'}
              </Button>
              {pasoActual < 3 ? (
                <Button onClick={siguiente}>
                  Siguiente
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={loading}>
                  {loading ? 'Registrando...' : 'Crear empresa'}
                  {!loading && <CheckCircle className="h-4 w-4 ml-1" />}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
