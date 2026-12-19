import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, FondoCajaMenor, GastoCajaMenor } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export async function generarPdfPlanillaCajaMenor(
  empresa: Empresa,
  fondo: FondoCajaMenor,
  gastos: GastoCajaMenor[],
  tituloPeriodo?: string
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const marginX = 14;
  const contentWidth = 182;

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'PLANILLA DE ARQUEO Y LEGALIZACIÓN DE CAJA MENOR',
    subtitulo:
      tituloPeriodo ||
      `Responsable: ${fondo.responsableNombre} • Cuenta PUC ${fondo.cuentaPuc} • Corte ${new Date().toLocaleDateString('es-CO')}`,
    codigoDoc: `CM-${fondo.cuentaPuc}`,
    dependencia: 'CAJA MENOR',
  });

  const totalGastado = gastos.reduce((acc, curr) => acc + curr.valor, 0);
  const saldoDisponible = Math.max(0, fondo.montoFijo - totalGastado);

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Fondo Fijo Asignado',
      value: `$${fondo.montoFijo.toLocaleString('es-CO')}`,
      sublabel: 'Monto fijo autorizado',
      accent: 'navy',
    },
    {
      label: 'Total Gastado en Vales',
      value: `$${totalGastado.toLocaleString('es-CO')}`,
      sublabel: `${gastos.length} vales registrados`,
      accent: 'amber',
    },
    {
      label: 'Saldo Disponible Efectivo',
      value: `$${saldoDisponible.toLocaleString('es-CO')}`,
      sublabel: saldoDisponible > 0 ? 'Remanente en caja' : 'Fondo por reponer',
      accent: 'emerald',
    },
    {
      label: 'Estado Legalización',
      value: totalGastado > 0 ? 'Por Reembolsar' : 'Fondo al 100%',
      sublabel: `${((totalGastado / (fondo.montoFijo || 1)) * 100).toFixed(1)}% consumido`,
      accent: totalGastado > 0 ? 'amber' : 'emerald',
    },
  ]);

  const tableData = gastos.map((g) => [
    `Vale #${g.numeroVale}`,
    g.fecha,
    g.proveedor,
    g.concepto,
    g.cuentaGastoPuc,
    g.soporteUrl ? 'Sí (Adjunto)' : 'No',
    `$${g.valor.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['Vale No.', 'Fecha', 'Proveedor / Tercero', 'Concepto del Gasto', 'PUC', 'Soporte', 'Valor ($ COP)']],
    body: tableData,
    foot: [['', '', 'TOTAL GASTOS A REEMBOLSAR', '', '', `${gastos.length} vales`, `$${totalGastado.toLocaleString('es-CO')}`]],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.4, cellPadding: 2.8 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'left', cellWidth: 38 },
      3: { halign: 'left', cellWidth: 46 },
      4: { halign: 'center', cellWidth: 20 },
      5: { halign: 'center', cellWidth: 16 },
      6: { halign: 'right', cellWidth: 22, fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, finalY, contentWidth, 23, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, finalY, 1.8, 23, 'F');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CONSTANCIA DE ARQUEO Y APROBACIÓN DE REEMBOLSO:', marginX + 5, finalY + 5.5);

  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `Se certifica que los vales detallados en esta planilla corresponden a gastos estrictamente indispensables y operacionales de ${empresa.razonSocial}, con sus debidos soportes y comprobantes de pago.`,
    marginX + 5,
    finalY + 11,
    { maxWidth: contentWidth - 9 }
  );
  doc.text(
    `Valor total a reembolsar a la Caja Menor: $${totalGastado.toLocaleString('es-CO')} COP con cargo a Bancos Nacionales (Cuenta 111005).`,
    marginX + 5,
    finalY + 18,
    { maxWidth: contentWidth - 9 }
  );

  drawExecutiveSignatures(doc, finalY + 24, [
    { cargo: fondo.responsableNombre.toUpperCase(), nombre: 'Custodio de Caja Menor', detalle: 'Entrega de cuentas y vales' },
    { cargo: 'REVISIÓN Y CONTROL CONTABLE', nombre: empresa.razonSocial, detalle: 'Aprobación de reembolso' },
  ]);

  drawExecutiveFooter(doc, empresa, 'Planilla de Arqueo y Legalización de Caja Menor');
  return doc;
}
