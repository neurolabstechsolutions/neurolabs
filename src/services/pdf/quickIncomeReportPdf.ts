import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, VentaRapida } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

/**
 * Genera el Reporte PDF Interno Ejecutivo de Ingresos Rápidos y Participaciones (%)
 * para control interno de efectivo recibido en Caja General / Caja Menor.
 */
export async function generarPdfReporteIngresosRapidos(
  empresa: Empresa,
  registros: VentaRapida[]
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'REPORTE INTERNO DE INGRESOS RÁPIDOS Y PARTICIPACIONES (%)',
    subtitulo: 'Control interno de efectivo ingresado a Cajas (No constituye factura ni soporte de venta DIAN)',
    codigoDoc: 'TES-ING-INT',
    dependencia: 'TESORERÍA INTERNA',
  });

  const totalBase = registros.reduce((s, r) => s + (r.valorBaseVenta ?? r.total), 0);
  const totalNeto = registros.reduce((s, r) => s + r.total, 0);
  const totalCajaGeneral = registros.filter((r) => r.cuentaDestinoPuc === '110505').reduce((s, r) => s + r.total, 0);
  const totalCajaMenor = registros.filter((r) => r.cuentaDestinoPuc === '110510').reduce((s, r) => s + r.total, 0);

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Base Bruta de Referencia',
      value: `$${totalBase.toLocaleString('es-CO')}`,
      sublabel: `${registros.length} ingresos registrados`,
      accent: 'navy',
    },
    {
      label: 'Ingresado a Caja General',
      value: `$${totalCajaGeneral.toLocaleString('es-CO')}`,
      sublabel: 'Cuenta PUC 110505',
      accent: 'amber',
    },
    {
      label: 'Total Neto Recibido Empresa',
      value: `$${totalNeto.toLocaleString('es-CO')}`,
      sublabel: `Caja Menor (110510): $${totalCajaMenor.toLocaleString('es-CO')}`,
      accent: 'emerald',
    },
  ]);

  const rows = registros.map((r) => [
    `#${r.numeroTicket}`,
    `${r.fecha} ${r.hora.slice(0, 5)}`,
    r.concepto,
    `$${(r.valorBaseVenta ?? r.total).toLocaleString('es-CO')}`,
    `${r.porcentajeParticipacion ?? 100}%`,
    r.cuentaDestinoPuc === '110510' ? '110510 C. Menor' : '110505 C. Gral',
    `$${r.total.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['No.', 'Fecha / Hora', 'Concepto', 'Base Ref.', '% Emp.', 'Destino', 'Neto Ingresado']],
    body: rows,
    foot: [['', '', 'TOTAL INGRESO NETO RECIBIDO', `$${totalBase.toLocaleString('es-CO')}`, '', `${registros.length} reg.`, `$${totalNeto.toLocaleString('es-CO')}`]],
    columnStyles: {
      0: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 28 },
      2: { halign: 'left', cellWidth: 50 },
      3: { halign: 'right', cellWidth: 26 },
      4: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
      5: { halign: 'center', cellWidth: 24 },
      6: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(14, finalY, 182, 16, 1.2, 1.2, 'FD');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `Este reporte consolida exclusivamente el porcentaje neto de participación ingresado a las cajas de ${empresa.razonSocial} ($${totalNeto.toLocaleString('es-CO')} COP). No genera ni sustituye Factura Electrónica de Venta ante la DIAN.`,
    18,
    finalY + 6.5,
    { maxWidth: 174 }
  );

  drawExecutiveSignatures(doc, finalY + 14, [
    { cargo: 'RESPONSABLE QUE ENTREGA / REPORTA', detalle: 'Nombre y C.C.:' },
    { cargo: 'RECIBE TESORERÍA / REVISIÓN CONTABLE', nombre: empresa.razonSocial },
  ]);

  drawExecutiveFooter(doc, empresa, 'Control Interno de Ingresos y Participaciones');
  return doc;
}
