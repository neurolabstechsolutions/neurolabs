import { AppState, Formulario300Iva, Formulario350ReteFuente } from '../../types';

/**
 * Calcula los renglones oficiales del Formulario 300 de la DIAN (Declaración de IVA)
 */
export function calcularFormulario300Iva(state: AppState, bimestre: number, ano: number): Formulario300Iva {
  // Meses del bimestre: 1:(1,2), 2:(3,4), 3:(5,6), 4:(7,8), 5:(9,10), 6:(11,12)
  const mesInicio = (bimestre - 1) * 2 + 1;
  const mesFin = bimestre * 2;

  const facturasPeriodo = state.facturas.filter(f => {
    const fecha = new Date(f.fecha);
    const fAno = fecha.getFullYear();
    const fMes = fecha.getMonth() + 1;
    return fAno === ano && fMes >= mesInicio && fMes <= mesFin;
  });

  const notasCreditoPeriodo = state.notasCredito.filter(nc => {
    const fecha = new Date(nc.fecha);
    const fAno = fecha.getFullYear();
    const fMes = fecha.getMonth() + 1;
    return fAno === ano && fMes >= mesInicio && fMes <= mesFin;
  });

  const comprasPeriodo = state.compras.filter(c => {
    const fecha = new Date(c.fecha);
    const fAno = fecha.getFullYear();
    const fMes = fecha.getMonth() + 1;
    return fAno === ano && fMes >= mesInicio && fMes <= mesFin;
  });

  const brutoVentas = facturasPeriodo.reduce((acc, f) => acc + f.subtotal, 0);
  const devolucionesVentas = notasCreditoPeriodo.reduce((acc, nc) => acc + nc.subtotal, 0);
  const ingresosBrutosTarifaGeneral = Math.max(0, brutoVentas - devolucionesVentas);

  const ivaGenerado = facturasPeriodo.reduce((acc, f) => acc + f.totalIva, 0);
  const ivaDevoluciones = notasCreditoPeriodo.reduce((acc, nc) => acc + nc.totalIva, 0);
  const totalIvaGenerado = Math.max(0, ivaGenerado - ivaDevoluciones);

  const ivaDescontableCompras = comprasPeriodo.reduce((acc, c) => acc + c.ivaValor, 0);

  const saldoAPagar = Math.max(0, totalIvaGenerado - ivaDescontableCompras);

  return {
    periodoBimestre: bimestre,
    anoGravable: ano,
    fechaGeneracion: new Date().toISOString().split('T')[0],
    ingresosBrutosTarifaGeneral,
    ingresosExcluidos: 0,
    totalIngresosBrutos: ingresosBrutosTarifaGeneral,
    ivaGenerado19: totalIvaGenerado,
    totalIvaGenerado,
    ivaDescontableCompras,
    totalIvaDescontable: ivaDescontableCompras,
    saldoAPagar,
  };
}

/**
 * Calcula los renglones oficiales del Formulario 350 de la DIAN (Retención en la Fuente mensual)
 */
