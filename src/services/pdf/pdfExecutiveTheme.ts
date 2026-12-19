import jsPDF from 'jspdf';
import { Empresa } from '../../types';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

export const EXEC_COLORS = {
  navy: [15, 23, 42] as [number, number, number],
  slateDark: [30, 41, 59] as [number, number, number],
  slateHeader: [51, 65, 85] as [number, number, number],
  emerald: [5, 150, 105] as [number, number, number],
  emeraldDark: [6, 95, 70] as [number, number, number],
  emeraldTint: [236, 253, 245] as [number, number, number],
  warmBg: [248, 247, 244] as [number, number, number],
  altRow: [250, 249, 246] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  textBody: [30, 41, 59] as [number, number, number],
  danger: [185, 28, 28] as [number, number, number],
  amber: [180, 83, 9] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

export interface ExecutiveHeaderOptions {
  empresa: Empresa;
  titulo: string;
  subtitulo: string;
  codigoDoc: string;
  dependencia?: string;
  fechaCorte?: string;
}

/**
 * Dibuja la cabecera ejecutiva unificada (barra superior institucional, logotipo,
 * datos tributarios, tarjeta de referencia y banda editorial de título).
 */
export function drawExecutiveHeader(
  doc: jsPDF,
  opts: ExecutiveHeaderOptions
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const { empresa, titulo, subtitulo, codigoDoc, dependencia, fechaCorte } = opts;

  // Banda institucional superior
  doc.setFillColor(...EXEC_COLORS.navy);
  doc.rect(0, 0, pageWidth, 2.4, 'F');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(0, 2.4, pageWidth, 0.8, 'F');

  // Logotipo corporativo
  if (LOGO_NEUROLABS_BASE64) {
    try {
      doc.setFillColor(...EXEC_COLORS.white);
      doc.setDrawColor(...EXEC_COLORS.border);
      doc.roundedRect(marginX, 9, 20, 20, 1.5, 1.5, 'FD');
      doc.addImage(LOGO_NEUROLABS_BASE64, 'JPEG', marginX + 1, 10, 18, 18);
    } catch (e) {
      console.warn('Error incrustando logo:', e);
    }
  }

  const textX = LOGO_NEUROLABS_BASE64 ? marginX + 24 : marginX;
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(empresa.razonSocial, textX, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text(`NIT: ${empresa.nit}-${empresa.dv} • ${empresa.sigla} • ${empresa.ciudad}, ${empresa.departamento}`, textX, 19);
  doc.text(`${empresa.direccion} • ${empresa.emailFacturacion || empresa.email}`, textX, 23.5);
  doc.text(
    `Emisión: ${fechaCorte || new Date().toLocaleDateString('es-CO')} • Cifras expresadas en Pesos Colombianos (COP)`,
    textX,
    28
  );

  // Recuadro derecho de referencia documental
  const boxW = 46;
  const boxX = marginX + contentWidth - boxW;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(boxX, 9, boxW, 20, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...EXEC_COLORS.emeraldDark);
  doc.text((dependencia || 'ALTA DIRECCIÓN').toUpperCase(), boxX + boxW / 2, 14.5, { align: 'center' });

  doc.setFontSize(9.5);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(codigoDoc, boxX + boxW / 2, 21.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text(new Date().toLocaleDateString('es-CO'), boxX + boxW / 2, 26.2, { align: 'center' });

  // Banda Editorial de Título con acento izquierdo esmeralda
  const bannerY = 34;
  const bannerH = 15;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, bannerY, contentWidth, bannerH, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, bannerY, 2.2, bannerH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(titulo, marginX + 6, bannerY + 6.4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text(subtitulo, marginX + 6, bannerY + 11.5);

  return bannerY + bannerH + 5;
}

export interface ExecutiveKpiCard {
  label: string;
  value: string;
  sublabel?: string;
  accent?: 'navy' | 'emerald' | 'amber' | 'danger';
}

/**
 * Dibuja una franja horizontal de tarjetas KPI ejecutivas.
 */
export function drawExecutiveKpis(
  doc: jsPDF,
  startY: number,
  items: ExecutiveKpiCard[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const gap = 2.5;
  const colW = (contentWidth - gap * (items.length - 1)) / Math.max(1, items.length);
  const cardH = 16.5;

  items.forEach((item, idx) => {
    const x = marginX + idx * (colW + gap);
    const accentColor =
      item.accent === 'emerald'
        ? EXEC_COLORS.emerald
        : item.accent === 'amber'
          ? EXEC_COLORS.amber
          : item.accent === 'danger'
            ? EXEC_COLORS.danger
            : EXEC_COLORS.navy;

    doc.setFillColor(...EXEC_COLORS.white);
    doc.setDrawColor(...EXEC_COLORS.border);
    doc.roundedRect(x, startY, colW, cardH, 1.2, 1.2, 'FD');
    doc.setFillColor(...accentColor);
    doc.rect(x, startY, colW, 1.2, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.7);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(item.label.toUpperCase(), x + 2.8, startY + 5);

    doc.setFontSize(9.4);
    doc.setTextColor(...EXEC_COLORS.navy);
    doc.text(item.value, x + 2.8, startY + 10.6);

    if (item.sublabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.6);
      doc.setTextColor(...EXEC_COLORS.muted);
      doc.text(item.sublabel, x + 2.8, startY + 14.5);
    }
  });

  return startY + cardH + 5;
}

export interface ExecutiveSignatureBlock {
  cargo: string;
  nombre?: string;
  detalle?: string;
}

/**
 * Dibuja bloques de firma corporativos cuidando saltos de página para evitar colisiones.
 */
export function drawExecutiveSignatures(
  doc: jsPDF,
  suggestedY: number,
  firmas: ExecutiveSignatureBlock[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  let y = suggestedY + 16;
  if (y > pageHeight - 28) {
    doc.addPage();
    y = 32;
  }

  const count = Math.max(1, firmas.length);
  const slotW = (contentWidth - 16) / count;

  firmas.forEach((f, idx) => {
    const cx = marginX + 8 + idx * slotW + slotW / 2;
    const lineHalf = Math.min(36, slotW * 0.42);
    doc.setDrawColor(...EXEC_COLORS.slateHeader);
    doc.setLineWidth(0.35);
    doc.line(cx - lineHalf, y, cx + lineHalf, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...EXEC_COLORS.navy);
    doc.text(f.cargo, cx, y + 4.5, { align: 'center' });

    if (f.nombre) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.8);
      doc.setTextColor(...EXEC_COLORS.textBody);
      doc.text(f.nombre, cx, y + 8.5, { align: 'center' });
    }
    if (f.detalle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.2);
      doc.setTextColor(...EXEC_COLORS.muted);
      doc.text(f.detalle, cx, y + (f.nombre ? 12 : 8.5), { align: 'center' });
    }
  });

  return y + 16;
}

/**
 * Aplica pie de página ejecutivo uniforme con numeración de páginas en todo el documento.
 */
export function drawExecutiveFooter(
  doc: jsPDF,
  empresa: Empresa,
  nombreDocumento: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const totalPages = doc.getNumberOfPages();

  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...EXEC_COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(
      `${empresa.razonSocial} (NIT ${empresa.nit}-${empresa.dv}) • ${nombreDocumento}`,
      marginX,
      pageHeight - 8.5
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, { align: 'right' });
  }
}

export const EXEC_TABLE_STYLES = {
  theme: 'plain' as const,
  margin: { left: 14, right: 14 },
  tableWidth: 182,
  styles: {
    fontSize: 7.2,
    textColor: EXEC_COLORS.textBody,
    cellPadding: 2.2,
    lineColor: EXEC_COLORS.border,
    lineWidth: 0.2,
  },
  headStyles: {
    fillColor: EXEC_COLORS.navy,
    textColor: EXEC_COLORS.white,
    fontStyle: 'bold' as const,
  },
  alternateRowStyles: {
    fillColor: EXEC_COLORS.altRow,
  },
  footStyles: {
    fillColor: EXEC_COLORS.navy,
    textColor: EXEC_COLORS.white,
    fontStyle: 'bold' as const,
  },
};
