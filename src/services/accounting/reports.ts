import { CuentaPuc, AsientoContable } from '../../types';

export interface ReporteBalanceComprobacionItem {
  codigo: string;
  nombre: string;
  nivel: number;
  saldoAnterior: number;
  movimientoDebito: number;
  movimientoCredito: number;
  saldoFinal: number;
}

export function calcularBalanceComprobacion(
  puc: CuentaPuc[],
  asientos: AsientoContable[]
): { items: ReporteBalanceComprobacionItem[]; totalDebitos: number; totalCreditos: number } {
  const mapaMovimientos: Record<string, { debito: number; credito: number }> = {};

  // Acumular débitos y créditos por cada cuenta
  asientos.forEach(asiento => {
    asiento.lineas.forEach(linea => {
      const codigo = linea.cuentaCodigo;
      if (!mapaMovimientos[codigo]) {
        mapaMovimientos[codigo] = { debito: 0, credito: 0 };
      }
      mapaMovimientos[codigo].debito += linea.debito;
      mapaMovimientos[codigo].credito += linea.credito;
    });
  });

  const items: ReporteBalanceComprobacionItem[] = [];
  let totalDebitos = 0;
  let totalCreditos = 0;

  puc.forEach(cuenta => {
    // Buscar movimientos directos o de subcuentas
    let deb = 0;
    let cred = 0;

    Object.entries(mapaMovimientos).forEach(([cod, mov]) => {
      if (cod === cuenta.codigo || cod.startsWith(cuenta.codigo)) {
        deb += mov.debito;
        cred += mov.credito;
      }
    });

    if (deb > 0 || cred > 0 || cuenta.saldoActual !== 0) {
      const saldoFinal = cuenta.naturaleza === 'D' 
        ? (cuenta.saldoActual + deb - cred)
        : (cuenta.saldoActual + cred - deb);

      items.push({
        codigo: cuenta.codigo,
        nombre: cuenta.nombre,
        nivel: cuenta.nivel,
        saldoAnterior: cuenta.saldoActual,
        movimientoDebito: deb,
        movimientoCredito: cred,
        saldoFinal,
      });

      if (cuenta.permiteMovimiento) {
        totalDebitos += deb;
        totalCreditos += cred;
      }
    }
  });

  return { items, totalDebitos, totalCreditos };
}

export interface ReporteEstadoResultados {
  ingresosOperacionales: number;
  costoVentas: number;
  utilidadBruta: number;
  gastosOperacionales: number;
  utilidadOperacional: number;
  impuestosEstimados: number;
  utilidadNeta: number;
  desglose: { codigo: string; nombre: string; valor: number }[];
}

export function calcularEstadoResultados(puc: CuentaPuc[], asientos: AsientoContable[]): ReporteEstadoResultados {
  let ingresosOperacionales = 0;
  let costoVentas = 0;
  let gastosOperacionales = 0;
  const desglose: { codigo: string; nombre: string; valor: number }[] = [];

  const bal = calcularBalanceComprobacion(puc, asientos);
  const esHoja = (codigo: string) => !puc.some(other => other.codigo !== codigo && other.codigo.startsWith(codigo));

  bal.items.filter(i => i.nivel >= 3 && esHoja(i.codigo)).forEach(item => {
    if (item.codigo.startsWith('4')) {
      // Ingresos (Naturaleza Crédito)
      const val = item.movimientoCredito - item.movimientoDebito;
      if (val !== 0) {
        ingresosOperacionales += val;
        desglose.push({ codigo: item.codigo, nombre: item.nombre, valor: val });
      }
    } else if (item.codigo.startsWith('5')) {
      // Gastos (Naturaleza Débito)
      const val = item.movimientoDebito - item.movimientoCredito;
      if (val !== 0) {
        gastosOperacionales += val;
        desglose.push({ codigo: item.codigo, nombre: item.nombre, valor: val });
      }
    } else if (item.codigo.startsWith('6')) {
      // Costos (Naturaleza Débito)
      const val = item.movimientoDebito - item.movimientoCredito;
      if (val !== 0) {
        costoVentas += val;
        desglose.push({ codigo: item.codigo, nombre: item.nombre, valor: val });
      }
    }
  });

  const utilidadBruta = ingresosOperacionales - costoVentas;
  const utilidadOperacional = utilidadBruta - gastosOperacionales;
  const impuestosEstimados = utilidadOperacional > 0 ? utilidadOperacional * 0.35 : 0; // 35% Renta en Colombia
  const utilidadNeta = utilidadOperacional - impuestosEstimados;

  return {
    ingresosOperacionales,
    costoVentas,
    utilidadBruta,
    gastosOperacionales,
    utilidadOperacional,
    impuestosEstimados,
    utilidadNeta,
    desglose,
  };
}