export function calcularFormulario350ReteFuente(state: AppState, mes: number, ano: number): Formulario350ReteFuente {
  const comprasMes = state.compras.filter(c => {
    const fecha = new Date(c.fecha);
    return fecha.getFullYear() === ano && (fecha.getMonth() + 1) === mes;
  });

  const nominasMes = state.nominas.filter(n => n.periodoAnio === ano && n.periodoMes === mes);
  const docsSoporteMes = state.documentosSoporte.filter(d => {
    const fecha = new Date(d.fecha);
    return fecha.getFullYear() === ano && (fecha.getMonth() + 1) === mes;
  });

  // 1. Rentas de trabajo (Salarios / FSP)
  const baseRentasTrabajo = nominasMes.reduce((acc, n) => acc + n.totalDevengado, 0);
  const retencionRentasTrabajo = nominasMes.reduce((acc, n) => acc + (n.fspValor || 0), 0);

  // 2. Honorarios
  const docsHonorarios = docsSoporteMes.filter(d => d.cuentaGastoPuc?.startsWith('513530'));
  const baseHonorarios = docsHonorarios.reduce((acc, d) => acc + d.valorBruto, 0);
  const retencionHonorarios = docsHonorarios.reduce((acc, d) => acc + d.valorReteFuente, 0);

  // 3. Servicios generales y Cloud
  const comprasServicios = comprasMes.filter(c => c.cuentaGastoPuc?.startsWith('5135'));
  const baseServicios = comprasServicios.reduce((acc, c) => acc + c.subtotal, 0);
  const retencionServicios = comprasServicios.reduce((acc, c) => acc + c.reteFuenteValor, 0);

  // 4. Compras de mercancías / Hardware
  const comprasBienes = comprasMes.filter(c => !c.cuentaGastoPuc?.startsWith('5135'));
  const baseCompras = comprasBienes.reduce((acc, c) => acc + c.subtotal, 0);
  const retencionCompras = comprasBienes.reduce((acc, c) => acc + c.reteFuenteValor, 0);

  const totalRetencionesRenta = retencionRentasTrabajo + retencionHonorarios + retencionServicios + retencionCompras;
  const totalAPagarDian = totalRetencionesRenta;

  return {
    periodoMes: mes,
    anoGravable: ano,
    fechaGeneracion: new Date().toISOString().split('T')[0],
    baseRentasTrabajo,
    retencionRentasTrabajo,
    baseHonorarios,
    retencionHonorarios,
    baseServicios,
    retencionServicios,
    baseCompras,
    retencionCompras,
    totalRetencionesRenta,
    retencionIva: 0,
    totalAPagarDian,
  };
}

export interface FormularioIcaMunicipal {
  periodoBimestre: number;
  anoGravable: number;
  ingresosBrutosMunicipio: number;
  baseGravable: number;
  tarifaPorMil: number;
  impuestoIcaLiquidado: number;
  sobretasaBomberil: number;
  totalPagarIca: number;
}

/**
 * Calcula la liquidación del Impuesto de Industria y Comercio (ICA) y complementarios
 * para el Municipio de Sitionuevo (Magdalena) - CIIU 6201 (Tarifa 5.4 por mil)
 */
export function calcularIcaMunicipal(state: AppState, bimestre: number, ano: number): FormularioIcaMunicipal {
  const mesInicio = (bimestre - 1) * 2 + 1;
  const mesFin = bimestre * 2;

  const facturasPeriodo = state.facturas.filter(f => {
    const fecha = new Date(f.fecha);
    const fAno = fecha.getFullYear();
    const fMes = fecha.getMonth() + 1;
    return fAno === ano && fMes >= mesInicio && fMes <= mesFin;
  });

  const notasCreditoPeriodo = state.notasCredito.filter(nc => {
    const fecha = new Date(nc.fecha);
    const fAno = fecha.getFullYear();
    const fMes = fecha.getMonth() + 1;
    return fAno === ano && fMes >= mesInicio && fMes <= mesFin;
  });

  const brutoVentas = facturasPeriodo.reduce((acc, f) => acc + f.subtotal, 0);
  const devolucionesVentas = notasCreditoPeriodo.reduce((acc, nc) => acc + nc.subtotal, 0);
  const ingresosBrutosMunicipio = Math.max(0, brutoVentas - devolucionesVentas);
  const baseGravable = ingresosBrutosMunicipio;

  const tarifaPorMil = 5.4; // 5.4 por mil para actividades de programación y desarrollo (CIIU 6201)
  const impuestoIcaLiquidado = Math.round((baseGravable * tarifaPorMil) / 1000);
  const sobretasaBomberil = Math.round(impuestoIcaLiquidado * 0.05); // 5% de sobretasa bomberil
  const totalPagarIca = impuestoIcaLiquidado + sobretasaBomberil;

  return {
    periodoBimestre: bimestre,
    anoGravable: ano,
    ingresosBrutosMunicipio,
    baseGravable,
    tarifaPorMil,
    impuestoIcaLiquidado,
    sobretasaBomberil,
    totalPagarIca,
  };
}

