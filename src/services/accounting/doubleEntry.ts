import { 
  Factura, 
  NotaCredito, 
  NotaDebito,
  FacturaCompra, 
  DocumentoSoporte, 
  LiquidacionNomina, 
  AsientoContable, 
  AsientoLinea, 
  MovimientoTesoreria,
  ActivoFijo,
  GastoCajaMenor,
  VentaRapida
} from '../../types';

/**
 * 1. Genera asiento contable para Factura de Venta
 */
export function generarAsientoFacturaVenta(factura: Factura, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];
  const esContado = factura.formaPago === '1';
  const cuentaCobro = esContado ? '110505' : '130505';
  const nombreCobro = esContado ? 'Caja General' : 'Clientes Nacionales';

  lineas.push({
    id: `as-lin-1-${factura.id}`,
    cuentaCodigo: cuentaCobro,
    cuentaNombre: nombreCobro,
    terceroId: factura.cliente.id,
    terceroNombre: factura.cliente.razonSocial,
    detalle: `Venta s/g Fac. ${factura.numeroCompleto}`,
    debito: factura.totalPagar,
    credito: 0,
  });

  if (factura.reteFuenteValor && factura.reteFuenteValor > 0) {
    lineas.push({
      id: `as-lin-rf-${factura.id}`,
      cuentaCodigo: '135515',
      cuentaNombre: 'Anticipo Retención en la Fuente',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `ReteFuente Fac. ${factura.numeroCompleto}`,
      debito: factura.reteFuenteValor,
      credito: 0,
    });
  }

  if (factura.reteIcaValor && factura.reteIcaValor > 0) {
    lineas.push({
      id: `as-lin-ri-${factura.id}`,
      cuentaCodigo: '135518',
      cuentaNombre: 'Anticipo ReteICA',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `ReteICA Fac. ${factura.numeroCompleto}`,
      debito: factura.reteIcaValor,
      credito: 0,
    });
  }

  lineas.push({
    id: `as-lin-ing-${factura.id}`,
    cuentaCodigo: '4175',
    cuentaNombre: 'Ingresos TIC & Desarrollo de Software',
    terceroId: factura.cliente.id,
    terceroNombre: factura.cliente.razonSocial,
    detalle: `Ingreso Fac. ${factura.numeroCompleto}`,
    debito: 0,
    credito: factura.subtotal,
  });

  if (factura.totalIva && factura.totalIva > 0) {
    lineas.push({
      id: `as-lin-iva-${factura.id}`,
      cuentaCodigo: '240805',
      cuentaNombre: 'IVA Generado en Ventas (19%)',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `IVA Fac. ${factura.numeroCompleto}`,
      debito: 0,
      credito: factura.totalIva,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-fac-${factura.id}`,
    numero: siguienteNumero,
    fecha: factura.fecha,
    tipoComprobante: 'FAC',
    concepto: `Contabilización Factura Electrónica ${factura.numeroCompleto} - ${factura.cliente.razonSocial}`,
    origenTipo: 'FACTURA',
    origenId: factura.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 2. Genera asiento contable para Nota Crédito Electrónica
 */
export function generarAsientoNotaCredito(nc: NotaCredito, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  lineas.push({
    id: `as-nc-deb-ing-${nc.id}`,
    cuentaCodigo: '4175',
    cuentaNombre: 'Devolución / Ajuste Ingresos TIC',
    terceroId: nc.cliente.id,
    terceroNombre: nc.cliente.razonSocial,
    detalle: `Reversión s/g Nota Crédito ${nc.numeroCompleto}`,
    debito: nc.subtotal,
    credito: 0,
  });

  if (nc.totalIva > 0) {
    lineas.push({
      id: `as-nc-deb-iva-${nc.id}`,
      cuentaCodigo: '240805',
      cuentaNombre: 'Reversión IVA Generado',
      terceroId: nc.cliente.id,
      terceroNombre: nc.cliente.razonSocial,
      detalle: `Reversión IVA NC ${nc.numeroCompleto}`,
      debito: nc.totalIva,
      credito: 0,
    });
  }

  if (nc.reteFuenteValor > 0) {
    lineas.push({
      id: `as-nc-cred-rf-${nc.id}`,
      cuentaCodigo: '135515',
      cuentaNombre: 'Ajuste Anticipo Retención en la Fuente',
      terceroId: nc.cliente.id,
      terceroNombre: nc.cliente.razonSocial,
      detalle: `Ajuste ReteFuente NC ${nc.numeroCompleto}`,
      debito: 0,
      credito: nc.reteFuenteValor,
    });
  }

  lineas.push({
    id: `as-nc-cred-cli-${nc.id}`,
    cuentaCodigo: '130505',
    cuentaNombre: 'Clientes Nacionales',
    terceroId: nc.cliente.id,
    terceroNombre: nc.cliente.razonSocial,
    detalle: `Cancelación / Rebaja Cartera NC ${nc.numeroCompleto}`,
    debito: 0,
    credito: nc.total,
  });

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-nc-${nc.id}`,
    numero: siguienteNumero,
    fecha: nc.fecha,
    tipoComprobante: 'NOT',
    concepto: `Nota Crédito ${nc.numeroCompleto} s/g Factura ${nc.facturaNumero}`,
    origenTipo: 'NOTA_CREDITO',
    origenId: nc.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 3. Genera asiento contable para Nota Débito Electrónica
 */
export function generarAsientoNotaDebito(nd: NotaDebito, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  // Débito a Clientes (130505) aumentando la cartera
  lineas.push({
    id: `as-nd-deb-cli-${nd.id}`,
    cuentaCodigo: '130505',
    cuentaNombre: 'Clientes Nacionales',
    terceroId: nd.cliente.id,
    terceroNombre: nd.cliente.razonSocial,
    detalle: `Cargo adicional s/g Nota Débito ${nd.numeroCompleto}`,
    debito: nd.total,
    credito: 0,
  });

  // Crédito a Ingresos no operacionales / Financieros (4210) o Ingresos (4175)
  const cuentaIng = nd.motivoCodigo === '1' ? '421005' : '4175';
  const nombreIng = nd.motivoCodigo === '1' ? 'Ingresos Financieros por Intereses de Mora' : 'Ingresos Operacionales';

  lineas.push({
    id: `as-nd-cred-ing-${nd.id}`,
    cuentaCodigo: cuentaIng,
    cuentaNombre: nombreIng,
    terceroId: nd.cliente.id,
    terceroNombre: nd.cliente.razonSocial,
    detalle: nd.conceptoCobro,
    debito: 0,
    credito: nd.subtotal,
  });

  // Crédito a IVA si aplica
  if (nd.totalIva > 0) {
    lineas.push({
      id: `as-nd-cred-iva-${nd.id}`,
      cuentaCodigo: '240805',
      cuentaNombre: 'IVA Generado',
      terceroId: nd.cliente.id,
      terceroNombre: nd.cliente.razonSocial,
      detalle: `IVA Nota Débito ${nd.numeroCompleto}`,
      debito: 0,
      credito: nd.totalIva,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-nd-${nd.id}`,
    numero: siguienteNumero,
    fecha: nd.fecha,
    tipoComprobante: 'NOT',
    concepto: `Nota Débito ${nd.numeroCompleto} s/g Factura ${nd.facturaNumero} - ${nd.conceptoCobro}`,
    origenTipo: 'NOTA_DEBITO',
    origenId: nd.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 4. Genera asiento contable para Factura de Compra
 */
export function generarAsientoCompra(compra: FacturaCompra, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  lineas.push({
    id: `as-comp-deb-gasto-${compra.id}`,
    cuentaCodigo: compra.cuentaGastoPuc || '513550',
    cuentaNombre: 'Servicios Cloud / Gastos Operacionales',
    terceroId: compra.proveedor.id,
    terceroNombre: compra.proveedor.razonSocial,
    detalle: `Gasto s/g Factura ${compra.numeroFacturaProveedor}`,
    debito: compra.subtotal,
    credito: 0,
  });

  if (compra.ivaValor > 0) {
    lineas.push({
      id: `as-comp-deb-iva-${compra.id}`,
      cuentaCodigo: '240810',
      cuentaNombre: 'IVA Descontable en Compras y Servicios',
      terceroId: compra.proveedor.id,
      terceroNombre: compra.proveedor.razonSocial,
      detalle: `IVA Descontable Fac. ${compra.numeroFacturaProveedor}`,
      debito: compra.ivaValor,
      credito: 0,
    });
  }

  if (compra.reteFuenteValor > 0) {
    lineas.push({
      id: `as-comp-cred-rf-${compra.id}`,
      cuentaCodigo: '236525',
      cuentaNombre: 'Retención en la Fuente por Pagar (4%)',
      terceroId: compra.proveedor.id,
      terceroNombre: compra.proveedor.razonSocial,
      detalle: `Retención practicada Fac. ${compra.numeroFacturaProveedor}`,
      debito: 0,
      credito: compra.reteFuenteValor,
    });
  }

  if (compra.reteIcaValor > 0) {
    lineas.push({
      id: `as-comp-cred-ri-${compra.id}`,
      cuentaCodigo: '2368',
      cuentaNombre: 'Impuesto de Industria y Comercio Retenido',
      terceroId: compra.proveedor.id,
      terceroNombre: compra.proveedor.razonSocial,
      detalle: `ReteICA practicado Fac. ${compra.numeroFacturaProveedor}`,
      debito: 0,
      credito: compra.reteIcaValor,
    });
  }

  lineas.push({
    id: `as-comp-cred-prov-${compra.id}`,
    cuentaCodigo: '220505',
    cuentaNombre: 'Proveedores Nacionales',
    terceroId: compra.proveedor.id,
    terceroNombre: compra.proveedor.razonSocial,
    detalle: `Causación CxP Fac. ${compra.numeroFacturaProveedor}`,
    debito: 0,
    credito: compra.totalPagar,
  });

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-comp-${compra.id}`,
    numero: siguienteNumero,
    fecha: compra.fecha,
    tipoComprobante: 'COM',
    concepto: `Causación Compra #${compra.numeroFacturaProveedor} - ${compra.proveedor.razonSocial}`,
    origenTipo: 'COMPRA',
    origenId: compra.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 5. Genera asiento contable para Nómina INTEGRAL con Provisiones Patronales y Parafiscales
 */
export function generarAsientoNomina(nomina: LiquidacionNomina, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  // --- DÉBITOS DE GASTOS DE PERSONAL ---
  // 1. Sueldo Básico
  lineas.push({
    id: `as-nom-deb-sueldo-${nomina.id}`,
    cuentaCodigo: '510506',
    cuentaNombre: 'Sueldos del Personal',
    terceroNombre: nomina.empleadoNombre,
    detalle: `Sueldo devengado ${nomina.cargo} (${nomina.diasTrabajados} d)`,
    debito: nomina.sueldoBasicoDevengado,
    credito: 0,
  });

  // 2. Auxilio de Transporte
  if (nomina.auxilioTransporteDevengado > 0) {
    lineas.push({
      id: `as-nom-deb-trans-${nomina.id}`,
      cuentaCodigo: '510527',
      cuentaNombre: 'Auxilio Legal de Transporte',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Auxilio transporte ${nomina.periodoMes}/${nomina.periodoAnio}`,
      debito: nomina.auxilioTransporteDevengado,
      credito: 0,
    });
  }

  // 3. Horas Extras y Recargos
  const totalHorasExtras = (nomina.valorHorasExtrasDiurnas || 0) + 
                           (nomina.valorHorasExtrasNocturnas || 0) + 
                           (nomina.valorHorasExtrasFestivas || 0) + 
                           (nomina.valorRecargoNocturno || 0);
  if (totalHorasExtras > 0) {
    lineas.push({
      id: `as-nom-deb-he-${nomina.id}`,
      cuentaCodigo: '510515',
      cuentaNombre: 'Horas Extras y Recargos Nocturnos',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Novedades horas extras y recargos`,
      debito: totalHorasExtras,
      credito: 0,
    });
  }

  // 4. Provisiones Prestaciones Sociales (Gasto Patronal)
  if (nomina.provisionCesantias > 0) {
    lineas.push({
      id: `as-nom-deb-ces-${nomina.id}`,
      cuentaCodigo: '510530',
      cuentaNombre: 'Gasto Cesantías (8.33%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Provisión Cesantías 8.33%`,
      debito: nomina.provisionCesantias,
      credito: 0,
    });
    lineas.push({
      id: `as-nom-deb-intces-${nomina.id}`,
      cuentaCodigo: '510533',
      cuentaNombre: 'Gasto Intereses sobre Cesantías (1%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Provisión Intereses Cesantías 1%`,
      debito: nomina.provisionInteresesCesantias,
      credito: 0,
    });
  }

  if (nomina.provisionPrima > 0) {
    lineas.push({
      id: `as-nom-deb-prima-${nomina.id}`,
      cuentaCodigo: '510536',
      cuentaNombre: 'Gasto Prima de Servicios (8.33%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Provisión Prima de Servicios 8.33%`,
      debito: nomina.provisionPrima,
      credito: 0,
    });
  }

  if (nomina.provisionVacaciones > 0) {
    lineas.push({
      id: `as-nom-deb-vac-${nomina.id}`,
      cuentaCodigo: '510539',
      cuentaNombre: 'Gasto Vacaciones (4.17%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Provisión Vacaciones 4.17%`,
      debito: nomina.provisionVacaciones,
      credito: 0,
    });
  }

  // 5. Seguridad Social & Parafiscales Empleador (Gasto)
  if (nomina.valorArl > 0) {
    lineas.push({
      id: `as-nom-deb-arl-${nomina.id}`,
      cuentaCodigo: '510568',
      cuentaNombre: 'Gasto ARL (Riesgo Laboral)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Aporte ARL empleador`,
      debito: nomina.valorArl,
      credito: 0,
    });
  }

  if (nomina.valorCajaCompensacion > 0) {
    lineas.push({
      id: `as-nom-deb-caja-${nomina.id}`,
      cuentaCodigo: '510572',
      cuentaNombre: 'Gasto Aportes Caja de Compensación (4%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Aporte Caja de Compensación Familiar 4%`,
      debito: nomina.valorCajaCompensacion,
      credito: 0,
    });
  }

  // --- CRÉDITOS: DEDUCCIONES EMPLEADO, PROVISIONES Y NETO A PAGAR ---
  // Deducción Salud 4% empleado
  lineas.push({
    id: `as-nom-cred-salud-${nomina.id}`,
    cuentaCodigo: '237005',
    cuentaNombre: 'Aportes a EPS (4% Empleado)',
    terceroNombre: nomina.empleadoNombre,
    detalle: `Aporte empleado Salud 4%`,
    debito: 0,
    credito: nomina.deduccionSalud4Porc,
  });

  // Deducción Pensión 4% empleado + FSP si aplica
  const pensionTotal = nomina.deduccionPension4Porc + (nomina.fspValor || 0);
  lineas.push({
    id: `as-nom-cred-pens-${nomina.id}`,
    cuentaCodigo: '238030',
    cuentaNombre: 'Fondos de Pensiones y Cesantías (4% + FSP)',
    terceroNombre: nomina.empleadoNombre,
    detalle: `Aporte empleado Pensión ${nomina.fspValor ? '+ FSP 1%' : ''}`,
    debito: 0,
    credito: pensionTotal,
  });

  // Neto a transferir al trabajador
  lineas.push({
    id: `as-nom-cred-salarios-${nomina.id}`,
    cuentaCodigo: '250505',
    cuentaNombre: 'Salarios por Pagar al Personal',
    terceroNombre: nomina.empleadoNombre,
    detalle: `Neto nómina transferible al empleado`,
    debito: 0,
    credito: nomina.netoPagar,
  });

  // Pasivos Estimados / Provisiones Patronales
  if (nomina.provisionCesantias > 0) {
    lineas.push({
      id: `as-nom-cred-pas-ces-${nomina.id}`,
      cuentaCodigo: '261005',
      cuentaNombre: 'Provisión para Cesantías',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo estimado cesantías`,
      debito: 0,
      credito: nomina.provisionCesantias,
    });
    lineas.push({
      id: `as-nom-cred-pas-intces-${nomina.id}`,
      cuentaCodigo: '261010',
      cuentaNombre: 'Provisión para Intereses sobre Cesantías',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo estimado intereses cesantías`,
      debito: 0,
      credito: nomina.provisionInteresesCesantias,
    });
  }

  if (nomina.provisionPrima > 0) {
    lineas.push({
      id: `as-nom-cred-pas-prima-${nomina.id}`,
      cuentaCodigo: '261020',
      cuentaNombre: 'Provisión para Prima de Servicios',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo estimado prima de servicios`,
      debito: 0,
      credito: nomina.provisionPrima,
    });
  }

  if (nomina.provisionVacaciones > 0) {
    lineas.push({
      id: `as-nom-cred-pas-vac-${nomina.id}`,
      cuentaCodigo: '261015',
      cuentaNombre: 'Provisión para Vacaciones',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo estimado vacaciones`,
      debito: 0,
      credito: nomina.provisionVacaciones,
    });
  }

  if (nomina.valorArl > 0) {
    lineas.push({
      id: `as-nom-cred-pas-arl-${nomina.id}`,
      cuentaCodigo: '237006',
      cuentaNombre: 'Aportes a ARL por Pagar',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo ARL`,
      debito: 0,
      credito: nomina.valorArl,
    });
  }

  if (nomina.valorCajaCompensacion > 0) {
    lineas.push({
      id: `as-nom-cred-pas-caja-${nomina.id}`,
      cuentaCodigo: '237010',
      cuentaNombre: 'Aportes Caja de Compensación por Pagar (4%)',
      terceroNombre: nomina.empleadoNombre,
      detalle: `Pasivo parafiscal caja de compensación`,
      debito: 0,
      credito: nomina.valorCajaCompensacion,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-nom-${nomina.id}`,
    numero: siguienteNumero,
    fecha: nomina.fechaLiquidacion,
    tipoComprobante: 'NOM',
    concepto: `Liquidación Nómina Integral ${nomina.empleadoNombre} (Neto + Provisiones) - ${nomina.periodoMes}/${nomina.periodoAnio}`,
    origenTipo: 'NOMINA',
    origenId: nomina.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

export interface OpcionDistribucionCierre {
  aplicarDistribucion: boolean;
  porcentajeEmpresa: number; // Ej. 60
  porcentajeSocios: number; // Ej. 40
  accionistas: Array<{ id: string; nombreCompleto: string; acciones: number; porcentajeParticipacion: number }>;
}

/**
 * 6. Genera asiento de Cierre Contable Anual (31 de Diciembre)
 * Con soporte opcional de distribución estatutaria (60% Reserva/Empresa • 40% Dividendos por Accionista).
 */
export function generarAsientoCierreAnual(
  cuentasIngresos: Array<{ codigo: string; nombre: string; saldo: number }>,
  cuentasGastosYCostos: Array<{ codigo: string; nombre: string; saldo: number }>,
  siguienteNumero: number,
  ano: number,
  distribucion?: OpcionDistribucionCierre
): AsientoContable {
  const lineas: AsientoLinea[] = [];

  const totalIngresos = cuentasIngresos.reduce((acc, c) => acc + c.saldo, 0);
  const totalGastosYCostos = cuentasGastosYCostos.reduce((acc, c) => acc + c.saldo, 0);
  const utilidadNeta = totalIngresos - totalGastosYCostos;

  // 1. Cancelar Ingresos (Débito)
  cuentasIngresos.forEach((c, idx) => {
    lineas.push({
      id: `cie-deb-ing-${idx}`,
      cuentaCodigo: c.codigo,
      cuentaNombre: c.nombre,
      detalle: `Cancelación cuenta de ingresos al 31 de diciembre`,
      debito: c.saldo,
      credito: 0,
    });
  });

  // 2. Cancelar Gastos y Costos (Crédito)
  cuentasGastosYCostos.forEach((c, idx) => {
    lineas.push({
      id: `cie-cred-gas-${idx}`,
      cuentaCodigo: c.codigo,
      cuentaNombre: c.nombre,
      detalle: `Cancelación cuenta de gastos/costos al 31 de diciembre`,
      debito: 0,
      credito: c.saldo,
    });
  });

  // 3. Trasladar Utilidad o Pérdida a Patrimonio (Clase 3) o Distribución Estatutaria 60/40
  if (utilidadNeta > 0 && distribucion?.aplicarDistribucion && distribucion.accionistas.length > 0) {
    const pctEmp = Math.max(0, Math.min(100, distribucion.porcentajeEmpresa));
    const valorEmpresa = Math.round(utilidadNeta * (pctEmp / 100));
    const valorTotalSocios = utilidadNeta - valorEmpresa;

    if (valorEmpresa > 0) {
      lineas.push({
        id: `cie-cred-pat-empresa`,
        cuentaCodigo: '330515',
        cuentaNombre: `Reserva Estatutaria Empresarial (${pctEmp}%)`,
        detalle: `Capitalización / liquidez retenida por la empresa cierre ${ano}`,
        debito: 0,
        credito: valorEmpresa,
      });
    }

    const totalAcciones = distribucion.accionistas.reduce((s, a) => s + Number(a.acciones || 0), 0);
    let acumuladoSocios = 0;

    distribucion.accionistas.forEach((acc, idx) => {
      const esUltimo = idx === distribucion.accionistas.length - 1;
      const fraccion = totalAcciones > 0
        ? Number(acc.acciones || 0) / totalAcciones
        : Number(acc.porcentajeParticipacion || 0) / 100;
      const montoSocio = esUltimo
        ? Math.max(0, valorTotalSocios - acumuladoSocios)
        : Math.round(valorTotalSocios * fraccion);
      acumuladoSocios += montoSocio;

      if (montoSocio > 0) {
        lineas.push({
          id: `cie-cred-div-${acc.id}`,
          cuentaCodigo: '236005',
          cuentaNombre: 'Dividendos y Participaciones Decretadas',
          terceroId: acc.id,
          terceroNombre: acc.nombreCompleto,
          detalle: `Participación ${Number(acc.porcentajeParticipacion || fraccion * 100).toFixed(2)}% del ${distribucion.porcentajeSocios}% a distribuir (${ano})`,
          debito: 0,
          credito: montoSocio,
        });
      }
    });
  } else if (utilidadNeta >= 0) {
    lineas.push({
      id: `cie-cred-pat-utilidad`,
      cuentaCodigo: '360505',
      cuentaNombre: 'Utilidad Neta del Ejercicio',
      detalle: `Resultado del ejercicio fiscal ${ano} (Utilidad)`,
      debito: 0,
      credito: utilidadNeta,
    });
  } else {
    lineas.push({
      id: `cie-deb-pat-perdida`,
      cuentaCodigo: '361005',
      cuentaNombre: 'Pérdida del Ejercicio',
      detalle: `Resultado del ejercicio fiscal ${ano} (Pérdida)`,
      debito: Math.abs(utilidadNeta),
      credito: 0,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-cierre-${ano}`,
    numero: siguienteNumero,
    fecha: `${ano}-12-31`,
    tipoComprobante: 'CIE',
    concepto: `Asiento de Cierre Contable y Fiscal Anual al 31 de Diciembre del Año ${ano}`,
    origenTipo: 'CIERRE_ANUAL',
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 7. Genera asiento contable para Depreciación Mensual de Activos Fijos
 */
export function generarAsientoDepreciacion(
  activos: ActivoFijo[],
  siguienteNumero: number,
  fecha: string
): AsientoContable {
  const lineas: AsientoLinea[] = [];
  let totalDepreciacion = 0;

  activos.forEach(a => {
    if (a.saldoEnLibros > 0 && a.vidaUtilMeses > 0) {
      const depreciacionMensual = Math.round(a.costoHistorico / a.vidaUtilMeses);
      totalDepreciacion += depreciacionMensual;

      lineas.push({
        id: `as-dep-deb-${a.id}`,
        cuentaCodigo: a.categoria === 'EQUIPO_COMPUTO' ? '516035' : '516020',
        cuentaNombre: `Gasto Depreciación ${a.nombre}`,
        detalle: `Depreciación mensual ${a.codigo}`,
        debito: depreciacionMensual,
        credito: 0,
      });

      lineas.push({
        id: `as-dep-cred-${a.id}`,
        cuentaCodigo: '159220',
        cuentaNombre: `Depreciación Acumulada Equipos de Cómputo`,
        detalle: `Amortización acumulada ${a.codigo}`,
        debito: 0,
        credito: depreciacionMensual,
      });
    }
  });

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-dep-${Date.now()}`,
    numero: siguienteNumero,
    fecha,
    tipoComprobante: 'AJU',
    concepto: `Causación Mensual de Depreciación en Línea Recta de Activos Fijos`,
    origenTipo: 'DEPRECIACION',
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 8. Asientos de Tesorería y Documento Soporte
 */
export function generarAsientoDocumentoSoporte(doc: DocumentoSoporte, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  lineas.push({
    id: `as-ds-deb-${doc.id}`,
    cuentaCodigo: doc.cuentaGastoPuc || '513530',
    cuentaNombre: 'Honorarios / Servicios Técnicos Personas Naturales',
    terceroId: doc.proveedor.id,
    terceroNombre: doc.proveedor.razonSocial,
    detalle: `Doc. Soporte ${doc.numeroCompleto}: ${doc.descripcionServicio}`,
    debito: doc.valorBruto,
    credito: 0,
  });

  if (doc.valorReteFuente > 0) {
    lineas.push({
      id: `as-ds-cred-rf-${doc.id}`,
      cuentaCodigo: '236515',
      cuentaNombre: 'Retención en la Fuente Honorarios',
      terceroId: doc.proveedor.id,
      terceroNombre: doc.proveedor.razonSocial,
      detalle: `Retención Doc. Soporte ${doc.numeroCompleto}`,
      debito: 0,
      credito: doc.valorReteFuente,
    });
  }

  lineas.push({
    id: `as-ds-cred-cxp-${doc.id}`,
    cuentaCodigo: '2335',
    cuentaNombre: 'Costos y Gastos por Pagar',
    terceroId: doc.proveedor.id,
    terceroNombre: doc.proveedor.razonSocial,
    detalle: `Neto a pagar Doc. Soporte ${doc.numeroCompleto}`,
    debito: 0,
    credito: doc.valorNetoPagar,
  });

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-ds-${doc.id}`,
    numero: siguienteNumero,
    fecha: doc.fecha,
    tipoComprobante: 'COM',
    concepto: `Documento Soporte ${doc.numeroCompleto} - ${doc.proveedor.razonSocial}`,
    origenTipo: 'COMPRA',
    origenId: doc.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

export function generarAsientoTesoreria(mov: MovimientoTesoreria, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [];

  const getNombreCuentaTes = (codigo: string) => {
    if (codigo.startsWith('1110')) return 'Bancos Nacionales';
    if (codigo === '110510') return 'Cajas Menores';
    if (codigo === '152405' || codigo === '1524') return 'Equipo de Oficina / Impresoras';
    if (codigo === '152805' || codigo === '1528') return 'Equipo de Computación y Comunicación';
    if (codigo.startsWith('15')) return 'Propiedad, Planta y Equipo (Activo Fijo)';
    return 'Caja General';
  };

  const nombreCuentaTes = getNombreCuentaTes(mov.cuentaBancariaOCaja || '110505');
  const etiquetaDoc = mov.consecutivoTipo || (mov.tipo === 'RECIBO_CAJA' ? `RC-${mov.numero}` : `CE-${mov.numero}`);

  if (mov.tipo === 'RECIBO_CAJA') {
    // 1. Débito a la cuenta receptora del dinero o bien en especie (Caja, Bancos, o Activo Fijo 15xx)
    lineas.push({
      id: `as-tes-deb-${mov.id}`,
      cuentaCodigo: mov.cuentaBancariaOCaja || '110505',
      cuentaNombre: nombreCuentaTes,
      terceroId: mov.terceroId,
      terceroNombre: mov.terceroNombre,
      detalle: `${etiquetaDoc}: ${mov.concepto}`,
      debito: mov.valor,
      credito: 0,
    });

    // 2. Crédito a la cuenta de contrapartida según clasificador inteligente
    let codigoContra = mov.cuentaContrapartida || (mov.facturaAfectadaId ? '130505' : '130505');
    let nombreContra = 'Clientes Nacionales';

    if (mov.motivoIngreso === 'COMPROMISO_SOCIO' || mov.motivoIngreso === 'APORTE_ESPECIE' || codigoContra.startsWith('3105') || codigoContra.startsWith('3115')) {
      codigoContra = codigoContra || '310505';
      nombreContra = codigoContra.startsWith('3115')
        ? 'Aportes Sociales (Cuotas o Partes de Interés)'
        : 'Capital Autorizado, Suscrito y Pagado (Aporte de Socios)';
    } else if (mov.motivoIngreso === 'PRESTAMO_SOCIO' || codigoContra.startsWith('2355')) {
      codigoContra = codigoContra || '235505';
      nombreContra = 'Deudas con Accionistas o Socios';
    } else if (mov.motivoIngreso === 'PRESTAMO' || codigoContra.startsWith('2105') || codigoContra.startsWith('2380')) {
      codigoContra = codigoContra || '210505';
      nombreContra = 'Obligaciones Financieras / Préstamos Recibidos';
    } else if (mov.motivoIngreso === 'ANTICIPO' || codigoContra.startsWith('2805')) {
      codigoContra = codigoContra || '280505';
      nombreContra = 'Anticipos y Avances Recibidos de Clientes';
    } else if (mov.motivoIngreso === 'RENDIMIENTO' || codigoContra.startsWith('4210')) {
      codigoContra = codigoContra || '421005';
      nombreContra = 'Intereses y Rendimientos Financieros';
    } else if (mov.motivoIngreso === 'TRASLADO_CAJA') {
      codigoContra = codigoContra || '111005';
      nombreContra = getNombreCuentaTes(codigoContra);
    } else if (codigoContra.startsWith('41')) {
      nombreContra = 'Ingresos Operacionales por Ventas';
    } else if (codigoContra.startsWith('42')) {
      nombreContra = 'Otros Ingresos No Operacionales';
    }

    lineas.push({
      id: `as-tes-cred-${mov.id}`,
      cuentaCodigo: codigoContra,
      cuentaNombre: nombreContra,
      terceroId: mov.terceroId,
      terceroNombre: mov.terceroNombre,
      detalle: `Contrapartida ${etiquetaDoc}: ${mov.concepto}`,
      debito: 0,
      credito: mov.valor,
    });
  } else {
    // COMPROBANTE DE EGRESO
    let codigoContra = mov.cuentaContrapartida || '220505';
    let nombreContra = 'Proveedores Nacionales / Gastos';

    if (codigoContra.startsWith('5110')) {
      nombreContra = 'Honorarios Profesionales (Contador / Legal / Firma)';
    } else if (codigoContra.startsWith('5140')) {
      nombreContra = 'Gastos Legales, Notaría y Cámara de Comercio';
    } else if (codigoContra.startsWith('5145')) {
      nombreContra = 'Mantenimiento y Reparaciones';
    } else if (codigoContra.startsWith('51') || codigoContra.startsWith('52')) {
      nombreContra = 'Gastos Operacionales de Administración';
    } else if (codigoContra.startsWith('2335')) {
      nombreContra = 'Costos y Gastos por Pagar';
    } else if (codigoContra === '110510') {
      nombreContra = 'Fondo Fijo de Caja Menor (Apertura/Reembolso)';
    } else if (codigoContra.startsWith('1355')) {
      nombreContra = 'Anticipos a Proveedores / Contratistas';
    }

    const tpSuffix = mov.tarjetaProfesional ? ` (T.P. ${mov.tarjetaProfesional})` : '';
    const valorRet = Number(mov.valorRetefuente || 0);
    const valorNeto = Math.max(0, Number(mov.valor) - valorRet);

    lineas.push({
      id: `as-egr-deb-${mov.id}`,
      cuentaCodigo: codigoContra,
      cuentaNombre: nombreContra,
      terceroId: mov.terceroId,
      terceroNombre: mov.terceroNombre,
      detalle: `Pago ${etiquetaDoc}: ${mov.concepto}${tpSuffix}`,
      debito: mov.valor,
      credito: 0,
    });

    if (valorRet > 0) {
      const cuentaRet = codigoContra.startsWith('5110')
        ? '236515'
        : codigoContra.startsWith('5135') || codigoContra.startsWith('5145')
          ? '236525'
          : '236540';
      const nombreRet = cuentaRet === '236515'
        ? `Retención en Honorarios (${mov.porcentajeRetefuente || 10}%)`
        : cuentaRet === '236525'
          ? `Retención en Servicios (${mov.porcentajeRetefuente || 4}%)`
          : `Retención en la Fuente (${mov.porcentajeRetefuente || 2.5}%)`;

      lineas.push({
        id: `as-egr-ret-${mov.id}`,
        cuentaCodigo: cuentaRet,
        cuentaNombre: nombreRet,
        terceroId: mov.terceroId,
        terceroNombre: mov.terceroNombre,
        detalle: `Retención practicada ${etiquetaDoc}${tpSuffix}`,
        debito: 0,
        credito: valorRet,
      });
    }

    lineas.push({
      id: `as-egr-cred-${mov.id}`,
      cuentaCodigo: mov.cuentaBancariaOCaja || '111005',
      cuentaNombre: nombreCuentaTes,
      terceroId: mov.terceroId,
      terceroNombre: mov.terceroNombre,
      detalle: `Desembolso neto ${etiquetaDoc}${tpSuffix}`,
      debito: 0,
      credito: valorNeto,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-tes-${mov.id}`,
    numero: siguienteNumero,
    fecha: mov.fecha,
    tipoComprobante: mov.tipo === 'RECIBO_CAJA' ? 'ING' : 'EGR',
    concepto: `${etiquetaDoc} - ${mov.terceroNombre} (${mov.concepto})`,
    origenTipo: 'PAGO',
    origenId: mov.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

/**
 * 6. Genera asiento contable inmediato para Ingreso Rápido / Participación (%)
 * Debita Caja General (110505) o Caja Menor (110510) por el valor neto ingresado (ej. 30%)
 * y acredita directamente Ingresos / Participaciones (429505 / 417515) sin enviarlo a la DIAN,
 * o usa cuenta puente 280510 solo si es explícitamente reportable a DIAN.
 */
export function generarAsientoVentaRapida(venta: VentaRapida, siguienteNumero: number): AsientoContable {
  const nombreCaja = venta.cuentaDestinoPuc === '110510' ? 'Cajas Menores' : 'Caja General';
  const esSoloInterno = venta.reportableDian === false || venta.estado === 'REGISTRADO_INTERNO';
  const cuentaCred = esSoloInterno
    ? (venta.cuentaIngresoPuc || '429505')
    : '280510';
  const nombreCred = esSoloInterno
    ? (cuentaCred.startsWith('4175')
      ? 'Servicios de Impresión, Copias y Participaciones Menores'
      : 'Otros Ingresos / Participaciones Internas (No DIAN)')
    : 'Ingresos Menudeo POS Pendientes de Consolidación DIAN';
  const pctTexto = venta.porcentajeParticipacion ? ` (${venta.porcentajeParticipacion}% participación)` : '';

  const lineas: AsientoLinea[] = [
    {
      id: `as-vr-deb-${venta.id}`,
      cuentaCodigo: venta.cuentaDestinoPuc,
      cuentaNombre: nombreCaja,
      terceroNombre: esSoloInterno ? 'INGRESO INTERNO / PARTICIPACIÓN' : 'CONSUMIDOR FINAL (Menudeo)',
      detalle: `Reporte Ingreso #${venta.numeroTicket}: ${venta.concepto}${pctTexto}`,
      debito: venta.total,
      credito: 0,
    },
    {
      id: `as-vr-cred-${venta.id}`,
      cuentaCodigo: cuentaCred,
      cuentaNombre: nombreCred,
      terceroNombre: esSoloInterno ? 'INGRESO INTERNO / PARTICIPACIÓN' : 'CONSUMIDOR FINAL (Menudeo)',
      detalle: `Contrapartida Ingreso #${venta.numeroTicket}: ${venta.concepto}${pctTexto}`,
      debito: 0,
      credito: venta.total,
    },
  ];

  return {
    id: `asiento-vr-${venta.id}`,
    numero: siguienteNumero,
    fecha: venta.fecha,
    tipoComprobante: 'ING',
    concepto: `Ingreso Rápido #${venta.numeroTicket} - ${venta.concepto}${pctTexto}`,
    origenTipo: 'PAGO',
    origenId: venta.id,
    lineas,
    totalDebito: Number(venta.total.toFixed(2)),
    totalCredito: Number(venta.total.toFixed(2)),
    balanceado: true,
  };
}

/**
 * 7. Genera asiento de consolidación de Ventas Rápidas a Factura Electrónica DIAN (222222222222)
 * Cancela cuenta puente 280510 y reconoce el Ingreso Operacional oficial (417515) + IVA (240805).
 */
export function generarAsientoConsolidacionPos(factura: Factura, siguienteNumero: number): AsientoContable {
  const lineas: AsientoLinea[] = [
    {
      id: `as-pos-deb-${factura.id}`,
      cuentaCodigo: '280510',
      cuentaNombre: 'Ingresos Menudeo POS Pendientes de Consolidación DIAN',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `Cierre puente POS por Factura Consolidada ${factura.numeroCompleto}`,
      debito: factura.totalPagar,
      credito: 0,
    },
    {
      id: `as-pos-cred-ing-${factura.id}`,
      cuentaCodigo: '417515',
      cuentaNombre: 'Servicios de Impresión, Copias y Ventas Menudeo POS',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `Ingreso consolidado DIAN ${factura.numeroCompleto}`,
      debito: 0,
      credito: factura.subtotal,
    },
  ];

  if (factura.totalIva > 0) {
    lineas.push({
      id: `as-pos-cred-iva-${factura.id}`,
      cuentaCodigo: '240805',
      cuentaNombre: 'IVA Generado en Ventas',
      terceroId: factura.cliente.id,
      terceroNombre: factura.cliente.razonSocial,
      detalle: `IVA consolidado ${factura.numeroCompleto}`,
      debito: 0,
      credito: factura.totalIva,
    });
  }

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-pos-${factura.id}`,
    numero: siguienteNumero,
    fecha: factura.fecha,
    tipoComprobante: 'FAC',
    concepto: `Consolidación DIAN Menudeo ${factura.numeroCompleto} - Consumidor Final (222222222222)`,
    origenTipo: 'FACTURA',
    origenId: factura.id,
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}

export function generarAsientoReembolsoCajaMenor(
  gastos: GastoCajaMenor[],
  siguienteNumero: number,
  cuentaBanco: string = '111005',
  fecha: string = new Date().toISOString().slice(0, 10)
): AsientoContable {
  const lineas: AsientoLinea[] = [];
  let totalReembolso = 0;

  gastos.forEach((g, index) => {
    totalReembolso += g.valor;
    let nombreGasto = 'Gasto Operacional Caja Menor';
    if (g.cuentaGastoPuc === '513540') nombreGasto = 'Transportes, Fletes y Acarreos (Taxis)';
    else if (g.cuentaGastoPuc === '513555') nombreGasto = 'Aseo y Cafetería';
    else if (g.cuentaGastoPuc === '519530') nombreGasto = 'Útiles, Papelería y Fotocopias';
    else if (g.cuentaGastoPuc === '519595') nombreGasto = 'Gastos Menores Diversos';

    lineas.push({
      id: `as-rcm-deb-${g.id || index}`,
      cuentaCodigo: g.cuentaGastoPuc || '519595',
      cuentaNombre: nombreGasto,
      terceroNombre: g.proveedor,
      detalle: `Vale #${g.numeroVale}: ${g.concepto}`,
      debito: g.valor,
      credito: 0,
    });
  });

  const nombreCuentaDesembolso =
    cuentaBanco === '110505'
      ? 'Caja General (Desembolso Reintegro Caja Menor)'
      : 'Bancos Nacionales (Desembolso Reintegro Caja Menor)';

  lineas.push({
    id: `as-rcm-cred-banco`,
    cuentaCodigo: cuentaBanco,
    cuentaNombre: nombreCuentaDesembolso,
    detalle: `Reembolso y legalización de ${gastos.length} vales de Caja Menor`,
    debito: 0,
    credito: totalReembolso,
  });

  const totalDebito = lineas.reduce((acc, l) => acc + l.debito, 0);
  const totalCredito = lineas.reduce((acc, l) => acc + l.credito, 0);

  return {
    id: `asiento-rcm-${Date.now()}`,
    numero: siguienteNumero,
    fecha,
    tipoComprobante: 'EGR',
    concepto: `Legalización y Reembolso de Caja Menor (${gastos.length} vales) - Total $${totalReembolso.toLocaleString('es-CO')}`,
    origenTipo: 'PAGO',
    lineas,
    totalDebito: Number(totalDebito.toFixed(2)),
    totalCredito: Number(totalCredito.toFixed(2)),
    balanceado: Math.abs(totalDebito - totalCredito) < 0.05,
  };
}
