'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Package, LogIn, Mail, Lock, AlertCircle, KeyRound, ArrowLeft, CheckCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Vista = 'login' | 'forgot' | 'reset'

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tokenParam = searchParams.get('token')

  const [vista, setVista] = useState<Vista>(tokenParam ? 'reset' : 'login')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [forgotEmail, setForgotEmail] = useState('')
  const [resetData, setResetData] = useState({ token: tokenParam || '', nuevaPassword: '', confirmar: '' })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Error al iniciar sesión')
        setLoading(false)
        return
      }

      localStorage.setItem('usuario', JSON.stringify(data.usuario))
      if (data.usuario.rol === 'SUPER_ADMIN') {
        router.push('/super-admin')
      } else {
        const redirect = searchParams.get('redirect') || '/'
        router.push(redirect)
      }
      router.refresh()
    } catch {
      setError('Error de conexión. Intenta nuevamente.')
      setLoading(false)
    }
  }

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Error al procesar la solicitud')
      } else {
        setSuccess(data.message)
        // En desarrollo mostrar el link directamente
        if (data.resetUrl) {
          setSuccess(`${data.message} (Dev) Link: ${data.resetUrl}`)
        }
      }
    } catch {
      setError('Error de conexión.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (resetData.nuevaPassword !== resetData.confirmar) {
      setError('Las contraseñas no coinciden')
      return
    }
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetData.token, nuevaPassword: resetData.nuevaPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Error al restablecer la contraseña')
      } else {
        setSuccess(data.message)
        setTimeout(() => setVista('login'), 2000)
      }
    } catch {
      setError('Error de conexión.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-primary/10 p-4">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="space-y-4 text-center pb-8">
          <div className="mx-auto h-16 w-16 rounded-full bg-primary flex items-center justify-center">
            {vista === 'forgot' || vista === 'reset' ? (
              <KeyRound className="h-10 w-10 text-white" />
            ) : (
              <Package className="h-10 w-10 text-white" />
            )}
          </div>
          <div>
            <CardTitle className="text-3xl font-bold text-foreground">
              {vista === 'forgot' ? 'Recuperar Contraseña' : vista === 'reset' ? 'Nueva Contraseña' : 'Taller Mecánico'}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              {vista === 'login' && 'Sistema de Gestión de Talleres Automotrices y Autopartes'}
              {vista === 'forgot' && 'Ingresa tu email para recuperar acceso'}
              {vista === 'reset' && 'Establece tu nueva contraseña'}
            </p>
          </div>
        </CardHeader>

        <CardContent>
          {/* Alertas */}
          {error && (
            <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
          )}
          {success && (
            <div className="mb-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-green-800 dark:text-green-200 break-all">{success}</p>
            </div>
          )}

          {/* FORM LOGIN */}
          {vista === 'login' && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  Correo Electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="usuario@ejemplo.com"
                  className="h-11"
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-muted-foreground" />
                    Contraseña
                  </Label>
                  <button
                    type="button"
                    onClick={() => { setVista('forgot'); setError(''); setSuccess('') }}
                    className="text-xs text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                <Input
                  id="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="h-11"
                  disabled={loading}
                  autoComplete="current-password"
                  minLength={6}
                />
              </div>
              <Button type="submit" className="w-full h-11 text-base font-semibold" disabled={loading}>
                {loading ? 'Iniciando sesión...' : <><LogIn className="mr-2 h-5 w-5" />Iniciar Sesión</>}
              </Button>
              <div className="text-center text-sm text-muted-foreground">
                <p>¿Tu empresa no está registrada?{' '}
                  <a href="/onboarding" className="text-primary font-semibold hover:underline">Crear cuenta</a>
                </p>
              </div>
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-muted-foreground mb-2 font-semibold">Credenciales de prueba:</p>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <p><strong>Super Admin:</strong> superadmin@sistema.com / superadmin123</p>
                  <p><strong>Admin:</strong> admin@autopartes.com / admin123</p>
                </div>
              </div>
            </form>
          )}

          {/* FORM FORGOT PASSWORD */}
          {vista === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="forgot-email" className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  Correo Electrónico
                </Label>
                <Input
                  id="forgot-email"
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="h-11"
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
              <Button type="submit" className="w-full h-11" disabled={loading}>
                {loading ? 'Enviando...' : 'Enviar instrucciones de recuperación'}
              </Button>
              <button
                type="button"
                onClick={() => { setVista('login'); setError(''); setSuccess('') }}
                className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver al inicio de sesión
              </button>
            </form>
          )}

          {/* FORM RESET PASSWORD */}
          {vista === 'reset' && (
            <form onSubmit={handleReset} className="space-y-5">
              {!tokenParam && (
                <div className="space-y-2">
                  <Label>Token de recuperación</Label>
                  <Input
                    type="text"
                    required
                    value={resetData.token}
                    onChange={(e) => setResetData({ ...resetData, token: e.target.value })}
                    placeholder="Pega el token recibido"
                    className="h-11"
                    disabled={loading}
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="new-password">Nueva Contraseña</Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  value={resetData.nuevaPassword}
                  onChange={(e) => setResetData({ ...resetData, nuevaPassword: e.target.value })}
                  placeholder="Mínimo 6 caracteres"
                  className="h-11"
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar Contraseña</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  value={resetData.confirmar}
                  onChange={(e) => setResetData({ ...resetData, confirmar: e.target.value })}
                  placeholder="Repite la contraseña"
                  className="h-11"
                  disabled={loading}
                />
              </div>
              <Button type="submit" className="w-full h-11" disabled={loading}>
                {loading ? 'Guardando...' : 'Establecer Nueva Contraseña'}
              </Button>
              <button
                type="button"
                onClick={() => { setVista('login'); setError(''); setSuccess('') }}
                className="w-full flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" />
                Volver al inicio de sesión
              </button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
