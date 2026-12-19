import { Accionista, AsientoContable, GastoCajaMenor } from '../../types';

export interface ParametrosProyeccionUtilidad {
  anio?: number; // Si se omite o es null, analiza todo el acumulado histórico
  porcentajeEmpresa: number; // Por defecto 60%
  porcentajeSocios: number; // Por defecto 40%
  porcentajeImpuestoRenta: number; // Ej. 35% (o 0% si se proyecta antes de renta)
  porcentajeReservaLegal: number; // Ej. 0% o 10%
}

export interface FilaReparticionAccionista {
  accionistaId: string;
  nombreCompleto: string;
  numeroDocumento: string;
  cargoRepresentacion: string;
  acciones: number;
  porcentajeParticipacion: number;
  utilidadProyectadaCop: number;
  liquidezProyectadaCop: number;
}

export interface ProyeccionLiquidezYUtilidades {
  // 1. Depuración de Resultados (Ingresos menos todos los gastos)
  ingresosOperacionales: number;
  ingresosNoOperacionales: number;
  totalIngresos: number;

  costosVentas: number; // Clase 6
  gastosPersonalNomina: number; // 5105*
  gastosHonorarios: number; // 5110*
  gastosGeneralesAdm: number; // 5120, 5135, 5140, 5145, 5195 y otros 51*
  depreciaciones: number; // 5160*
  otrosGastosYFinancieros: number; // 52*, 53*, 54*
  valesCajaMenorPendientes: number; // Gastos aún en vales sin reembolsar

  totalCostosYGastos: number;
  utilidadAntesImpuestos: number;
  impuestoRentaEstimado: number;
  reservaLegalEstimada: number;
  utilidadNetaDistribuible: number;

  // 2. Liquidez Real Actual en Tesorería (1105 + 1110)
  saldoCajaGeneral: number; // 110505
  saldoCajaMenor: number; // 110510 (neto de vales pendientes)
  saldoBancos: number; // 1110*
  liquidezBrutaTesoreria: number;
  pasivosCorrientesPorPagar: number; // 21*, 22*, 23*, 24*, 25*
  liquidezNetaDisponible: number;

  // 3. Regla 60% Empresa / 40% Accionistas
  porcentajeEmpresa: number;
  porcentajeSocios: number;
  utilidadRetenidaEmpresa60: number;
  utilidadRepartirSocios40: number;
  liquidezRetenidaEmpresa60: number;
  liquidezRepartirSocios40: number;

  // 4. Liquidación individual según participación accionaria
  reparticionSocios: FilaReparticionAccionista[];
}

