import * as XLSX from 'xlsx'

export interface ExcelColumn {
  key: string
  header: string
  width?: number
}

/**
 * Exporta datos a un archivo Excel y lo descarga en el navegador.
 * @param data - Array de objetos con los datos a exportar
 * @param columns - Configuración de columnas (key, header, width opcional)
 * @param fileName - Nombre del archivo sin extensión
 * @param sheetName - Nombre de la hoja (por defecto: "Datos")
 */
export function exportToExcel(
  data: Record<string, any>[],
  columns: ExcelColumn[],
  fileName: string,
  sheetName = 'Datos'
) {
  // Construir filas como arrays usando el orden de columns
  const header = columns.map(c => c.header)
  const rows = data.map(row => columns.map(c => {
    const val = c.key.split('.').reduce((obj, k) => obj?.[k], row as any)
    return val ?? ''
  }))

  const wsData = [header, ...rows]
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Ancho de columnas
  ws['!cols'] = columns.map(c => ({ wch: c.width || 18 }))

  // Estilo cabecera (xlsx básico no tiene estilos, pero al menos fijamos el ancho)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, sheetName)

  const now = new Date()
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  XLSX.writeFile(wb, `${fileName}_${dateStr}.xlsx`)
}

/** Columnas predefinidas para los módulos principales */
export const EXCEL_COLUMNS = {
  clientes: [
    { key: 'nombre', header: 'Nombre', width: 20 },
    { key: 'apellido', header: 'Apellido', width: 20 },
    { key: 'tipoDocumento', header: 'Tipo Doc.', width: 12 },
    { key: 'numeroDocumento', header: 'Nro. Documento', width: 18 },
    { key: 'telefono', header: 'Teléfono', width: 15 },
    { key: 'email', header: 'Email', width: 25 },
    { key: 'ciudad', header: 'Ciudad', width: 15 },
    { key: 'esEmpresa', header: '¿Es Empresa?', width: 14 },
  ] as ExcelColumn[],

  autopartes: [
    { key: 'codigo', header: 'Código', width: 14 },
    { key: 'nombre', header: 'Nombre', width: 25 },
    { key: 'categoria', header: 'Categoría', width: 18 },
    { key: 'marca', header: 'Marca', width: 15 },
    { key: 'cantidad', header: 'Stock', width: 10 },
    { key: 'stockMinimo', header: 'Stock Mín.', width: 12 },
    { key: 'precioCompra', header: 'Precio Compra', width: 15 },
    { key: 'precioVenta', header: 'Precio Venta', width: 15 },
    { key: 'proveedor.nombre', header: 'Proveedor', width: 22 },
    { key: 'sucursal.nombre', header: 'Sucursal', width: 18 },
  ] as ExcelColumn[],

  ventas: [
    { key: 'numeroVenta', header: 'N° Venta', width: 16 },
    { key: 'cliente.nombre', header: 'Cliente', width: 22 },
    { key: 'tipo', header: 'Tipo', width: 12 },
    { key: 'estado', header: 'Estado', width: 12 },
    { key: 'estadoPago', header: 'Estado Pago', width: 14 },
    { key: 'metodoPago', header: 'Método Pago', width: 14 },
    { key: 'subtotal', header: 'Subtotal', width: 14 },
    { key: 'descuento', header: 'Descuento', width: 12 },
    { key: 'impuesto', header: 'Impuesto', width: 12 },
    { key: 'total', header: 'Total', width: 14 },
    { key: 'vendedor', header: 'Vendedor', width: 20 },
    { key: 'sucursal.nombre', header: 'Sucursal', width: 18 },
    { key: 'createdAt', header: 'Fecha', width: 18 },
  ] as ExcelColumn[],

  ordenes: [
    { key: 'numeroOrden', header: 'N° Orden', width: 16 },
    { key: 'cliente.nombre', header: 'Cliente', width: 22 },
    { key: 'vehiculo.placa', header: 'Placa', width: 12 },
    { key: 'vehiculo.marca', header: 'Marca', width: 14 },
    { key: 'motivoIngreso', header: 'Motivo', width: 28 },
    { key: 'estado', header: 'Estado', width: 14 },
    { key: 'prioridad', header: 'Prioridad', width: 12 },
    { key: 'mecanico.nombre', header: 'Mecánico', width: 20 },
    { key: 'subtotalRepuestos', header: 'Repuestos', width: 14 },
    { key: 'subtotalServicios', header: 'Servicios', width: 14 },
    { key: 'total', header: 'Total', width: 14 },
    { key: 'sucursal.nombre', header: 'Sucursal', width: 18 },
    { key: 'createdAt', header: 'Fecha Ingreso', width: 18 },
  ] as ExcelColumn[],
}
