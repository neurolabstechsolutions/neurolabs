import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, Factura, Producto, Tercero } from '../../types';
import {
  EXEC_TABLE_STYLES,
  drawExecutiveFooter,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
} from './pdfExecutiveTheme';

/**
 * Genera el Reporte PDF Ejecutivo del Directorio de Clientes con facturación y cartera.
 */
export async function generarPdfReporteClientes(
  empresa: Empresa,
  terceros: Tercero[],
  facturas: Factura[] = []
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const clientes = terceros.filter((t) => t.esCliente);
  const facturasPorCliente = new Map<
    string,
    { cantidad: number; facturado: number; pendiente: number }
  >();

  for (const f of facturas) {
    const prev = facturasPorCliente.get(f.clienteId) || {
      cantidad: 0,
      facturado: 0,
      pendiente: 0,
    };
    prev.cantidad += 1;
    prev.facturado += Number(f.totalPagar) || 0;
    prev.pendiente += Number(f.saldoPendiente) || 0;
    facturasPorCliente.set(f.clienteId, prev);
  }

  let totalFacturadoClientes = 0;
  let totalCarteraClientes = 0;
  let clientesConFacturas = 0;

  const rows = clientes.map((c, idx) => {
    const resumen = facturasPorCliente.get(c.id) || {
      cantidad: 0,
      facturado: 0,
      pendiente: 0,
    };
    if (resumen.cantidad > 0) clientesConFacturas += 1;
    totalFacturadoClientes += resumen.facturado;
    totalCarteraClientes += resumen.pendiente;

    return [
      `${idx + 1}`,
      `${c.razonSocial}\n${c.tipoPersona === '1' ? 'Persona Jurídica' : 'Persona Natural'}`,
      `${c.numeroDocumento}${c.dv ? `-${c.dv}` : ''}`,
      `${c.ciudad || '-'} / ${c.departamento || '-'}`,
      `${c.emailFacturacion || c.email || '-'}\n${c.telefono || '-'}`,
      `${resumen.cantidad}`,
      `$${resumen.facturado.toLocaleString('es-CO')}`,
      `$${resumen.pendiente.toLocaleString('es-CO')}`,
    ];
  });

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'REPORTE OFICIAL DE CLIENTES Y CARTERA COMERCIAL',
    subtitulo: `Directorio comercial consolidado, facturación electrónica emitida y saldos por cobrar · Corte ${new Date().toLocaleDateString('es-CO')}`,
    codigoDoc: 'COM-CLIENTES',
    dependencia: 'COMERCIAL Y FACTURACIÓN',
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Clientes Registrados',
      value: `${clientes.length}`,
      sublabel: `${clientesConFacturas} con facturación activa`,
      accent: 'navy',
    },
    {
      label: 'Total Facturado (Clientes)',
      value: `$${totalFacturadoClientes.toLocaleString('es-CO')}`,
      sublabel: `${facturas.length} facturas en sistema`,
      accent: 'emerald',
    },
    {
      label: 'Cartera por Cobrar',
      value: `$${totalCarteraClientes.toLocaleString('es-CO')}`,
      sublabel: totalCarteraClientes > 0 ? 'Saldo pendiente de recaudo' : 'Cartera al día',
      accent: totalCarteraClientes > 0 ? 'amber' : 'emerald',
    },
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['#', 'Cliente / Razón Social', 'NIT / C.C.', 'Ciudad', 'Contacto', 'Fac.', 'Facturado', 'Cartera']],
    body:
      rows.length > 0
        ? rows
        : [['-', 'No hay clientes registrados en el catálogo.', '-', '-', '-', '0', '$0', '$0']],
    foot: [
      [
        '',
        'TOTAL CONSOLIDADO CLIENTES',
        `${clientes.length} clientes`,
        '',
        '',
        `${facturas.length}`,
        `$${totalFacturadoClientes.toLocaleString('es-CO')}`,
        `$${totalCarteraClientes.toLocaleString('es-CO')}`,
      ],
    ],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.2, cellPadding: 2.5 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { halign: 'left', cellWidth: 42, fontStyle: 'bold' },
      2: { halign: 'center', cellWidth: 23 },
      3: { halign: 'left', cellWidth: 26 },
      4: { halign: 'left', cellWidth: 38 },
      5: { halign: 'center', cellWidth: 10 },
      6: { halign: 'right', cellWidth: 18, fontStyle: 'bold' },
      7: { halign: 'right', cellWidth: 17, fontStyle: 'bold' },
    },
  });

  drawExecutiveSignatures(doc, (doc as any).lastAutoTable.finalY, [
    { cargo: 'DIRECCIÓN COMERCIAL', nombre: empresa.razonSocial, detalle: 'Gestión de clientes y cartera' },
    { cargo: 'REPRESENTACIÓN LEGAL', nombre: `NIT ${empresa.nit}-${empresa.dv}`, detalle: 'Visto bueno gerencial' },
  ]);

  drawExecutiveFooter(doc, empresa, 'Reporte Oficial de Clientes y Cartera');
  return doc;
}

