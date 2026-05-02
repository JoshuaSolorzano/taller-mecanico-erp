'use client'

import { useEffect, useState } from 'react'
import { Building2, ChevronDown } from 'lucide-react'

interface Sucursal {
  id: string
  codigo: string
  nombre: string
  ciudad?: string
  direccion?: string
  esPrincipal: boolean
}

export function BranchSelector() {
  const [sucursales, setSucursales] = useState<Sucursal[]>([])
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null)

  useEffect(() => {
    fetchSucursales()
    // Load selected branch from localStorage
    const saved = localStorage.getItem('selectedBranch')
    if (saved) {
      setSelectedBranch(saved)
    }
  }, [])

  const fetchSucursales = async () => {
    try {
      const res = await fetch('/api/sucursales?todos=true')
      const data = await res.json()
      const lista: Sucursal[] = Array.isArray(data) ? data : (data?.data || [])
      setSucursales(lista)

      // If no branch selected, select the principal one or the first one
      const savedBranch = localStorage.getItem('selectedBranch')
      if (!savedBranch && lista.length > 0) {
        const principal = lista.find((s: Sucursal) => s.esPrincipal)
        const defaultBranch = principal || lista[0]
        setSelectedBranch(defaultBranch.id)
        localStorage.setItem('selectedBranch', defaultBranch.id)
      }
    } catch (error) {
      console.error('Error fetching sucursales:', error)
    }
  }

  const handleSelectBranch = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const branchId = e.target.value
    setSelectedBranch(branchId)
    localStorage.setItem('selectedBranch', branchId)
    // Trigger a custom event to notify other components
    window.dispatchEvent(new CustomEvent('branchChanged', { detail: branchId }))
  }

  if (sucursales.length === 0) {
    return null
  }

  const currentSucursal = sucursales.find(s => s.id === selectedBranch)

  return (
    <div className="space-y-2">
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <Building2 className="h-4 w-4 text-gray-500" />
        </div>
        <select
          value={selectedBranch || ''}
          onChange={handleSelectBranch}
          className="w-full appearance-none pl-10 pr-10 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-gray-900 dark:text-white"
        >
          {sucursales.map((sucursal) => (
            <option key={sucursal.id} value={sucursal.id}>
              {sucursal.nombre} {sucursal.esPrincipal ? '★' : ''}
            </option>
          ))}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <ChevronDown className="h-4 w-4 text-gray-500" />
        </div>
      </div>

      {/* Información de la sucursal seleccionada */}
      {currentSucursal && (currentSucursal.ciudad || currentSucursal.direccion) && (
        <div className="text-xs text-muted-foreground px-2">
          {currentSucursal.ciudad && (
            <div className="flex items-center gap-1">
              <span>📍</span>
              <span className="truncate">{currentSucursal.ciudad}</span>
            </div>
          )}
          {currentSucursal.direccion && (
            <div className="truncate mt-0.5">
              {currentSucursal.direccion.length > 30
                ? currentSucursal.direccion.substring(0, 30) + '...'
                : currentSucursal.direccion}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
