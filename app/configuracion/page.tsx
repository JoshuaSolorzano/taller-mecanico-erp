'use client'

import { useEffect, useState } from 'react'
import { Settings, Building2, Palette, DollarSign, FileText, Save, AlertCircle, CheckCircle, ShieldCheck, Eye, EyeOff } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useToast } from '@/components/ui/toast'

const TABS = [
  { id: 'empresa', label: 'Empresa', icon: Building2 },
  { id: 'preferencias', label: 'Preferencias', icon: DollarSign },
  { id: 'apariencia', label: 'Apariencia', icon: Palette },
  { id: 'operaciones', label: 'Operaciones', icon: FileText },
  { id: 'seguridad', label: 'Seguridad', icon: ShieldCheck },
]

export default function ConfiguracionPage() {
  const toast = useToast()
  const [tabActiva, setTabActiva] = useState('empresa')
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)

  const [passwordForm, setPasswordForm] = useState({ actual: '', nueva: '', confirmar: '' })
  const [showPasswords, setShowPasswords] = useState({ actual: false, nueva: false, confirmar: false })
  const [guardandoPassword, setGuardandoPassword] = useState(false)

  const [empresa, setEmpresa] = useState({
    nombre: '', razonSocial: '', ruc: '', telefono: '',
    email: '', direccion: '', ciudad: '', pais: '', logo: '',
  })

  const [config, setConfig] = useState({
    tipoDocumento: '', regimen: '',
    moneda: 'ARS', zonaHoraria: 'America/Argentina/Buenos_Aires',
    logoUrl: '', colorPrimario: '#007F92', colorSecundario: '#EE8600', nombreSistema: '',
    porcentajeIva: '21', diasGarantia: '30', prefijoOrden: 'ORD', prefijoVenta: 'VTA',
  })

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/configuracion', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        if (data.empresa) {
          setEmpresa({
            nombre: data.empresa.nombre || '',
            razonSocial: data.empresa.razonSocial || '',
            ruc: data.empresa.ruc || '',
            telefono: data.empresa.telefono || '',
            email: data.empresa.email || '',
            direccion: data.empresa.direccion || '',
            ciudad: data.empresa.ciudad || '',
            pais: data.empresa.pais || '',
            logo: data.empresa.logo || '',
          })
        }
        if (data.config) {
          setConfig({
            tipoDocumento: data.config.tipoDocumento || '',
            regimen: data.config.regimen || '',
            moneda: data.config.moneda || 'ARS',
            zonaHoraria: data.config.zonaHoraria || 'America/Argentina/Buenos_Aires',
            logoUrl: data.config.logoUrl || '',
            colorPrimario: data.config.colorPrimario || '#007F92',
            colorSecundario: data.config.colorSecundario || '#EE8600',
            nombreSistema: data.config.nombreSistema || '',
            porcentajeIva: String(data.config.porcentajeIva || '21'),
            diasGarantia: String(data.config.diasGarantia || '30'),
            prefijoOrden: data.config.prefijoOrden || 'ORD',
            prefijoVenta: data.config.prefijoVenta || 'VTA',
          })
        }
      }
    } catch (error) {
      console.error('Error al cargar configuración:', error)
    } finally {
      setLoading(false)
    }
  }

  const guardar = async () => {
    setGuardando(true)
    setMensaje(null)

    try {
      const res = await fetch('/api/configuracion', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...config, empresa }),
      })

      const data = await res.json()

      if (res.ok) {
        setMensaje({ tipo: 'ok', texto: 'Configuración guardada correctamente' })
      } else {
        setMensaje({ tipo: 'error', texto: data.error || 'Error al guardar' })
      }
    } catch {
      setMensaje({ tipo: 'error', texto: 'Error de conexión' })
    } finally {
      setGuardando(false)
      setTimeout(() => setMensaje(null), 4000)
    }
  }

  const cambiarPassword = async () => {
    if (!passwordForm.actual || !passwordForm.nueva || !passwordForm.confirmar) {
      toast.error('Completa todos los campos de contraseña')
      return
    }
    if (passwordForm.nueva !== passwordForm.confirmar) {
      toast.error('Las contraseñas no coinciden')
      return
    }
    if (passwordForm.nueva.length < 6) {
      toast.error('La nueva contraseña debe tener al menos 6 caracteres')
      return
    }
    setGuardandoPassword(true)
    try {
      const res = await fetch('/api/auth/cambiar-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ passwordActual: passwordForm.actual, passwordNueva: passwordForm.nueva }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success('Contraseña actualizada correctamente')
        setPasswordForm({ actual: '', nueva: '', confirmar: '' })
      } else {
        toast.error(data.error || 'Error al cambiar contraseña')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setGuardandoPassword(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Cargando configuración...</p>
      </div>
    )
  }

  return (
    <AuthGuard requiredRole={['SUPER_ADMIN', 'ADMINISTRADOR', 'GERENTE']}>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Settings className="h-7 w-7 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configuración</h1>
              <p className="text-sm text-muted-foreground">Ajustes de tu empresa</p>
            </div>
          </div>
          <Button onClick={guardar} disabled={guardando}>
            <Save className="h-4 w-4 mr-2" />
            {guardando ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>

        {mensaje && (
          <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
            mensaje.tipo === 'ok' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {mensaje.tipo === 'ok' ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {mensaje.texto}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
          {TABS.map(tab => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setTabActiva(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  tabActiva === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Tab: Empresa */}
        {tabActiva === 'empresa' && (
          <Card>
            <CardHeader><CardTitle>Datos de la Empresa</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Label>Nombre de la empresa</Label>
                  <Input value={empresa.nombre} onChange={e => setEmpresa({...empresa, nombre: e.target.value})} />
                </div>
                <div>
                  <Label>Razón Social</Label>
                  <Input value={empresa.razonSocial} onChange={e => setEmpresa({...empresa, razonSocial: e.target.value})} />
                </div>
                <div>
                  <Label>CUIT / RUC</Label>
                  <Input value={empresa.ruc} onChange={e => setEmpresa({...empresa, ruc: e.target.value})} />
                </div>
                <div>
                  <Label>Teléfono</Label>
                  <Input value={empresa.telefono} onChange={e => setEmpresa({...empresa, telefono: e.target.value})} />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={empresa.email} onChange={e => setEmpresa({...empresa, email: e.target.value})} />
                </div>
                <div className="sm:col-span-2">
                  <Label>Dirección</Label>
                  <Input value={empresa.direccion} onChange={e => setEmpresa({...empresa, direccion: e.target.value})} />
                </div>
                <div>
                  <Label>Ciudad</Label>
                  <Input value={empresa.ciudad} onChange={e => setEmpresa({...empresa, ciudad: e.target.value})} />
                </div>
                <div>
                  <Label>País</Label>
                  <Input value={empresa.pais} onChange={e => setEmpresa({...empresa, pais: e.target.value})} />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab: Preferencias */}
        {tabActiva === 'preferencias' && (
          <Card>
            <CardHeader><CardTitle>Preferencias Fiscales y Regionales</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Tipo de documento fiscal</Label>
                  <Input value={config.tipoDocumento} onChange={e => setConfig({...config, tipoDocumento: e.target.value})} placeholder="CUIT, RUC, RFC..." />
                </div>
                <div>
                  <Label>Régimen impositivo</Label>
                  <Input value={config.regimen} onChange={e => setConfig({...config, regimen: e.target.value})} placeholder="Responsable Inscripto, Monotributista..." />
                </div>
                <div>
                  <Label>Moneda</Label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    value={config.moneda}
                    onChange={e => setConfig({...config, moneda: e.target.value})}
                  >
                    <option value="ARS">ARS - Peso Argentino</option>
                    <option value="PEN">PEN - Sol Peruano</option>
                    <option value="MXN">MXN - Peso Mexicano</option>
                    <option value="CLP">CLP - Peso Chileno</option>
                    <option value="USD">USD - Dólar</option>
                  </select>
                </div>
                <div>
                  <Label>Zona horaria</Label>
                  <select
                    className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                    value={config.zonaHoraria}
                    onChange={e => setConfig({...config, zonaHoraria: e.target.value})}
                  >
                    <option value="America/Argentina/Buenos_Aires">Argentina (Buenos Aires)</option>
                    <option value="America/Lima">Perú (Lima)</option>
                    <option value="America/Mexico_City">México (Ciudad de México)</option>
                    <option value="America/Santiago">Chile (Santiago)</option>
                    <option value="America/Bogota">Colombia (Bogotá)</option>
                  </select>
                </div>
                <div>
                  <Label>IVA / IGV por defecto (%)</Label>
                  <Input type="number" min="0" max="100" value={config.porcentajeIva} onChange={e => setConfig({...config, porcentajeIva: e.target.value})} />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab: Apariencia */}
        {tabActiva === 'apariencia' && (
          <Card>
            <CardHeader><CardTitle>Personalización Visual</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Nombre del sistema</Label>
                  <Input value={config.nombreSistema} onChange={e => setConfig({...config, nombreSistema: e.target.value})} placeholder="Ej: TallerPro" />
                </div>
                <div>
                  <Label>URL del logo</Label>
                  <Input value={config.logoUrl} onChange={e => setConfig({...config, logoUrl: e.target.value})} placeholder="https://..." />
                </div>
                <div>
                  <Label>Color primario</Label>
                  <div className="flex gap-2">
                    <input type="color" value={config.colorPrimario} onChange={e => setConfig({...config, colorPrimario: e.target.value})} className="h-10 w-16 rounded border cursor-pointer" />
                    <Input value={config.colorPrimario} onChange={e => setConfig({...config, colorPrimario: e.target.value})} placeholder="#007F92" />
                  </div>
                </div>
                <div>
                  <Label>Color secundario</Label>
                  <div className="flex gap-2">
                    <input type="color" value={config.colorSecundario} onChange={e => setConfig({...config, colorSecundario: e.target.value})} className="h-10 w-16 rounded border cursor-pointer" />
                    <Input value={config.colorSecundario} onChange={e => setConfig({...config, colorSecundario: e.target.value})} placeholder="#EE8600" />
                  </div>
                </div>
                {config.logoUrl && (
                  <div className="sm:col-span-2">
                    <Label>Vista previa del logo</Label>
                    <div className="mt-2 p-4 border rounded-lg bg-gray-50 flex items-center justify-center">
                      <img src={config.logoUrl} alt="Logo" className="max-h-20 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab: Operaciones */}
        {tabActiva === 'operaciones' && (
          <Card>
            <CardHeader><CardTitle>Configuración de Operaciones</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Prefijo de órdenes de trabajo</Label>
                  <Input value={config.prefijoOrden} onChange={e => setConfig({...config, prefijoOrden: e.target.value})} placeholder="ORD" maxLength={10} />
                  <p className="text-xs text-muted-foreground mt-1">Ej: ORD-001, ORD-002...</p>
                </div>
                <div>
                  <Label>Prefijo de ventas</Label>
                  <Input value={config.prefijoVenta} onChange={e => setConfig({...config, prefijoVenta: e.target.value})} placeholder="VTA" maxLength={10} />
                  <p className="text-xs text-muted-foreground mt-1">Ej: VTA-001, VTA-002...</p>
                </div>
                <div>
                  <Label>Días de garantía por defecto</Label>
                  <Input type="number" min="0" value={config.diasGarantia} onChange={e => setConfig({...config, diasGarantia: e.target.value})} />
                  <p className="text-xs text-muted-foreground mt-1">Garantía estándar de los trabajos realizados</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tab: Seguridad */}
        {tabActiva === 'seguridad' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Cambiar Contraseña
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-w-md space-y-4">
                <div>
                  <Label>Contraseña actual</Label>
                  <div className="relative">
                    <Input
                      type={showPasswords.actual ? 'text' : 'password'}
                      value={passwordForm.actual}
                      onChange={e => setPasswordForm({ ...passwordForm, actual: e.target.value })}
                      placeholder="Tu contraseña actual"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(s => ({ ...s, actual: !s.actual }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.actual ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label>Nueva contraseña</Label>
                  <div className="relative">
                    <Input
                      type={showPasswords.nueva ? 'text' : 'password'}
                      value={passwordForm.nueva}
                      onChange={e => setPasswordForm({ ...passwordForm, nueva: e.target.value })}
                      placeholder="Mínimo 6 caracteres"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(s => ({ ...s, nueva: !s.nueva }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.nueva ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label>Confirmar nueva contraseña</Label>
                  <div className="relative">
                    <Input
                      type={showPasswords.confirmar ? 'text' : 'password'}
                      value={passwordForm.confirmar}
                      onChange={e => setPasswordForm({ ...passwordForm, confirmar: e.target.value })}
                      placeholder="Repetir nueva contraseña"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(s => ({ ...s, confirmar: !s.confirmar }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords.confirmar ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <Button onClick={cambiarPassword} disabled={guardandoPassword} className="w-full">
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  {guardandoPassword ? 'Actualizando...' : 'Actualizar contraseña'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AuthGuard>
  )
}
