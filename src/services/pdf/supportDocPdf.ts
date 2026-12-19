import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DocumentoSoporte, Empresa } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

/**
 * Genera la representación gráfica PDF del Documento Soporte Electrónico
 * en Adquisiciones con Sujetos No Obligados a Facturar (DIAN Resolución 000167).
 */
export async function generarPdfDocumentoSoporte(
  empresa: Empresa,
  docSoporte: DocumentoSoporte
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'DOCUMENTO SOPORTE EN ADQUISICIONES CON NO OBLIGADOS A FACTURAR',
    subtitulo: `Estado DIAN: ${docSoporte.estadoDian} • Resolución DIAN 000167 (Anexo Técnico 1.1)`,
    codigoDoc: docSoporte.numeroCompleto,
    dependencia: 'COMPRAS Y DIAN',
    fechaCorte: docSoporte.fecha,
  });

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    theme: 'grid',
    body: [
      ['Sujeto No Obligado:', docSoporte.proveedor.razonSocial, 'Fecha Emisión:', docSoporte.fecha],
      ['Identificación:', `${docSoporte.proveedor.numeroDocumento}`, 'Cuenta PUC:', docSoporte.cuentaGastoPuc],
      ['Ciudad / Dirección:', `${docSoporte.proveedor.direccion || 'N/A'} (${docSoporte.proveedor.ciudad || 'Colombia'})`, 'Estado DIAN:', docSoporte.estadoDian],
    ],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.6, cellPadding: 2.8 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 38 },
      1: { cellWidth: 58 },
      2: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 32 },
      3: { cellWidth: 54 },
    },
  });

  const y1 = (doc as any).lastAutoTable.finalY + 6;

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: y1,
    head: [['No.', 'Descripción del Bien o Servicio Adquirido', 'Valor Bruto', `ReteFuente (${docSoporte.porcentajeReteFuente}%)`, 'Neto a Pagar']],
    body: [
      [
        '1',
        docSoporte.descripcionServicio,
        `$${docSoporte.valorBruto.toLocaleString('es-CO')}`,
        `-$${docSoporte.valorReteFuente.toLocaleString('es-CO')}`,
        `$${docSoporte.valorNetoPagar.toLocaleString('es-CO')}`,
      ],
    ],
    foot: [['', 'TOTAL DOCUMENTO SOPORTE', `$${docSoporte.valorBruto.toLocaleString('es-CO')}`, `-$${docSoporte.valorReteFuente.toLocaleString('es-CO')}`, `$${docSoporte.valorNetoPagar.toLocaleString('es-CO')}`]],
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { halign: 'left', cellWidth: 84 },
      2: { halign: 'right', cellWidth: 28 },
      3: { halign: 'right', cellWidth: 28 },
      4: { halign: 'right', cellWidth: 30, fontStyle: 'bold' },
    },
  });

  const y2 = (doc as any).lastAutoTable.finalY + 8;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(14, y2, 182, 18, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(14, y2, 1.8, 18, 'F');
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CUDS (CÓDIGO ÚNICO DE DOCUMENTO SOPORTE - SHA-384):', 19, y2 + 5.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(docSoporte.cuds || 'Sin CUDS generado', 19, y2 + 11, { maxWidth: 173 });

  drawExecutiveSignatures(doc, y2 + 20, [
    { cargo: 'ADQUIRIENTE / EMISOR', nombre: empresa.razonSocial, detalle: `NIT ${empresa.nit}-${empresa.dv}` },
    { cargo: 'SUJETO NO OBLIGADO', nombre: docSoporte.proveedor.razonSocial.slice(0, 32), detalle: `C.C. / NIT ${docSoporte.proveedor.numeroDocumento}` },
  ]);

  drawExecutiveFooter(doc, empresa, `Documento Soporte ${docSoporte.numeroCompleto}`);
  return doc;
}
