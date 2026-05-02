'use client'

import { createContext, useContext, useState, useCallback, useEffect, useRef, ReactNode } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

type ToastType = 'success' | 'error' | 'warning' | 'info'

interface Toast {
  id: string
  type: ToastType
  title: string
  description?: string
  duration?: number
}

interface ToastContextType {
  toast: (opts: Omit<Toast, 'id'>) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  warning: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

// ─── Context ──────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextType>({
  toast: () => {},
  success: () => {},
  error: () => {},
  warning: () => {},
  info: () => {},
})

export function useToast() {
  return useContext(ToastContext)
}

// ─── Individual Toast ─────────────────────────────────────────────────────────

function ToastItem({ toast: t, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // Entrada suave
    requestAnimationFrame(() => setVisible(true))

    const duration = t.duration ?? 4000
    if (duration > 0) {
      timerRef.current = setTimeout(() => dismiss(), duration)
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [])

  const dismiss = () => {
    setVisible(false)
    setTimeout(() => onDismiss(t.id), 300)
  }

  const icons: Record<ToastType, ReactNode> = {
    success: <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0" />,
    error:   <XCircle className="h-5 w-5 text-red-500 shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 text-yellow-500 shrink-0" />,
    info:    <Info className="h-5 w-5 text-blue-500 shrink-0" />,
  }

  const borders: Record<ToastType, string> = {
    success: 'border-l-4 border-l-emerald-500',
    error:   'border-l-4 border-l-red-500',
    warning: 'border-l-4 border-l-yellow-500',
    info:    'border-l-4 border-l-blue-500',
  }

  return (
    <div
      className={cn(
        'flex items-start gap-3 w-80 max-w-sm bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 px-4 py-3 transition-all duration-300',
        borders[t.type],
        visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
      )}
    >
      {icons[t.type]}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white leading-tight">{t.title}</p>
        {t.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">{t.description}</p>
        )}
      </div>
      <button
        onClick={dismiss}
        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-0.5"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

// ─── Provider + Container ─────────────────────────────────────────────────────

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const addToast = useCallback((opts: Omit<Toast, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`
    setToasts(prev => [...prev.slice(-4), { ...opts, id }]) // máximo 5 toasts
  }, [])

  const ctx: ToastContextType = {
    toast: addToast,
    success: (title, description) => addToast({ type: 'success', title, description }),
    error:   (title, description) => addToast({ type: 'error', title, description }),
    warning: (title, description) => addToast({ type: 'warning', title, description }),
    info:    (title, description) => addToast({ type: 'info', title, description }),
  }

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      {/* Container: bottom-right */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