export interface ReporteBalanceGeneral {
  totalActivos: number;
  totalPasivos: number;
  totalPatrimonio: number;
  activosDetalle: { codigo: string; nombre: string; saldo: number }[];
  pasivosDetalle: { codigo: string; nombre: string; saldo: number }[];
  patrimonioDetalle: { codigo: string; nombre: string; saldo: number }[];
  ecuacionBalanceada: boolean;
  diferencia: number;
}

export function calcularBalanceGeneral(puc: CuentaPuc[], asientos: AsientoContable[]): ReporteBalanceGeneral {
  const bal = calcularBalanceComprobacion(puc, asientos);
  const pyg = calcularEstadoResultados(puc, asientos);
  const esHoja = (codigo: string) => !puc.some(other => other.codigo !== codigo && other.codigo.startsWith(codigo));

  let totalActivos = 0;
  let totalPasivos = 0;
  let totalPatrimonio = 0;

  const activosDetalle: { codigo: string; nombre: string; saldo: number }[] = [];
  const pasivosDetalle: { codigo: string; nombre: string; saldo: number }[] = [];
  const patrimonioDetalle: { codigo: string; nombre: string; saldo: number }[] = [];

  bal.items.filter(i => i.nivel >= 3 && esHoja(i.codigo)).forEach(item => {
    if (item.codigo.startsWith('1')) {
      totalActivos += item.saldoFinal;
      activosDetalle.push({ codigo: item.codigo, nombre: item.nombre, saldo: item.saldoFinal });
    } else if (item.codigo.startsWith('2')) {
      totalPasivos += item.saldoFinal;
      pasivosDetalle.push({ codigo: item.codigo, nombre: item.nombre, saldo: item.saldoFinal });
    } else if (item.codigo.startsWith('3')) {
      totalPatrimonio += item.saldoFinal;
      patrimonioDetalle.push({ codigo: item.codigo, nombre: item.nombre, saldo: item.saldoFinal });
    }
  });

  // Si hay impuestos estimados calculados en PyG antes de cierre, reflejar su provisión en Pasivos (240405) para conservar Activo = Pasivo + Patrimonio
  if (pyg.impuestosEstimados > 0) {
    totalPasivos += pyg.impuestosEstimados;
    pasivosDetalle.push({
      codigo: '240405',
      nombre: 'Provisión Impuesto de Renta Estimado (35%)',
      saldo: pyg.impuestosEstimados,
    });
  }

  // Sumar el resultado del ejercicio (Utilidad Neta) al patrimonio
  totalPatrimonio += pyg.utilidadNeta;
  patrimonioDetalle.push({
    codigo: '360505',
    nombre: 'Utilidad Neta del Ejercicio Actual',
    saldo: pyg.utilidadNeta,
  });

  const diferencia = Math.abs(totalActivos - (totalPasivos + totalPatrimonio));
  const ecuacionBalanceada = diferencia < 1.0;

  return {
    totalActivos,
    totalPasivos,
    totalPatrimonio,
    activosDetalle,
    pasivosDetalle,
    patrimonioDetalle,
    ecuacionBalanceada,
    diferencia,
  };
}
