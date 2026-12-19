import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa } from '../../types';
import { CDP, RP, OrdenPagoPublica } from '../../types/publicSector';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

function fmtCop(v: number): string {
  return `$${Math.round(v).toLocaleString('es-CO')}`;
}

export function generarPdfCDP(empresa: Empresa, cdp: CDP): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'CERTIFICADO DE DISPONIBILIDAD PRESUPUESTAL (CDP)',
    subtitulo: 'Expedición Oficial de Afectación Previa al Presupuesto Público (CCPET)',
    codigoDoc: cdp.numero,
    dependencia: 'Secretaría de Hacienda / Presupuesto',
    fechaCorte: cdp.fecha,
  });

  y = drawExecutiveKpis(doc, y, [
    { label: 'Número CDP', value: cdp.numero, sublabel: `Vigencia ${cdp.vigencia}` },
    { label: 'Valor Certificado', value: fmtCop(cdp.valorSolicitado), sublabel: `Fuente: ${cdp.fuente}`, accent: 'emerald' },
    { label: 'Comprometido RP', value: fmtCop(cdp.valorComprometidoRP), sublabel: 'En registros RP' },
    { label: 'Saldo Disponible', value: fmtCop(cdp.saldoDisponible), sublabel: cdp.estado },
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: y,
    head: [['Rubro CCPET', 'Nombre del Rubro Presupuestal', 'Fuente', 'Dependencia Solicitante', 'Valor CDP']],
    body: [[cdp.codigoCCPET, cdp.nombreRubro, cdp.fuente, cdp.dependenciaSolicitante, fmtCop(cdp.valorSolicitado)]],
  });

  const afterTableY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('Objeto del Gasto / Necesidad Certificada:', 14, afterTableY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const splitObj = doc.splitTextToSize(cdp.objeto, 182);
  doc.text(splitObj, 14, afterTableY + 5);

  drawExecutiveSignatures(doc, afterTableY + 24, [
    { cargo: 'Jefe de Presupuesto', detalle: 'Certifica disponibilidad presupuestal' },
    { cargo: 'Secretario(a) de Hacienda', detalle: 'Visto bueno financiero' },
  ]);
  drawExecutiveFooter(doc, empresa, `CDP ${cdp.numero}`);
  return doc;
}

export function generarPdfRP(empresa: Empresa, rp: RP): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'REGISTRO PRESUPUESTAL DEL COMPROMISO (RP)',
    subtitulo: 'Compromiso Presupuestal Definitivo Vinculado a CDP y Tercero / Contratista',
    codigoDoc: rp.numero,
    dependencia: 'Secretaría de Hacienda / Presupuesto',
    fechaCorte: rp.fecha,
  });

  y = drawExecutiveKpis(doc, y, [
    { label: 'Número RP', value: rp.numero, sublabel: `Respaldado por ${rp.cdpNumero}` },
    { label: 'Beneficiario', value: rp.terceroDocumento, sublabel: rp.terceroNombre.slice(0, 26) },
    { label: 'Valor Registrado', value: fmtCop(rp.valorRegistro), sublabel: `Fuente: ${rp.fuente}`, accent: 'emerald' },
    { label: 'Saldo por Obligar', value: fmtCop(rp.saldoPorObligar), sublabel: rp.estado },
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: y,
    head: [['Rubro CCPET', 'CDP Origen', 'Contrato / Acto', 'Contratista / Tercero', 'Valor RP']],
    body: [[rp.codigoCCPET, rp.cdpNumero, rp.contratoNumero || 'N/A', `${rp.terceroNombre} (${rp.terceroDocumento})`, fmtCop(rp.valorRegistro)]],
  });

  const afterTableY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('Objeto del Registro Presupuestal:', 14, afterTableY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(doc.splitTextToSize(rp.objeto, 182), 14, afterTableY + 5);

  drawExecutiveSignatures(doc, afterTableY + 24, [
    { cargo: 'Jefe de Presupuesto', detalle: 'Registra compromiso definitivo' },
    { cargo: 'Ordenador del Gasto', detalle: 'Alcalde Municipal / Delegado' },
  ]);
  drawExecutiveFooter(doc, empresa, `RP ${rp.numero}`);
  return doc;
}

export function generarPdfOrdenPagoPublica(empresa: Empresa, op: OrdenPagoPublica): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'ORDEN DE PAGO Y COMPROBANTE DE EGRESO PÚBLICO',
    subtitulo: 'Autorización de Giro de Tesorería con Control PAC y Fuente de Financiación',
    codigoDoc: op.numero,
    dependencia: 'Tesorería Municipal',
    fechaCorte: op.fecha,
  });

  y = drawExecutiveKpis(doc, y, [
    { label: 'Orden de Pago', value: op.numero, sublabel: `Obligación ${op.obligacionNumero}` },
    { label: 'Rubro CCPET', value: op.codigoCCPET, sublabel: `Fuente: ${op.fuente}` },
    { label: 'Mes PAC', value: `Mes ${op.mesPAC}`, sublabel: op.cuentaBancariaNombre.slice(0, 24) },
    { label: 'Valor Girado', value: fmtCop(op.valorGirado), sublabel: op.estado, accent: 'emerald' },
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: y,
    head: [['Beneficiario', 'Documento', 'Cuenta Bancaria Origen', 'Concepto del Giro', 'Valor Girado']],
    body: [[op.terceroNombre, op.terceroDocumento, op.cuentaBancariaNombre, op.concepto, fmtCop(op.valorGirado)]],
  });

  const afterTableY = (doc as any).lastAutoTable.finalY + 10;
  drawExecutiveSignatures(doc, afterTableY, [
    { cargo: 'Tesorero(a) Municipal', detalle: 'Ejecuta transferencia / giro' },
    { cargo: 'Secretario(a) de Hacienda', detalle: 'Autoriza orden de pago' },
    { cargo: 'Beneficiario / Recibido', nombre: op.terceroNombre, detalle: `Doc: ${op.terceroDocumento}` },
  ]);
  drawExecutiveFooter(doc, empresa, `Orden de Pago ${op.numero}`);
  return doc;
}
