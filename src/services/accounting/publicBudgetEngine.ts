import { AsientoContable, AsientoLinea } from '../../types';
import {
  RubroCCPET,
  CDP,
  RP,
  ObligacionPresupuestal,
  OrdenPagoPublica,
  CuentaBancariaPublica,
  RegistroPAC,
  LiquidacionRentaMunicipal,
  TipoRentaMunicipal,
} from '../../types/publicSector';

export function calcularDisponibleRubro(rubro: RubroCCPET): number {
  return Math.max(0, rubro.apropiacionDefinitiva - rubro.valorCDP);
}

export function validarExpedicionCDP(
  rubro: RubroCCPET | undefined,
  valorSolicitado: number
): { ok: boolean; error?: string } {
  if (!rubro) return { ok: false, error: 'Selecciona un rubro CCPET de gasto válido.' };
  if (rubro.tipo !== 'GASTO') return { ok: false, error: 'Solo se expiden CDP sobre rubros CCPET de GASTO.' };
  if (valorSolicitado <= 0) return { ok: false, error: 'El valor del CDP debe ser mayor a cero.' };
  const disponible = calcularDisponibleRubro(rubro);
  if (valorSolicitado > disponible) {
    return {
      ok: false,
      error: `Saldo presupuestal insuficiente en ${rubro.codigoCCPET}. Disponible: $${disponible.toLocaleString('es-CO')}.`,
    };
  }
  return { ok: true };
}

export function validarExpedicionRP(
  cdp: CDP | undefined,
  valorRegistro: number
): { ok: boolean; error?: string } {
  if (!cdp) return { ok: false, error: 'Todo Registro Presupuestal (RP) exige vincular un CDP vigente.' };
  if (cdp.estado === 'ANULADO') return { ok: false, error: `El CDP ${cdp.numero} está anulado.` };
  if (valorRegistro <= 0) return { ok: false, error: 'El valor del RP debe ser mayor a cero.' };
  if (valorRegistro > cdp.saldoDisponible) {
    return {
      ok: false,
      error: `El valor supera el saldo disponible del CDP ${cdp.numero} ($${cdp.saldoDisponible.toLocaleString('es-CO')}).`,
    };
  }
  return { ok: true };
}

export function validarObligacionPresupuestal(
  rp: RP | undefined,
  valorBruto: number
): { ok: boolean; error?: string } {
  if (!rp) return { ok: false, error: 'Toda Obligación exige vincular un RP vigente.' };
  if (rp.estado === 'ANULADO') return { ok: false, error: `El RP ${rp.numero} está anulado.` };
  if (valorBruto <= 0) return { ok: false, error: 'El valor de la obligación debe ser mayor a cero.' };
  if (valorBruto > rp.saldoPorObligar) {
    return {
      ok: false,
      error: `El valor excede el saldo por obligar del RP ${rp.numero} ($${rp.saldoPorObligar.toLocaleString('es-CO')}).`,
    };
  }
  return { ok: true };
}

export function validarOrdenPagoPublica(params: {
  obligacion?: ObligacionPresupuestal;
  cuenta?: CuentaBancariaPublica;
  pacMes?: RegistroPAC;
  valorGirado: number;
}): { ok: boolean; error?: string } {
  const { obligacion, cuenta, pacMes, valorGirado } = params;
  if (!obligacion) return { ok: false, error: 'Selecciona una Obligación Presupuestal pendiente.' };
  if (valorGirado <= 0) return { ok: false, error: 'El valor a girar debe ser mayor a cero.' };
  if (valorGirado > obligacion.saldoPorPagar) {
    return {
      ok: false,
      error: `El giro excede el saldo por pagar de ${obligacion.numero} ($${obligacion.saldoPorPagar.toLocaleString('es-CO')}).`,
    };
  }
  if (!cuenta) return { ok: false, error: 'Selecciona la cuenta bancaria correspondiente a la fuente.' };
  if (cuenta.fuente !== obligacion.fuente) {
    return {
      ok: false,
      error: `Inconsistencia de fuente: la obligación es ${obligacion.fuente} y la cuenta bancaria es ${cuenta.fuente}.`,
    };
  }
  if (valorGirado > cuenta.saldoDisponible) {
    return {
      ok: false,
      error: `Saldo insuficiente en cuenta ${cuenta.banco} ($${cuenta.saldoDisponible.toLocaleString('es-CO')}).`,
    };
  }
  if (pacMes) {
    const pacDisponible = Math.max(0, pacMes.cupoProgramado - pacMes.valorEjecutado);
    if (valorGirado > pacDisponible) {
      return {
        ok: false,
        error: `PAC insuficiente para el mes ${pacMes.mes} en fuente ${pacMes.fuente}. Disponible PAC: $${pacDisponible.toLocaleString('es-CO')}.`,
      };
    }
  }
  return { ok: true };
}

/**
 * Causación contable automática bajo marco CGN Resolución 533 (NICSP) al registrar Obligación.
 */
