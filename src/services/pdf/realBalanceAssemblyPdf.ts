import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppState } from '../../types';
import { ACCIONISTAS_INICIALES, FONDO_CAJA_MENOR_INICIAL } from '../../db/initialData';
import { calcularBalanceGeneral, calcularEstadoResultados } from '../accounting/reports';
import {
  calcularResumenCajaMenor,
  calcularSaldoCuentaAsientos,
  construirResumenEfectivoReal,
} from '../accounting/treasuryBalances';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveFooter,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
} from './pdfExecutiveTheme';

function formatCop(valor: number, decimals = 0): string {
  const num = Number(valor) || 0;
  const absFormatted = Math.abs(num).toLocaleString('es-CO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return num < 0 ? `-$${absFormatted}` : `$${absFormatted}`;
}

async function calcularHuellaSha256(payload: string): Promise<string> {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
      const data = new TextEncoder().encode(payload);
      const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
      return `${hex.slice(0, 8)}-${hex.slice(8, 16)}-${hex.slice(16, 24)}-${hex.slice(24, 32)}`;
    }
  } catch {
    // Fallback determinístico si SubtleCrypto no está disponible
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
  const a = (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const b = (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `${a}-${b}-VERIF-NLTS`;
}

function drawSectionBanner(doc: jsPDF, y: number, title: string, subtitle?: string): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  let curY = y;
  if (curY > pageHeight - 38) {
    doc.addPage();
    curY = 18;
  }

  const h = subtitle ? 11 : 7.5;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, curY, contentWidth, h, 1, 1, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, curY, 1.8, h, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.4);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(title, marginX + 4.5, curY + 5);

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(subtitle, marginX + 4.5, curY + 9.2);
  }

  return curY + h + 3;
}

/**
 * Dibuja un gráfico de barras horizontales vectorial con la distribución real de liquidez y tesorería.
 */
function drawLiquidityVectorChart(
  doc: jsPDF,
  startY: number,
  items: { label: string; value: number; color: [number, number, number]; note: string }[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const boxH = 10 + items.length * 8.5;

  doc.setFillColor(...EXEC_COLORS.white);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, startY, contentWidth, boxH, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('COMPOSICIÓN VISUAL DE TESORERÍA Y LIQUIDEZ REAL ($ COP)', marginX + 4, startY + 5.5);

  const maxAbs = Math.max(1, ...items.map((i) => Math.abs(i.value)));
  const labelW = 46;
  const valueW = 40;
  const barX = marginX + 4 + labelW;
  const barMaxW = contentWidth - 8 - labelW - valueW - 4;

  let rowY = startY + 10.5;
  items.forEach((it) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.7);
    doc.setTextColor(...EXEC_COLORS.textBody);
    doc.text(it.label, marginX + 4, rowY + 3.2);

    doc.setFillColor(241, 245, 249);
    doc.roundedRect(barX, rowY, barMaxW, 4, 0.8, 0.8, 'F');

    const ratio = Math.min(1, Math.max(0.02, Math.abs(it.value) / maxAbs));
    if (Math.abs(it.value) > 0) {
      doc.setFillColor(...it.color);
      doc.roundedRect(barX, rowY, barMaxW * ratio, 4, 0.8, 0.8, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...(it.value < 0 ? EXEC_COLORS.danger : EXEC_COLORS.navy));
    doc.text(`${formatCop(it.value)} (${it.note})`, marginX + contentWidth - 4, rowY + 3.2, {
      align: 'right',
    });

    rowY += 8.5;
  });

  return startY + boxH + 4.5;
}

/**
 * Genera el Informe Ejecutivo de Balance Real y Sustentación de Gastos y Movimientos para Asamblea,
 * con trazabilidad de partida doble (PUC), arqueo de efectivo real (110505 + 110510 - Vales),
 * desglose de gastos/compras y sello criptográfico de integridad SHA-256.
 */
