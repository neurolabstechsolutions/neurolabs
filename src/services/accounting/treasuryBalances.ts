import {
  AsientoContable,
  FacturaCompra,
  FondoCajaMenor,
  GastoCajaMenor,
  MovimientoTesoreria,
} from '../../types';
import { ItemGastoAdministrativo } from '../pdf/adminExpensesReportPdf';

export interface ResumenCajaMenor {
  fondoConfigurado: boolean;
  valesPendientes: GastoCajaMenor[];
  totalValesPendientes: number;
  saldoContable110510: number;
  saldoDisponibleCajaMenor: number;
  tieneMovimientosContables110510: boolean;
  fondoSinFondeoContable: boolean;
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

/**
 * Calcula el disponible real de Caja Menor (110510) sin contadores paralelos ni doble conteo:
 * deriva siempre de los asientos en 110510 menos vales en estado PENDIENTE_REEMBOLSO.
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

  const saldoContable110510 = calcularSaldoCuentaAsientos(asientos, '110510');
  const tieneMovimientosContables110510 = asientos.some((a) =>
    (a.lineas || []).some(
      (l) =>
        Boolean(l.cuentaCodigo && l.cuentaCodigo.startsWith('110510')) &&
        ((Number(l.debito) || 0) !== 0 || (Number(l.credito) || 0) !== 0)
    )
  );

  const saldoDisponibleCajaMenor = Math.max(0, saldoContable110510 - totalValesPendientes);
  const fondoSinFondeoContable =
    fondoConfigurado && !tieneMovimientosContables110510 && saldoContable110510 <= 0;

  const baseConsumo = fondoConfigurado ? fondo!.montoFijo : saldoContable110510;
  const porcentajeConsumo =
    baseConsumo > 0 ? Math.min(100, (totalValesPendientes / baseConsumo) * 100) : 0;

  return {
    fondoConfigurado,
    valesPendientes,
    totalValesPendientes,
    saldoContable110510,
    saldoDisponibleCajaMenor,
    tieneMovimientosContables110510,
    fondoSinFondeoContable,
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
