export type TerminationReason = 'renuncia' | 'sin_justa_causa';

export interface LiquidacionInput {
  salarioMensual: number;
  aplicaAuxilio: boolean;
  auxilioTransporte: number;
  fechaIngreso: string;
  fechaRetiro: string;
  diasPrimaYaPagados: number;
  diasCesantiasYaLiquidadas: number;
  diasVacacionesTomadas: number;
  motivo: TerminationReason;
}

export interface LiquidacionResult {
  diasTotales: number;
  diasCesantias: number;
  diasPrima: number;
  diasVacacionesPendientes: number;
  cesantias: number;
  interesesCesantias: number;
  prima: number;
  vacaciones: number;
  indemnizacion: number;
  total: number;
}

/** Días comerciales colombianos (meses de 30 días, año de 360 días). */
export function calcularDiasComerciales(inicioStr: string, finStr: string): number {
  const start = new Date(`${inicioStr}T00:00:00`);
  const end = new Date(`${finStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;

  const y1 = start.getFullYear();
  const m1 = start.getMonth() + 1;
  const d1 = Math.min(30, start.getDate());

  const y2 = end.getFullYear();
  const m2 = end.getMonth() + 1;
  const d2 = Math.min(30, end.getDate());

  return Math.max(1, (y2 - y1) * 360 + (m2 - m1) * 30 + (d2 - d1) + 1);
}

export function calcularLiquidacionColombia(input: LiquidacionInput): LiquidacionResult {
  const diasTotales = calcularDiasComerciales(input.fechaIngreso, input.fechaRetiro);
  const salario = Math.max(0, input.salarioMensual);
  const auxilio = input.aplicaAuxilio ? Math.max(0, input.auxilioTransporte) : 0;
  const basePrestacional = salario + auxilio;

  const diasCesantias = Math.max(0, diasTotales - Math.max(0, input.diasCesantiasYaLiquidadas));
  const diasPrima = Math.max(0, diasTotales - Math.max(0, input.diasPrimaYaPagados));

  const cesantias = (basePrestacional * diasCesantias) / 360;
  const interesesCesantias = (cesantias * 0.12 * diasCesantias) / 360;
  const prima = (basePrestacional * diasPrima) / 360;

  // Vacaciones: 15 días hábiles por cada 360 días trabajados, sobre salario base SIN auxilio
  const diasVacacionesCausadas = (diasTotales / 360) * 15;
  const diasVacacionesPendientes = Math.max(0, diasVacacionesCausadas - Math.max(0, input.diasVacacionesTomadas));
  const vacaciones = (salario / 30) * diasVacacionesPendientes;

  let indemnizacion = 0;
  if (input.motivo === 'sin_justa_causa' && diasTotales > 0 && salario > 0) {
    // Regla general Art. 64 CST (contrato indefinido < 10 SMLMV aprox: 30 días primer año + 20 días por año adicional)
    const salarioDia = salario / 30;
    const anios = diasTotales / 360;
    if (anios <= 1) {
      indemnizacion = 30 * salarioDia;
    } else {
      const aniosAdicionales = anios - 1;
      indemnizacion = (30 + 20 * aniosAdicionales) * salarioDia;
    }
  }

  const total = Math.round(cesantias + interesesCesantias + prima + vacaciones + indemnizacion);

  return {
    diasTotales,
    diasCesantias,
    diasPrima,
    diasVacacionesPendientes,
    cesantias: Math.round(cesantias),
    interesesCesantias: Math.round(interesesCesantias),
    prima: Math.round(prima),
    vacaciones: Math.round(vacaciones),
    indemnizacion: Math.round(indemnizacion),
    total,
  };
}
