import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa } from '../../types';
import { ProyeccionLiquidezYUtilidades } from '../accounting/profitProjection';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveKpis,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

/**
 * Genera el Informe PDF Ejecutivo de Proyección y Liquidación de Utilidades 60% Empresa / 40% Accionistas
 * descontando costos, nómina, gastos administrativos, honorarios e impuestos/reservas.
 */
export async function generarPdfProyeccionUtilidades(
  empresa: Empresa,
  proyeccion: ProyeccionLiquidezYUtilidades,
  anioLabel: string
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  let curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: `PROYECCIÓN DE LIQUIDEZ Y REPARTO DE UTILIDADES (${proyeccion.porcentajeEmpresa}% / ${proyeccion.porcentajeSocios}%)`,
    subtitulo: `Depuración integral de ingresos menos costos, nómina, gastos administrativos y distribución accionaria (${anioLabel})`,
    codigoDoc: `FIN-DIST-${anioLabel}`,
    dependencia: 'DIRECCIÓN FINANCIERA',
  });

  curY = drawExecutiveKpis(doc, curY, [
    {
      label: 'Utilidad Neta Distribuible',
      value: `$${proyeccion.utilidadNetaDistribuible.toLocaleString('es-CO')}`,
      sublabel: `Liquidez Tesorería: $${proyeccion.liquidezNetaDisponible.toLocaleString('es-CO')}`,
      accent: 'navy',
    },
    {
      label: `Empresa Retiene (${proyeccion.porcentajeEmpresa}%)`,
      value: `$${proyeccion.utilidadRetenidaEmpresa60.toLocaleString('es-CO')}`,
      sublabel: `Sobre liquidez neta: $${proyeccion.liquidezRetenidaEmpresa60.toLocaleString('es-CO')}`,
      accent: 'navy',
    },
    {
      label: `Reparto Socios (${proyeccion.porcentajeSocios}%)`,
      value: `$${proyeccion.utilidadRepartirSocios40.toLocaleString('es-CO')}`,
      sublabel: `Sobre liquidez neta: $${proyeccion.liquidezRepartirSocios40.toLocaleString('es-CO')}`,
      accent: 'emerald',
    },
  ]);

  const depuracionRows = [
    ['(+) Ingresos Operacionales (Facturas / Servicios / Ventas 41)', `$${proyeccion.ingresosOperacionales.toLocaleString('es-CO')}`],
    ['(+) Otros Ingresos No Operacionales (Participaciones / 42)', `$${proyeccion.ingresosNoOperacionales.toLocaleString('es-CO')}`],
    ['(-) Costo de Ventas y Equipos (Clase 6)', `-$${proyeccion.costosVentas.toLocaleString('es-CO')}`],
    ['(-) Gastos de Personal / Nómina y Prestaciones (5105)', `-$${proyeccion.gastosPersonalNomina.toLocaleString('es-CO')}`],
    ['(-) Honorarios Profesionales / Firma Contador (5110)', `-$${proyeccion.gastosHonorarios.toLocaleString('es-CO')}`],
    ['(-) Gastos Administrativos, Notaría, Arriendo y Servicios (51xx)', `-$${proyeccion.gastosGeneralesAdm.toLocaleString('es-CO')}`],
    ['(-) Vales de Caja Menor Pendientes por Legalizar', `-$${proyeccion.valesCajaMenorPendientes.toLocaleString('es-CO')}`],
    ['(-) Depreciaciones y Otros Gastos (5160 / 52 / 53)', `-$${(proyeccion.depreciaciones + proyeccion.otrosGastosYFinancieros).toLocaleString('es-CO')}`],
    ['(-) Provisión Impuesto de Renta + Reserva Legal', `-$${(proyeccion.impuestoRentaEstimado + proyeccion.reservaLegalEstimada).toLocaleString('es-CO')}`],
    ['(=) UTILIDAD NETA DISTRIBUIBLE DEL EJERCICIO', `$${proyeccion.utilidadNetaDistribuible.toLocaleString('es-CO')}`],
  ];

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    head: [['1. Depuración Integral de Resultados (Restando Costos y Gastos)', 'Valor ($ COP)']],
    body: depuracionRows,
    columnStyles: {
      0: { halign: 'left', cellWidth: 140 },
      1: { halign: 'right', cellWidth: 42, fontStyle: 'bold' },
    },
    didParseCell: (data) => {
      if (data.row.index === depuracionRows.length - 1) {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = EXEC_COLORS.navy;
        data.cell.styles.textColor = EXEC_COLORS.white;
      }
    },
  });

  const yAfterDep = (doc as any).lastAutoTable.finalY + 6;

  const socioRows = proyeccion.reparticionSocios.map((s) => [
    s.nombreCompleto,
    s.numeroDocumento,
    s.acciones.toLocaleString('es-CO'),
    `${s.porcentajeParticipacion.toFixed(2)}%`,
    `$${s.utilidadProyectadaCop.toLocaleString('es-CO')}`,
    `$${s.liquidezProyectadaCop.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: yAfterDep,
    head: [[
      'Accionista',
      'Identificación',
      'Acciones',
      '% Part.',
      `Sobre Utilidad (${proyeccion.porcentajeSocios}%)`,
      `Sobre Liquidez (${proyeccion.porcentajeSocios}%)`,
    ]],
    body: socioRows,
    foot: [[
      `TOTAL DISTRIBUCIÓN ACCIONISTAS (${proyeccion.porcentajeSocios}%)`,
      '',
      proyeccion.reparticionSocios.reduce((acc, s) => acc + s.acciones, 0).toLocaleString('es-CO'),
      '100.00%',
      `$${proyeccion.utilidadRepartirSocios40.toLocaleString('es-CO')}`,
      `$${proyeccion.liquidezRepartirSocios40.toLocaleString('es-CO')}`,
    ]],
    columnStyles: {
      0: { halign: 'left', cellWidth: 50, fontStyle: 'bold' },
      1: { halign: 'center', cellWidth: 26 },
      2: { halign: 'right', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 18, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
      5: { halign: 'right', cellWidth: 34, fontStyle: 'bold' },
    },
  });

  drawExecutiveSignatures(doc, (doc as any).lastAutoTable.finalY, [
    { cargo: 'REPRESENTANTE LEGAL', nombre: empresa.razonSocial },
    { cargo: 'CONTADOR PÚBLICO', detalle: 'Certificación y Cierre Contable' },
    { cargo: 'ASAMBLEA DE ACCIONISTAS', detalle: `Aprobación Política ${proyeccion.porcentajeEmpresa}/${proyeccion.porcentajeSocios}` },
  ]);

  drawExecutiveFooter(doc, empresa, `Liquidación de Utilidades (${proyeccion.porcentajeEmpresa}/${proyeccion.porcentajeSocios})`);
  return doc;
}
