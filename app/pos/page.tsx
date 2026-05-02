'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import {
  ShoppingCart, Search, Trash2, Plus, Minus, CreditCard,
  Banknote, ArrowLeftRight, User, X, CheckCircle, Printer,
  Package, Wrench, ChevronDown, ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AuthGuard } from '@/components/auth/auth-guard'
import { useSession } from '@/contexts/SessionContext'
import { useToast } from '@/components/ui/toast'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Producto {
  id: string
  codigo: string
  nombre: string
  categoria: string
  precioVenta: number
  cantidad: number
  stockMinimo: number
  codigoBarras?: string
}

interface Servicio {
  id: string
  codigo: string
  nombre: string
  categoria: string
  precio: number
}

interface ItemCarrito {
  tipo: 'producto' | 'servicio'
  id: string
  codigo: string
  nombre: string
  precioUnitario: number
  cantidad: number
  descuento: number
  subtotal: number
}

interface Cliente {
  id: string
  nombre: string
  apellido?: string
  telefono?: string
  email?: string
  numeroDocumento?: string
}

type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA'

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmt = (n: number) =>
  n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ─── Component ────────────────────────────────────────────────────────────────

export default function POSPage() {
  const { usuario } = useSession()
  const toast = useToast()

  // Catálogo
  const [productos, setProductos] = useState<Producto[]>([])
  const [servicios, setServicios] = useState<Servicio[]>([])
  const [loadingCatalogo, setLoadingCatalogo] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [categoriaSel, setCategoriaSel] = useState<string>('todos')
  const [tipoVista, setTipoVista] = useState<'productos' | 'servicios'>('productos')

  // Carrito
  const [carrito, setCarrito] = useState<ItemCarrito[]>([])
  const [descuentoGlobal, setDescuentoGlobal] = useState(0)
  const [porcentajeIva, setPorcentajeIva] = useState(21)

  // Cliente
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [busquedaCliente, setBusquedaCliente] = useState('')
  const [clientesSugeridos, setClientesSugeridos] = useState<Cliente[]>([])
  const [showClientePanel, setShowClientePanel] = useState(false)

  // Pago
  const [showPago, setShowPago] = useState(false)
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('EFECTIVO')
  const [efectivoRecibido, setEfectivoRecibido] = useState('')
  const [procesando, setProcesando] = useState(false)
  const [ventaCompletada, setVentaCompletada] = useState<any>(null)

  const searchRef = useRef<HTMLInputElement>(null)
  const busquedaTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ─── Carga inicial ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetchCatalogo()
    fetchConfig()
    searchRef.current?.focus()
  }, [])

  const fetchCatalogo = async () => {
    setLoadingCatalogo(true)
    try {
      const [resP, resS] = await Promise.all([
        fetch('/api/autopartes?todos=true', { credentials: 'include' }),
        fetch('/api/servicios?activo=true', { credentials: 'include' }),
      ])
      if (resP.ok) {
        const data = await resP.json()
        setProductos(Array.isArray(data) ? data : (data?.data || data.autopartes || []))
      }
      if (resS.ok) {
        const data = await resS.json()
        setServicios(Array.isArray(data) ? data : data.servicios || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingCatalogo(false)
    }
  }

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/configuracion', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        if (data.config?.porcentajeIva) setPorcentajeIva(parseFloat(data.config.porcentajeIva))
      }
    } catch (e) {}
  }

  // ─── Búsqueda de clientes ───────────────────────────────────────────────────

  const buscarClientes = useCallback(async (q: string) => {
    if (q.length < 2) { setClientesSugeridos([]); return }
    try {
      const res = await fetch(`/api/clientes?search=${encodeURIComponent(q)}&limit=6`, { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setClientesSugeridos((Array.isArray(data) ? data : (data?.data || data.clientes || [])).slice(0, 6))
      }
    } catch (e) {}
  }, [])

  useEffect(() => {
    if (busquedaTimer.current) clearTimeout(busquedaTimer.current)
    busquedaTimer.current = setTimeout(() => buscarClientes(busquedaCliente), 300)
    return () => { if (busquedaTimer.current) clearTimeout(busquedaTimer.current) }
  }, [busquedaCliente, buscarClientes])

  // ─── Catálogo filtrado ──────────────────────────────────────────────────────

  const productosFiltrados = productos.filter(p => {
    const q = busqueda.toLowerCase()
    const matchQ = !q || p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q) || (p.codigoBarras || '').includes(q)
    const matchCat = categoriaSel === 'todos' || p.categoria === categoriaSel
    return matchQ && matchCat
  })

  const serviciosFiltrados = servicios.filter(s => {
    const q = busqueda.toLowerCase()
    return !q || s.nombre.toLowerCase().includes(q) || s.codigo.toLowerCase().includes(q)
  })

  const categorias = ['todos', ...Array.from(new Set(productos.map(p => p.categoria))).sort()]

  // ─── Carrito ────────────────────────────────────────────────────────────────

  const agregarProducto = (p: Producto) => {
    if (p.cantidad <= 0) return // sin stock
    setCarrito(prev => {
      const idx = prev.findIndex(i => i.tipo === 'producto' && i.id === p.id)
      if (idx >= 0) {
        const items = [...prev]
        const item = { ...items[idx] }
        if (item.cantidad >= p.cantidad) return prev // límite stock
        item.cantidad += 1
        item.subtotal = (item.cantidad * item.precioUnitario) - item.descuento
        items[idx] = item
        return items
      }
      return [...prev, {
        tipo: 'producto', id: p.id, codigo: p.codigo, nombre: p.nombre,
        precioUnitario: p.precioVenta, cantidad: 1, descuento: 0,
        subtotal: p.precioVenta,
      }]
    })
  }

  const agregarServicio = (s: Servicio) => {
    setCarrito(prev => {
      const idx = prev.findIndex(i => i.tipo === 'servicio' && i.id === s.id)
      if (idx >= 0) {
        const items = [...prev]
        const item = { ...items[idx] }
        item.cantidad += 1
        item.subtotal = (item.cantidad * item.precioUnitario) - item.descuento
        items[idx] = item
        return items
      }
      return [...prev, {
        tipo: 'servicio', id: s.id, codigo: s.codigo, nombre: s.nombre,
        precioUnitario: s.precio, cantidad: 1, descuento: 0,
        subtotal: s.precio,
      }]
    })
  }

  const actualizarCantidad = (idx: number, delta: number) => {
    setCarrito(prev => {
      const items = [...prev]
      const item = { ...items[idx] }
      const nueva = item.cantidad + delta
      if (nueva <= 0) {
        items.splice(idx, 1)
        return items
      }
      // Validar stock para productos
      if (item.tipo === 'producto') {
        const prod = productos.find(p => p.id === item.id)
        if (prod && nueva > prod.cantidad) return prev
      }
      item.cantidad = nueva
      item.subtotal = (item.cantidad * item.precioUnitario) - item.descuento
      items[idx] = item
      return items
    })
  }

  const actualizarDescuento = (idx: number, valor: number) => {
    setCarrito(prev => {
      const items = [...prev]
      const item = { ...items[idx] }
      const maxDesc = item.cantidad * item.precioUnitario
      item.descuento = Math.min(Math.max(0, valor), maxDesc)
      item.subtotal = (item.cantidad * item.precioUnitario) - item.descuento
      items[idx] = item
      return items
    })
  }

  const eliminarItem = (idx: number) => {
    setCarrito(prev => prev.filter((_, i) => i !== idx))
  }

  const limpiarCarrito = () => {
    setCarrito([])
    setCliente(null)
    setDescuentoGlobal(0)
    setEfectivoRecibido('')
    setMetodoPago('EFECTIVO')
  }

  // ─── Totales ────────────────────────────────────────────────────────────────

  const subtotalItems = carrito.reduce((s, i) => s + i.subtotal, 0)
  const subtotalConDescGlobal = Math.max(0, subtotalItems - descuentoGlobal)
  const impuesto = subtotalConDescGlobal * (porcentajeIva / 100)
  const total = subtotalConDescGlobal + impuesto
  const vuelto = parseFloat(efectivoRecibido || '0') - total

  // ─── Procesar venta ─────────────────────────────────────────────────────────

  const procesarVenta = async () => {
    if (carrito.length === 0) return

    // Validar stock antes de enviar
    for (const item of carrito) {
      if (item.tipo === 'producto') {
        const prod = productos.find(p => p.id === item.id)
        if (!prod || item.cantidad > prod.cantidad) {
          toast.error(
            'Stock insuficiente',
            `"${item.nombre}" solo tiene ${prod?.cantidad ?? 0} unidades disponibles`
          )
          return
        }
      }
    }

    setProcesando(true)
    try {
      const body = {
        clienteId: cliente?.id || null,
        productos: carrito.filter(i => i.tipo === 'producto').map(i => ({
          productoId: i.id,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          descuento: i.descuento,
        })),
        servicios: carrito.filter(i => i.tipo === 'servicio').map(i => ({
          servicioId: i.id,
          cantidad: i.cantidad,
          precioUnitario: i.precioUnitario,
          descuento: i.descuento,
        })),
        descuento: descuentoGlobal,
        impuesto,
        metodoPago,
        origen: 'POS',
      }

      const res = await fetch('/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      })

      if (res.ok) {
        const venta = await res.json()
        setVentaCompletada(venta)
        setShowPago(false)
        toast.success('Venta completada', `Nº ${venta.numeroVenta}`)
        // Refrescar stock
        fetchCatalogo()
      } else {
        const err = await res.json()
        toast.error('Error al procesar la venta', err.error)
      }
    } catch (e) {
      toast.error('Error de conexión', 'No se pudo contactar el servidor')
    } finally {
      setProcesando(false)
    }
  }

  // ─── Render ─────────────────────────────────────────────────────────────────

  // Pantalla de venta completada
  if (ventaCompletada) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl max-w-md w-full p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="h-9 w-9 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">¡Venta completada!</h2>
              <p className="text-muted-foreground mt-1">{ventaCompletada.numeroVenta}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4 text-left space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>${fmt(ventaCompletada.subtotal)}</span>
              </div>
              {ventaCompletada.descuento > 0 && (
                <div className="flex justify-between text-sm text-emerald-600">
                  <span>Descuento</span>
                  <span>-${fmt(ventaCompletada.descuento)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">IVA ({porcentajeIva}%)</span>
                <span>${fmt(ventaCompletada.impuesto)}</span>
              </div>
              <div className="flex justify-between font-bold text-lg border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                <span>Total</span>
                <span>${fmt(ventaCompletada.total)}</span>
              </div>
              {metodoPago === 'EFECTIVO' && vuelto > 0 && (
                <div className="flex justify-between text-sm font-medium text-blue-600">
                  <span>Vuelto</span>
                  <span>${fmt(vuelto)}</span>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" /> Imprimir
              </Button>
              <Button className="flex-1" onClick={() => { setVentaCompletada(null); limpiarCarrito() }}>
                Nueva venta
              </Button>
            </div>
          </div>
        </div>
      </AuthGuard>
    )
  }

  return (
    <AuthGuard>
      <div className="h-screen flex overflow-hidden bg-gray-100 dark:bg-gray-950">

        {/* ── Panel izquierdo: catálogo ── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

          {/* Header catálogo */}
          <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4 py-3 space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Buscar por nombre, código o código de barras..."
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  className="w-full pl-9 pr-4 h-10 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {busqueda && (
                  <button onClick={() => setBusqueda('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {/* Tipo de vista */}
              <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-sm">
                <button
                  onClick={() => setTipoVista('productos')}
                  className={`flex items-center gap-1.5 px-3 py-2 transition-colors ${tipoVista === 'productos' ? 'bg-primary text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50'}`}
                >
                  <Package className="h-3.5 w-3.5" /> Productos
                </button>
                <button
                  onClick={() => setTipoVista('servicios')}
                  className={`flex items-center gap-1.5 px-3 py-2 transition-colors ${tipoVista === 'servicios' ? 'bg-primary text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:bg-gray-50'}`}
                >
                  <Wrench className="h-3.5 w-3.5" /> Servicios
                </button>
              </div>
            </div>

            {/* Filtro categorías (solo productos) */}
            {tipoVista === 'productos' && (
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {categorias.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setCategoriaSel(cat)}
                    className={`whitespace-nowrap px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      categoriaSel === cat
                        ? 'bg-primary text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {cat === 'todos' ? 'Todos' : cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Grid de productos / servicios */}
          <div className="flex-1 overflow-y-auto p-4">
            {loadingCatalogo ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Cargando catálogo...</p>
              </div>
            ) : tipoVista === 'productos' ? (
              productosFiltrados.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Sin productos
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {productosFiltrados.map(p => (
                    <button
                      key={p.id}
                      onClick={() => agregarProducto(p)}
                      disabled={p.cantidad <= 0}
                      className={`bg-white dark:bg-gray-900 rounded-xl border p-3 text-left transition-all hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-primary ${
                        p.cantidad <= 0
                          ? 'opacity-50 cursor-not-allowed border-gray-200 dark:border-gray-700'
                          : 'border-gray-200 dark:border-gray-700 hover:border-primary/40 cursor-pointer'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-xs text-muted-foreground font-mono">{p.codigo}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                          p.cantidad <= 0 ? 'bg-red-100 text-red-600' :
                          p.cantidad <= p.stockMinimo ? 'bg-yellow-100 text-yellow-700' :
                          'bg-emerald-100 text-emerald-700'
                        }`}>
                          {p.cantidad <= 0 ? 'Sin stock' : `${p.cantidad} u`}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 mb-2">{p.nombre}</p>
                      <p className="text-base font-bold text-primary">${fmt(p.precioVenta)}</p>
                    </button>
                  ))}
                </div>
              )
            ) : (
              serviciosFiltrados.length === 0 ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Sin servicios
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {serviciosFiltrados.map(s => (
                    <button
                      key={s.id}
                      onClick={() => agregarServicio(s)}
                      className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 p-3 text-left transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <span className="text-xs text-muted-foreground font-mono">{s.codigo}</span>
                      <p className="text-sm font-medium text-gray-900 dark:text-white line-clamp-2 my-1">{s.nombre}</p>
                      <p className="text-base font-bold text-secondary">${fmt(s.precio)}</p>
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
        </div>

        {/* ── Panel derecho: carrito ── */}
        <div className="w-96 flex flex-col bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 shadow-xl">

          {/* Encabezado carrito + cliente */}
          <div className="px-4 pt-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                <h2 className="font-bold text-gray-900 dark:text-white">Carrito</h2>
                {carrito.length > 0 && (
                  <span className="bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {carrito.reduce((s, i) => s + i.cantidad, 0)}
                  </span>
                )}
              </div>
              {carrito.length > 0 && (
                <button onClick={limpiarCarrito} className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1">
                  <Trash2 className="h-3 w-3" /> Limpiar
                </button>
              )}
            </div>

            {/* Cliente */}
            <div className="relative">
              {cliente ? (
                <div className="flex items-center gap-2 bg-primary/10 rounded-lg px-3 py-2">
                  <User className="h-4 w-4 text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {cliente.nombre} {cliente.apellido || ''}
                    </p>
                    {cliente.telefono && <p className="text-xs text-muted-foreground">{cliente.telefono}</p>}
                  </div>
                  <button onClick={() => setCliente(null)} className="text-gray-400 hover:text-red-500">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Buscar cliente (opcional)..."
                      value={busquedaCliente}
                      onChange={e => { setBusquedaCliente(e.target.value); setShowClientePanel(true) }}
                      onFocus={() => setShowClientePanel(true)}
                      className="w-full pl-9 pr-4 h-9 rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  {showClientePanel && clientesSugeridos.length > 0 && (
                    <div className="absolute z-20 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl mt-1 w-full max-h-48 overflow-y-auto">
                      {clientesSugeridos.map(c => (
                        <button
                          key={c.id}
                          onClick={() => { setCliente(c); setBusquedaCliente(''); setShowClientePanel(false) }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-700 last:border-0"
                        >
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{c.nombre} {c.apellido || ''}</p>
                          {(c.telefono || c.numeroDocumento) && (
                            <p className="text-xs text-muted-foreground">{c.telefono || c.numeroDocumento}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Items del carrito */}
          <div className="flex-1 overflow-y-auto">
            {carrito.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
                <ShoppingCart className="h-12 w-12 opacity-20" />
                <p className="text-sm">Seleccioná productos del catálogo</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {carrito.map((item, idx) => (
                  <div key={`${item.tipo}-${item.id}-${idx}`} className="px-4 py-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {item.tipo === 'servicio' && (
                            <span className="text-xs bg-secondary/20 text-secondary rounded px-1">Serv.</span>
                          )}
                          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.nombre}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">${fmt(item.precioUnitario)} c/u</p>
                      </div>
                      <button onClick={() => eliminarItem(idx)} className="text-gray-300 hover:text-red-500 transition-colors p-1">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      {/* Cantidad */}
                      <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                        <button onClick={() => actualizarCantidad(idx, -1)} className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-l-lg transition-colors">
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-sm font-semibold w-6 text-center">{item.cantidad}</span>
                        <button onClick={() => actualizarCantidad(idx, 1)} className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-r-lg transition-colors">
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      {/* Descuento item */}
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">Desc $</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.descuento || ''}
                          placeholder="0"
                          onChange={e => actualizarDescuento(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 h-7 text-xs text-right rounded border border-input bg-background px-2 focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>
                      {/* Subtotal */}
                      <p className="text-sm font-bold text-gray-900 dark:text-white">${fmt(item.subtotal)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Totales y pago */}
          {carrito.length > 0 && (
            <div className="border-t border-gray-200 dark:border-gray-800 px-4 pt-3 pb-4 space-y-3">
              {/* Descuento global */}
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground whitespace-nowrap">Desc. global $</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={descuentoGlobal || ''}
                  placeholder="0"
                  onChange={e => setDescuentoGlobal(parseFloat(e.target.value) || 0)}
                  className="flex-1 h-8 text-sm text-right rounded border border-input bg-background px-3 focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              {/* Resumen */}
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3 space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${fmt(subtotalItems)}</span>
                </div>
                {descuentoGlobal > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600">
                    <span>Descuento</span>
                    <span>-${fmt(descuentoGlobal)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">IVA ({porcentajeIva}%)</span>
                  <span>${fmt(impuesto)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t border-gray-200 dark:border-gray-700 pt-2 mt-1">
                  <span>TOTAL</span>
                  <span className="text-primary">${fmt(total)}</span>
                </div>
              </div>

              <Button className="w-full h-12 text-base font-bold" onClick={() => setShowPago(true)}>
                <CreditCard className="h-5 w-5 mr-2" /> Cobrar ${fmt(total)}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ── Modal de pago ── */}
      {showPago && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Procesar pago</h3>
              <button onClick={() => setShowPago(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">
              {/* Total */}
              <div className="text-center">
                <p className="text-muted-foreground text-sm">Total a cobrar</p>
                <p className="text-4xl font-bold text-primary">${fmt(total)}</p>
                {cliente && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Cliente: {cliente.nombre} {cliente.apellido || ''}
                  </p>
                )}
              </div>

              {/* Método de pago */}
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 block">Método de pago</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'EFECTIVO', label: 'Efectivo', Icon: Banknote },
                    { id: 'TARJETA', label: 'Tarjeta', Icon: CreditCard },
                    { id: 'TRANSFERENCIA', label: 'Transferencia', Icon: ArrowLeftRight },
                  ] as const).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      onClick={() => setMetodoPago(id)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                        metodoPago === id
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-xs font-medium">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Efectivo recibido */}
              {metodoPago === 'EFECTIVO' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5 block">
                    Efectivo recibido
                  </label>
                  <Input
                    type="number"
                    min={total}
                    step="0.01"
                    value={efectivoRecibido}
                    onChange={e => setEfectivoRecibido(e.target.value)}
                    placeholder={`Mínimo $${fmt(total)}`}
                    className="text-lg font-bold text-right"
                    autoFocus
                  />
                  {parseFloat(efectivoRecibido || '0') >= total && (
                    <div className="mt-2 flex justify-between items-center bg-emerald-50 dark:bg-emerald-900/20 rounded-lg px-4 py-2.5">
                      <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Vuelto</span>
                      <span className="text-xl font-bold text-emerald-700 dark:text-emerald-400">${fmt(vuelto)}</span>
                    </div>
                  )}
                  {/* Atajos de cantidad */}
                  <div className="grid grid-cols-4 gap-2 mt-3">
                    {[total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000]
                      .filter((v, i, arr) => arr.indexOf(v) === i && v >= total)
                      .slice(0, 4)
                      .map(v => (
                        <button
                          key={v}
                          onClick={() => setEfectivoRecibido(v.toFixed(2))}
                          className={`text-xs py-2 px-1 rounded-lg border transition-colors font-medium ${
                            parseFloat(efectivoRecibido) === v
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 text-gray-600'
                          }`}
                        >
                          ${fmt(v)}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 pb-6 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowPago(false)} disabled={procesando}>
                Cancelar
              </Button>
              <Button
                className="flex-1 h-11 text-base font-bold"
                onClick={procesarVenta}
                disabled={procesando || (metodoPago === 'EFECTIVO' && parseFloat(efectivoRecibido || '0') < total)}
              >
                {procesando ? 'Procesando...' : 'Confirmar pago'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </AuthGuard>
  )
}
