import { AppState } from '../../types';
import { PublicSectorState } from '../../types/publicSector';

/**
 * 1. Genera archivo plano CHIP (CGN - Ejecución Presupuestal y Saldos Contables Públicos)
 */
export function generarArchivoPlanoCHIP(state: AppState, pub: PublicSectorState): string {
  const ent = pub.codigoEntidadCHIP || state.empresa.nit;
  const vigencia = pub.vigenciaActual;
  const lines: string[] = [
    `S;${ent};${vigencia};CGN2015_001_EJECUCION_PRESUPUESTAL_CCPET`,
    'TIPO|ENTIDAD_CHIP|VIGENCIA|CODIGO_CCPET|NOMBRE_RUBRO|TIPO|FUENTE|APROP_INICIAL|APROP_DEFINITIVA|CDP|RP|OBLIGADO|PAGADO|CUENTA_CGN',
  ];

  for (const r of pub.rubros) {
    lines.push(
      [
        'D',
        ent,
        vigencia,
        r.codigoCCPET,
        r.nombre.replace(/\|/g, ' '),
        r.tipo,
        r.fuente,
        Math.round(r.apropiacionInicial),
        Math.round(r.apropiacionDefinitiva),
        Math.round(r.valorCDP),
        Math.round(r.valorRP),
        Math.round(r.valorObligado),
        Math.round(r.valorPagado),
        r.cuentaContableCGN,
      ].join('|')
    );
  }

  return lines.join('\n');
}

/**
 * 2. Genera archivo plano FUT (Formulario Único Territorial - DNP/MinHacienda)
 */
export function generarArchivoPlanoFUT(state: AppState, pub: PublicSectorState): string {
  const lines: string[] = [
    `FUT_TERRITORIAL;ENTIDAD=${state.empresa.razonSocial};NIT=${state.empresa.nit};CHIP=${pub.codigoEntidadCHIP};VIGENCIA=${pub.vigenciaActual}`,
    'SECCION;CODIGO_CCPET;DESCRIPCION;FUENTE;PRESUPUESTO_DEFINITIVO;COMPROMISOS_RP;OBLIGACIONES;PAGOS_O_RECAUDOS',
  ];

  for (const r of pub.rubros) {
    const seccion = r.tipo === 'INGRESO' ? 'FUT_INGRESOS' : r.categoria === 'FUNCIONAMIENTO' ? 'FUT_GASTOS_FUNCIONAMIENTO' : 'FUT_GASTOS_INVERSION';
    lines.push(
      [
        seccion,
        r.codigoCCPET,
        r.nombre.replace(/;/g, ','),
        r.fuente,
        Math.round(r.apropiacionDefinitiva),
        Math.round(r.valorRP),
        Math.round(r.valorObligado),
        Math.round(r.valorPagado),
      ].join(';')
    );
  }
  return lines.join('\n');
}

/**
 * 3. Genera reporte para SIA Observa & SIA Contraloría (Contratación + Cadena Presupuestal)
 */
export function generarArchivoSIA(state: AppState, pub: PublicSectorState): string {
  const lines: string[] = [
    `SIA_CONTRALORIA_OBSERVA|ENTIDAD=${state.empresa.razonSocial}|NIT=${state.empresa.nit}|CHIP=${pub.codigoEntidadCHIP}|VIGENCIA=${pub.vigenciaActual}`,
    'NUM_PROCESO_SECOP|NUM_CONTRATO|MODALIDAD|ETAPA|CONTRATISTA_DOC|CONTRATISTA_NOMBRE|CDP|RP|VALOR_CONTRATO|TOTAL_OBLIGADO|TOTAL_PAGADO|FECHA_INICIO|FECHA_FIN|SUPERVISOR',
  ];

  for (const c of pub.contratos) {
    const obls = pub.obligaciones.filter((o) => o.rpId === c.rpId);
    const totalObl = obls.reduce((s, o) => s + o.valorBruto, 0);
    const totalPag = obls.reduce((s, o) => s + o.valorPagado, 0);
    lines.push(
      [
        c.numeroProcesoSECOP,
        c.numeroContrato,
        c.modalidad,
        c.etapa,
        c.contratistaDocumento,
        c.contratistaNombre.replace(/\|/g, ' '),
        c.cdpNumero,
        c.rpNumero || 'PENDIENTE_RP',
        Math.round(c.valorContrato),
        Math.round(totalObl),
        Math.round(totalPag),
        c.fechaInicio,
        c.fechaFin,
        c.supervisorNombre,
      ].join('|')
    );
  }
  return lines.join('\n');
}

/**
 * 4. Genera exportación compatible SECOP II (JSON estructurado de contratos vinculados a CDP/RP)
 */
export function generarExportacionSECOPII(state: AppState, pub: PublicSectorState): string {
  const payload = {
    entidadCompradora: state.empresa.razonSocial,
    nitEntidad: state.empresa.nit,
    codigoCHIP: pub.codigoEntidadCHIP,
    vigencia: pub.vigenciaActual,
    generadoEn: new Date().toISOString(),
    procesosYContratos: pub.contratos.map((c) => ({
      referenciaProceso: c.numeroProcesoSECOP,
      numeroContrato: c.numeroContrato,
      modalidadSeleccion: c.modalidad,
      estadoEtapa: c.etapa,
      objetoContrato: c.objeto,
      proveedor: {
        documento: c.contratistaDocumento,
        nombre: c.contratistaNombre,
      },
      respaldoPresupuestal: {
        cdpNumero: c.cdpNumero,
        rpNumero: c.rpNumero || null,
        valorTotal: c.valorContrato,
      },
      fechaInicio: c.fechaInicio,
      fechaTerminacion: c.fechaFin,
      supervisor: c.supervisorNombre,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * 5. Genera archivo plano PILA (Aportes Seguridad Social & Parafiscales Planta Pública)
 */
export function generarArchivoPlanoPILA(state: AppState): string {
  const periodo = new Date().toISOString().slice(0, 7);
  const lines: string[] = [
    `01|${state.empresa.nit}|${state.empresa.razonSocial}|PERIODO=${periodo}|TIPO_PLANILLA=E`,
    '02|TIPO_DOC|DOCUMENTO|NOMBRE|SALARIO_BASICO|DIAS|IBC|SALUD_12_5|PENSION_16|ARL|CAJA_4|TOTAL_PILA',
  ];

  for (const emp of state.empleados) {
    const ibc = emp.salarioBaseMensual || 0;
    const salud = Math.round(ibc * 0.125);
    const pension = Math.round(ibc * 0.16);
    const arl = Math.round(ibc * 0.00522);
    const caja = Math.round(ibc * 0.04);
    const total = salud + pension + arl + caja;
    lines.push(
      [
        '02',
        emp.tipoDocumento || '13',
        emp.numeroDocumento,
        `${emp.nombres} ${emp.apellidos}`.trim(),
        Math.round(ibc),
        30,
        Math.round(ibc),
        salud,
        pension,
        arl,
        caja,
        total,
      ].join('|')
    );
  }
  return lines.join('\n');
}