export function generarAsientoObligacionNICSP(
  obl: ObligacionPresupuestal,
  siguienteNumero: number
): AsientoContable {
  const lineas: AsientoLinea[] = [
    {
      id: `as-obl-deb-${obl.id}`,
      cuentaCodigo: obl.cuentaGastoCGN || '5111',
      cuentaNombre: 'Gasto / Inversión Pública CGN (NICSP)',
      terceroNombre: obl.terceroNombre,
      detalle: `Obligación ${obl.numero} (RP ${obl.rpNumero} • CCPET ${obl.codigoCCPET})`,
      debito: obl.valorBruto,
      credito: 0,
    },
  ];

  if (obl.reteFuenteValor > 0) {
    lineas.push({
      id: `as-obl-rf-${obl.id}`,
      cuentaCodigo: '243605',
      cuentaNombre: 'Retención en la Fuente por Pagar DIAN (CGN)',
      terceroNombre: obl.terceroNombre,
      detalle: `ReteFuente ${obl.numero}`,
      debito: 0,
      credito: obl.reteFuenteValor,
    });
  }

  const descTerritoriales = obl.reteIcaValor + obl.estampillasValor;
  if (descTerritoriales > 0) {
    lineas.push({
      id: `as-obl-est-${obl.id}`,
      cuentaCodigo: '243615',
      cuentaNombre: 'Estampillas y Retenciones Municipales por Pagar (CGN)',
      terceroNombre: obl.terceroNombre,
      detalle: `Estampillas / ReteICA ${obl.numero}`,
      debito: 0,
      credito: descTerritoriales,
    });
  }

  lineas.push({
    id: `as-obl-cxp-${obl.id}`,
    cuentaCodigo: '240101',
    cuentaNombre: 'Bienes y Servicios por Pagar / Obligaciones Presupuestales (CGN)',
    terceroNombre: obl.terceroNombre,
    detalle: `CXP Neta ${obl.numero} - ${obl.numeroFacturaOSoporte}`,
    debito: 0,
    credito: obl.netoAPagar,
  });

  const totalDebito = lineas.reduce((s, l) => s + l.debito, 0);
  const totalCredito = lineas.reduce((s, l) => s + l.credito, 0);

  return {
    id: `as-pub-obl-${obl.id}`,
    numero: siguienteNumero,
    fecha: obl.fecha,
    tipoComprobante: 'COM',
    origenTipo: 'COMPRA',
    origenId: obl.id,
    concepto: `Causación NICSP Obligación ${obl.numero} — ${obl.terceroNombre} (${obl.codigoCCPET})`,
    lineas,
    totalDebito,
    totalCredito,
    balanceado: Math.abs(totalDebito - totalCredito) < 1,
  };
}

/**
 * Pago contable NICSP al emitir Orden de Pago desde Tesorería Pública.
 */
export function generarAsientoOrdenPagoNICSP(
  op: OrdenPagoPublica,
  cuenta: CuentaBancariaPublica,
  siguienteNumero: number
): AsientoContable {
  const lineas: AsientoLinea[] = [
    {
      id: `as-op-deb-${op.id}`,
      cuentaCodigo: '240101',
      cuentaNombre: 'Bienes y Servicios por Pagar / Obligaciones Presupuestales (CGN)',
      terceroNombre: op.terceroNombre,
      detalle: `Pago Orden ${op.numero} (Obligación ${op.obligacionNumero})`,
      debito: op.valorGirado,
      credito: 0,
    },
    {
      id: `as-op-cred-${op.id}`,
      cuentaCodigo: cuenta.cuentaPucCGN || '11100501',
      cuentaNombre: `${cuenta.banco} (${cuenta.fuente})`,
      terceroNombre: op.terceroNombre,
      detalle: `Giro bancario ${op.numero} - Fuente ${op.fuente}`,
      debito: 0,
      credito: op.valorGirado,
    },
  ];

  return {
    id: `as-pub-op-${op.id}`,
    numero: siguienteNumero,
    fecha: op.fecha,
    tipoComprobante: 'EGR',
    origenTipo: 'PAGO',
    origenId: op.id,
    concepto: `Egreso Tesorería Pública ${op.numero} — ${op.terceroNombre} (${op.fuente})`,
    lineas,
    totalDebito: op.valorGirado,
    totalCredito: op.valorGirado,
    balanceado: true,
  };
}

/**
 * Asiento NICSP automático al recaudar Predial, ICA, Estampillas o archivo Asobancaria.
 */
