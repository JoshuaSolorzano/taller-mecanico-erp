'use client'

import Link from 'next/link'
import { FileQuestion, Home, ArrowLeft } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        {/* Ícono */}
        <div className="flex justify-center mb-6">
          <div className="h-24 w-24 rounded-full bg-primary/10 dark:bg-primary/20 flex items-center justify-center">
            <FileQuestion className="h-12 w-12 text-primary" />
          </div>
        </div>

        {/* Código 404 */}
        <p className="text-7xl font-black text-gray-200 dark:text-gray-800 leading-none mb-2">404</p>

        {/* Título */}
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Página no encontrada
        </h1>

        {/* Descripción */}
        <p className="text-gray-500 dark:text-gray-400 mb-8">
          La página que buscas no existe o ha sido movida.
          Verifica la URL o regresa al inicio.
        </p>

        {/* Acciones */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            onClick={() => history.back()}
            className={cn(buttonVariants({ variant: 'outline' }))}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver atrás
          </Link>
          <Link href="/" className={cn(buttonVariants({ variant: 'default' }))}>
            <Home className="h-4 w-4 mr-2" />
            Ir al inicio
          </Link>
        </div>

        {/* Links útiles */}
        <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800">
          <p className="text-xs text-gray-400 mb-3">Accesos rápidos</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {[
              { label: 'Dashboard', href: '/' },
              { label: 'Órdenes', href: '/ordenes' },
              { label: 'Clientes', href: '/clientes' },
              { label: 'Vehículos', href: '/vehiculos' },
              { label: 'POS', href: '/pos' },
            ].map(link => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs text-primary hover:underline px-2.5 py-1 rounded-full bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