/**
 * Genera el Reporte PDF Ejecutivo del Catálogo de Productos, Servicios e Inventario.
 */
export async function generarPdfReporteProductos(
  empresa: Empresa,
  productos: Producto[]
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const servicios = productos.filter((p) => p.esServicio);
  const fisicos = productos.filter((p) => !p.esServicio);
  const valorInventarioCosto = fisicos.reduce(
    (acc, p) => acc + (Number(p.precioCosto) || 0) * (Number(p.stockActual) || 0),
    0
  );
  const valorInventarioVenta = fisicos.reduce(
    (acc, p) => acc + (Number(p.precioVenta) || 0) * (Number(p.stockActual) || 0),
    0
  );

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'REPORTE DE CATÁLOGO DE PRODUCTOS, SERVICIOS E INVENTARIO',
    subtitulo: `Portafolio comercial, precios de venta, costos, IVA y existencias vigentes · Corte ${new Date().toLocaleDateString('es-CO')}`,
    codigoDoc: 'INV-PRODUCTOS',
    dependencia: 'PORTAFOLIO E INVENTARIOS',
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Ítems en Portafolio',
      value: `${productos.length}`,
      sublabel: `${servicios.length} servicios · ${fisicos.length} físicos`,
      accent: 'navy',
    },
    {
      label: 'Valor Inv. al Costo',
      value: `$${valorInventarioCosto.toLocaleString('es-CO')}`,
      sublabel: 'Existencias físicas valoradas',
      accent: 'amber',
    },
    {
      label: 'Valor Inv. a Precio Venta',
      value: `$${valorInventarioVenta.toLocaleString('es-CO')}`,
      sublabel: 'Potencial comercial de stock',
      accent: 'emerald',
    },
  ]);

  const rows = productos.map((p) => {
    const margenPct =
      p.precioVenta > 0 && p.precioCosto > 0
        ? `${(((p.precioVenta - p.precioCosto) / p.precioVenta) * 100).toFixed(1)}%`
        : p.esServicio
          ? '100%'
          : '-';
    return [
      p.codigo,
      `${p.nombre}\n${p.descripcion || ''}`,
      p.esServicio ? 'Servicio' : 'Físico',
      `$${p.precioVenta.toLocaleString('es-CO')}`,
      `$${p.precioCosto.toLocaleString('es-CO')}`,
      margenPct,
      `${p.tarifaIva}%`,
      p.esServicio ? 'Ilimitado' : `${p.stockActual}`,
      p.cuentaContableIngreso || '417505',
    ];
  });

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['Código', 'Producto / Servicio', 'Tipo', 'Vr. Venta', 'Costo', 'Margen', 'IVA', 'Stock', 'PUC']],
    body:
      rows.length > 0
        ? rows
        : [['-', 'No hay productos o servicios registrados.', '-', '$0', '$0', '-', '0%', '-', '-']],
    foot: [
      [
        '',
        'RESUMEN PORTAFOLIO',
        `${productos.length} ítems`,
        '',
        `$${valorInventarioCosto.toLocaleString('es-CO')}`,
        '',
        '',
        `${fisicos.reduce((s, p) => s + (Number(p.stockActual) || 0), 0)} uds.`,
        '',
      ],
    ],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.2, cellPadding: 2.5 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      1: { halign: 'left', cellWidth: 52 },
      2: { halign: 'center', cellWidth: 16 },
      3: { halign: 'right', cellWidth: 21, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 20 },
      5: { halign: 'center', cellWidth: 14 },
      6: { halign: 'center', cellWidth: 11 },
      7: { halign: 'center', cellWidth: 15 },
      8: { halign: 'center', cellWidth: 15 },
    },
  });

  drawExecutiveSignatures(doc, (doc as any).lastAutoTable.finalY, [
    { cargo: 'GESTIÓN DE INVENTARIOS Y SERVICIOS', nombre: empresa.razonSocial, detalle: 'Control de catálogo y precios' },
    { cargo: 'REPRESENTACIÓN LEGAL', nombre: `NIT ${empresa.nit}-${empresa.dv}`, detalle: 'Aprobación ejecutiva' },
  ]);

  drawExecutiveFooter(doc, empresa, 'Reporte Oficial de Productos y Servicios');
  return doc;
}
