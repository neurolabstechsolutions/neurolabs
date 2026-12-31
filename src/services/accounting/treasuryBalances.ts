import {
  AsientoContable,
  FacturaCompra,
  FondoCajaMenor,
  GastoCajaMenor,
  MovimientoTesoreria,
  VentaRapida,
} from '../../types';
import { ItemGastoAdministrativo } from '../pdf/adminExpensesReportPdf';

export interface ItemMovimientoCajaMenor {
  id: string;
  asientoId: string;
  movimientoId?: string;
  fecha: string;
  comprobante: string;
  tipo: 'ENTRADA' | 'GASTO' | 'DEVOLUCION';
  tercero: string;
  concepto: string;
  cuentaContrapartida: string;
  valor: number;
  esApertura: boolean;
}

export interface ResumenCajaMenor {
  fondoConfigurado: boolean;
  valesPendientes: GastoCajaMenor[];
  totalValesPendientes: number;
  saldoContable110510: number;
  saldoDisponibleCajaMenor: number;
  tieneMovimientosContables110510: boolean;
  fondoSinFondeoContable: boolean;
  totalFondeado110510: number;
  totalDevoluciones110510: number;
  fondeoNeto110510: number;
  totalEgresosDirectos110510: number;
  totalGastadoRealCajaMenor: number;
  baseEfectivaCajaMenor: number;
  diferenciaFondeoVsAsignado: number;
  porcentajeConsumo: number;
}

/**
 * Calcula el saldo real en libros (Débito - Crédito) de una cuenta o prefijo PUC
 * exclusivamente a partir de los asientos contables (regla de partida doble).
 */
export function calcularSaldoCuentaAsientos(
  asientos: AsientoContable[] = [],
  codigoPrefix: string
): number {
  let saldo = 0;
  for (const asiento of asientos) {
    for (const linea of asiento.lineas || []) {
      if (linea.cuentaCodigo && linea.cuentaCodigo.startsWith(codigoPrefix)) {
        saldo += (Number(linea.debito) || 0) - (Number(linea.credito) || 0);
      }
    }
  }
  return saldo;
}

function esContrapartidaInternaCajaBanco(asiento: AsientoContable): boolean {
  return (asiento.lineas || []).some(
    (l) =>
      l.cuentaCodigo &&
      !l.cuentaCodigo.startsWith('110510') &&
      (l.cuentaCodigo.startsWith('110505') || l.cuentaCodigo.startsWith('1110'))
  );
}

/**
 * Construye la trazabilidad contable completa de todos los asientos que tocaron 110510
 * (aperturas, traslados, ingresos rápidos a 110510, egresos/compras directos y devoluciones).
 */
