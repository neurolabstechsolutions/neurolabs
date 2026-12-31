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
      (a.origenId ? movPorId.get(a.origenId) : undefined);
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