export function generarAsientoRecaudoRentaNICSP(
  liq: LiquidacionRentaMunicipal,
  cuentaBancoCGN: string,
  siguienteNumero: number
): AsientoContable {
  const cuentaIngresoCGN =
    liq.tipoRenta === 'PREDIAL'
      ? '410501'
      : liq.tipoRenta === 'ICA' || liq.tipoRenta === 'AVISOS_TABLEROS'
      ? '410502'
      : '410590';

  const lineas: AsientoLinea[] = [
    {
      id: `as-trib-deb-${liq.id}`,
      cuentaCodigo: cuentaBancoCGN || '11100501',
      cuentaNombre: 'Bancos Recursos Propios (ICLD) - NICSP',
      terceroNombre: liq.contribuyenteNombre,
      detalle: `Recaudo ${liq.tipoRenta} ${liq.numeroRecibo}`,
      debito: liq.totalLiquidado,
      credito: 0,
    },
    {
      id: `as-trib-cred-${liq.id}`,
      cuentaCodigo: cuentaIngresoCGN,
      cuentaNombre: `Ingresos Fiscales ${liq.tipoRenta} (CGN)`,
      terceroNombre: liq.contribuyenteNombre,
      detalle: `Liquidación ${liq.numeroRecibo}${liq.codigoCatastral ? ` • Predio ${liq.codigoCatastral}` : ''}`,
      debito: 0,
      credito: liq.totalLiquidado,
    },
  ];

  return {
    id: `as-pub-trib-${liq.id}`,
    numero: siguienteNumero,
    fecha: liq.fecha,
    tipoComprobante: 'ING',
    origenTipo: 'MANUAL',
    origenId: liq.id,
    concepto: `Recaudo Rentas Municipales (${liq.tipoRenta}) ${liq.numeroRecibo} — ${liq.contribuyenteNombre}`,
    lineas,
    totalDebito: liq.totalLiquidado,
    totalCredito: liq.totalLiquidado,
    balanceado: true,
  };
}

/**
 * Lector de archivos planos Asobancaria (estándar 2001/2011 registro tipo 06 o CSV delimitado por ; / |).
 */
export function parsearArchivoAsobancaria(
  contenido: string,
  nombreArchivo: string,
  consecutivoBase: number
): LiquidacionRentaMunicipal[] {
  const lineas = contenido
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const hoy = new Date().toISOString().slice(0, 10);
  const resultados: LiquidacionRentaMunicipal[] = [];

  lineas.forEach((linea, idx) => {
    // 1. Registro detalle estándar Asobancaria (empieza por '06', longitud >= 55)
    if (linea.startsWith('06') && linea.length >= 50) {
      const referencia = linea.slice(2, 26).trim() || `REF-${idx + 1}`;
      const valorRaw = linea.slice(26, 40).replace(/\D/g, '');
      const valor = valorRaw ? Number(valorRaw) / 100 : 0;
      const tipoCode = linea.slice(40, 48).toUpperCase();
      const tipoRenta: TipoRentaMunicipal = tipoCode.includes('ICA')
        ? 'ICA'
        : tipoCode.includes('EST')
        ? 'ESTAMPILLAS'
        : 'PREDIAL';

      if (valor > 0) {
        const num = consecutivoBase + resultados.length + 1;
        resultados.push({
          id: `trib-aso-${Date.now()}-${idx}`,
          numeroRecibo: `ASO-${new Date().getFullYear()}-${String(num).padStart(4, '0')}`,
          fecha: hoy,
          tipoRenta,
          contribuyenteDocumento: referencia,
          contribuyenteNombre: `Recaudo Asobancaria Ref. ${referencia}`,
          codigoCatastral: tipoRenta === 'PREDIAL' ? referencia : undefined,
          baseGravable: valor,
          tarifaAplicada: 'Asobancaria',
          impuestoLiquidado: valor,
          descuentoProntoPago: 0,
          interesesMora: 0,
          totalLiquidado: valor,
          origenArchivoAsobancaria: nombreArchivo,
          estado: 'PAGADO',
        });
      }
      return;
    }

    // 2. Formato alterno delimitado (DOC;NOMBRE;TIPO_RENTA;VALOR)
    if (linea.includes(';') || linea.includes('|')) {
      const cols = linea.split(/[;|]/).map((c) => c.trim());
      if (cols.length >= 4 && !cols[0].toLowerCase().includes('doc')) {
        const doc = cols[0];
        const nombre = cols[1] || `Contribuyente ${doc}`;
        const tipoRaw = (cols[2] || 'PREDIAL').toUpperCase();
        const valor = Number(String(cols[3]).replace(/[^\d.]/g, '')) || 0;
        const tipoRenta: TipoRentaMunicipal = tipoRaw.includes('ICA')
          ? 'ICA'
          : tipoRaw.includes('EST')
          ? 'ESTAMPILLAS'
          : tipoRaw.includes('GAS')
          ? 'SOBRETASA_GASOLINA'
          : tipoRaw.includes('MUL')
          ? 'MULTAS_COMPARENDOS'
          : 'PREDIAL';

        if (valor > 0) {
          const num = consecutivoBase + resultados.length + 1;
          resultados.push({
            id: `trib-aso-${Date.now()}-${idx}`,
            numeroRecibo: `ASO-${new Date().getFullYear()}-${String(num).padStart(4, '0')}`,
            fecha: hoy,
            tipoRenta,
            contribuyenteDocumento: doc,
            contribuyenteNombre: nombre,
            baseGravable: valor,
            tarifaAplicada: 'Asobancaria',
            impuestoLiquidado: valor,
            descuentoProntoPago: 0,
            interesesMora: 0,
            totalLiquidado: valor,
            origenArchivoAsobancaria: nombreArchivo,
            estado: 'PAGADO',
          });
        }
      }
    }
  });

  return resultados;
}
