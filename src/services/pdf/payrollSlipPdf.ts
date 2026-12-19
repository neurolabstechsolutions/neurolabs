import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, LiquidacionNomina } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export async function generarPdfDesprendibleNomina(empresa: Empresa, nom: LiquidacionNomina): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: `DESPRENDIBLE OFICIAL DE NÓMINA — ${meses[nom.periodoMes - 1].toUpperCase()} ${nom.periodoAnio}`,
    subtitulo: `Colaborador: ${nom.empleadoNombre} • C.C. ${nom.empleadoDocumento} • Cargo: ${nom.cargo}`,
    codigoDoc: `NOM-${nom.periodoAnio}-${String(nom.periodoMes).padStart(2, '0')}`,
    dependencia: 'TALENTO HUMANO',
    fechaCorte: nom.fechaLiquidacion,
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Total Devengado',
      value: `$${nom.totalDevengado.toLocaleString('es-CO')}`,
      sublabel: `${nom.diasTrabajados} días liquidados`,
      accent: 'navy',
    },
    {
      label: 'Deducciones de Ley',
      value: `-$${nom.totalDeducciones.toLocaleString('es-CO')}`,
      sublabel: 'Salud 4% + Pensión 4%',
      accent: 'amber',
    },
    {
      label: 'Neto Pagado al Empleado',
      value: `$${nom.netoPagar.toLocaleString('es-CO')}`,
      sublabel: 'Soporte de Nómina Electrónica DIAN',
      accent: 'emerald',
    },
  ]);

  const filasTabla = [
    ['Sueldo Básico Trabajado', 'Devengado', '-', `$ ${nom.sueldoBasicoDevengado.toLocaleString('es-CO')}`, '-'],
  ];

  if (nom.auxilioTransporteDevengado > 0) {
    filasTabla.push(['Auxilio Legal de Transporte', 'Devengado', '-', `$ ${nom.auxilioTransporteDevengado.toLocaleString('es-CO')}`, '-']);
  }

  filasTabla.push(
    ['Aporte a Salud EPS (Empleado)', 'Deducción', '4.00%', '-', `$ ${nom.deduccionSalud4Porc.toLocaleString('es-CO')}`],
    ['Aporte a Fondo de Pensión (Empleado)', 'Deducción', '4.00%', '-', `$ ${nom.deduccionPension4Porc.toLocaleString('es-CO')}`]
  );

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['Concepto de Nómina', 'Tipo', 'Porcentaje', 'Valor Devengado', 'Valor Deducido']],
    body: filasTabla,
    foot: [['TOTALES LIQUIDACIÓN', '', '', `$ ${nom.totalDevengado.toLocaleString('es-CO')}`, `$ ${nom.totalDeducciones.toLocaleString('es-CO')}`]],
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 25, halign: 'center' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 33, halign: 'right', fontStyle: 'bold' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 8;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(14, finalY, 182, 22, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(14, finalY, 1.8, 22, 'F');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('SOPORTE DE NÓMINA ELECTRÓNICA DIAN (CUNE):', 19, finalY + 5.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...EXEC_COLORS.textBody);
  const cuneLineas = doc.splitTextToSize(nom.cune || 'CUNE-SHA384-PENDIENTE', 173);
  doc.text(cuneLineas, 19, finalY + 11);

  drawExecutiveSignatures(doc, finalY + 24, [
    { cargo: 'EMPLEADOR', nombre: empresa.razonSocial, detalle: `NIT ${empresa.nit}-${empresa.dv}` },
    { cargo: 'CONFORMIDAD DEL COLABORADOR', nombre: nom.empleadoNombre, detalle: `C.C. ${nom.empleadoDocumento}` },
  ]);

  drawExecutiveFooter(doc, empresa, `Desprendible de Nómina • ${meses[nom.periodoMes - 1]} ${nom.periodoAnio}`);
  return doc;
}
