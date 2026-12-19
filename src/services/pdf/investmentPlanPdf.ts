import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, EscenarioSimulador } from '../../types';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';
import {
  ResultadoSimuladorInversion,
  compararEstrategiasEscenario,
  analizarUnitEconomics,
  generarDictamenProyeccion,
} from '../accounting/investmentSimulator';

function formatShortCopPdf(v: number): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
  return `${sign}$${abs}`;
}

function drawProjectionChartPdf(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  resultado: ResultadoSimuladorInversion
) {
  const rows = resultado.tablaPeriodos;
  if (rows.length === 0) return;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('EVOLUCIÓN FINANCIERA: VENTAS, UTILIDAD, AHORRO & PUNTO DE EQUILIBRIO', x + 3.5, y + 5.5);

  // Leyenda superior derecha
  const legendItems = [
    { label: 'Ventas/Per', color: [148, 163, 184] as [number, number, number] },
    { label: 'Utilidad Acum.', color: [15, 23, 42] as [number, number, number] },
    { label: 'Ahorro Acum.', color: [5, 150, 105] as [number, number, number] },
    { label: 'Flujo Recup.', color: [217, 119, 6] as [number, number, number] },
  ];
  let lx = x + w - 84;
  legendItems.forEach((it) => {
    doc.setFillColor(...it.color);
    doc.rect(lx, y + 3.2, 2.2, 2.2, 'F');
    doc.setFontSize(5.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(it.label, lx + 3, y + 5.1);
    lx += 20.5;
  });

  const padL = 17;
  const padR = 5;
  const padT = 10;
  const padB = 8;
  const gx = x + padL;
  const gy = y + padT;
  const gw = w - padL - padR;
  const gh = h - padT - padB;

  const minVal = Math.min(0, ...rows.map((p) => Math.min(p.flujoRecuperacionAcumulado, p.gananciaNetaAcumulada)));
  const maxVal = Math.max(
    1,
    ...rows.map((p) => Math.max(p.ingresosPeriodo, p.gananciaNetaAcumulada, p.ahorroAcumulado, p.flujoRecuperacionAcumulado))
  );
  const range = Math.max(1, maxVal - minVal);
  const yOf = (val: number) => gy + gh - ((val - minVal) / range) * gh;
  const slotW = gw / rows.length;
  const xOf = (idx: number) => gx + idx * slotW + slotW / 2;
  const zeroY = yOf(0);

  // Grilla horizontal
  [maxVal, minVal + range * 0.5, minVal].forEach((tk) => {
    const ty = yOf(tk);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(gx, ty, gx + gw, ty);
    doc.setFontSize(5.5);
    doc.setTextColor(100, 116, 139);
    doc.text(formatShortCopPdf(Math.round(tk)), gx - 1.5, ty + 1.5, { align: 'right' });
  });

  // Línea $0 Equilibrio
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(gx, zeroY, gx + gw, zeroY);

  // Barras de Ventas
  const barW = Math.max(1.2, Math.min(7.5, slotW * 0.52));
  rows.forEach((p, idx) => {
    const topY = yOf(Math.max(0, p.ingresosPeriodo));
    const bh = Math.max(0.4, zeroY - topY);
    doc.setFillColor(203, 213, 225);
    doc.rect(xOf(idx) - barW / 2, topY, barW, bh, 'F');
  });

  const drawCurve = (
    values: number[],
    color: [number, number, number],
    width: number,
    dashed = false
  ) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(width);
    if (dashed && typeof (doc as any).setLineDashPattern === 'function') {
      (doc as any).setLineDashPattern([1.6, 1.2], 0);
    }
    for (let i = 1; i < values.length; i++) {
      doc.line(xOf(i - 1), yOf(values[i - 1]), xOf(i), yOf(values[i]));
    }
    if (dashed && typeof (doc as any).setLineDashPattern === 'function') {
      (doc as any).setLineDashPattern([], 0);
    }
    values.forEach((val, idx) => {
      doc.setFillColor(...color);
      doc.circle(xOf(idx), yOf(val), 0.75, 'F');
    });
  };

  drawCurve(rows.map((r) => r.gananciaNetaAcumulada), [15, 23, 42], 0.55);
  drawCurve(rows.map((r) => r.ahorroAcumulado), [5, 150, 105], 0.5);
  drawCurve(rows.map((r) => r.flujoRecuperacionAcumulado), [217, 119, 6], 0.45, true);

  // Etiquetas eje X
  const step = Math.max(1, Math.ceil(rows.length / 12));
  rows.forEach((p, idx) => {
    if (idx % step === 0 || idx === rows.length - 1) {
      doc.setFontSize(5.5);
      doc.setTextColor(71, 85, 105);
      const shortLbl = p.etiqueta.replace('Mes ', 'M').replace('Semana ', 'S').replace('Quincena ', 'Q');
      doc.text(shortLbl, xOf(idx), gy + gh + 4.5, { align: 'center' });
    }
  });
}

