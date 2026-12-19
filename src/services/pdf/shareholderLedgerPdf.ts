import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, Accionista } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export async function generarPdfLibroAccionistas(
  empresa: Empresa,
  accionistas: Accionista[]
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
    titulo: 'LIBRO OFICIAL DE ACCIONISTAS Y COMPOSICIÓN DE CAPITAL SOCIAL',
    subtitulo: 'Certificación expedida conforme al Código de Comercio de Colombia y la Ley 1258 de 2008 (S.A.S.)',
    codigoDoc: 'SEC-ACCIONISTAS',
    dependencia: 'SECRETARÍA GENERAL',
  });

  const totalAcciones = accionistas.reduce((acc, curr) => acc + curr.acciones, 0);
  const totalPagado = accionistas.reduce((acc, curr) => acc + curr.valorPagado, 0);
  const totalPendiente = accionistas.reduce((acc, curr) => acc + curr.saldoPendiente, 0);

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Capital Suscrito y Pagado',
      value: `$${totalPagado.toLocaleString('es-CO')}`,
      sublabel: 'Aportes en efectivo / bancos',
      accent: 'navy',
    },
    {
      label: 'Acciones en Circulación',
      value: `${totalAcciones.toLocaleString('es-CO')}`,
      sublabel: 'Acciones ordinarias nominativas',
      accent: 'navy',
    },
    {
      label: 'Valor Nominal Unitario',
      value: '$1.000 COP',
      sublabel: 'Valor nominal por acción',
      accent: 'emerald',
    },
    {
      label: 'Saldo Pendiente',
      value: `$${totalPendiente.toLocaleString('es-CO')}`,
      sublabel: totalPendiente === 0 ? 'Paz y Salvo Total' : 'Saldo por aportar',
      accent: totalPendiente === 0 ? 'emerald' : 'amber',
    },
  ]);

  const tableData = accionistas.map((acc, index) => [
    (index + 1).toString(),
    `${acc.nombreCompleto}\n${acc.cargoRepresentacion ? `(${acc.cargoRepresentacion})` : ''}`.trim(),
    `C.C. ${acc.numeroDocumento}`,
    acc.domicilio,
    acc.acciones.toLocaleString('es-CO'),
    `$${acc.valorNominal.toLocaleString('es-CO')}`,
    `$${acc.valorPagado.toLocaleString('es-CO')}`,
    acc.saldoPendiente === 0 ? '$0 (Paz y Salvo)' : `$${acc.saldoPendiente.toLocaleString('es-CO')}`,
    `${acc.porcentajeParticipacion.toFixed(2)}%`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [[
      'No.',
      'Accionista / Razón Social',
      'Identificación',
      'Domicilio',
      'Acciones',
      'Vr. Nominal',
      'Vr. Pagado',
      'Saldo Pend.',
      '% Part.',
    ]],
    body: tableData,
    foot: [[
      '',
      'TOTALES CONSOLIDADOS',
      '',
      '',
      totalAcciones.toLocaleString('es-CO'),
      '',
      `$${totalPagado.toLocaleString('es-CO')}`,
      `$${totalPendiente.toLocaleString('es-CO')}`,
      '100,00%',
    ]],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.4, cellPadding: 2.8 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { halign: 'left', cellWidth: 42, fontStyle: 'bold' },
      2: { halign: 'center', cellWidth: 26 },
      3: { halign: 'left', cellWidth: 28 },
      4: { halign: 'right', cellWidth: 17, fontStyle: 'bold' },
      5: { halign: 'right', cellWidth: 16 },
      6: { halign: 'right', cellWidth: 20, fontStyle: 'bold' },
      7: { halign: 'right', cellWidth: 15 },
      8: { halign: 'right', cellWidth: 14, fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, finalY, contentWidth, 31, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, finalY, 1.8, 31, 'F');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('DECLARACIÓN Y CERTIFICACIÓN LEGAL DE LIBRO DE REGISTRO:', marginX + 5, finalY + 5.5);

  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `1. La presente certificación hace constar que los datos registrados en este documento concuerdan exactamente con las inscripciones vigentes en el Libro de Registro de Accionistas de ${empresa.razonSocial}.`,
    marginX + 5,
    finalY + 11,
    { maxWidth: contentWidth - 9 }
  );
  doc.text(
    `2. El capital pagado registrado asciende a $${totalPagado.toLocaleString('es-CO')} COP, distribuido en ${totalAcciones.toLocaleString('es-CO')} acciones ordinarias.`,
    marginX + 5,
    finalY + 18,
    { maxWidth: contentWidth - 9 }
  );
  doc.text(
    '3. La representación legal principal de la compañía está debidamente inscrita en Cámara de Comercio a nombre de JESÚS DAVID CANTILLO PAREJO (C.C. 1.080.022.532).',
    marginX + 5,
    finalY + 24.5,
    { maxWidth: contentWidth - 9 }
  );

  drawExecutiveSignatures(doc, finalY + 32, [
    { cargo: 'JESÚS DAVID CANTILLO PAREJO', nombre: 'Representante Legal Principal', detalle: 'C.C. 1.080.022.532 de Sitionuevo' },
    { cargo: 'DEPARTAMENTO CONTABLE Y FINANCIERO', nombre: empresa.razonSocial, detalle: 'Certificación de Libros de Comercio' },
  ]);

  drawExecutiveFooter(doc, empresa, 'Libro Oficial de Accionistas (S.A.S.)');
  return doc;
}
