import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Accionista, Empresa } from '../../types';
import { DiagnosticoPericialCompleto } from '../accounting/financialForensics';
import { ReporteBalanceGeneral, ReporteEstadoResultados } from '../accounting/reports';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export interface ConfigActaAsamblea {
  numeroActa: string;
  tipoReunion: 'ORDINARIA' | 'EXTRAORDINARIA';
  fecha: string;
  hora: string;
  ciudad: string;
  presidenteNombre: string;
  secretarioNombre: string;
  contadorNombre: string;
  tarjetaProfesionalContador: string;
  accionistasPresentesIds: string[];
  observacionesAdicionales?: string;
}

/**
 * Genera el Dossier Completo y Acta Formal de Asamblea General de Accionistas (S.A.S.)
 * con Quórum, Indicadores Financieros, Dictamen Pericial, Distribución 60/40 y Firmas.
 */
export async function generarPdfActaYDossierAsamblea(
  empresa: Empresa,
  accionistas: Accionista[],
  diagnostico: DiagnosticoPericialCompleto,
  balGeneral: ReporteBalanceGeneral,
  pyg: ReporteEstadoResultados,
  config: ConfigActaAsamblea
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const marginX = 14;
  const contentWidth = 182;

  const { indicadores, proyeccion6040, hallazgos, puntajeIntegridadPct, dictamenGeneral } = diagnostico;
  const presentesSet = new Set(config.accionistasPresentesIds);
  const totalAccionesEmpresa = accionistas.reduce((s, a) => s + Number(a.acciones || 0), 0);
  const accionesPresentes = accionistas
    .filter((a) => presentesSet.has(a.id))
    .reduce((s, a) => s + Number(a.acciones || 0), 0);
  const quorumPct = totalAccionesEmpresa > 0 ? (accionesPresentes / totalAccionesEmpresa) * 100 : 100;

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: `ACTA DE REUNIÓN ${config.tipoReunion} DE ASAMBLEA GENERAL DE ACCIONISTAS`,
    subtitulo: `Quórum (${quorumPct.toFixed(2)}%) • Informe Financiero • Dictamen Auditoría • Reparto ${proyeccion6040.porcentajeEmpresa}/${proyeccion6040.porcentajeSocios}`,
    codigoDoc: `ACTA No. ${config.numeroActa}`,
    dependencia: 'ASAMBLEA DE SOCIOS',
    fechaCorte: `${config.fecha} • ${config.hora}`,
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Quórum Accionario',
      value: `${quorumPct.toFixed(2)}%`,
      sublabel: `${accionesPresentes.toLocaleString('es-CO')} / ${totalAccionesEmpresa.toLocaleString('es-CO')} acciones`,
      accent: 'navy',
    },
    {
      label: 'Integridad Contable',
      value: `${puntajeIntegridadPct}%`,
      sublabel: dictamenGeneral,
      accent: puntajeIntegridadPct >= 85 ? 'emerald' : 'amber',
    },
    {
      label: `Reserva Empresa (${proyeccion6040.porcentajeEmpresa}%)`,
      value: `$${proyeccion6040.utilidadRetenidaEmpresa60.toLocaleString('es-CO')}`,
      sublabel: `Disponible Tesorería: $${indicadores.disponibleTesoreria.toLocaleString('es-CO')}`,
      accent: 'navy',
    },
    {
      label: `Dividendo Socios (${proyeccion6040.porcentajeSocios}%)`,
      value: `$${proyeccion6040.utilidadRepartirSocios40.toLocaleString('es-CO')}`,
      sublabel: `Utilidad Base: $${proyeccion6040.utilidadNetaDistribuible.toLocaleString('es-CO')}`,
      accent: 'emerald',
    },
  ]);

  // Texto introductorio formal
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...EXEC_COLORS.textBody);
  const introTexto =
    `En la ciudad de ${config.ciudad}, siendo las ${config.hora} del día ${config.fecha}, se reunieron los accionistas de ${empresa.razonSocial} ` +
    `bajo la presidencia de ${config.presidenteNombre} y secretaría de ${config.secretarioNombre}, con la asistencia contable de ${config.contadorNombre || 'Contador Público'} ` +
    `${config.tarjetaProfesionalContador ? `(T.P. ${config.tarjetaProfesionalContador})` : ''}, verificándose un quórum deliberatorio y decisorio del ${quorumPct.toFixed(2)}% de las acciones suscritas y pagadas.`;
  const introLines = doc.splitTextToSize(introTexto, contentWidth);
  doc.text(introLines, marginX, curY + 2);
  curY += introLines.length * 4 + 4;

  // 1. Tabla de Quórum y Repartición 60/40
  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [[
      'Accionista',
      'Identificación',
      'Asistencia',
      'Acciones',
      '% Part.',
      `Utilidad (${proyeccion6040.porcentajeSocios}%)`,
      `Liquidez (${proyeccion6040.porcentajeSocios}%)`,
    ]],
    body: proyeccion6040.reparticionSocios.map((s) => [
      s.nombreCompleto,
      s.numeroDocumento,
      presentesSet.has(s.accionistaId) ? 'PRESENTE' : 'AUSENTE',
      s.acciones.toLocaleString('es-CO'),
      `${s.porcentajeParticipacion.toFixed(2)}%`,
      `$${s.utilidadProyectadaCop.toLocaleString('es-CO')}`,
      `$${s.liquidezProyectadaCop.toLocaleString('es-CO')}`,
    ]),
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 23, halign: 'center' },
      2: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 18, halign: 'right' },
      4: { cellWidth: 17, halign: 'center', fontStyle: 'bold' },
      5: { cellWidth: 29, halign: 'right', fontStyle: 'bold' },
      6: { cellWidth: 29, halign: 'right', fontStyle: 'bold' },
    },
  });

  const yAfterQuorum = (doc as any).lastAutoTable.finalY + 5;

  // 2. Resumen Ejecutivo Financiero & Razones
  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: yAfterQuorum,
    theme: 'grid',
    head: [['Indicador Financiero Gerencial', 'Valor / Ratio', 'Indicador Financiero Gerencial', 'Valor / Ratio']],
    headStyles: { fillColor: EXEC_COLORS.slateHeader, textColor: EXEC_COLORS.white, fontStyle: 'bold' },
    body: [
      [
        'Total Activos (Clase 1)',
        `$${balGeneral.totalActivos.toLocaleString('es-CO')}`,
        'Disponibilidad Efectivo & Bancos',
        `$${indicadores.disponibleTesoreria.toLocaleString('es-CO')}`,
      ],
      [
        'Total Pasivos (Clase 2)',
        `$${balGeneral.totalPasivos.toLocaleString('es-CO')}`,
        'Capital de Trabajo Neto',
        `$${indicadores.capitalTrabajoNeto.toLocaleString('es-CO')}`,
      ],
      [
        'Total Patrimonio (Clase 3 + Res.)',
        `$${balGeneral.totalPatrimonio.toLocaleString('es-CO')}`,
        'Razón Corriente (Liquidez)',
        indicadores.razonCorriente !== null ? `${indicadores.razonCorriente}x` : 'Sin Pasivo Exigible',
      ],
      [
        'Utilidad Neta Distribuible',
        `$${proyeccion6040.utilidadNetaDistribuible.toLocaleString('es-CO')}`,
        'Margen Neto / Solidez Pat.',
        `${indicadores.margenNetoPct}% / ${indicadores.solidezPatrimonialPct}%`,
      ],
      [
        `Reserva Empresa (${proyeccion6040.porcentajeEmpresa}%)`,
        `$${proyeccion6040.utilidadRetenidaEmpresa60.toLocaleString('es-CO')}`,
        `Dividendo Socios (${proyeccion6040.porcentajeSocios}%)`,
        `$${proyeccion6040.utilidadRepartirSocios40.toLocaleString('es-CO')}`,
      ],
    ],
    columnStyles: {
      0: { cellWidth: 50, fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg },
      1: { cellWidth: 41, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 50, fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg },
      3: { cellWidth: 41, halign: 'right', fontStyle: 'bold' },
    },
  });

  // ===============================================================
  // PÁGINA 2: DICTAMEN DE AUDITORÍA FINANCIERA & FIRMAS DE ASAMBLEA
  // ===============================================================
  doc.addPage();
  const curY2 = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'DICTAMEN DE REVISIÓN CONTABLE Y AUDITORÍA FINANCIERA',
    subtitulo: `Integridad en Libros: ${puntajeIntegridadPct}% • Estado: ${dictamenGeneral} • Utilidad Bruta PyG: $${pyg.utilidadBruta.toLocaleString('es-CO')}`,
    codigoDoc: `AUD-ACTA-${config.numeroActa}`,
    dependencia: 'AUDITORÍA INTERNA',
    fechaCorte: config.fecha,
  });

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY2,
    head: [['Categoría', 'Prueba Evaluada', 'Estado', 'Resultado y Evidencia en Libros']],
    body: hallazgos.map((h) => [
      h.categoria,
      h.titulo,
      h.estado,
      h.detalle,
    ]),
    columnStyles: {
      0: { cellWidth: 25, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 46, fontStyle: 'bold' },
      2: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 89 },
    },
    didParseCell: (data) => {
      if (data.column.index === 2 && data.section === 'body') {
        const val = String(data.cell.raw || '');
        if (val === 'APROBADO') data.cell.styles.textColor = EXEC_COLORS.emerald;
        else if (val === 'ADVERTENCIA') data.cell.styles.textColor = EXEC_COLORS.amber;
        else if (val === 'CRITICO') data.cell.styles.textColor = EXEC_COLORS.danger;
      }
    },
  });

  let yAfterPer = (doc as any).lastAutoTable.finalY + 7;

  if (config.observacionesAdicionales?.trim()) {
    const obsLines = doc.splitTextToSize(config.observacionesAdicionales.trim(), contentWidth - 10);
    const boxH = Math.max(18, 10 + obsLines.length * 3.8);
    if (yAfterPer + boxH > 265) {
      doc.addPage();
      yAfterPer = 24;
    }
    doc.setFillColor(...EXEC_COLORS.warmBg);
    doc.setDrawColor(...EXEC_COLORS.border);
    doc.roundedRect(marginX, yAfterPer, contentWidth, boxH, 1.2, 1.2, 'FD');
    doc.setFillColor(...EXEC_COLORS.navy);
    doc.rect(marginX, yAfterPer, 1.8, boxH, 'F');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...EXEC_COLORS.navy);
    doc.text('PROPOSICIONES, DECISIONES Y CONSTANCIAS DE LA ASAMBLEA:', marginX + 5, yAfterPer + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.text(obsLines, marginX + 5, yAfterPer + 10.5);
    yAfterPer += boxH + 6;
  }

  if (yAfterPer > 235) {
    doc.addPage();
    yAfterPer = 24;
  }

  doc.setFontSize(8.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('APROBACIÓN Y FIRMAS DE CONSTANCIA:', marginX, yAfterPer + 3);

  const firmantes: Array<{ titulo: string; sub: string }> = [
    { titulo: config.presidenteNombre || 'PRESIDENTE ASAMBLEA', sub: 'Representante Legal / Presidente' },
    { titulo: config.secretarioNombre || 'SECRETARIO ASAMBLEA', sub: 'Secretario(a) de Reunión' },
    {
      titulo: config.contadorNombre || 'CONTADOR PÚBLICO',
      sub: config.tarjetaProfesionalContador ? `T.P. ${config.tarjetaProfesionalContador}` : 'Certificación Contable',
    },
  ];

  accionistas
    .filter((a) => presentesSet.has(a.id))
    .forEach((a) => {
      firmantes.push({
        titulo: a.nombreCompleto,
        sub: `Accionista • C.C. ${a.numeroDocumento} (${a.porcentajeParticipacion}%)`,
      });
    });

  let startSigY = yAfterPer + 20;
  const colW = 54;
  const gapX = 10;

  firmantes.forEach((f, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    if (col === 0 && startSigY + row * 24 > 272) {
      doc.addPage();
      startSigY = 30 - row * 24;
    }
    const x = marginX + col * (colW + gapX);
    const y = startSigY + row * 24;

    doc.setDrawColor(...EXEC_COLORS.slateHeader);
    doc.line(x, y, x + colW, y);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...EXEC_COLORS.navy);
    doc.text(f.titulo, x + colW / 2, y + 4, { align: 'center', maxWidth: colW });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(f.sub, x + colW / 2, y + 8, { align: 'center', maxWidth: colW });
  });

  drawExecutiveFooter(doc, empresa, `Acta Asamblea General No. ${config.numeroActa}`);
  return doc;
}
