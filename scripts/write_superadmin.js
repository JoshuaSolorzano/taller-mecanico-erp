const fs = require('fs')
const path = require('path')

const content = `'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Crown, Building2, Users, TrendingUp, Store, Package, DollarSign,
  Ban, CheckCircle, LogIn, AlertTriangle, RefreshCw, Shield,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface Empresa {
  id: string
  nombre: string
  ciudad?: string
  activo: boolean
  estado: 'ACTIVA' | 'SUSPENDIDA' | 'TRIAL'
  plan: 'BASICO' | 'PROFESIONAL' | 'ENTERPRISE'
  motivoSuspension?: string
  _count: { sucursales: number; usuarios: number; clientes: number; ordenes: number; ventas: number }
  createdAt: string
}

const ESTADO_BADGE: Record<string, { label: string; variant: 'success' | 'danger' | 'warning' }> = {
  ACTIVA: { label: 'Activa', variant: 'success' },
  SUSPENDIDA: { label: 'Suspendida', variant: 'danger' },
  TRIAL: { label: 'Trial', variant: 'warning' },
}

const PLAN_LABEL: Record<string, string> = {
  BASICO: 'Básico', PROFESIONAL: 'Profesional', ENTERPRISE: 'Enterprise',
}

export default function SuperAdminDashboard() {
  const router = useRouter()
  const toast = useToast()
  const [empresas, setEmpresas] = useState<Empresa[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => { fetchEmpresas() }, [])

  const fetchEmpresas = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/empresas', { credentials: 'include' })
      const data = await res.json()
      setEmpresas(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar empresas')
    } finally {
      setLoading(false)
    }
  }

  const toggleEstado = async (empresa: Empresa) => {
    const nuevoEstado = empresa.estado === 'SUSPENDIDA' ? 'ACTIVA' : 'SUSPENDIDA'
    let motivo = ''
    if (nuevoEstado === 'SUSPENDIDA') {
      const input = window.prompt('Motivo de suspensión (opcional):')
      if (input === null) return
      motivo = input
    }
    setActionLoading(empresa.id)
    try {
      const res = await fetch(\`/api/empresas/\${empresa.id}\`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estado: nuevoEstado,
          motivoSuspension: nuevoEstado === 'SUSPENDIDA' ? motivo || null : null,
        }),
      })
      if (res.ok) {
        toast.success(nuevoEstado === 'SUSPENDIDA' ? empresa.nombre + ' suspendida' : empresa.nombre + ' activada')
        fetchEmpresas()
      } else {
        const d = await res.json()
        toast.error(d.error || 'Error al actualizar')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setActionLoading(null)
    }
  }

  const impersonar = async (empresaId: string, nombre: string) => {
    if (!window.confirm('Entrar como administrador de ' + nombre + '?\\nSe reemplazará tu sesión actual.')) return
    setActionLoading(empresaId)
    try {
      const res = await fetch('/api/super-admin/impersonar', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empresaId }),
      })
      const data = await res.json()
      if (res.ok) {
        localStorage.setItem('usuario', JSON.stringify(data.usuario))
        toast.success(data.message)
        router.push('/')
        router.refresh()
      } else {
        toast.error(data.error || 'Error al impersonar')
      }
    } catch {
      toast.error('Error de conexión')
    } finally {
      setActionLoading(null)
    }
  }

  const totalEmpresas = empresas.length
  const empresasActivas = empresas.filter(e => e.estado === 'ACTIVA').length
  const empresasSuspendidas = empresas.filter(e => e.estado === 'SUSPENDIDA').length
  const totSucursales = empresas.reduce((s, e) => s + e._count.sucursales, 0)
  const totUsuarios = empresas.reduce((s, e) => s + e._count.usuarios, 0)
  const totClientes = empresas.reduce((s, e) => s + e._count.clientes, 0)
  const totVentas = empresas.reduce((s, e) => s + e._count.ventas, 0)

  if (loading) {
    return (
      <div className="p-8 space-y-4">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="grid sm:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-8 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center">
            <Crown className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Panel Super Administrador</h1>
            <p className="text-sm text-muted-foreground">Gestión centralizada de múltiples empresas</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={fetchEmpresas}>
          <RefreshCw className="h-4 w-4 mr-1" />Actualizar
        </Button>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Building2 className="h-4 w-4" />Total Empresas</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{totalEmpresas}</div><p className="text-xs text-muted-foreground mt-1">{empresasActivas} activas · {empresasSuspendidas} suspendidas</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Store className="h-4 w-4" />Sucursales</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{totSucursales}</div><p className="text-xs text-muted-foreground mt-1">En todas las empresas</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Users className="h-4 w-4" />Usuarios</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{totUsuarios}</div><p className="text-xs text-muted-foreground mt-1">Usuarios registrados</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><Package className="h-4 w-4" />Clientes</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{totClientes}</div><p className="text-xs text-muted-foreground mt-1">Base de clientes global</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><DollarSign className="h-4 w-4" />Ventas</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">{totVentas}</div><p className="text-xs text-muted-foreground mt-1">Ventas registradas</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium flex items-center gap-2"><TrendingUp className="h-4 w-4" />Sistema</CardTitle></CardHeader><CardContent><div className="text-3xl font-bold">100%</div><p className="text-xs text-muted-foreground mt-1">Operativo</p></CardContent></Card>
      </div>

      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Acciones Rápidas</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <Link href="/empresas"><Button className="w-full h-16" variant="outline"><Building2 className="mr-2 h-5 w-5" />Gestionar Empresas</Button></Link>
          <Link href="/usuarios"><Button className="w-full h-16" variant="outline"><Users className="mr-2 h-5 w-5" />Todos los Usuarios</Button></Link>
          <Link href="/onboarding"><Button className="w-full h-16" variant="outline"><Shield className="mr-2 h-5 w-5" />Crear Nueva Empresa</Button></Link>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Empresas ({totalEmpresas})</h2>
          <Link href="/empresas"><Button size="sm">Ver Todas</Button></Link>
        </div>
        {empresas.length === 0 ? (
          <Card><CardContent className="py-12 text-center"><Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground">No hay empresas registradas</p><Link href="/onboarding"><Button className="mt-4">Crear Primera Empresa</Button></Link></CardContent></Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {empresas.map(empresa => {
              const estadoConf = ESTADO_BADGE[empresa.estado] || ESTADO_BADGE.ACTIVA
              const isLoading = actionLoading === empresa.id
              return (
                <Card key={empresa.id} className={cn('transition-all', empresa.estado === 'SUSPENDIDA' && 'border-red-200 dark:border-red-800 opacity-80')}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4 text-primary shrink-0" /><span className="truncate">{empresa.nombre}</span></CardTitle>
                        {empresa.ciudad && <p className="text-xs text-muted-foreground mt-0.5">{empresa.ciudad}</p>}
                      </div>
                      <div className="flex flex-col gap-1 items-end shrink-0">
                        <Badge variant={estadoConf.variant}>{estadoConf.label}</Badge>
                        <Badge variant="outline" className="text-[10px]">{PLAN_LABEL[empresa.plan]}</Badge>
                      </div>
                    </div>
                    {empresa.motivoSuspension && (
                      <div className="flex items-center gap-1 text-xs text-red-600 dark:text-red-400 mt-1">
                        <AlertTriangle className="h-3 w-3 shrink-0" /><span className="truncate">{empresa.motivoSuspension}</span>
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-1 text-xs mb-3">
                      <div className="flex justify-between"><span className="text-muted-foreground">Sucursales</span><span className="font-semibold">{empresa._count.sucursales}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Usuarios</span><span className="font-semibold">{empresa._count.usuarios}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Clientes</span><span className="font-semibold">{empresa._count.clientes}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Ventas</span><span className="font-semibold">{empresa._count.ventas}</span></div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t">
                      <Button size="sm" variant={empresa.estado === 'SUSPENDIDA' ? 'success' : 'danger'} className="flex-1 text-xs" disabled={isLoading} onClick={() => toggleEstado(empresa)}>
                        {empresa.estado === 'SUSPENDIDA' ? <><CheckCircle className="h-3 w-3 mr-1" />Activar</> : <><Ban className="h-3 w-3 mr-1" />Suspender</>}
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1 text-xs" disabled={isLoading || empresa.estado === 'SUSPENDIDA'} onClick={() => impersonar(empresa.id, empresa.nombre)}>
                        <LogIn className="h-3 w-3 mr-1" />Entrar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
`

fs.writeFileSync(
  path.join('c:/Users/Joshuas/Desktop/mecanica/taller_mecanico_publico/app/super-admin/page.tsx'),
  content,
  'utf8'
)
console.log('done')
