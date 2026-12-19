import { AppState, AsientoContable, MovimientoTesoreria } from '../../types';
import { calcularBalanceComprobacion, calcularBalanceGeneral, calcularEstadoResultados } from './reports';
import { calcularProyeccionLiquidezYUtilidades, ProyeccionLiquidezYUtilidades } from './profitProjection';

export interface IndicadoresFinancieros {
  activoCorriente: number;
  activoNoCorriente: number;
  pasivoCorriente: number;
  pasivoNoCorriente: number;
  capitalTrabajoNeto: number;
  razonCorriente: number | null; // null cuando pasivoCorriente === 0
  disponibleTesoreria: number; // 1105 + 1110
  cajaGeneral: number;
  cajaMenor: number;
  bancos: number;
  carteraClientes: number; // 1305
  inventarios: number; // 14*
  propiedadPlantaEquipo: number; // 15*
  margenBrutoPct: number;
  margenOperacionalPct: number;
  margenNetoPct: number;
  nivelEndeudamientoPct: number;
  solidezPatrimonialPct: number;
  roePatrimonioPct: number;
}

export interface HallazgoPeritaje {
  id: string;
  categoria: 'CONTABLE' | 'TESORERIA' | 'SOCIETARIO' | 'TRIBUTARIO_DIAN' | 'ACTIVOS';
  titulo: string;
  estado: 'APROBADO' | 'ADVERTENCIA' | 'CRITICO';
  detalle: string;
  valorReferencia?: string;
}

export interface TrazabilidadMovimientoPericial {
  id: string;
  documento: string;
  fecha: string;
  tipo: string;
  clasificacion: string;
  tercero: string;
  concepto: string;
  cuentaPuc: string;
  valor: number;
  tieneSoporte: boolean;
  tieneAsientoBalanceado: boolean;
  movimientoOriginal?: MovimientoTesoreria;
  asientoOriginal?: AsientoContable;
}

export interface DiagnosticoPericialCompleto {
  indicadores: IndicadoresFinancieros;
  proyeccion6040: ProyeccionLiquidezYUtilidades;
  hallazgos: HallazgoPeritaje[];
  puntajeIntegridadPct: number;
  aprobadas: number;
  advertencias: number;
  criticas: number;
  dictamenGeneral: 'APROBADO PARA ASAMBLEA' | 'REVISAR OBSERVACIONES MENORES' | 'ATENCIÓN CONTABLE REQUERIDA';
  trazabilidadMovimientos: TrazabilidadMovimientoPericial[];
}

