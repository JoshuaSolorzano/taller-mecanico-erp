'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'

export interface UsuarioSesion {
  id: string
  email: string
  nombre: string
  apellido: string
  rol: string
  empresaId: string | null
  sucursalId: string | null
  sucursal?: {
    id: string
    codigo: string
    nombre: string
    ciudad: string
  } | null
}

interface SessionContextType {
  usuario: UsuarioSesion | null
  isLoading: boolean
  refetch: () => void
}

const SessionContext = createContext<SessionContextType>({
  usuario: null,
  isLoading: true,
  refetch: () => {},
})

export function SessionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        const sesion: UsuarioSesion = {
          id: data.id,
          email: data.email,
          nombre: data.nombre,
          apellido: data.apellido,
          rol: data.rol,
          empresaId: data.empresaId,
          sucursalId: data.sucursalId,
          sucursal: data.sucursal,
        }
        setUsuario(sesion)
        // Mantener compatibilidad con localStorage para componentes que aún lo usan
        localStorage.setItem('usuario', JSON.stringify(sesion))
      } else {
        setUsuario(null)
        localStorage.removeItem('usuario')
      }
    } catch {
      // Si falla el fetch de cookie, intentar localStorage como fallback
      const stored = localStorage.getItem('usuario')
      if (stored) {
        try {
          setUsuario(JSON.parse(stored))
        } catch {
          setUsuario(null)
        }
      } else {
        setUsuario(null)
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchSession()
  }, [])

  return (
    <SessionContext.Provider value={{ usuario, isLoading, refetch: fetchSession }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  return useContext(SessionContext)
}
