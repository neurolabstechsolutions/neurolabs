import { AppState, Factura, FacturaCompra } from '../../types';

export interface FilaExogena1001 {
  concepto: string; // Ej: 5002 Honorarios, 5003 Servicios, 5004 Arrendamientos, 5005 Compras
  tipoDoc: string;
  numeroDoc: string;
  dv: string;
  primerApellido: string;
  segundoApellido: string;
  primerNombre: string;
  otrosNombres: string;
  razonSocial: string;
  direccion: string;
  depto: string;
  municipio: string;
  pagoDeducible: number;
  pagoNoDeducible: number;
  ivaMayorCosto: number;
  reteFuentePracticada: number;
  reteFuenteAsumida: number;
}

export interface FilaExogena1007 {
  concepto: string; // 4001 Ingresos brutos operacionales
  tipoDoc: string;
  numeroDoc: string;
  dv: string;
  razonSocial: string;
  pais: string;
  ingresoBruto: number;
  devoluciones: number;
}

export interface FilaExogena1008 {
  concepto: string; // 1315 Cuentas por cobrar a clientes
  tipoDoc: string;
  numeroDoc: string;
  dv: string;
  razonSocial: string;
  pais: string;
  saldoCuentaPorCobrar: number;
}

export interface FilaExogena1009 {
  concepto: string; // 2201 Cuentas por pagar a proveedores
  tipoDoc: string;
  numeroDoc: string;
  dv: string;
  razonSocial: string;
  pais: string;
  saldoCuentaPorPagar: number;
}

/**
 * Genera el reporte del Formato 1001 a partir de las Compras y Egresos
 */
export function generarDatosFormato1001(state: AppState): FilaExogena1001[] {
  return state.compras.map(compra => {
    const p = compra.proveedor;
    return {
      concepto: compra.cuentaGastoPuc?.startsWith('513530') ? '5002' : '5003',
      tipoDoc: p.tipoDocumento || '31',
      numeroDoc: p.numeroDocumento,
      dv: p.dv || '0',
      primerApellido: p.apellidos?.split(' ')[0] || '',
      segundoApellido: p.apellidos?.split(' ')[1] || '',
      primerNombre: p.nombres?.split(' ')[0] || '',
      otrosNombres: p.nombres?.split(' ').slice(1).join(' ') || '',
      razonSocial: p.razonSocial,
      direccion: p.direccion || 'S/D',
      depto: p.codigoDaneDepartamento || '11',
      municipio: p.codigoDaneMunicipio || '11001',
      pagoDeducible: compra.subtotal,
      pagoNoDeducible: 0,
      ivaMayorCosto: 0,
      reteFuentePracticada: compra.reteFuenteValor || 0,
      reteFuenteAsumida: 0,
    };
  });
}

/**
 * Genera el reporte del Formato 1007 a partir de las Facturas Electrónicas
 */
export function generarDatosFormato1007(state: AppState): FilaExogena1007[] {
  // Agrupar ingresos por cliente
  const mapaClientes: Record<string, { cliente: any; bruto: number; dev: number }> = {};

  state.facturas.forEach(f => {
    const id = f.cliente.numeroDocumento;
    if (!mapaClientes[id]) {
      mapaClientes[id] = { cliente: f.cliente, bruto: 0, dev: 0 };
    }
    mapaClientes[id].bruto += f.subtotal;
  });

  state.notasCredito.forEach(nc => {
    const id = nc.cliente.numeroDocumento;
    if (mapaClientes[id]) {
      mapaClientes[id].dev += nc.subtotal;
    }
  });

  return Object.values(mapaClientes).map(item => ({
    concepto: '4001',
    tipoDoc: item.cliente.tipoDocumento || '31',
    numeroDoc: item.cliente.numeroDocumento,
    dv: item.cliente.dv || '0',
    razonSocial: item.cliente.razonSocial,
    pais: '169',
    ingresoBruto: item.bruto,
    devoluciones: item.dev,
  }));
}

/**
 * Genera el reporte del Formato 1008 (Cuentas por Cobrar)
 */
export function generarDatosFormato1008(state: AppState): FilaExogena1008[] {
  const cartera: Record<string, { cliente: any; saldo: number }> = {};

  state.facturas
    .filter(f => f.saldoPendiente > 0)
    .forEach(f => {
      const id = f.cliente.numeroDocumento;
      if (!cartera[id]) {
        cartera[id] = { cliente: f.cliente, saldo: 0 };
      }
      cartera[id].saldo += f.saldoPendiente;
    });

  return Object.values(cartera).map(c => ({
    concepto: '1315',
    tipoDoc: c.cliente.tipoDocumento || '31',
    numeroDoc: c.cliente.numeroDocumento,
    dv: c.cliente.dv || '0',
    razonSocial: c.cliente.razonSocial,
    pais: '169',
    saldoCuentaPorCobrar: c.saldo,
  }));
}

/**
 * Genera el reporte del Formato 1009 (Cuentas por Pagar)
 */
export function generarDatosFormato1009(state: AppState): FilaExogena1009[] {
  const cxp: Record<string, { proveedor: any; saldo: number }> = {};

  state.compras
    .filter(c => c.saldoPendiente > 0)
    .forEach(c => {
      const id = c.proveedor.numeroDocumento;
      if (!cxp[id]) {
        cxp[id] = { proveedor: c.proveedor, saldo: 0 };
      }
      cxp[id].saldo += c.saldoPendiente;
    });

  return Object.values(cxp).map(c => ({
    concepto: '2201',
    tipoDoc: c.proveedor.tipoDocumento || '31',
    numeroDoc: c.proveedor.numeroDocumento,
    dv: c.proveedor.dv || '0',
    razonSocial: c.proveedor.razonSocial,
    pais: '169',
    saldoCuentaPorPagar: c.saldo,
  }));
}

/**
 * Convierte un arreglo de filas a CSV para descarga en Excel
 */
export function exportarAFormatoCsv(filas: any[], cabeceras: string[]): string {
  if (filas.length === 0) {
    return cabeceras.join(';') + '\n';
  }
  const lineas = [cabeceras.join(';')];
  filas.forEach(f => {
    const valores = Object.values(f).map(val => {
      if (typeof val === 'string') {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    });
    lineas.push(valores.join(';'));
  });
  return lineas.join('\n');
}
