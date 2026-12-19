import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa } from '../../types';
import {
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

export interface ItemGastoAdministrativo {
  comprobante: string;
  fecha: string;
  origenCuenta: string;
  origenLabel: string;
  cuentaPuc: string;
  beneficiario: string;
  tarjetaProfesional?: string;
  concepto: string;
  valor: number;
  valorRetefuente?: number;
}

/**
 * Genera el Reporte PDF Ejecutivo de Gastos Administrativos (Clase 51xx PUC)
 * pagados desde Caja General (110505), Bancos (111005) o Caja Menor (110510).
 */
export async function generarPdfReporteGastosAdministrativos(
  empresa: Empresa,
  gastos: ItemGastoAdministrativo[],
  saldoCajaGeneralActual: number
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: 'REPORTE DE GASTOS ADMINISTRATIVOS (CAJA Y BANCOS)',
    subtitulo: 'Relación ejecutiva de egresos operacionales de administración (Clase 51 PUC Colombia)',
    codigoDoc: 'TES-GASTOS-51',
    dependencia: 'TESORERÍA Y CAJA',
  });

  const totalGastos = gastos.reduce((s, g) => s + g.valor, 0);
  const totalCajaGeneral = gastos.filter((g) => g.origenCuenta.startsWith('110505')).reduce((s, g) => s + g.valor, 0);
  const totalBancosYOtros = totalGastos - totalCajaGeneral;

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Total Gastos Adm. (Clase 51)',
      value: `$${totalGastos.toLocaleString('es-CO')}`,
      sublabel: `${gastos.length} egresos registrados`,
      accent: 'navy',
    },
    {
      label: 'Pagado desde Caja General',
      value: `$${totalCajaGeneral.toLocaleString('es-CO')}`,
      sublabel: `Saldo Caja Gral.: $${saldoCajaGeneralActual.toLocaleString('es-CO')}`,
      accent: 'amber',
    },
    {
      label: 'Pagado desde Bancos / C. Menor',
      value: `$${totalBancosYOtros.toLocaleString('es-CO')}`,
      sublabel: 'Cuentas 111005 / 110510',
      accent: 'emerald',
    },
  ]);

  const rows = gastos.map((g) => [
    g.comprobante,
    g.fecha,
    g.origenLabel,
    g.cuentaPuc,
    g.tarjetaProfesional ? `${g.beneficiario}\n(T.P. ${g.tarjetaProfesional})` : g.beneficiario,
    g.valorRetefuente ? `${g.concepto}\n(Retefuente: -$${g.valorRetefuente.toLocaleString('es-CO')})` : g.concepto,
    `$${g.valor.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['Comp.', 'Fecha', 'Origen', 'PUC', 'Beneficiario / Tercero', 'Concepto del Gasto', 'Valor']],
    body: rows,
    foot: [['', '', '', '', 'TOTAL GASTOS ADMINISTRATIVOS', `${gastos.length} registros`, `$${totalGastos.toLocaleString('es-CO')}`]],
    columnStyles: {
      0: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 20 },
      2: { halign: 'center', cellWidth: 25 },
      3: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
      4: { halign: 'left', cellWidth: 34 },
      5: { halign: 'left', cellWidth: 47 },
      6: { halign: 'right', cellWidth: 24, fontStyle: 'bold' },
    },
  });

  drawExecutiveSignatures(doc, (doc as any).lastAutoTable.finalY, [
    { cargo: 'ELABORÓ / TESORERÍA', nombre: empresa.razonSocial },
    { cargo: 'REVISIÓN CONTABLE / GERENCIA', detalle: `NIT ${empresa.nit}-${empresa.dv}` },
  ]);

  drawExecutiveFooter(doc, empresa, 'Reporte de Gastos Administrativos (Clase 51)');
  return doc;
}