export function calcularProyeccionLiquidezYUtilidades(
  asientos: AsientoContable[],
  accionistas: Accionista[],
  gastosCajaMenor: GastoCajaMenor[],
  params: ParametrosProyeccionUtilidad
): ProyeccionLiquidezYUtilidades {
  const {
    anio,
    porcentajeEmpresa,
    porcentajeSocios,
    porcentajeImpuestoRenta,
    porcentajeReservaLegal,
  } = params;

  let ingresosOperacionales = 0;
  let ingresosNoOperacionales = 0;
  let costosVentas = 0;
  let gastosPersonalNomina = 0;
  let gastosHonorarios = 0;
  let gastosGeneralesAdm = 0;
  let depreciaciones = 0;
  let otrosGastosYFinancieros = 0;

  let saldoCajaGeneral = 0;
  let saldoCajaMenorContable = 0;
  let saldoBancos = 0;
  let pasivosCorrientesPorPagar = 0;

  (asientos || []).forEach((a) => {
    const esDelPeriodo = !anio || a.fecha?.startsWith(String(anio));
    const esCierre = a.origenTipo === 'CIERRE_ANUAL';

    (a.lineas || []).forEach((l) => {
      const cod = l.cuentaCodigo || '';
      const deb = Number(l.debito) || 0;
      const cred = Number(l.credito) || 0;

      // Saldos de Liquidez y Pasivos Exigibles (siempre acumulados reales a la fecha)
      if (cod.startsWith('110505')) {
        saldoCajaGeneral += deb - cred;
      } else if (cod.startsWith('110510')) {
        saldoCajaMenorContable += deb - cred;
      } else if (cod.startsWith('1110')) {
        saldoBancos += deb - cred;
      } else if (
        cod.startsWith('21') ||
        cod.startsWith('22') ||
        (cod.startsWith('23') && !cod.startsWith('2360')) ||
        cod.startsWith('24') ||
        cod.startsWith('25')
      ) {
        pasivosCorrientesPorPagar += cred - deb;
      }

      // Cuentas nominales (Ingresos, Costos y Gastos) del periodo seleccionado
      if (esDelPeriodo && !esCierre) {
        if (cod.startsWith('41')) {
          ingresosOperacionales += cred - deb;
        } else if (cod.startsWith('4')) {
          ingresosNoOperacionales += cred - deb;
        } else if (cod.startsWith('6')) {
          costosVentas += deb - cred;
        } else if (cod.startsWith('5105')) {
          gastosPersonalNomina += deb - cred;
        } else if (cod.startsWith('5110')) {
          gastosHonorarios += deb - cred;
        } else if (cod.startsWith('5160')) {
          depreciaciones += deb - cred;
        } else if (cod.startsWith('51')) {
          gastosGeneralesAdm += deb - cred;
        } else if (cod.startsWith('5')) {
          otrosGastosYFinancieros += deb - cred;
        }
      }
    });
  });

  // Vales de Caja Menor pendientes aún sin reembolsar también representan gasto real del efectivo
  const valesPendientes = (gastosCajaMenor || []).filter(
    (g) => g.estado === 'PENDIENTE_REEMBOLSO' && (!anio || g.fecha?.startsWith(String(anio)))
  );
  const valesCajaMenorPendientes = valesPendientes.reduce((s, g) => s + Number(g.valor || 0), 0);

  const saldoCajaMenor = Math.max(0, saldoCajaMenorContable - valesCajaMenorPendientes);
  const totalIngresos = Math.max(0, ingresosOperacionales + ingresosNoOperacionales);
  const totalCostosYGastos =
    costosVentas +
    gastosPersonalNomina +
    gastosHonorarios +
    gastosGeneralesAdm +
    depreciaciones +
    otrosGastosYFinancieros +
    valesCajaMenorPendientes;

  const utilidadAntesImpuestos = totalIngresos - totalCostosYGastos;
  const impuestoRentaEstimado =
    utilidadAntesImpuestos > 0
      ? Math.round(utilidadAntesImpuestos * (Math.max(0, porcentajeImpuestoRenta) / 100))
      : 0;
  const utilidadDespuesRenta = Math.max(0, utilidadAntesImpuestos - impuestoRentaEstimado);
  const reservaLegalEstimada =
    utilidadDespuesRenta > 0
      ? Math.round(utilidadDespuesRenta * (Math.max(0, porcentajeReservaLegal) / 100))
      : 0;

  const utilidadNetaDistribuible =
    utilidadAntesImpuestos > 0
      ? Math.max(0, utilidadDespuesRenta - reservaLegalEstimada)
      : utilidadAntesImpuestos;

  const liquidezBrutaTesoreria = Math.max(0, saldoCajaGeneral + saldoCajaMenor + saldoBancos);
  const pasivosPositivos = Math.max(0, pasivosCorrientesPorPagar);
  const liquidezNetaDisponible = Math.max(0, liquidezBrutaTesoreria - pasivosPositivos);

  const pctEmp = Math.max(0, Math.min(100, porcentajeEmpresa));
  const pctSoc = Math.max(0, Math.min(100, porcentajeSocios));

  const utilidadBasePositiva = Math.max(0, utilidadNetaDistribuible);
  const utilidadRetenidaEmpresa60 = Math.round(utilidadBasePositiva * (pctEmp / 100));
  const utilidadRepartirSocios40 = Math.round(utilidadBasePositiva * (pctSoc / 100));

  const liquidezRetenidaEmpresa60 = Math.round(liquidezNetaDisponible * (pctEmp / 100));
  const liquidezRepartirSocios40 = Math.round(liquidezNetaDisponible * (pctSoc / 100));

  const totalAcciones = accionistas.reduce((s, a) => s + Number(a.acciones || 0), 0);

  const reparticionSocios: FilaReparticionAccionista[] = accionistas.map((acc) => {
    const pctReal =
      totalAcciones > 0
        ? (Number(acc.acciones || 0) / totalAcciones) * 100
        : Number(acc.porcentajeParticipacion || 0);
    const fraccion = pctReal / 100;

    return {
      accionistaId: acc.id,
      nombreCompleto: acc.nombreCompleto,
      numeroDocumento: acc.numeroDocumento,
      cargoRepresentacion: acc.cargoRepresentacion || 'Accionista',
      acciones: Number(acc.acciones || 0),
      porcentajeParticipacion: Number(pctReal.toFixed(2)),
      utilidadProyectadaCop: Math.round(utilidadRepartirSocios40 * fraccion),
      liquidezProyectadaCop: Math.round(liquidezRepartirSocios40 * fraccion),
    };
  });

  return {
    ingresosOperacionales,
    ingresosNoOperacionales,
    totalIngresos,
    costosVentas,
    gastosPersonalNomina,
    gastosHonorarios,
    gastosGeneralesAdm,
    depreciaciones,
    otrosGastosYFinancieros,
    valesCajaMenorPendientes,
    totalCostosYGastos,
    utilidadAntesImpuestos,
    impuestoRentaEstimado,
    reservaLegalEstimada,
    utilidadNetaDistribuible,
    saldoCajaGeneral,
    saldoCajaMenor,
    saldoBancos,
    liquidezBrutaTesoreria,
    pasivosCorrientesPorPagar: pasivosPositivos,
    liquidezNetaDisponible,
    porcentajeEmpresa: pctEmp,
    porcentajeSocios: pctSoc,
    utilidadRetenidaEmpresa60,
    utilidadRepartirSocios40,
    liquidezRetenidaEmpresa60,
    liquidezRepartirSocios40,
    reparticionSocios,
  };
}
