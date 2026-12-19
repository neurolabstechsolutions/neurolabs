import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa } from '../../types';
import { ReporteBalanceGeneral, ReporteEstadoResultados } from '../accounting/reports';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

/**
 * Genera el PDF Certificado Oficial del Estado de Situación Financiera (Balance General)
 * y Estado de Resultados Integral (PyG) bajo NIIF / PUC Colombia y Art. 37 Ley 222 de 1995.
 */
export async function generarPdfBalanceYPyG(
  empresa: Empresa,
  balanceGeneral: ReporteBalanceGeneral,
  pyg: ReporteEstadoResultados,
  tarjetaContador?: string,
  nombreContador?: string
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const marginX = 14;
  const contentWidth = 182;

  // ===============================================================
  // PÁGINA 1: ESTADO DE SITUACIÓN FINANCIERA (BALANCE GENERAL)
  // ===============================================================
  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'ESTADO DE SITUACIÓN FINANCIERA (BALANCE GENERAL)',
    subtitulo: 'Presentación certificada bajo NIIF Pymes Colombia y Plan Único de Cuentas (PUC)',
    codigoDoc: 'FIN-BG-NIIF',
    dependencia: 'CONTABILIDAD GENERAL',
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Total Activos (Clase 1)',
      value: `$${balanceGeneral.totalActivos.toLocaleString('es-CO')}`,
      sublabel: `${balanceGeneral.activosDetalle.length} cuentas con saldo`,
      accent: 'navy',
    },
    {
      label: 'Total Pasivos (Clase 2)',
      value: `$${balanceGeneral.totalPasivos.toLocaleString('es-CO')}`,
      sublabel: `${balanceGeneral.pasivosDetalle.length} obligaciones`,
      accent: 'amber',
    },
    {
      label: 'Patrimonio (Clase 3 + Res.)',
      value: `$${balanceGeneral.totalPatrimonio.toLocaleString('es-CO')}`,
      sublabel: balanceGeneral.ecuacionBalanceada ? 'Ecuación patrimonial cuadrada' : 'Revisar cuadre contable',
      accent: balanceGeneral.ecuacionBalanceada ? 'emerald' : 'danger',
    },
  ]);

  const bgRows: string[][] = [];
  bgRows.push(['1. ACTIVOS', '', '']);
  balanceGeneral.activosDetalle.forEach((a) => {
    bgRows.push([a.codigo, a.nombre, `$${a.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);
  });
  bgRows.push(['', 'TOTAL ACTIVOS (CLASE 1)', `$${balanceGeneral.totalActivos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);

  bgRows.push(['2. PASIVOS', '', '']);
  if (balanceGeneral.pasivosDetalle.length === 0) {
    bgRows.push(['-', 'Sin obligaciones pasivas pendientes a la fecha de corte', '$0,00']);
  } else {
    balanceGeneral.pasivosDetalle.forEach((p) => {
      bgRows.push([p.codigo, p.nombre, `$${p.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);
    });
  }
  bgRows.push(['', 'TOTAL PASIVOS (CLASE 2)', `$${balanceGeneral.totalPasivos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);

  bgRows.push(['3. PATRIMONIO', '', '']);
  balanceGeneral.patrimonioDetalle.forEach((pt) => {
    bgRows.push([pt.codigo, pt.nombre, `$${pt.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);
  });
  bgRows.push(['', 'TOTAL PATRIMONIO (CLASE 3)', `$${balanceGeneral.totalPatrimonio.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]);
  bgRows.push([
    'EQ',
    `ECUACIÓN PATRIMONIAL (PASIVO + PATRIMONIO) — ${balanceGeneral.ecuacionBalanceada ? 'CUADRADO' : 'REVISAR'}`,
    `$${(balanceGeneral.totalPasivos + balanceGeneral.totalPatrimonio).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['Cuenta PUC', 'Concepto / Denominación Contable', 'Saldo ($ COP)']],
    body: bgRows,
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.4, cellPadding: 2.3 },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 118, halign: 'left' },
      2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      const raw = (Array.isArray(data.row.raw) ? data.row.raw : []) as string[];
      const texto = String(raw[1] || '');
      const col0 = String(raw[0] || '');
      if (col0.endsWith('. ACTIVOS') || col0.endsWith('. PASIVOS') || col0.endsWith('. PATRIMONIO')) {
        data.cell.styles.fillColor = EXEC_COLORS.warmBg;
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.textColor = EXEC_COLORS.navy;
      }
      if (texto.startsWith('TOTAL ') || texto.startsWith('ECUACIÓN ')) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = texto.startsWith('ECUACIÓN') ? EXEC_COLORS.navy : [241, 245, 249];
        if (texto.startsWith('ECUACIÓN')) {
          data.cell.styles.textColor = EXEC_COLORS.white;
        }
      }
    },
  });

  // ===============================================================
  // PÁGINA 2: ESTADO DE RESULTADOS INTEGRAL (PyG) + CERTIFICACIÓN
  // ===============================================================
  doc.addPage();
  let curY2 = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'ESTADO DE RESULTADOS INTEGRAL (PÉRDIDAS Y GANANCIAS)',
    subtitulo: 'Depuración de ingresos, costos de venta, gastos operacionales y resultado neto del periodo',
    codigoDoc: 'FIN-PYG-NIIF',
    dependencia: 'CONTABILIDAD GENERAL',
  });

  curY2 = drawExecutiveKpis(doc, curY2, [
    {
      label: 'Ingresos Totales (Clase 4)',
      value: `$${pyg.ingresosOperacionales.toLocaleString('es-CO')}`,
      sublabel: `Utilidad Bruta: $${pyg.utilidadBruta.toLocaleString('es-CO')}`,
      accent: 'navy',
    },
    {
      label: 'Costos y Gastos (Clases 5 y 6)',
      value: `$${(pyg.costoVentas + pyg.gastosOperacionales).toLocaleString('es-CO')}`,
      sublabel: `Operacional: $${pyg.utilidadOperacional.toLocaleString('es-CO')}`,
      accent: 'amber',
    },
    {
      label: 'Utilidad Neta del Ejercicio',
      value: `$${pyg.utilidadNeta.toLocaleString('es-CO')}`,
      sublabel: `Provisión renta est.: $${pyg.impuestosEstimados.toLocaleString('es-CO')}`,
      accent: pyg.utilidadNeta >= 0 ? 'emerald' : 'danger',
    },
  ]);

  const pygRows: string[][] = [
    ['(+) INGRESOS OPERACIONALES / NO OPERACIONALES (CLASE 4)', `$${pyg.ingresosOperacionales.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(-) COSTO DE VENTAS Y SERVICIOS (CLASE 6)', `-$${pyg.costoVentas.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(=) UTILIDAD BRUTA OPERACIONAL', `$${pyg.utilidadBruta.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(-) GASTOS OPERACIONALES DE ADMINISTRACIÓN Y NÓMINA (CLASE 5)', `-$${pyg.gastosOperacionales.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(=) UTILIDAD OPERACIONAL ANTES DE IMPUESTOS', `$${pyg.utilidadOperacional.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(-) PROVISIÓN IMPUESTO DE RENTA ESTIMADO (35%)', `-$${pyg.impuestosEstimados.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
    ['(=) UTILIDAD NETA DEL EJERCICIO', `$${pyg.utilidadNeta.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`],
  ];

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY2,
    head: [['Rubro del Estado de Resultados Integral', 'Valor ($ COP)']],
    body: pygRows,
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.8, cellPadding: 2.8 },
    columnStyles: {
      0: { cellWidth: 136 },
      1: { cellWidth: 46, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.row.index === pygRows.length - 1) {
        data.cell.styles.fillColor = EXEC_COLORS.navy;
        data.cell.styles.textColor = EXEC_COLORS.white;
        data.cell.styles.fontStyle = 'bold';
      } else if (data.row.index === 2 || data.row.index === 4) {
        data.cell.styles.fillColor = EXEC_COLORS.warmBg;
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  if (pyg.desglose.length > 0) {
    const yDes = (doc as any).lastAutoTable.finalY + 5;
    autoTable(doc, {
      ...EXEC_TABLE_STYLES,
      startY: yDes,
      head: [['Cuenta PUC', 'Detalle Analítico de Cuentas Nominales (4, 5 y 6)', 'Movimiento Neto ($ COP)']],
      body: pyg.desglose.map((d) => [d.codigo, d.nombre, `$${d.valor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`]),
      headStyles: { fillColor: EXEC_COLORS.slateHeader, textColor: EXEC_COLORS.white, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 24, halign: 'center', fontStyle: 'bold' },
        1: { cellWidth: 118 },
        2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
      },
    });
  }

  let yAfter = ((doc as any).lastAutoTable?.finalY || 140) + 8;
  if (yAfter > 240) {
    doc.addPage();
    yAfter = 24;
  }

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, yAfter, contentWidth, 17, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, yAfter, 1.8, 17, 'F');
  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CERTIFICACIÓN DE ESTADOS FINANCIEROS (ART. 37 LEY 222 DE 1995):', marginX + 5, yAfter + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `Los suscritos Representante Legal y Contador Público de ${empresa.razonSocial} certificamos que hemos verificado previamente las afirmaciones contenidas en estos Estados Financieros y que las cifras han sido tomadas fielmente de los libros oficiales de contabilidad.`,
    marginX + 5,
    yAfter + 10,
    { maxWidth: contentWidth - 9 }
  );

  drawExecutiveSignatures(doc, yAfter + 18, [
    { cargo: 'REPRESENTANTE LEGAL', nombre: empresa.razonSocial, detalle: `NIT ${empresa.nit}-${empresa.dv}` },
    {
      cargo: nombreContador?.trim() || 'CONTADOR PÚBLICO',
      detalle: tarjetaContador?.trim() ? `T.P. ${tarjetaContador.trim()}` : 'Certificación Contable NIIF',
    },
  ]);

  drawExecutiveFooter(doc, empresa, 'Estados Financieros Certificados (NIIF)');
  return doc;
}
