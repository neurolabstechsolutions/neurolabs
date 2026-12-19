import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, Tercero } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export interface CertificadoRetencionDatos {
  anoGravable: number;
  tercero: Tercero;
  ciudadExpedicion: string;
  fechaExpedicion: string;
  conceptos: Array<{
    concepto: string;
    base: number;
    tarifa: number;
    retenido: number;
  }>;
  totalRetenido: number;
}

export async function generarPdfCertificadoRetencion(
  empresa: Empresa,
  datos: CertificadoRetencionDatos
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'CERTIFICADO DE RETENCIÓN EN LA FUENTE (RENTA E ICA)',
    subtitulo: `Año Gravable ${datos.anoGravable} • Expedido conforme al Art. 381 del Estatuto Tributario`,
    codigoDoc: `CERT-RET-${datos.anoGravable}`,
    dependencia: 'GESTIÓN TRIBUTARIA',
    fechaCorte: datos.fechaExpedicion,
  });

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    theme: 'grid',
    body: [
      ['Sujeto Retenido:', datos.tercero.razonSocial, 'Identificación / NIT:', `${datos.tercero.numeroDocumento}${datos.tercero.dv ? '-' + datos.tercero.dv : ''}`],
      ['Dirección:', datos.tercero.direccion || 'No registrada', 'Ciudad / Municipio:', datos.tercero.ciudad || 'Colombia'],
      ['Fecha Expedición:', datos.fechaExpedicion, 'Lugar Consignación:', datos.ciudadExpedicion],
    ],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.8, cellPadding: 2.6 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 34 },
      1: { cellWidth: 57 },
      2: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 38 },
      3: { cellWidth: 53 },
    },
  });

  const yAfterTercero = (doc as any).lastAutoTable.finalY + 6;

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: yAfterTercero,
    head: [['Concepto de la Retención', 'Base Gravable Total', 'Tarifa Aplicada', 'Valor Total Retenido']],
    body: datos.conceptos.map((c) => [
      c.concepto,
      `$ ${c.base.toLocaleString('es-CO')}`,
      `${c.tarifa}%`,
      `$ ${c.retenido.toLocaleString('es-CO')}`,
    ]),
    foot: [['TOTAL RETENIDO CERTIFICADO', '', '', `$ ${datos.totalRetenido.toLocaleString('es-CO')}`]],
    columnStyles: {
      0: { cellWidth: 90 },
      1: { cellWidth: 35, halign: 'right' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = ((doc as any).lastAutoTable.finalY || 140) + 8;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(14, finalY, 182, 20, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(14, finalY, 1.8, 20, 'F');
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  const textoLegal = `Este certificado se expide de conformidad con lo previsto en el Artículo 381 del Estatuto Tributario y no requiere de firma autógrafa (Artículo 10 del Decreto 836 de 1991). Los valores certificados fueron debidamente retenidos y consignados oportunamente a la DIAN / Secretaría de Hacienda (${datos.ciudadExpedicion}).`;
  doc.text(doc.splitTextToSize(textoLegal, 173), 19, finalY + 6.5);

  drawExecutiveSignatures(doc, finalY + 22, [
    { cargo: 'AGENTE RETENEDOR', nombre: empresa.razonSocial, detalle: `NIT ${empresa.nit}-${empresa.dv}` },
    { cargo: 'REVISIÓN CONTABLE Y TRIBUTARIA', detalle: `Año Gravable ${datos.anoGravable}` },
  ]);

  drawExecutiveFooter(doc, empresa, `Certificado de Retención en la Fuente ${datos.anoGravable}`);
  return doc;
}