export function ejecutarPeritajeFinanciero(
  state: AppState,
  pctEmpresa: number = 60,
  pctImpuestoRenta: number = 0,
  pctReservaLegal: number = 0
): DiagnosticoPericialCompleto {
  const {
    puc = [],
    asientos = [],
    facturas = [],
    compras = [],
    movimientosTesoreria = [],
    gastosCajaMenor = [],
    ventasRapidas = [],
    accionistas = [],
    activosFijos = [],
    productos = [],
  } = state;

  const balGeneral = calcularBalanceGeneral(puc, asientos);
  const pyg = calcularEstadoResultados(puc, asientos);
  const balComprobacion = calcularBalanceComprobacion(puc, asientos);

  // Clasificación Activos y Pasivos por grupo PUC para razones financieras
  let activoCorriente = 0;
  let activoNoCorriente = 0;
  let pasivoCorriente = 0;
  let pasivoNoCorriente = 0;
  let cajaGeneral = 0;
  let cajaMenorContable = 0;
  let bancos = 0;
  let carteraClientes = 0;
  let inventarios = 0;
  let propiedadPlantaEquipo = 0;
  let capitalSocialPuc = 0;

  balGeneral.activosDetalle.forEach((a) => {
    if (a.codigo.startsWith('110505')) cajaGeneral += a.saldo;
    if (a.codigo.startsWith('110510')) cajaMenorContable += a.saldo;
    if (a.codigo.startsWith('1110')) bancos += a.saldo;
    if (a.codigo.startsWith('1305')) carteraClientes += a.saldo;
    if (a.codigo.startsWith('14')) inventarios += a.saldo;
    if (a.codigo.startsWith('15')) propiedadPlantaEquipo += a.saldo;

    if (a.codigo.startsWith('11') || a.codigo.startsWith('12') || a.codigo.startsWith('13') || a.codigo.startsWith('14')) {
      activoCorriente += a.saldo;
    } else {
      activoNoCorriente += a.saldo;
    }
  });

  balGeneral.pasivosDetalle.forEach((p) => {
    if (
      p.codigo.startsWith('21') ||
      p.codigo.startsWith('22') ||
      p.codigo.startsWith('23') ||
      p.codigo.startsWith('24') ||
      p.codigo.startsWith('25')
    ) {
      pasivoCorriente += p.saldo;
    } else {
      pasivoNoCorriente += p.saldo;
    }
  });

  balGeneral.patrimonioDetalle.forEach((pt) => {
    if (pt.codigo.startsWith('3105') || pt.codigo.startsWith('3115')) {
      capitalSocialPuc += pt.saldo;
    }
  });

  const valesPendientes = gastosCajaMenor.filter((g) => g.estado === 'PENDIENTE_REEMBOLSO');
  const totalValesPendientes = valesPendientes.reduce((s, g) => s + Number(g.valor || 0), 0);
  const cajaMenor = Math.max(0, cajaMenorContable - totalValesPendientes);
  const disponibleTesoreria = Math.max(0, cajaGeneral + cajaMenor + bancos);

  const capitalTrabajoNeto = activoCorriente - pasivoCorriente;
  const razonCorriente = pasivoCorriente > 0 ? Number((activoCorriente / pasivoCorriente).toFixed(2)) : null;

  const baseIngresos = pyg.ingresosOperacionales > 0 ? pyg.ingresosOperacionales : 0;
  const margenBrutoPct = baseIngresos > 0 ? Number(((pyg.utilidadBruta / baseIngresos) * 100).toFixed(2)) : 0;
  const margenOperacionalPct = baseIngresos > 0 ? Number(((pyg.utilidadOperacional / baseIngresos) * 100).toFixed(2)) : 0;
  const margenNetoPct = baseIngresos > 0 ? Number(((pyg.utilidadNeta / baseIngresos) * 100).toFixed(2)) : 0;

  const nivelEndeudamientoPct =
    balGeneral.totalActivos > 0 ? Number(((balGeneral.totalPasivos / balGeneral.totalActivos) * 100).toFixed(2)) : 0;
  const solidezPatrimonialPct =
    balGeneral.totalActivos > 0 ? Number(((balGeneral.totalPatrimonio / balGeneral.totalActivos) * 100).toFixed(2)) : 100;
  const roePatrimonioPct =
    balGeneral.totalPatrimonio > 0 ? Number(((pyg.utilidadNeta / balGeneral.totalPatrimonio) * 100).toFixed(2)) : 0;

  const indicadores: IndicadoresFinancieros = {
    activoCorriente,
    activoNoCorriente,
    pasivoCorriente,
    pasivoNoCorriente,
    capitalTrabajoNeto,
    razonCorriente,
    disponibleTesoreria,
    cajaGeneral,
    cajaMenor,
    bancos,
    carteraClientes,
    inventarios,
    propiedadPlantaEquipo,
    margenBrutoPct,
    margenOperacionalPct,
    margenNetoPct,
    nivelEndeudamientoPct,
    solidezPatrimonialPct,
    roePatrimonioPct,
  };

  const proyeccion6040 = calcularProyeccionLiquidezYUtilidades(asientos, accionistas, gastosCajaMenor, {
    porcentajeEmpresa: pctEmpresa,
    porcentajeSocios: Math.max(0, 100 - pctEmpresa),
    porcentajeImpuestoRenta: pctImpuestoRenta,
    porcentajeReservaLegal: pctReservaLegal,
  });

  // ===============================================================
  // BATERÍA DE PRUEBAS DE PERITAJE CONTABLE & AUDITORÍA FORENSE
  // ===============================================================
  const hallazgos: HallazgoPeritaje[] = [];

  // 1. Ecuación Patrimonial
  hallazgos.push({
    id: 'per-ecuacion',
    categoria: 'CONTABLE',
    titulo: 'Ecuación Patrimonial (Activo = Pasivo + Patrimonio)',
    estado: balGeneral.ecuacionBalanceada ? 'APROBADO' : 'CRITICO',
    detalle: balGeneral.ecuacionBalanceada
      ? `Cuadre exacto: Activos $${balGeneral.totalActivos.toLocaleString('es-CO')} = Pasivo + Patrimonio $${(balGeneral.totalPasivos + balGeneral.totalPatrimonio).toLocaleString('es-CO')}.`
      : `Se detectó una diferencia contable de $${balGeneral.diferencia.toLocaleString('es-CO')} en la ecuación patrimonial.`,
    valorReferencia: balGeneral.ecuacionBalanceada ? 'Cuadrado' : `Dif. $${balGeneral.diferencia.toLocaleString('es-CO')}`,
  });

  // 2. Partida Doble en Libro Diario
  const asientosDescuadrados = asientos.filter(
    (a) => !a.balanceado || Math.abs((a.totalDebito || 0) - (a.totalCredito || 0)) >= 0.05
  );
  const sumasIgualesDif = Math.abs(balComprobacion.totalDebitos - balComprobacion.totalCreditos);
  hallazgos.push({
    id: 'per-partida-doble',
    categoria: 'CONTABLE',
    titulo: 'Partida Doble Estricta en Libro Diario',
    estado: asientosDescuadrados.length === 0 && sumasIgualesDif < 1 ? 'APROBADO' : 'CRITICO',
    detalle:
      asientosDescuadrados.length === 0
        ? `Los ${asientos.length} comprobantes contables cumplen Débitos = Créditos ($${balComprobacion.totalDebitos.toLocaleString('es-CO')}).`
        : `${asientosDescuadrados.length} asiento(s) presentan descuadre (#${asientosDescuadrados.map((x) => x.numero).join(', ')}).`,
    valorReferencia: `${asientos.length} asientos`,
  });

  // 3. Integridad Societaria (Libro de Accionistas vs PUC 3105/3115)
  const sumaPctAccionistas = accionistas.reduce((s, a) => s + Number(a.porcentajeParticipacion || 0), 0);
  const capitalLibroSocios = accionistas.reduce((s, a) => s + Number(a.valorPagado || 0), 0);
  const diffCapital = Math.abs(capitalLibroSocios - capitalSocialPuc);
  const pctOk = Math.abs(sumaPctAccionistas - 100) <= 0.1 || accionistas.length === 0;
  hallazgos.push({
    id: 'per-societario',
    categoria: 'SOCIETARIO',
    titulo: 'Conciliación Capital Social vs Libro de Accionistas',
    estado: pctOk && diffCapital < 10 ? 'APROBADO' : 'ADVERTENCIA',
    detalle:
      pctOk && diffCapital < 10
        ? `${accionistas.length} accionistas suman ${sumaPctAccionistas.toFixed(2)}% y concilian exactamente con Capital PUC $${capitalSocialPuc.toLocaleString('es-CO')}.`
        : `Libro de Accionistas ($${capitalLibroSocios.toLocaleString('es-CO')}, ${sumaPctAccionistas.toFixed(2)}%) difiere de PUC 3105/3115 ($${capitalSocialPuc.toLocaleString('es-CO')}).`,
    valorReferencia: `$${capitalLibroSocios.toLocaleString('es-CO')}`,
  });

  // 4. Saldos de Tesorería (Cajas y Bancos sin sobregiros negativos)
  const haySaldoNegativo = cajaGeneral < -0.01 || cajaMenorContable < -0.01 || bancos < -0.01;
  hallazgos.push({
    id: 'per-tesoreria-saldos',
    categoria: 'TESORERIA',
    titulo: 'Integridad de Saldos en Cajas y Bancos (1105 / 1110)',
    estado: haySaldoNegativo ? 'CRITICO' : 'APROBADO',
    detalle: haySaldoNegativo
      ? `Se detectó saldo negativo en tesorería (Caja Gral: $${cajaGeneral.toLocaleString('es-CO')}, Caja Menor: $${cajaMenorContable.toLocaleString('es-CO')}, Bancos: $${bancos.toLocaleString('es-CO')}).`
      : `Disponibilidad positiva: Caja Gral $${cajaGeneral.toLocaleString('es-CO')} • Caja Menor $${cajaMenor.toLocaleString('es-CO')} • Bancos $${bancos.toLocaleString('es-CO')}.`,
    valorReferencia: `$${disponibleTesoreria.toLocaleString('es-CO')}`,
  });

  // 5. Soportes Digitales en Movimientos de Tesorería (Actas, Entradas y Egresos)
  const sinSoporte = movimientosTesoreria.filter((m) => !m.soporteUrl && m.clasificacionDian !== 'TRASLADO_INTERNO');
  hallazgos.push({
    id: 'per-soportes',
    categoria: 'TESORERIA',
    titulo: 'Respaldo Documental en Tesorería (Vouchers / Actas / Recibos)',
    estado: sinSoporte.length === 0 ? 'APROBADO' : 'ADVERTENCIA',
    detalle:
      movimientosTesoreria.length === 0
        ? 'No hay movimientos de tesorería pendientes de soporte.'
        : sinSoporte.length === 0
          ? `El 100% de los comprobantes aplicables (${movimientosTesoreria.length}) cuenta con soporte digital adjunto.`
          : `${sinSoporte.length} movimiento(s) aún no tienen imagen o PDF de soporte adjunto (${sinSoporte.map((m) => m.consecutivoTipo || `MOV-${m.numero}`).join(', ')}).`,
    valorReferencia: `${movimientosTesoreria.length - sinSoporte.length}/${movimientosTesoreria.length} con archivo`,
  });

  // 6. Vales de Caja Menor sin Documento Soporte DIAN (No Obligados)
  const valesSinDs = gastosCajaMenor.filter((g) => g.esNoObligadoFacturar !== false && !g.documentoSoporteId);
  hallazgos.push({
    id: 'per-doc-soporte',
    categoria: 'TRIBUTARIO_DIAN',
    titulo: 'Deducibilidad Fiscal de Caja Menor (Documento Soporte DIAN)',
    estado: valesSinDs.length === 0 ? 'APROBADO' : 'ADVERTENCIA',
    detalle:
      valesSinDs.length === 0
        ? 'Todos los gastos con no obligados a facturar tienen Documento Soporte DIAN emitido o no hay pendientes.'
        : `${valesSinDs.length} vale(s) de Caja Menor a no obligados ($${valesSinDs.reduce((s, g) => s + g.valor, 0).toLocaleString('es-CO')}) aún no tienen Documento Soporte electrónico DIAN para deducibilidad en Renta.`,
    valorReferencia: valesSinDs.length === 0 ? 'Al día' : `${valesSinDs.length} por emitir`,
  });

  // 7. Cumplimiento Facturación Electrónica DIAN
  const facturasNoAceptadas = facturas.filter((f) => f.estadoDian !== 'ACEPTADA');
  hallazgos.push({
    id: 'per-facturas-dian',
    categoria: 'TRIBUTARIO_DIAN',
    titulo: 'Validación DIAN en Facturación Electrónica UBL 2.1',
    estado: facturasNoAceptadas.length === 0 ? 'APROBADO' : 'CRITICO',
    detalle:
      facturas.length === 0
        ? 'Sin facturas electrónicas emitidas en el periodo todavía.'
        : facturasNoAceptadas.length === 0
          ? `${facturas.length}/${facturas.length} facturas electrónicas emitidas cuentan con validación ACEPTADA y CUFE.`
          : `${facturasNoAceptadas.length} factura(s) están pendientes o rechazadas ante la DIAN.`,
    valorReferencia: `${facturas.length - facturasNoAceptadas.length}/${facturas.length} DIAN OK`,
  });

  // 8. Separación Tributaria (Operacional DIAN vs Ingresos Internos % y Actas)
  const ingresosInternosRapidos = ventasRapidas.reduce((s, v) => s + Number(v.total || 0), 0);
  const comprasPendientes = compras.filter((c) => c.saldoPendiente > 0).reduce((s, c) => s + c.saldoPendiente, 0);
  const valorActivosFijos = activosFijos.reduce((s, a) => s + Number(a.saldoEnLibros || 0), 0);
  hallazgos.push({
    id: 'per-clasificacion',
    categoria: 'ACTIVOS',
    titulo: 'Trazabilidad Tributaria DIAN vs Control Interno y Activos',
    estado: 'APROBADO',
    detalle: `Ingresos Rápidos Internos (%): $${ingresosInternosRapidos.toLocaleString('es-CO')} • CxP Proveedores: $${comprasPendientes.toLocaleString('es-CO')} • Activos Fijos en Libros: $${valorActivosFijos.toLocaleString('es-CO')} • Ítems Catálogo: ${productos.length}.`,
    valorReferencia: 'Clasificado',
  });

  const aprobadas = hallazgos.filter((h) => h.estado === 'APROBADO').length;
  const advertencias = hallazgos.filter((h) => h.estado === 'ADVERTENCIA').length;
  const criticas = hallazgos.filter((h) => h.estado === 'CRITICO').length;
  const puntajeIntegridadPct = Math.round(((aprobadas + advertencias * 0.5) / hallazgos.length) * 100);

  const dictamenGeneral: DiagnosticoPericialCompleto['dictamenGeneral'] =
    criticas > 0
      ? 'ATENCIÓN CONTABLE REQUERIDA'
      : advertencias > 0
        ? 'REVISAR OBSERVACIONES MENORES'
        : 'APROBADO PARA ASAMBLEA';

  // Trazabilidad pericial unificada de movimientos
  const trazabilidadMovimientos: TrazabilidadMovimientoPericial[] = movimientosTesoreria.map((m) => {
    const asiento = asientos.find((a) => a.id === m.asientoId || a.origenId === m.id);
    return {
      id: m.id,
      documento: m.consecutivoTipo || (m.tipo === 'RECIBO_CAJA' ? `RC-${m.numero}` : `CE-${m.numero}`),
      fecha: m.fecha,
      tipo: m.tipo === 'RECIBO_CAJA' ? 'Entrada' : 'Egreso',
      clasificacion:
        m.clasificacionDian === 'OPERACIONAL_DIAN'
          ? 'Operacional DIAN'
          : m.clasificacionDian === 'TRASLADO_INTERNO'
            ? 'Traslado Interno'
            : 'Soporte Interno (No DIAN)',
      tercero: m.terceroNombre,
      concepto: m.concepto,
      cuentaPuc: `${m.cuentaBancariaOCaja}${m.cuentaContrapartida ? ` / ${m.cuentaContrapartida}` : ''}`,
      valor: m.valor,
      tieneSoporte: Boolean(m.soporteUrl),
      tieneAsientoBalanceado: Boolean(asiento && asiento.balanceado),
      movimientoOriginal: m,
      asientoOriginal: asiento,
    };
  });

  return {
    indicadores,
    proyeccion6040,
    hallazgos,
    puntajeIntegridadPct,
    aprobadas,
    advertencias,
    criticas,
    dictamenGeneral,
    trazabilidadMovimientos,
  };
}