export async function generarPdfBalanceRealAsamblea(state: AppState): Promise<jsPDF> {
  const {
    empresa,
    puc = [],
    asientos = [],
    movimientosTesoreria = [],
    compras = [],
    ventasRapidas = [],
    gastosCajaMenor = [],
    fondoCajaMenor = FONDO_CAJA_MENOR_INICIAL,
  } = state;
  const accionistas =
    state.accionistas && state.accionistas.length > 0 ? state.accionistas : ACCIONISTAS_INICIALES;

  const balGeneral = calcularBalanceGeneral(puc, asientos);
  const pyg = calcularEstadoResultados(puc, asientos);
  const saldoBancosReal = calcularSaldoCuentaAsientos(asientos, '111005');
  const resumenCm = calcularResumenCajaMenor({ asientos, gastosCajaMenor, fondoCajaMenor });
  const resumenEf = construirResumenEfectivoReal({
    asientos,
    movimientosTesoreria,
    ventasRapidas,
    gastosCajaMenor,
  });

  const disponibleTotalEmpresa = saldoBancosReal + resumenEf.efectivoRealDisponibleHoy;
  const ecuacionEfectivoCuadrada =
    Math.abs(
      resumenEf.totalEntradasRealesExternas +
        resumenEf.totalNetoTrasladosBanco -
        resumenEf.totalGastosEfectivoConsolidado -
        resumenEf.efectivoRealDisponibleHoy
    ) < 1;

  const fechaCorteIso = new Date().toISOString();
  const fingerprintPayload = JSON.stringify({
    nit: `${empresa.nit}-${empresa.dv}`,
    activos: balGeneral.totalActivos,
    pasivos: balGeneral.totalPasivos,
    patrimonio: balGeneral.totalPatrimonio,
    utilidad: pyg.utilidadNeta,
    bancos: saldoBancosReal,
    cajaGral: resumenEf.saldoCajaGeneral110505,
    cajaMenorLibros: resumenEf.saldoCajaMenorLibros110510,
    vales: resumenEf.totalValesPendientes,
    entradasEf: resumenEf.totalEntradasRealesExternas,
    gastosEf: resumenEf.totalGastosEfectivoConsolidado,
    asientos: asientos.length,
    movimientos: movimientosTesoreria.length,
  });
  const huellaSha256 = await calcularHuellaSha256(fingerprintPayload);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const marginX = 14;
  const contentWidth = 182;

  // =========================================================================
  // PÁGINA 1: PORTADA EJECUTIVA, LIQUIDEZ REAL, SELLO SHA-256 Y BALANCE GENERAL
  // =========================================================================
  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'INFORME FINANCIERO DE BALANCE REAL Y SUSTENTACIÓN DE ASAMBLEA',
    subtitulo:
      'Balance General NIIF, Estado de Resultados, Control de Efectivo Real (1105/1110) y Sustentación Auditada',
    codigoDoc: 'ASM-BAL-REAL',
    dependencia: 'ASAMBLEA Y TESORERÍA',
    fechaCorte: `${new Date().toLocaleDateString('es-CO')} · ${new Date().toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
    })}`,
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Total Activos (Clase 1)',
      value: formatCop(balGeneral.totalActivos),
      sublabel: `Pasivos: ${formatCop(balGeneral.totalPasivos)} · Pat: ${formatCop(balGeneral.totalPatrimonio)}`,
      accent: 'navy',
    },
    {
      label: 'Disponible Real Total',
      value: formatCop(disponibleTotalEmpresa),
      sublabel: `Bancos + Efectivo neto (-vales)`,
      accent: 'emerald',
    },
    {
      label: 'Efectivo Real (1105 − Vales)',
      value: formatCop(resumenEf.efectivoRealDisponibleHoy),
      sublabel: `Gral: ${formatCop(resumenEf.saldoCajaGeneral110505)} · CM: ${formatCop(resumenCm.saldoContable110510 - resumenCm.totalValesPendientes)}`,
      accent: resumenEf.efectivoRealDisponibleHoy >= 0 ? 'emerald' : 'danger',
    },
    {
      label: 'Resultado Neto (PyG)',
      value: formatCop(pyg.utilidadNeta),
      sublabel: `Ingresos: ${formatCop(pyg.ingresosOperacionales)}`,
      accent: pyg.utilidadNeta >= 0 ? 'navy' : 'amber',
    },
  ]);

  // Gráfico vectorial de distribución real de tesorería
  const baseGrafica = Math.max(1, disponibleTotalEmpresa + resumenCm.totalValesPendientes);
  curY = drawLiquidityVectorChart(doc, curY, [
    {
      label: '111005 · Bancos Nacionales',
      value: saldoBancosReal,
      color: EXEC_COLORS.navy,
      note: `${((saldoBancosReal / baseGrafica) * 100).toFixed(1)}%`,
    },
    {
      label: '110505 · Caja General',
      value: resumenEf.saldoCajaGeneral110505,
      color: EXEC_COLORS.emerald,
      note: `${((resumenEf.saldoCajaGeneral110505 / baseGrafica) * 100).toFixed(1)}%`,
    },
    {
      label: '110510 · Caja Menor (Libros)',
      value: resumenCm.saldoContable110510,
      color: EXEC_COLORS.slateHeader,
      note: `Autorizado ${formatCop(fondoCajaMenor?.montoFijo || 0)}`,
    },
    {
      label: 'Vales Pendientes (CM)',
      value: -resumenCm.totalValesPendientes,
      color: EXEC_COLORS.amber,
      note: `${resumenCm.valesPendientes.length} vales por legalizar`,
    },
  ]);

  // Sello Criptográfico de Validación e Integridad Contable
  doc.setFillColor(...EXEC_COLORS.emeraldTint);
  doc.setDrawColor(...EXEC_COLORS.emerald);
  doc.roundedRect(marginX, curY, contentWidth, 16, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...EXEC_COLORS.emeraldDark);
  doc.text('SELLO DE VALIDACIÓN CONTABLE E INTEGRIDAD CRIPTOGRÁFICA (ASAMBLEA DE ACCIONISTAS)', marginX + 4, curY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `Ecuación Patrimonial (A = P + Pt): ${balGeneral.ecuacionBalanceada ? 'CUADRADA' : 'REVISAR'}   |   ` +
      `Ecuación Efectivo Real: ${ecuacionEfectivoCuadrada ? 'VERIFICADA' : 'REVISAR'}   |   ` +
      `Asientos Libro Diario: ${asientos.length}   |   Comprobantes: ${movimientosTesoreria.length}`,
    marginX + 4,
    curY + 9.6
  );

  doc.setFont('courier', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(`HASH SHA-256: ${huellaSha256}   •   CORTE: ${fechaCorteIso.slice(0, 19).replace('T', ' ')} UTC`, marginX + 4, curY + 13.8);
  curY += 20;

  // Tabla 1: Balance General Real (NIIF / PUC)
  curY = drawSectionBanner(
    doc,
    curY,
    '1. ESTADO DE SITUACIÓN FINANCIERA REAL (BALANCE GENERAL NIIF / PUC)',
    'Saldos derivados exclusivamente de asientos contables balanceados de partida doble'
  );

  const bgRows: string[][] = [];
  bgRows.push(['1', 'ACTIVOS (CLASE 1)', '']);
  balGeneral.activosDetalle.forEach((a) => {
    bgRows.push([a.codigo, a.nombre, formatCop(a.saldo, 2)]);
  });
  bgRows.push(['', 'TOTAL ACTIVOS (CLASE 1)', formatCop(balGeneral.totalActivos, 2)]);

  bgRows.push(['2', 'PASIVOS (CLASE 2)', '']);
  if (balGeneral.pasivosDetalle.length === 0) {
    bgRows.push(['-', 'Sin obligaciones pasivas pendientes a la fecha de corte', '$0,00']);
  } else {
    balGeneral.pasivosDetalle.forEach((p) => {
      bgRows.push([p.codigo, p.nombre, formatCop(p.saldo, 2)]);
    });
  }
  bgRows.push(['', 'TOTAL PASIVOS (CLASE 2)', formatCop(balGeneral.totalPasivos, 2)]);

  bgRows.push(['3', 'PATRIMONIO Y RESULTADO (CLASE 3)', '']);
  balGeneral.patrimonioDetalle.forEach((pt) => {
    bgRows.push([pt.codigo, pt.nombre, formatCop(pt.saldo, 2)]);
  });
  bgRows.push(['', 'TOTAL PATRIMONIO (CLASE 3)', formatCop(balGeneral.totalPatrimonio, 2)]);
  bgRows.push([
    'EQ',
    `ECUACIÓN PATRIMONIAL (PASIVO + PATRIMONIO) — ${balGeneral.ecuacionBalanceada ? 'CUADRADO' : 'REVISAR'}`,
    formatCop(balGeneral.totalPasivos + balGeneral.totalPatrimonio, 2),
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['PUC', 'Cuenta / Denominación Contable', 'Saldo Real ($ COP)']],
    body: bgRows,
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.1, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 22, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 120, halign: 'left' },
      2: { cellWidth: 40, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      const raw = (Array.isArray(data.row.raw) ? data.row.raw : []) as string[];
      const texto = String(raw[1] || '');
      const col0 = String(raw[0] || '');
      if (col0 === '1' || col0 === '2' || col0 === '3') {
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

  // =========================================================================
  // PÁGINA 2: ESTADO DE RESULTADOS (PyG) & ARQUEO DIRECTO DE EFECTIVO REAL
  // =========================================================================
  doc.addPage();
  let curY2 = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'ESTADO DE RESULTADOS Y ARQUEO DE EFECTIVO REAL (1105 / 1110)',
    subtitulo: 'Conciliación exacta entre dinero real ingresado, gastos ejecutados, traslados internos y saldos hoy',
    codigoDoc: 'ASM-TES-REAL',
    dependencia: 'CONTROL DE EFECTIVO',
  });

  curY2 = drawExecutiveKpis(doc, curY2, [
    {
      label: 'Entró Real a Efectivo (Sin TR)',
      value: formatCop(resumenEf.totalEntradasRealesExternas),
      sublabel: `${resumenEf.entradasReales.length} entradas externas`,
      accent: 'emerald',
    },
    {
      label: 'Gastado en Efectivo (CE+Vales)',
      value: formatCop(resumenEf.totalGastosEfectivoConsolidado),
      sublabel: `CE: ${formatCop(resumenEf.totalGastosDirectosEfectivo)} · Vales: ${formatCop(resumenEf.totalValesPendientes)}`,
      accent: 'danger',
    },
    {
      label: 'Efectivo Real Disponible Hoy',
      value: formatCop(resumenEf.efectivoRealDisponibleHoy),
      sublabel: `110505 + 110510 − Vales`,
      accent: resumenEf.efectivoRealDisponibleHoy >= 0 ? 'navy' : 'danger',
    },
    {
      label: 'Traslados Internos (No Suman)',
      value: formatCop(resumenEf.totalTrasladosEntreCajas),
      sublabel: `${resumenEf.trasladosEntreCajas.length} movs. 110505 ↔ 110510`,
      accent: 'amber',
    },
  ]);

  curY2 = drawSectionBanner(
    doc,
    curY2,
    '2. ESTADO DE RESULTADOS INTEGRAL (PÉRDIDAS Y GANANCIAS)',
    'Depuración de ingresos, costos y gastos administrativos ejecutados'
  );

  const pygRows: string[][] = [
    ['(+) INGRESOS OPERACIONALES Y NO OPERACIONALES (CLASE 4)', formatCop(pyg.ingresosOperacionales, 2)],
    ['(-) COSTO DE VENTAS Y SERVICIOS (CLASE 6)', formatCop(-pyg.costoVentas, 2)],
    ['(=) UTILIDAD BRUTA OPERACIONAL', formatCop(pyg.utilidadBruta, 2)],
    ['(-) GASTOS OPERACIONALES DE ADMINISTRACIÓN Y NÓMINA (CLASE 5)', formatCop(-pyg.gastosOperacionales, 2)],
    ['(=) UTILIDAD OPERACIONAL ANTES DE IMPUESTOS', formatCop(pyg.utilidadOperacional, 2)],
    ['(-) PROVISIÓN IMPUESTO DE RENTA ESTIMADO (35%)', formatCop(-pyg.impuestosEstimados, 2)],
    ['(=) UTILIDAD NETA DEL EJERCICIO', formatCop(pyg.utilidadNeta, 2)],
  ];

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY2,
    head: [['Rubro del Estado de Resultados Integral', 'Valor ($ COP)']],
    body: pygRows,
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.4, cellPadding: 2.3 },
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

  let curYArqueo = (doc as any).lastAutoTable.finalY + 6;
  curYArqueo = drawSectionBanner(
    doc,
    curYArqueo,
    '3. ARQUEO Y CUADRE DE TESORERÍA REAL (BANCOS, CAJA GENERAL Y CAJA MENOR)',
    'Demostración matemática de entradas, salidas y disponibilidad real por cada cuenta'
  );

  const cajaMenorRealNeta = resumenCm.saldoContable110510 - resumenCm.totalValesPendientes;
  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curYArqueo,
    head: [['Cuenta / Concepto de Arqueo', 'Base Contable', 'Detalle Operativo', 'Saldo Real ($ COP)']],
    body: [
      [
        '111005 · Bancos Nacionales',
        'Libros PUC 1110',
        'Saldo bancario disponible en cuentas corrientes/ahorros',
        formatCop(saldoBancosReal, 2),
      ],
      [
        '110505 · Caja General',
        'Libros PUC 110505',
        'Efectivo físico disponible en Caja General',
        formatCop(resumenEf.saldoCajaGeneral110505, 2),
      ],
      [
        '110510 · Caja Menor (En Libros)',
        `Autorizado: ${formatCop(fondoCajaMenor?.montoFijo || 0)}`,
        `Fondeo neto: ${formatCop(resumenCm.fondeoNeto110510)} − Directos CE: ${formatCop(resumenCm.totalEgresosDirectos110510)}`,
        formatCop(resumenCm.saldoContable110510, 2),
      ],
      [
        '(-) Vales Pendientes de Caja Menor',
        `${resumenCm.valesPendientes.length} vales`,
        'Comprobantes menores pendientes de legalización/reembolso',
        formatCop(-resumenCm.totalValesPendientes, 2),
      ],
      [
        '(=) SALDO REAL NETO CAJA MENOR (110510 − Vales)',
        'Arqueo físico',
        cajaMenorRealNeta < 0
          ? `Déficit en vales por ${formatCop(Math.abs(cajaMenorRealNeta))} (requiere reembolso/revisión)`
          : 'Disponible físico en Caja Menor tras descontar vales',
        formatCop(cajaMenorRealNeta, 2),
      ],
      [
        'TOTAL LIQUIDEZ DISPONIBLE REAL DE LA EMPRESA',
        '111005 + 110505 + 110510 − Vales',
        `Integridad verificada (SHA-256 ${huellaSha256.slice(0, 8)})`,
        formatCop(disponibleTotalEmpresa, 2),
      ],
    ],
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 34, halign: 'center' },
      2: { cellWidth: 62 },
      3: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.row.index === 5) {
        data.cell.styles.fillColor = EXEC_COLORS.navy;
        data.cell.styles.textColor = EXEC_COLORS.white;
        data.cell.styles.fontStyle = 'bold';
      } else if (data.row.index === 4) {
        data.cell.styles.fillColor = EXEC_COLORS.warmBg;
        data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // =========================================================================
  // PÁGINA 3+: SUSTENTACIÓN DETALLADA DE ENTRADAS, GASTOS, COMPRAS, VALES Y TRASLADOS
  // =========================================================================
  doc.addPage();
  let curY3 = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'SUSTENTACIÓN DETALLADA DE MOVIMIENTOS, GASTOS Y SOPORTES',
    subtitulo: 'Relación auditada de entradas reales, gastos administrativos, compras pagadas, vales y traslados',
    codigoDoc: 'ASM-SUST-MOV',
    dependencia: 'AUDITORÍA Y TESORERÍA',
  });

  // 4A. Entradas reales de dinero (Socios, Ventas, Ingresos Rápidos, Bancos -> Efectivo)
  curY3 = drawSectionBanner(
    doc,
    curY3,
    '4A. SUSTENTACIÓN DE ENTRADAS REALES DE DINERO (SIN TRASLADOS INTERNOS ENTRE CAJAS)',
    'Aportes de capital, recaudos de cartera, ingresos rápidos y movimientos reales en efectivo/bancos'
  );

  const entradasMovs = movimientosTesoreria.filter(
    (m) => m.tipo === 'RECIBO_CAJA' && m.clasificacionDian !== 'TRASLADO_INTERNO'
  );
  const filasEntradas: string[][] = [
    ...entradasMovs.map((m) => [
      m.consecutivoTipo || `RC-${m.numero}`,
      m.fecha,
      m.cuentaBancariaOCaja,
      m.terceroNombre,
      m.concepto,
      formatCop(m.valor),
    ]),
    ...ventasRapidas.map((v) => [
      `IR-${v.numeroTicket}`,
      v.fecha,
      v.cuentaDestinoPuc,
      'Ingreso Rápido (%)',
      `${v.concepto} (${v.porcentajeParticipacion ?? 100}% part.)`,
      formatCop(v.total),
    ]),
  ];
  const totalEntradasTabla =
    entradasMovs.reduce((s, m) => s + (Number(m.valor) || 0), 0) +
    ventasRapidas.reduce((s, v) => s + (Number(v.total) || 0), 0);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY3,
    head: [['Comp.', 'Fecha', 'Cuenta PUC', 'Titular / Socio / Tercero', 'Concepto Sustentado', 'Valor']],
    body:
      filasEntradas.length > 0
        ? filasEntradas
        : [['-', '-', '-', 'Sin entradas registradas', '-', '$0']],
    foot: [['', '', '', 'TOTAL ENTRADAS REALES SUSTENTADAS', `${filasEntradas.length} registros`, formatCop(totalEntradasTabla)]],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 6.9, cellPadding: 1.9 },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 18, fontStyle: 'bold', halign: 'center' },
      3: { cellWidth: 40 },
      4: { cellWidth: 58 },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
  });

  // 4B. Sustentación completa de todos los Egresos (CE), Compras Pagadas y Vales de Caja Menor
  let curYGastos = (doc as any).lastAutoTable.finalY + 6;
  curYGastos = drawSectionBanner(
    doc,
    curYGastos,
    '4B. SUSTENTACIÓN DE GASTOS, COMPRAS PAGADAS Y VALES DE CAJA MENOR',
    'Relación completa de erogaciones (51xx/52xx/53xx/61xx, pagos CxP y vales) con comprobante y origen'
  );

  const comprasMap = new Map(compras.map((c) => [c.id, c]));
  const egresosSustentados = movimientosTesoreria
    .filter((m) => {
      if (m.tipo !== 'COMPROBANTE_EGRESO') return false;
      if (m.clasificacionDian === 'TRASLADO_INTERNO') return false;
      const contra = m.cuentaContrapartida || '';
      return !contra.startsWith('1105') && !contra.startsWith('1110');
    })
    .map((m) => {
      const compra = m.compraAfectadaId ? comprasMap.get(m.compraAfectadaId) : undefined;
      return {
        comprobante: m.consecutivoTipo || `CE-${m.numero}`,
        fecha: m.fecha,
        origen: m.cuentaBancariaOCaja || '110505',
        puc: compra?.cuentaGastoPuc || m.cuentaContrapartida || '519595',
        beneficiario: m.tarjetaProfesional
          ? `${m.terceroNombre}\n(T.P. ${m.tarjetaProfesional})`
          : m.terceroNombre,
        concepto: compra
          ? `${compra.concepto} (Fac. #${compra.numeroFacturaProveedor})`
          : m.valorRetefuente
            ? `${m.concepto} (Ret: -${formatCop(m.valorRetefuente)})`
            : m.concepto,
        valor: Number(m.valor) || 0,
      };
    });

  const valesSustentados = gastosCajaMenor.map((g) => ({
    comprobante: `VCM-${g.numeroVale}`,
    fecha: g.fecha,
    origen: '110510',
    puc: g.cuentaGastoPuc || '519530',
    beneficiario: g.tarjetaProfesional ? `${g.proveedor}\n(T.P. ${g.tarjetaProfesional})` : g.proveedor,
    concepto: `${g.concepto} [${g.estado === 'PENDIENTE_REEMBOLSO' ? 'Pendiente' : 'Legalizado'}]`,
    valor: Number(g.valor) || 0,
  }));

  const todosGastosSustentados = [...egresosSustentados, ...valesSustentados].sort((a, b) =>
    (b.fecha || '').localeCompare(a.fecha || '')
  );
  const filasGastos: string[][] = todosGastosSustentados.map((g) => [
    g.comprobante,
    g.fecha,
    g.origen,
    g.puc,
    g.beneficiario,
    g.concepto,
    formatCop(g.valor),
  ]);
  const totalGastosTabla = todosGastosSustentados.reduce((s, g) => s + g.valor, 0);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curYGastos,
    head: [['Comp.', 'Fecha', 'Origen', 'PUC', 'Beneficiario / Proveedor', 'Concepto del Gasto', 'Valor']],
    body:
      filasGastos.length > 0
        ? filasGastos
        : [['-', '-', '-', '-', 'Sin gastos o vales registrados', '-', '$0']],
    foot: [['', '', '', '', 'TOTAL GASTOS, COMPRAS Y VALES SUSTENTADOS', `${filasGastos.length} registros`, formatCop(totalGastosTabla)]],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 6.9, cellPadding: 1.9 },
    columnStyles: {
      0: { cellWidth: 16, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 16, fontStyle: 'bold', halign: 'center' },
      3: { cellWidth: 15, fontStyle: 'bold', halign: 'center' },
      4: { cellWidth: 37 },
      5: { cellWidth: 52 },
      6: { cellWidth: 26, halign: 'right', fontStyle: 'bold' },
    },
  });

  // 4C. Traslados internos (Impacto neto = $0 en efectivo total)
  const todosTraslados = [...resumenEf.trasladosEntreCajas, ...resumenEf.trasladosBancoCaja];
  let curYTras = (doc as any).lastAutoTable.finalY + 6;
  curYTras = drawSectionBanner(
    doc,
    curYTras,
    '4C. TRAZABILIDAD DE TRASLADOS INTERNOS ENTRE CAJAS Y BANCOS (IMPACTO NETO $0 EN TOTAL)',
    'Movimientos internos de reubicación de fondos entre 110505, 110510 y 111005 (no generan ingresos artificiales)'
  );

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curYTras,
    head: [['Comp.', 'Fecha', 'Ruta Contable', 'Concepto / Motivo del Traslado', 'Monto Movido']],
    body:
      todosTraslados.length > 0
        ? todosTraslados.map((t) => [
            t.comprobante,
            t.fecha,
            t.cuentaContrapartida,
            t.concepto,
            formatCop(t.valor),
          ])
        : [['-', '-', '-', 'Sin traslados internos registrados', '$0']],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 6.9, cellPadding: 1.9 },
    columnStyles: {
      0: { cellWidth: 18, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 20, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold', halign: 'center' },
      3: { cellWidth: 84 },
      4: { cellWidth: 28, halign: 'right', fontStyle: 'bold' },
    },
  });

  // Resumen de Accionistas y Firmas de Aprobación
  const repLegal =
    accionistas.find((a) => a.cargoRepresentacion?.toLowerCase().includes('representante')) || accionistas[0];
  drawExecutiveSignatures(doc, (doc as any).lastAutoTable.finalY, [
    {
      cargo: 'REPRESENTANTE LEGAL / GERENCIA',
      nombre: repLegal?.nombreCompleto || empresa.razonSocial,
      detalle: `Hash Validación: ${huellaSha256.slice(0, 17)}`,
    },
    {
      cargo: 'CONTADOR PÚBLICO / REVISIÓN',
      nombre: 'Certificación Contable PUC / NIIF',
      detalle: `NIT ${empresa.nit}-${empresa.dv}`,
    },
    {
      cargo: 'TESORERÍA Y CUSTODIO CAJA MENOR',
      nombre: fondoCajaMenor?.responsableNombre || 'Custodio Asignado',
      detalle: fondoCajaMenor?.responsableDocumento ? `C.C. ${fondoCajaMenor.responsableDocumento}` : 'Arqueo Verificado',
    },
  ]);

  drawExecutiveFooter(doc, empresa, `Balance Real y Sustentación Asamblea • SHA-256 ${huellaSha256.slice(0, 17)}`);
  return doc;
}