export function construirTrazabilidadCajaMenor(params: {
  asientos?: AsientoContable[];
  movimientosTesoreria?: MovimientoTesoreria[];
  ventasRapidas?: VentaRapida[];
}): ItemMovimientoCajaMenor[] {
  const asientos = params.asientos || [];
  const movimientos = params.movimientosTesoreria || [];
  const ventasRapidas = params.ventasRapidas || [];

  const movPorAsiento = new Map<string, MovimientoTesoreria>();
  const movPorId = new Map<string, MovimientoTesoreria>();
  for (const m of movimientos) {
    if (m.asientoId) movPorAsiento.set(m.asientoId, m);
    movPorId.set(m.id, m);
  }

  const vrPorAsiento = new Map<string, VentaRapida>();
  const vrPorId = new Map<string, VentaRapida>();
  for (const v of ventasRapidas) {
    if (v.asientoId) vrPorAsiento.set(v.asientoId, v);
    vrPorId.set(v.id, v);
  }

  const items: ItemMovimientoCajaMenor[] = [];
  for (const a of asientos) {
    let net110510 = 0;
    const contrapartidas = new Set<string>();
    for (const l of a.lineas || []) {
      if (l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) {
        net110510 += (Number(l.debito) || 0) - (Number(l.credito) || 0);
      } else if (l.cuentaCodigo) {
        contrapartidas.add(l.cuentaCodigo);
      }
    }
    if (Math.abs(net110510) < 0.01) continue;

    const mov =
      movPorAsiento.get(a.id) ||
      (a.origenId ? movPorId.get(a.origenId) : undefined) ||
      movimientos.find(
        (m) =>
          m.fecha === a.fecha &&
          Math.abs(Number(m.valor) - Math.abs(net110510)) < 1 &&
          Boolean(m.terceroNombre) &&
          a.concepto.includes(m.terceroNombre)
      );
    const vr =
      vrPorAsiento.get(a.id) ||
      (a.origenId ? vrPorId.get(a.origenId) : undefined);

    const esDevolucion = net110510 < 0 && esContrapartidaInternaCajaBanco(a);
    const tipo: ItemMovimientoCajaMenor['tipo'] =
      net110510 > 0 ? 'ENTRADA' : esDevolucion ? 'DEVOLUCION' : 'GASTO';

    const comprobante = mov
      ? mov.consecutivoTipo || `${mov.tipo === 'RECIBO_CAJA' ? 'RC' : 'CE'}-${mov.numero}`
      : vr
        ? `IR-${vr.numeroTicket}`
        : `AS-${a.numero}`;

    const tercero = mov?.terceroNombre
      || (vr ? 'Ingreso Rápido / Participación' : undefined)
      || (a.lineas || []).find((l) => l.terceroNombre)?.terceroNombre
      || 'Movimiento Interno';

    items.push({
      id: mov?.id || vr?.id || a.id,
      asientoId: a.id,
      movimientoId: mov?.id,
      fecha: mov?.fecha || vr?.fecha || a.fecha,
      comprobante,
      tipo,
      tercero,
      concepto: mov?.concepto || vr?.concepto || a.concepto,
      cuentaContrapartida: Array.from(contrapartidas).join(', ') || '—',
      valor: Math.abs(net110510),
      esApertura: Boolean(mov?.id.startsWith('mov-egr-apert-') || a.id.startsWith('asiento-cajamenor-apert-')),
    });
  }

  return items.sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/**
 * Calcula el disponible real de Caja Menor (110510) sin contadores paralelos ni doble conteo:
 * deriva siempre de los asientos en 110510 menos vales en estado PENDIENTE_REEMBOLSO,
 * consolidando además gastos directos pagados desde 110510 (CE y Compras).
 */
export function calcularResumenCajaMenor(params: {
  asientos?: AsientoContable[];
  gastosCajaMenor?: GastoCajaMenor[];
  fondoCajaMenor?: FondoCajaMenor;
}): ResumenCajaMenor {
  const asientos = params.asientos || [];
  const gastosCajaMenor = params.gastosCajaMenor || [];
  const fondo = params.fondoCajaMenor;

  const fondoConfigurado = Boolean(fondo && fondo.montoFijo > 0 && fondo.responsableNombre);
  const valesPendientes = gastosCajaMenor.filter((g) => g.estado === 'PENDIENTE_REEMBOLSO');
  const totalValesPendientes = valesPendientes.reduce((acc, g) => acc + (Number(g.valor) || 0), 0);

  let saldoContable110510 = 0;
  let totalFondeado110510 = 0;
  let totalDevoluciones110510 = 0;
  let totalEgresosDirectos110510 = 0;
  let tieneMovimientosContables110510 = false;

  for (const a of asientos) {
    let netAsiento = 0;
    for (const l of a.lineas || []) {
      if (l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) {
        const d = Number(l.debito) || 0;
        const c = Number(l.credito) || 0;
        if (d !== 0 || c !== 0) tieneMovimientosContables110510 = true;
        netAsiento += d - c;
      }
    }
    saldoContable110510 += netAsiento;
    if (netAsiento > 0) {
      totalFondeado110510 += netAsiento;
    } else if (netAsiento < 0) {
      if (esContrapartidaInternaCajaBanco(a)) {
        totalDevoluciones110510 += Math.abs(netAsiento);
      } else {
        totalEgresosDirectos110510 += Math.abs(netAsiento);
      }
    }
  }

  const fondeoNeto110510 = Math.max(0, totalFondeado110510 - totalDevoluciones110510);
  const totalGastadoRealCajaMenor = totalValesPendientes + totalEgresosDirectos110510;
  const saldoDisponibleCajaMenor = Math.max(0, saldoContable110510 - totalValesPendientes);
  const fondoSinFondeoContable =
    fondoConfigurado && !tieneMovimientosContables110510 && saldoContable110510 <= 0;

  const montoAutorizado = fondoConfigurado ? Number(fondo!.montoFijo || 0) : 0;
  const baseEfectivaCajaMenor = Math.max(montoAutorizado, fondeoNeto110510, saldoContable110510);
  const diferenciaFondeoVsAsignado = fondeoNeto110510 - montoAutorizado;
  const porcentajeConsumo =
    baseEfectivaCajaMenor > 0
      ? Math.min(100, (totalGastadoRealCajaMenor / baseEfectivaCajaMenor) * 100)
      : 0;

  return {
    fondoConfigurado,
    valesPendientes,
    totalValesPendientes,
    saldoContable110510,
    saldoDisponibleCajaMenor,
    tieneMovimientosContables110510,
    fondoSinFondeoContable,
    totalFondeado110510,
    totalDevoluciones110510,
    fondeoNeto110510,
    totalEgresosDirectos110510,
    totalGastadoRealCajaMenor,
    baseEfectivaCajaMenor,
    diferenciaFondeoVsAsignado,
    porcentajeConsumo,
  };
}

function getLabelCuentaOrigen(codigo?: string): string {
  if (codigo === '110505') return 'Caja General (110505)';
  if (codigo === '110510') return 'Caja Menor (110510)';
  if (codigo?.startsWith('1110')) return `Bancos (${codigo})`;
  return codigo || 'Caja General (110505)';
}

/**
 * Consolida todos los gastos administrativos (51xx/52xx), costos pagados (61xx),
 * pagos de facturas de compra desde Tesorería y vales de Caja Menor.
 */
export function consolidarGastosYComprasPagadas(params: {
  movimientosTesoreria?: MovimientoTesoreria[];
  gastosCajaMenor?: GastoCajaMenor[];
  compras?: FacturaCompra[];
}): ItemGastoAdministrativo[] {
  const movimientosTesoreria = params.movimientosTesoreria || [];
  const gastosCajaMenor = params.gastosCajaMenor || [];
  const comprasMap = new Map((params.compras || []).map((c) => [c.id, c]));

  const gastosAdminMovs: ItemGastoAdministrativo[] = [];
  for (const m of movimientosTesoreria) {
    if (m.tipo !== 'COMPROBANTE_EGRESO') continue;

    const compraVinculada = m.compraAfectadaId ? comprasMap.get(m.compraAfectadaId) : undefined;
    const cuentaPuc = m.cuentaContrapartida?.startsWith('51') ||
      m.cuentaContrapartida?.startsWith('52') ||
      m.cuentaContrapartida?.startsWith('61')
      ? m.cuentaContrapartida
      : compraVinculada?.cuentaGastoPuc;

    if (
      !cuentaPuc ||
      (!cuentaPuc.startsWith('51') && !cuentaPuc.startsWith('52') && !cuentaPuc.startsWith('61'))
    ) {
      continue;
    }

    const origenCuenta = m.cuentaBancariaOCaja || '110505';
    gastosAdminMovs.push({
      comprobante: m.consecutivoTipo || `CE-${m.numero}`,
      fecha: m.fecha,
      origenCuenta,
      origenLabel: getLabelCuentaOrigen(origenCuenta),
      cuentaPuc,
      beneficiario: m.terceroNombre,
      tarjetaProfesional: m.tarjetaProfesional,
      concepto: compraVinculada
        ? `${compraVinculada.concepto} (Pago Fac. #${compraVinculada.numeroFacturaProveedor})`
        : m.concepto,
      valor: Number(m.valor) || 0,
      valorRetefuente: m.valorRetefuente,
    });
  }

  const gastosAdminCajaMenor: ItemGastoAdministrativo[] = gastosCajaMenor
    .filter(
      (g) =>
        g.cuentaGastoPuc?.startsWith('51') ||
        g.cuentaGastoPuc?.startsWith('52') ||
        g.cuentaGastoPuc?.startsWith('61')
    )
    .map((g) => ({
      comprobante: `VCM-${g.numeroVale}`,
      fecha: g.fecha,
      origenCuenta: '110510',
      origenLabel: 'Caja Menor (110510)',
      cuentaPuc: g.cuentaGastoPuc || '519530',
      beneficiario: g.proveedor,
      tarjetaProfesional: g.tarjetaProfesional,
      concepto: g.concepto,
      valor: Number(g.valor) || 0,
    }));

  return [...gastosAdminMovs, ...gastosAdminCajaMenor].sort((a, b) =>
    (b.fecha || '').localeCompare(a.fecha || '')
  );
}

export interface ItemFlujoEfectivoReal {
  id: string;
  asientoId: string;
  movimientoId?: string;
  ventaRapidaId?: string;
  gastoCajaMenorId?: string;
  fecha: string;
  comprobante: string;
  categoria:
    | 'ENTRADA_REAL'
    | 'TRASLADO_BANCO_CAJA'
    | 'TRASLADO_ENTRE_CAJAS'
    | 'GASTO_DIRECTO'
    | 'VALE_CAJA_MENOR';
  tercero: string;
  concepto: string;
  cuentaEfectivo: '110505' | '110510' | '110505 ↔ 110510';
  cuentaContrapartida: string;
  /** Signo respecto al efectivo total (110505 + 110510): >0 entra efectivo, <0 sale efectivo, 0 solo mueve entre cajas */
  impactoEfectivoTotal: number;
  /** Valor absoluto de la operación */
  valor: number;
  detalleTraslado?: string;
}

export interface ResumenEfectivoReal {
  saldoCajaGeneral110505: number;
  saldoCajaMenorLibros110510: number;
  saldoContableTotal1105: number;
  totalValesPendientes: number;
  efectivoRealDisponibleHoy: number;
  totalEntradasRealesExternas: number;
  totalNetoTrasladosBanco: number;
  totalTrasladosEntreCajas: number;
  totalGastosDirectosEfectivo: number;
  totalGastosEfectivoConsolidado: number;
  entradasReales: ItemFlujoEfectivoReal[];
  trasladosBancoCaja: ItemFlujoEfectivoReal[];
  trasladosEntreCajas: ItemFlujoEfectivoReal[];
  gastosEfectivo: ItemFlujoEfectivoReal[];
  hayDesbalanceCajas: boolean;
  motivoDesbalance: string;
}

/**
 * Consolida el Efectivo Real de la empresa (110505 Caja General + 110510 Caja Menor)
 * separando estrictamente dinero REAL que entró de traslados internos entre cajas (TR-*),
 * para evitar que traspasos repetidos hagan creer que existe más dinero del real.
 */
export function construirResumenEfectivoReal(params: {
  asientos?: AsientoContable[];
  movimientosTesoreria?: MovimientoTesoreria[];
  ventasRapidas?: VentaRapida[];
  gastosCajaMenor?: GastoCajaMenor[];
}): ResumenEfectivoReal {
  const asientos = params.asientos || [];
  const movimientos = params.movimientosTesoreria || [];
  const ventasRapidas = params.ventasRapidas || [];
  const gastosCajaMenor = params.gastosCajaMenor || [];

  const movPorAsiento = new Map<string, MovimientoTesoreria>();
  const movPorId = new Map<string, MovimientoTesoreria>();
  for (const m of movimientos) {
    if (m.asientoId) movPorAsiento.set(m.asientoId, m);
    movPorId.set(m.id, m);
  }

  const vrPorAsiento = new Map<string, VentaRapida>();
  const vrPorId = new Map<string, VentaRapida>();
  for (const v of ventasRapidas) {
    if (v.asientoId) vrPorAsiento.set(v.asientoId, v);
    vrPorId.set(v.id, v);
  }

  let saldoCajaGeneral110505 = 0;
  let saldoCajaMenorLibros110510 = 0;
  let totalEntradasRealesExternas = 0;
  let totalNetoTrasladosBanco = 0;
  let totalTrasladosEntreCajas = 0;
  let totalGastosDirectosEfectivo = 0;

  const entradasReales: ItemFlujoEfectivoReal[] = [];
  const trasladosBancoCaja: ItemFlujoEfectivoReal[] = [];
  const trasladosEntreCajas: ItemFlujoEfectivoReal[] = [];
  const gastosEfectivo: ItemFlujoEfectivoReal[] = [];

  for (const a of asientos) {
    let net110505 = 0;
    let net110510 = 0;
    let net1110 = 0;
    const contrapartidas = new Set<string>();

    for (const l of a.lineas || []) {
      const cod = l.cuentaCodigo || '';
      const delta = (Number(l.debito) || 0) - (Number(l.credito) || 0);
      if (cod.startsWith('110505')) {
        net110505 += delta;
      } else if (cod.startsWith('110510')) {
        net110510 += delta;
      } else if (cod.startsWith('1110')) {
        net1110 += delta;
        contrapartidas.add(cod);
      } else if (cod) {
        contrapartidas.add(cod);
      }
    }

    saldoCajaGeneral110505 += net110505;
    saldoCajaMenorLibros110510 += net110510;

    if (Math.abs(net110505) < 0.01 && Math.abs(net110510) < 0.01) continue;

    const net1105 = net110505 + net110510;
    const valorMov1105 = Math.abs(net1105) > 0.01 ? Math.abs(net1105) : Math.max(Math.abs(net110505), Math.abs(net110510));
    const mov =
      movPorAsiento.get(a.id) ||
      (a.origenId ? movPorId.get(a.origenId) : undefined) ||
      movimientos.find(
        (m) =>
          m.fecha === a.fecha &&
          Math.abs(Number(m.valor) - valorMov1105) < 1 &&
          Boolean(m.terceroNombre) &&
          a.concepto.includes(m.terceroNombre)
      );
    const vr =
      vrPorAsiento.get(a.id) ||
      (a.origenId ? vrPorId.get(a.origenId) : undefined);

    const comprobante = mov
      ? mov.consecutivoTipo || `${mov.tipo === 'RECIBO_CAJA' ? 'RC' : 'CE'}-${mov.numero}`
      : vr
        ? `IR-${vr.numeroTicket}`
        : `AS-${a.numero}`;
    const fecha = mov?.fecha || vr?.fecha || a.fecha;
    const tercero =
      mov?.terceroNombre ||
      (vr ? 'Ingreso Rápido / Participación' : undefined) ||
      (a.lineas || []).find((l) => l.terceroNombre)?.terceroNombre ||
      'Movimiento Contable';
    const concepto = mov?.concepto || vr?.concepto || a.concepto;
    const cuentaEfectivo: ItemFlujoEfectivoReal['cuentaEfectivo'] =
      Math.abs(net110505) > 0.01 && Math.abs(net110510) > 0.01
        ? '110505 ↔ 110510'
        : Math.abs(net110510) > 0.01
          ? '110510'
          : '110505';

    // 1. Movimiento exclusivamente entre Caja General (110505) y Caja Menor (110510): impacto neto = 0
    if (Math.abs(net1105) < 0.01 && (Math.abs(net110505) > 0.01 || Math.abs(net110510) > 0.01)) {
      const montoMovido = Math.abs(net110510) || Math.abs(net110505);
      totalTrasladosEntreCajas += montoMovido;
      trasladosEntreCajas.push({
        id: mov?.id || a.id,
        asientoId: a.id,
        movimientoId: mov?.id,
        fecha,
        comprobante,
        categoria: 'TRASLADO_ENTRE_CAJAS',
        tercero,
        concepto,
        cuentaEfectivo: '110505 ↔ 110510',
        cuentaContrapartida: net110510 > 0 ? '110505 → 110510' : '110510 → 110505',
        impactoEfectivoTotal: 0,
        valor: montoMovido,
        detalleTraslado:
          net110510 > 0
            ? 'Salió de Caja General (110505) hacia Caja Menor (110510)'
            : 'Regresó de Caja Menor (110510) hacia Caja General (110505)',
      });
      continue;
    }

    // 2. Movimiento entre Bancos (1110xx) y Efectivo (1105xx) sin otra contrapartida externa
    const esSoloBancoYCaja =
      Math.abs(net1110 + net1105) < 0.05 && Math.abs(net1110) > 0.01;
    if (esSoloBancoYCaja) {
      totalNetoTrasladosBanco += net1105;
      trasladosBancoCaja.push({
        id: mov?.id || a.id,
        asientoId: a.id,
        movimientoId: mov?.id,
        fecha,
        comprobante,
        categoria: 'TRASLADO_BANCO_CAJA',
        tercero,
        concepto,
        cuentaEfectivo,
        cuentaContrapartida: Array.from(contrapartidas).join(', ') || '111005',
        impactoEfectivoTotal: net1105,
        valor: Math.abs(net1105),
        detalleTraslado:
          net1105 > 0
            ? 'Retiro / fondeo desde Bancos hacia Efectivo'
            : 'Consignación desde Efectivo hacia Bancos',
      });
      continue;
    }

    // 3. Entrada REAL de efectivo desde socios, clientes o ingresos rápidos
    if (net1105 > 0) {
      totalEntradasRealesExternas += net1105;
      entradasReales.push({
        id: mov?.id || vr?.id || a.id,
        asientoId: a.id,
        movimientoId: mov?.id,
        ventaRapidaId: vr?.id,
        fecha,
        comprobante,
        categoria: 'ENTRADA_REAL',
        tercero,
        concepto,
        cuentaEfectivo,
        cuentaContrapartida: Array.from(contrapartidas).join(', ') || '—',
        impactoEfectivoTotal: net1105,
        valor: net1105,
      });
    } else if (net1105 < 0) {
      // 4. Gasto, compra o salida directa pagada en efectivo
      const montoGasto = Math.abs(net1105);
      totalGastosDirectosEfectivo += montoGasto;
      gastosEfectivo.push({
        id: mov?.id || a.id,
        asientoId: a.id,
        movimientoId: mov?.id,
        fecha,
        comprobante,
        categoria: 'GASTO_DIRECTO',
        tercero,
        concepto,
        cuentaEfectivo,
        cuentaContrapartida: Array.from(contrapartidas).join(', ') || '—',
        impactoEfectivoTotal: net1105,
        valor: montoGasto,
      });
    }
  }

  // Incluir vales pendientes de Caja Menor como gasto que reduce el efectivo físico disponible hoy
  const valesPendientes = gastosCajaMenor.filter((g) => g.estado === 'PENDIENTE_REEMBOLSO');
  let totalValesPendientes = 0;
  for (const g of valesPendientes) {
    const val = Number(g.valor) || 0;
    totalValesPendientes += val;
    gastosEfectivo.push({
      id: g.id,
      asientoId: '',
      gastoCajaMenorId: g.id,
      fecha: g.fecha,
      comprobante: `VCM-${g.numeroVale}`,
      categoria: 'VALE_CAJA_MENOR',
      tercero: g.proveedor,
      concepto: g.concepto,
      cuentaEfectivo: '110510',
      cuentaContrapartida: g.cuentaGastoPuc || '519530',
      impactoEfectivoTotal: -val,
      valor: val,
    });
  }

  const saldoContableTotal1105 = saldoCajaGeneral110505 + saldoCajaMenorLibros110510;
  const totalGastosEfectivoConsolidado = totalGastosDirectosEfectivo + totalValesPendientes;
  const efectivoRealDisponibleHoy = saldoContableTotal1105 - totalValesPendientes;

  const sortDesc = (a: ItemFlujoEfectivoReal, b: ItemFlujoEfectivoReal) =>
    (b.fecha || '').localeCompare(a.fecha || '');
  entradasReales.sort(sortDesc);
  trasladosBancoCaja.sort(sortDesc);
  trasladosEntreCajas.sort(sortDesc);
  gastosEfectivo.sort(sortDesc);

  let hayDesbalanceCajas = false;
  let motivoDesbalance = '';
  if (saldoCajaGeneral110505 < -0.01 && saldoCajaMenorLibros110510 > 0) {
    hayDesbalanceCajas = true;
    motivoDesbalance = `Caja General (110505) está en negativo ($${saldoCajaGeneral110505.toLocaleString('es-CO')}) mientras Caja Menor (110510) muestra $${saldoCajaMenorLibros110510.toLocaleString('es-CO')}. Esto ocurre por traslados internos repetidos hacia Caja Menor que superaron el efectivo real disponible en Caja General.`;
  } else if (
    saldoCajaMenorLibros110510 > totalEntradasRealesExternas + Math.max(0, totalNetoTrasladosBanco) &&
    saldoCajaMenorLibros110510 > 0
  ) {
    hayDesbalanceCajas = true;
    motivoDesbalance = `Caja Menor (110510: $${saldoCajaMenorLibros110510.toLocaleString('es-CO')}) supera las entradas reales externas de efectivo ($${totalEntradasRealesExternas.toLocaleString('es-CO')}). Revisa los traslados internos TR-* o retiros de bancos.`;
  }

  return {
    saldoCajaGeneral110505,
    saldoCajaMenorLibros110510,
    saldoContableTotal1105,
    totalValesPendientes,
    efectivoRealDisponibleHoy,
    totalEntradasRealesExternas,
    totalNetoTrasladosBanco,
    totalTrasladosEntreCajas,
    totalGastosDirectosEfectivo,
    totalGastosEfectivoConsolidado,
    entradasReales,
    trasladosBancoCaja,
    trasladosEntreCajas,
    gastosEfectivo,
    hayDesbalanceCajas,
    motivoDesbalance,
  };
}
