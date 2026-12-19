import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, MovimientoTesoreria } from '../../types';
import {
  EXEC_COLORS,
  EXEC_TABLE_STYLES,
  drawExecutiveHeader,
  drawExecutiveSignatures,
  drawExecutiveFooter,
} from './pdfExecutiveTheme';

/**
 * Genera el PDF corporativo descargable para Actas de Aporte, Recibos de Caja,
 * Comprobantes de Egreso y Comprobantes de Traslado Interno.
 */
export async function generarPdfComprobanteTesoreria(
  empresa: Empresa,
  mov: MovimientoTesoreria
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const marginX = 14;
  const contentWidth = 182;

  const esActa = mov.consecutivoTipo?.startsWith('ACT-') || mov.motivoIngreso === 'COMPROMISO_SOCIO' || mov.motivoIngreso === 'APORTE_ESPECIE';
  const esTraslado = mov.consecutivoTipo?.startsWith('TR-') || mov.motivoIngreso === 'TRASLADO_CAJA';
  const codigoDoc = mov.consecutivoTipo || (mov.tipo === 'RECIBO_CAJA' ? `RC-${mov.numero}` : `CE-${mov.numero}`);

  let tituloDocumento = 'COMPROBANTE DE INGRESO / RECIBO DE CAJA';
  if (esActa && mov.esAporteEspecie) {
    tituloDocumento = 'ACTA INTERNA DE APORTE EN ESPECIE (PROPIEDAD, PLANTA Y EQUIPO)';
  } else if (esActa) {
    tituloDocumento = 'ACTA INTERNA DE APORTE DE CAPITAL / SOCIOS';
  } else if (esTraslado) {
    tituloDocumento = 'COMPROBANTE DE TRASLADO INTERNO DE FONDOS';
  } else if (mov.tipo === 'COMPROBANTE_EGRESO') {
    tituloDocumento = 'COMPROBANTE DE EGRESO / ORDEN DE PAGO';
  }

  const etiquetaDian = mov.clasificacionDian === 'OPERACIONAL_DIAN'
    ? 'Ingreso Operacional • Vinculado a Factura Electrónica DIAN'
    : 'Soporte Contable Interno • No reportable como venta ante la DIAN';

  const curY = drawExecutiveHeader(doc, {
    empresa,
    titulo: tituloDocumento,
    subtitulo: etiquetaDian,
    codigoDoc,
    dependencia: 'TESORERÍA Y CAJA',
    fechaCorte: mov.fecha,
  });

  const infoTercero = [
    mov.terceroNombre || 'No especificado',
    mov.documentoBeneficiario ? `Doc: ${mov.documentoBeneficiario}` : '',
    mov.tarjetaProfesional ? `T.P.: ${mov.tarjetaProfesional}` : '',
  ]
    .filter(Boolean)
    .join(' • ');

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: curY,
    theme: 'grid',
    body: [
      ['Fecha de Operación:', mov.fecha, 'Forma / Medio:', mov.esAporteEspecie ? 'Aporte en Especie (Activo)' : mov.formaPago],
      ['Tercero / Aportante:', infoTercero, 'Cuenta Destino / Origen:', `${mov.cuentaBancariaOCaja} (${mov.esAporteEspecie ? 'Propiedad, Planta y Equipo' : mov.cuentaBancariaOCaja === '110510' ? 'Caja Menor' : mov.cuentaBancariaOCaja.startsWith('1110') ? 'Bancos' : 'Caja General'})`],
      ['Contrapartida PUC:', mov.cuentaContrapartida || '130505', 'Soporte Digital Adjunto:', mov.soporteNombre || 'Sin archivo adjunto'],
    ],
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.8, cellPadding: 2.8 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 36 },
      1: { cellWidth: 55 },
      2: { fontStyle: 'bold', fillColor: EXEC_COLORS.warmBg, cellWidth: 38 },
      3: { cellWidth: 53 },
    },
  });

  const yAfterMeta = (doc as any).lastAutoTable.finalY + 6;

  const conceptoDetalle = mov.esAporteEspecie && mov.descripcionActivoEspecie
    ? `${mov.concepto} — Bien aportado: ${mov.descripcionActivoEspecie}`
    : `${mov.concepto}${mov.tarjetaProfesional ? ` (Tarjeta Profesional: ${mov.tarjetaProfesional})` : ''}`;

  const detallesRows = [
    [
      '1',
      conceptoDetalle,
      mov.tipo === 'RECIBO_CAJA' ? mov.cuentaBancariaOCaja : (mov.cuentaContrapartida || '519595'),
      mov.tipo === 'RECIBO_CAJA' ? (mov.cuentaContrapartida || '130505') : mov.cuentaBancariaOCaja,
      `$${mov.valor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
    ],
  ];

  if (mov.valorRetefuente && mov.valorRetefuente > 0) {
    detallesRows.push([
      '2',
      `Menos: Retención en la Fuente (${mov.porcentajeRetefuente || 10}%) • Neto pagado: $${(mov.valorNetoPagado ?? (mov.valor - mov.valorRetefuente)).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
      '-',
      mov.cuentaContrapartida?.startsWith('5110') ? '236515' : '236525',
      `-$${mov.valorRetefuente.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
    ]);
  }

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: yAfterMeta,
    head: [['Ítem', 'Concepto / Descripción de la Operación', 'Débito PUC', 'Crédito PUC', 'Valor ($ COP)']],
    body: detallesRows,
    styles: { ...EXEC_TABLE_STYLES.styles, fontSize: 7.8, cellPadding: 3.2 },
    columnStyles: {
      0: { halign: 'center', cellWidth: 14 },
      1: { halign: 'left', cellWidth: 88 },
      2: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
      3: { halign: 'center', cellWidth: 22, fontStyle: 'bold' },
      4: { halign: 'right', cellWidth: 36, fontStyle: 'bold' },
    },
  });

  const yAfterTable = (doc as any).lastAutoTable.finalY + 6;

  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX + contentWidth - 78, yAfterTable, 78, 14, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX + contentWidth - 78, yAfterTable, 2, 14, 'F');
  doc.setFontSize(7.8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text('VALOR TOTAL:', marginX + contentWidth - 72, yAfterTable + 8.5);
  doc.setFontSize(10.8);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(`$${mov.valor.toLocaleString('es-CO')} COP`, marginX + contentWidth - 4, yAfterTable + 8.8, { align: 'right' });

  const yNota = yAfterTable + 21;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, yNota, contentWidth, 21, 1.2, 1.2, 'FD');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CONSTANCIA CONTABLE Y VALIDEZ DEL DOCUMENTO:', marginX + 4, yNota + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    esActa
      ? `El presente documento deja constancia formal del aporte realizado a ${empresa.razonSocial}. Por tratarse de un movimiento patrimonial/no operacional, no constituye ingreso gravado ni requiere transmisión como Factura de Venta ante la DIAN.`
      : esTraslado
        ? `Comprobante interno de traslado entre cuentas de tesorería de ${empresa.razonSocial}. Movimiento neutro que no genera ingreso operacional ante la DIAN.`
        : `Comprobante contable registrado en el Libro Diario de ${empresa.razonSocial} con partida doble automática.`,
    marginX + 4,
    yNota + 11,
    { maxWidth: contentWidth - 8 }
  );

  drawExecutiveSignatures(doc, yNota + 22, [
    { cargo: 'ELABORÓ / TESORERÍA', detalle: 'C.C. / Cargo' },
    { cargo: esActa ? 'SOCIO APORTANTE' : 'TERCERO / BENEFICIARIO', nombre: mov.terceroNombre.slice(0, 26) },
    { cargo: 'REVISIÓN CONTABLE / GERENCIA', detalle: 'Firma y sello autorizado' },
  ]);

  drawExecutiveFooter(doc, empresa, `${codigoDoc} • Comprobante de Tesorería`);
  return doc;
}