/**
 * Genera el Informe Ejecutivo Gerencial PDF de Inversión, Proyección de Ganancias,
 * Comparativa de Estrategias y Ahorro por Periodos.
 */
export async function generarPdfPlanInversionYAhorro(
  empresa: Empresa,
  escenario: EscenarioSimulador,
  resultado: ResultadoSimuladorInversion,
  liquidezActualEmpresa: number,
  gastoRealMensualPuc51: number = 0
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const marginX = 14;
  const contentWidth = 182;

  const comparativa = compararEstrategiasEscenario(escenario, liquidezActualEmpresa, gastoRealMensualPuc51);
  const unitEconomics = analizarUnitEconomics(escenario, resultado.inversionInicialTotal);
  const dictamen = generarDictamenProyeccion(escenario, resultado, unitEconomics);

  const estrategiaNombre =
    escenario.estrategiaCrecimiento === 'REINVERSION_INCREMENTO'
      ? `Bola de Nieve (+${escenario.porcentajeIncrementoPeriodo ?? 10}%/per + ${escenario.porcentajeReinversionUtilidad ?? 35}% reinv.)`
      : escenario.estrategiaCrecimiento === 'CRECIMIENTO_VENTAS'
        ? `Incremento Comercial (+${escenario.porcentajeIncrementoPeriodo ?? 10}%/per)`
        : 'Rotación Fija con Inventario Real';

  // ==================== PÁGINA 1: RESUMEN EJECUTIVO & GRÁFICA ====================
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 2.4, 'F');
  doc.setFillColor(5, 150, 105);
  doc.rect(0, 2.4, pageWidth, 0.8, 'F');

  if (LOGO_NEUROLABS_BASE64) {
    try {
      doc.addImage(LOGO_NEUROLABS_BASE64, 'JPEG', marginX, 11, 21, 21);
    } catch (e) {
      console.warn('Error incrustando logo:', e);
    }
  }

  const headerX = LOGO_NEUROLABS_BASE64 ? 39 : marginX;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(empresa.razonSocial, headerX, 16);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`NIT: ${empresa.nit}-${empresa.dv} • ${empresa.sigla} • Generado: ${new Date().toLocaleDateString('es-CO')}`, headerX, 20.8);
  doc.text(`Proyecto: ${escenario.nombre}`, headerX, 25.2);
  doc.text(
    `Horizonte: ${escenario.numeroPeriodos} periodos (${escenario.frecuencia}) • Liquidez real: $${liquidezActualEmpresa.toLocaleString('es-CO')} • Base PUC 51: $${gastoRealMensualPuc51.toLocaleString('es-CO')}/mes`,
    headerX,
    29.6
  );

  // Banner Ejecutivo Oscuro
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(marginX, 35, contentWidth, 14.5, 1.5, 1.5, 'F');
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('INFORME EJECUTIVO DE PROYECCIONES FINANCIERAS & INVERSIÓN', pageWidth / 2, 41.2, { align: 'center' });
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(
    `ESTRATEGIA: ${estrategiaNombre.toUpperCase()} • GASTOS: ${escenario.modoGastosOperativos === 'MANUAL' ? 'MANUAL' : 'AUTOMÁTICO (VAR + PUC 51)'}`,
    pageWidth / 2,
    46.5,
    { align: 'center' }
  );

  // 6 KPIs Ejecutivos (2 filas de 3)
  const kpiW = (contentWidth - 4) / 3;
  const kpis = [
    {
      t: 'INVERSIÓN INICIAL & COBERTURA',
      v: `$${resultado.inversionInicialTotal.toLocaleString('es-CO')}`,
      s: resultado.viabilidadLiquidez
        ? `Cubierta (Quedan $${resultado.diferenciaLiquidez.toLocaleString('es-CO')})`
        : `Falta $${Math.abs(resultado.diferenciaLiquidez).toLocaleString('es-CO')}`,
    },
    {
      t: 'VENTAS TOTALES & ROTACIÓN',
      v: `$${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}`,
      s: `${resultado.unidadesTotalesVendidasHorizonte} u. vendidas • ${resultado.cantidadRecompras} recompra(s)`,
    },
    {
      t: 'UTILIDAD NETA & MARGEN',
      v: `$${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}`,
      s: `Margen Bruto ${resultado.margenBrutoPct}% • Neto ${resultado.margenNetoPct}%`,
    },
    {
      t: 'EQUILIBRIO & MÚLTIPLO RETORNO',
      v: `${resultado.indicePaybackMultiple}x (ROI ${resultado.roiHorizontePct}%)`,
      s:
        resultado.puntoEquilibrioPeriodos !== null
          ? `Recupera capital en ${resultado.puntoEquilibrioPeriodos} per.`
          : `Sin recuperación en ${escenario.numeroPeriodos} per.`,
    },
    {
      t: `META DE AHORRO (${escenario.porcentajeAhorro}%)`,
      v: `$${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}`,
      s: `$${resultado.ahorroPorPeriodo.toLocaleString('es-CO')} promedio / período`,
    },
    {
      t: 'STOCK FINAL & REPARTO 60/40',
      v: `${resultado.stockFinalHorizonte} u. ($${resultado.valorInventarioFinalHorizonte.toLocaleString('es-CO')})`,
      s: `Emp 60%: $${resultado.parteEmpresa60.toLocaleString('es-CO')} • Soc 40%: $${resultado.parteSocios40.toLocaleString('es-CO')}`,
    },
  ];

  kpis.forEach((k, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = marginX + col * (kpiW + 2);
    const y = 53 + row * 16.5;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, kpiW, 14.5, 1, 1, 'FD');
    doc.setFontSize(5.7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(k.t, x + 2.5, y + 4);
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(k.v, x + 2.5, y + 9);
    doc.setFontSize(5.6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(k.s, x + 2.5, y + 12.8);
  });

  // Gráfica Vectorial
  drawProjectionChartPdf(doc, marginX, 88, contentWidth, 56, resultado);

  // Estado de Resultados Proyectado (P&G Cascada)
  autoTable(doc, {
    startY: 148,
    head: [['Estado de Resultados Proyectado (Cascada P&G)', 'Valor Horizonte ($ COP)', '% s/ Ventas']],
    body: [
      ['(+) Ingresos Brutos Proyectados', `$${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}`, '100.0%'],
      [
        '(-) Costo de Mercancía Vendida (CMV)',
        `-$${resultado.costoMercanciaVendidaHorizonte.toLocaleString('es-CO')}`,
        resultado.ingresosTotalesHorizonte > 0
          ? `${((resultado.costoMercanciaVendidaHorizonte / resultado.ingresosTotalesHorizonte) * 100).toFixed(1)}%`
          : '0%',
      ],
      ['(=) Utilidad Bruta', `$${resultado.utilidadBrutaHorizonte.toLocaleString('es-CO')}`, `${resultado.margenBrutoPct}%`],
      [
        escenario.modoGastosOperativos === 'MANUAL'
          ? '(-) Gastos Operativos Manuales'
          : `(-) Gastos Variables (${escenario.porcentajeGastoVariableVenta ?? 4}%) + Fijos PUC 51 (${escenario.porcentajeProrrateoGastoFijo ?? 20}%)`,
        `-$${resultado.gastosOperativosTotalesHorizonte.toLocaleString('es-CO')}`,
        resultado.ingresosTotalesHorizonte > 0
          ? `${((resultado.gastosOperativosTotalesHorizonte / resultado.ingresosTotalesHorizonte) * 100).toFixed(1)}%`
          : '0%',
      ],
      ['(=) Utilidad Neta Operativa', `$${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}`, `${resultado.margenNetoPct}%`],
      [
        `(-) Reserva Meta de Ahorro (${escenario.porcentajeAhorro}%)`,
        `-$${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}`,
        resultado.ingresosTotalesHorizonte > 0
          ? `${((resultado.ahorroTotalAcumulado / resultado.ingresosTotalesHorizonte) * 100).toFixed(1)}%`
          : '0%',
      ],
      [
        '(=) Remanente Distribuible (60% Empresa / 40% Socios)',
        `$${resultado.parteEmpresa60.toLocaleString('es-CO')} / $${resultado.parteSocios40.toLocaleString('es-CO')}`,
        resultado.ingresosTotalesHorizonte > 0
          ? `${((resultado.remanenteDespuesAhorro / resultado.ingresosTotalesHorizonte) * 100).toFixed(1)}%`
          : '0%',
      ],
    ],
    theme: 'plain',
    margin: { left: marginX, right: marginX },
    tableWidth: contentWidth,
    styles: { fontSize: 7, cellPadding: 1.8, lineColor: [226, 232, 240], lineWidth: 0.2 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 112 },
      1: { cellWidth: 46, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 24, halign: 'right' },
    },
  });

  const yAfterPyg = (doc as any).lastAutoTable.finalY + 5;

  // Matriz Comparativa de 3 Estrategias
  autoTable(doc, {
    startY: yAfterPyg,
    head: [['Estrategia Comparada', 'Ventas Totales', 'Utilidad Neta', 'Ahorro Meta', 'Equilibrio', 'ROI / Retorno', 'Socios 40%']],
    body: comparativa.map((c) => [
      `${c.titulo}${c.estrategia === (escenario.estrategiaCrecimiento || 'FIJA') ? ' ★' : ''}`,
      `$${c.resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}`,
      `$${c.resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}`,
      `$${c.resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}`,
      c.resultado.puntoEquilibrioPeriodos !== null ? `${c.resultado.puntoEquilibrioPeriodos} per.` : 'N/A',
      `${c.resultado.roiHorizontePct}% (${c.resultado.indicePaybackMultiple}x)`,
      `$${c.resultado.parteSocios40.toLocaleString('es-CO')}`,
    ]),
    theme: 'plain',
    margin: { left: marginX, right: marginX },
    tableWidth: contentWidth,
    styles: { fontSize: 6.7, cellPadding: 1.8, lineColor: [226, 232, 240], lineWidth: 0.2 },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 40, fontStyle: 'bold' },
      1: { cellWidth: 26, halign: 'right' },
      2: { cellWidth: 25, halign: 'right', fontStyle: 'bold' },
      3: { cellWidth: 24, halign: 'right' },
      4: { cellWidth: 18, halign: 'center' },
      5: { cellWidth: 25, halign: 'right' },
      6: { cellWidth: 24, halign: 'right' },
    },
  });

  // ==================== PÁGINA 2: DICTAMEN, UNIT ECONOMICS & TABLA DETALLADA ====================
  doc.addPage();
  let curY = 16;

  // Dictamen Ejecutivo Automático
  const dictFill: [number, number, number] =
    dictamen.nivel === 'OPTIMO' ? [236, 253, 245] : dictamen.nivel === 'MODERADO' ? [255, 251, 235] : [255, 241, 242];
  const dictBorder: [number, number, number] =
    dictamen.nivel === 'OPTIMO' ? [167, 243, 208] : dictamen.nivel === 'MODERADO' ? [253, 230, 138] : [254, 205, 211];
  const resumenLines = doc.splitTextToSize(dictamen.resumen, contentWidth - 8);
  const recLines = dictamen.recomendaciones.flatMap((r) => doc.splitTextToSize(`• ${r}`, contentWidth - 10));
  const dictBoxH = 12 + resumenLines.length * 3.8 + recLines.length * 3.6 + 3;

  doc.setFillColor(...dictFill);
  doc.setDrawColor(...dictBorder);
  doc.roundedRect(marginX, curY, contentWidth, dictBoxH, 1.5, 1.5, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`DICTAMEN FINANCIERO [${dictamen.nivel}]: ${dictamen.titulo}`, marginX + 4, curY + 5.5);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(resumenLines, marginX + 4, curY + 10.5);

  let ry = curY + 11.5 + resumenLines.length * 3.8;
  recLines.forEach((line: string) => {
    doc.text(line, marginX + 5, ry);
    ry += 3.6;
  });

  curY += dictBoxH + 5;

  // Tabla 1: Plan de Compras & Unit Economics
  autoTable(doc, {
    startY: curY,
    head: [['Producto / Equipo', 'Tipo', 'Cant.', 'Costo Unit.', 'Inv. Inicial', 'Precio Venta', 'Margen Unit.', 'Unid/Per']],
    body: escenario.items.map((it) => {
      const ue = unitEconomics.find((u) => u.id === it.id);
      return [
        it.nombre,
        it.tipoItem === 'REVENTA' ? 'Reventa' : 'Equipo',
        it.cantidadCompra.toString(),
        `$${it.costoUnitarioCompra.toLocaleString('es-CO')}`,
        `$${(it.cantidadCompra * it.costoUnitarioCompra + (it.gastosAdicionalesCompra || 0)).toLocaleString('es-CO')}`,
        `$${it.precioVentaUnidad.toLocaleString('es-CO')}`,
        ue ? `$${ue.margenUnitario.toLocaleString('es-CO')} (${ue.margenPct}%)` : '-',
        it.unidadesPorPeriodo.toString(),
      ];
    }),
    theme: 'plain',
    margin: { left: marginX, right: marginX },
    tableWidth: contentWidth,
    styles: { fontSize: 6.8, cellPadding: 1.9, lineColor: [226, 232, 240], lineWidth: 0.2 },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: 'bold' },
      1: { cellWidth: 16, halign: 'center' },
      2: { cellWidth: 12, halign: 'right' },
      3: { cellWidth: 21, halign: 'right' },
      4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 21, halign: 'right' },
      6: { cellWidth: 27, halign: 'right' },
      7: { cellWidth: 15, halign: 'right' },
    },
  });

  const yAfterItems = (doc as any).lastAutoTable.finalY + 5;

  // Tabla 2: Proyección Detallada con Fila de Totales
  autoTable(doc, {
    startY: yAfterItems,
    head: [['Periodo', 'Vend.', 'Stock', 'Recompra', 'Ventas', 'Gastos Auto', 'Utilidad', 'Ahorro Acum.', 'Flujo Recup.']],
    body: resultado.tablaPeriodos.map((f) => [
      f.inversionRecuperada ? `${f.etiqueta} ✓` : f.etiqueta,
      f.unidadesVendidasPeriodo.toString(),
      f.stockFinalPeriodo.toString(),
      f.compraRecompraPeriodo > 0 ? `-$${f.compraRecompraPeriodo.toLocaleString('es-CO')}` : '$0',
      `$${f.ingresosPeriodo.toLocaleString('es-CO')}`,
      `-$${f.gastoOperativoPeriodo.toLocaleString('es-CO')}`,
      `$${f.gananciaNetaPeriodo.toLocaleString('es-CO')}`,
      `$${f.ahorroAcumulado.toLocaleString('es-CO')}`,
      `$${f.flujoRecuperacionAcumulado.toLocaleString('es-CO')}`,
    ]),
    foot: [[
      'TOTAL HORIZONTE',
      resultado.unidadesTotalesVendidasHorizonte.toString(),
      resultado.stockFinalHorizonte.toString(),
      `-$${resultado.totalRecomprasHorizonte.toLocaleString('es-CO')}`,
      `$${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}`,
      `-$${resultado.gastosOperativosTotalesHorizonte.toLocaleString('es-CO')}`,
      `$${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}`,
      `$${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}`,
      `$${resultado.flujoCajaNetoHorizonte.toLocaleString('es-CO')}`,
    ]],
    theme: 'plain',
    margin: { left: marginX, right: marginX },
    tableWidth: contentWidth,
    styles: { fontSize: 6.6, cellPadding: 1.8, lineColor: [226, 232, 240], lineWidth: 0.2 },
    headStyles: { fillColor: [51, 65, 85], textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 21, fontStyle: 'bold' },
      1: { cellWidth: 11, halign: 'right' },
      2: { cellWidth: 11, halign: 'right' },
      3: { cellWidth: 22, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 23, halign: 'right', fontStyle: 'bold' },
      7: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
      8: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
    },
  });

  // Bloques de Firma seguros (nueva página si no hay espacio suficiente)
  let signY = ((doc as any).lastAutoTable?.finalY || 170) + 20;
  if (signY > pageHeight - 28) {
    doc.addPage();
    signY = 32;
  }

  const colW = 72;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.line(marginX + 8, signY, marginX + 8 + colW, signY);
  doc.line(marginX + contentWidth - colW - 8, signY, marginX + contentWidth - 8, signY);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('GERENCIA / REPRESENTACIÓN LEGAL', marginX + 8 + colW / 2, signY + 4.5, { align: 'center' });
  doc.text('REVISIÓN FINANCIERA / CONTABILIDAD', marginX + contentWidth - 8 - colW / 2, signY + 4.5, { align: 'center' });

  // Pie de página con numeración en todas las páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${empresa.razonSocial} • Informe Ejecutivo de Proyecciones (${escenario.nombre})`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 8, { align: 'right' });
  }

  return doc;
}
