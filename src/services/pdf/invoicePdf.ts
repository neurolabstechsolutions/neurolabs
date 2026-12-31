import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DianConfig, Empresa, Factura } from '../../types';
import { generarImagenQrBase64 } from '../dian/qrGenerator';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';
import { EXEC_COLORS, EXEC_TABLE_STYLES, drawExecutiveFooter } from './pdfExecutiveTheme';

function formatearMoneda(valor: number): string {
  return `$ ${Number(valor || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function descripcionRegimen(regimen?: string): string {
  if (regimen === '48') return '48 · Responsable de IVA';
  if (regimen === '49') return '49 · No Responsable de IVA';
  return regimen || 'Responsable de IVA';
}

function descripcionMedioPago(medioPago?: string): string {
  if (medioPago === '10') return 'Efectivo';
  if (medioPago === '48') return 'Tarjeta de Crédito';
  if (medioPago === '49') return 'Tarjeta Débito';
  if (medioPago === '42' || medioPago === '31') return 'Transferencia Bancaria / ACH';
  return 'Transferencia / Bancos';
}

function numeroALetrasCop(montoInput: number): string {
  const monto = Math.round(Number(montoInput) || 0);
  if (monto === 0) return 'CERO PESOS M/CTE';

  const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
  const especiales = [
    'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE',
    'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE',
  ];
  const decenas = ['', '', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  const centenas = [
    '', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS',
    'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS',
  ];

  const convertirMenor1000 = (n: number): string => {
    if (n === 0) return '';
    if (n === 100) return 'CIEN';
    const c = Math.floor(n / 100);
    const resto = n % 100;
    let out = c > 0 ? `${centenas[c]} ` : '';
    if (resto >= 10 && resto <= 19) {
      out += especiales[resto - 10];
    } else if (resto >= 21 && resto <= 29) {
      out += `VEINTI${unidades[resto - 20]}`;
    } else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      if (d > 0 && u > 0) out += `${decenas[d]} Y ${unidades[u]}`;
      else if (d > 0) out += decenas[d];
      else if (u > 0) out += unidades[u];
    }
    return out.trim();
  };

  const millones = Math.floor(monto / 1000000);
  const miles = Math.floor((monto % 1000000) / 1000);
  const resto = monto % 1000;

  const partes: string[] = [];
  if (millones === 1) partes.push('UN MILLÓN');
  else if (millones > 1) partes.push(`${convertirMenor1000(millones)} MILLONES`);

  if (miles === 1) partes.push('MIL');
  else if (miles > 1) partes.push(`${convertirMenor1000(miles)} MIL`);

  if (resto > 0) partes.push(convertirMenor1000(resto));

  return `${partes.join(' ')} PESOS M/CTE`;
}

/**
 * Genera la Representación Gráfica PDF de Factura Electrónica de Venta DIAN
 * siguiendo la identidad ejecutiva institucional (pdfExecutiveTheme).
 */
export async function generarPdfFactura(
  empresa: Empresa,
  config: DianConfig,
  factura: Factura
): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2; // 182mm

  // 1. Barra superior institucional (Navy + Esmeralda)
  doc.setFillColor(...EXEC_COLORS.navy);
  doc.rect(0, 0, pageWidth, 2.5, 'F');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(0, 2.5, pageWidth, 0.9, 'F');

  // 2. Logotipo + Datos del Emisor + Tarjeta Oficial FE
  if (LOGO_NEUROLABS_BASE64) {
    try {
      doc.setFillColor(...EXEC_COLORS.white);
      doc.setDrawColor(...EXEC_COLORS.border);
      doc.roundedRect(marginX, 8, 22, 22, 1.5, 1.5, 'FD');
      doc.addImage(LOGO_NEUROLABS_BASE64, 'JPEG', marginX + 1.2, 9.2, 19.6, 19.6);
    } catch (e) {
      console.warn('No se pudo incrustar el logo en el PDF:', e);
    }
  }

  const emisorX = LOGO_NEUROLABS_BASE64 ? marginX + 26 : marginX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(empresa.razonSocial || 'EMISOR AUTORIZADO', emisorX, 13, { maxWidth: 96 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(
    `NIT: ${empresa.nit}-${empresa.dv}  ·  ${empresa.sigla || ''}  ·  CIIU ${empresa.actividadEconomicaCIIU || '6201'}`,
    emisorX,
    18
  );
  doc.text(
    `${empresa.direccion || ''}, ${empresa.ciudad || ''} - ${empresa.departamento || ''}`,
    emisorX,
    22.2,
    { maxWidth: 96 }
  );
  doc.text(
    `${empresa.emailFacturacion || empresa.email || ''}  ·  Tel: ${empresa.telefono || 'N/A'}`,
    emisorX,
    26.4,
    { maxWidth: 96 }
  );
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text(
    `${descripcionRegimen(empresa.regimen)}  ·  Resp. Fiscal: ${empresa.responsabilidadFiscal || 'O-13'}`,
    emisorX,
    30.4
  );

  // Recuadro derecho: FACTURA ELECTRÓNICA DE VENTA
  const boxW = 58;
  const boxX = marginX + contentWidth - boxW;
  doc.setFillColor(...EXEC_COLORS.white);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(boxX, 8, boxW, 24, 1.5, 1.5, 'FD');

  doc.setFillColor(...EXEC_COLORS.navy);
  doc.rect(boxX, 8, boxW, 7.2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...EXEC_COLORS.white);
  doc.text('FACTURA ELECTRÓNICA DE VENTA', boxX + boxW / 2, 12.7, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text(factura.numeroCompleto, boxX + boxW / 2, 21.8, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...EXEC_COLORS.emeraldDark);
  const ambienteTxt =
    config.usarSimuladorDian
      ? 'REPRESENTACIÓN GRÁFICA (PRUEBAS)'
      : config.ambiente === '1'
        ? 'VALIDACIÓN PREVIA DIAN · PRODUCCIÓN'
        : 'HABILITACIÓN DIAN · UBL 2.1';
  doc.text(ambienteTxt, boxX + boxW / 2, 28.5, { align: 'center' });

  // 3. Banda de Resolución de Numeración DIAN
  const resY = 35;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, resY, contentWidth, 7.5, 1, 1, 'FD');
  doc.setFillColor(...EXEC_COLORS.emerald);
  doc.rect(marginX, resY, 2, 7.5, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...EXEC_COLORS.textBody);
  const textoResolucion = `Resolución Autorización DIAN No. ${config.resolucionNumero || '18760000001'} (${config.resolucionFecha || '2026-01-01'} a ${config.resolucionFechaHasta || '2027-01-01'})  ·  Rango autorizado: ${config.prefijo} ${config.rangoDesde} al ${config.rangoHasta}`;
  doc.text(textoResolucion, marginX + 5, resY + 4.9, { maxWidth: contentWidth - 8 });

  // 4. Ficha Adquiriente (96mm) + Ficha Emisión/Pago (82mm)
  const cardsY = 45.5;
  const cardH = 33;
  const leftW = 96;
  const rightX = marginX + leftW + 4;
  const rightW = contentWidth - leftW - 4; // 82mm

  // Caja Izquierda: Adquiriente
  doc.setFillColor(...EXEC_COLORS.white);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, cardsY, leftW, cardH, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.rect(marginX, cardsY, leftW, 6.2, 'F');
  doc.line(marginX, cardsY + 6.2, marginX + leftW, cardsY + 6.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('ADQUIRENTE / CLIENTE', marginX + 3.5, cardsY + 4.3);

  doc.setFontSize(8);
  doc.text(factura.cliente.razonSocial || 'CONSUMIDOR FINAL', marginX + 3.5, cardsY + 11.2, {
    maxWidth: leftW - 7,
  });

  const drawLabelValue = (x: number, y: number, label: string, val: string, maxW: number, valOffset = 19) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(label, x, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...EXEC_COLORS.textBody);
    doc.text(val, x + valOffset, y, { maxWidth: maxW - valOffset });
  };

  const docCliente = `${factura.cliente.numeroDocumento}${factura.cliente.dv ? `-${factura.cliente.dv}` : ''}`;
  drawLabelValue(marginX + 3.5, cardsY + 16.5, 'NIT / C.C.:', docCliente, leftW - 7);
  drawLabelValue(
    marginX + 3.5,
    cardsY + 21.3,
    'Dirección:',
    `${factura.cliente.direccion || 'N/A'}, ${factura.cliente.ciudad || ''}`,
    leftW - 7
  );
  drawLabelValue(
    marginX + 3.5,
    cardsY + 26.1,
    'Contacto:',
    `${factura.cliente.emailFacturacion || factura.cliente.email || 'N/A'} · ${factura.cliente.telefono || 'N/A'}`,
    leftW - 7
  );
  drawLabelValue(
    marginX + 3.5,
    cardsY + 30.8,
    'Régimen:',
    `${descripcionRegimen(factura.cliente.regimen)} (${factura.cliente.responsabilidadFiscal || 'R-99-PN'})`,
    leftW - 7
  );

  // Caja Derecha: Condiciones de Pago y Emisión
  doc.setFillColor(...EXEC_COLORS.white);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(rightX, cardsY, rightW, cardH, 1.2, 1.2, 'FD');
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.rect(rightX, cardsY, rightW, 6.2, 'F');
  doc.line(rightX, cardsY + 6.2, rightX + rightW, cardsY + 6.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CONDICIONES DE EMISIÓN Y PAGO', rightX + 3.5, cardsY + 4.3);

  drawLabelValue(rightX + 3.5, cardsY + 11.4, 'Emisión:', `${factura.fecha}  ${(factura.hora || '').slice(0, 8)}`, rightW - 7, 25);
  drawLabelValue(rightX + 3.5, cardsY + 16.5, 'Vencimiento:', factura.fechaVencimiento || factura.fecha, rightW - 7, 25);
  drawLabelValue(
    rightX + 3.5,
    cardsY + 21.3,
    'Forma Pago:',
    factura.formaPago === '1' ? 'Contado' : `Crédito (${factura.plazoDias || 30} días)`,
    rightW - 7,
    25
  );
  drawLabelValue(rightX + 3.5, cardsY + 26.1, 'Medio:', descripcionMedioPago(factura.medioPago), rightW - 7, 25);
  const estadoCobroTxt =
    factura.estadoCobro === 'PAGADA'
      ? 'Pagada (Saldo $0)'
      : factura.estadoCobro === 'PARCIAL'
        ? `Abono parcial (Pend: ${formatearMoneda(factura.saldoPendiente)})`
        : 'Pendiente de cobro';
  drawLabelValue(rightX + 3.5, cardsY + 30.8, 'Estado:', estadoCobroTxt, rightW - 7, 25);

  // 5. Tabla de Ítems (182mm exactos)
  const itemsData = factura.detalles.map((d, i) => [
    (i + 1).toString(),
    d.codigo || '-',
    d.descripcion,
    d.cantidad.toString(),
    formatearMoneda(d.precioUnitario),
    `${d.tarifaIva}%`,
    formatearMoneda(d.valorIva),
    formatearMoneda(d.total),
  ]);

  autoTable(doc, {
    ...EXEC_TABLE_STYLES,
    startY: cardsY + cardH + 4.5,
    head: [['#', 'Código', 'Descripción del Bien o Servicio', 'Cant.', 'Vr. Unitario', 'IVA', 'Vr. IVA', 'Total']],
    body: itemsData,
    showHead: 'everyPage',
    styles: {
      ...EXEC_TABLE_STYLES.styles,
      fontSize: 7.2,
      cellPadding: 2.5,
    },
    headStyles: {
      ...EXEC_TABLE_STYLES.headStyles,
      fontSize: 7.2,
      cellPadding: 2.7,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 20, fontStyle: 'bold' },
      2: { cellWidth: 62 },
      3: { cellWidth: 11, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 12, halign: 'center' },
      6: { cellWidth: 20, halign: 'right' },
      7: { cellWidth: 25, halign: 'right', fontStyle: 'bold' },
    },
  });

  // 6. Cálculos dinámicos del bloque inferior (QR + Totales + CUFE) con salto de página seguro
  const totalRows: Array<{ label: string; value: string; highlight?: 'danger' | 'emerald' }> = [
    { label: 'Subtotal Gravable:', value: formatearMoneda(factura.subtotal) },
  ];
  if ((factura.descuentos || 0) > 0) {
    totalRows.push({ label: '(-) Descuentos:', value: `-${formatearMoneda(factura.descuentos)}` });
  }
  totalRows.push({ label: '(+) IVA Total:', value: formatearMoneda(factura.totalIva) });
  if ((factura.reteFuenteValor || 0) > 0) {
    totalRows.push({
      label: `(-) ReteFuente (${factura.reteFuentePorcentaje || 0}%):`,
      value: `-${formatearMoneda(factura.reteFuenteValor)}`,
      highlight: 'danger',
    });
  }
  if ((factura.reteIcaValor || 0) > 0) {
    totalRows.push({
      label: `(-) ReteICA (${factura.reteIcaPorcentaje || 0}%):`,
      value: `-${formatearMoneda(factura.reteIcaValor)}`,
      highlight: 'danger',
    });
  }
  if ((factura.reteIvaValor || 0) > 0) {
    totalRows.push({
      label: '(-) ReteIVA:',
      value: `-${formatearMoneda(factura.reteIvaValor)}`,
      highlight: 'danger',
    });
  }

  const filaH = 5.2;
  const totalStripH = 11.5;
  const altoTotales = Math.max(40, 8 + totalRows.length * filaH + totalStripH + 2);
  const cufeBoxH = 22;
  const espacioRequerido = altoTotales + cufeBoxH + 18;

  let postTableY = (doc as any).lastAutoTable.finalY + 5;
  if (postTableY + espacioRequerido > pageHeight - 16) {
    doc.addPage();
    postTableY = 18;
  }

  // Bloque Izquierdo: QR + Validación DIAN + Valor en Letras
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, postTableY, leftW, altoTotales, 1.2, 1.2, 'FD');

  let qrBase64 = '';
  if (factura.cufe) {
    qrBase64 = await generarImagenQrBase64({
      numFac: factura.numeroCompleto,
      fecFac: factura.fecha,
      horFac: factura.hora,
      nitFac: empresa.nit,
      docAdq: factura.cliente.numeroDocumento,
      valFac: factura.subtotal,
      valIva: factura.totalIva,
      valTotal: factura.totalPagar,
      cufe: factura.cufe,
      ambiente: config.ambiente,
    });
  }

  if (qrBase64) {
    try {
      doc.setFillColor(...EXEC_COLORS.white);
      doc.setDrawColor(...EXEC_COLORS.border);
      doc.roundedRect(marginX + 2.5, postTableY + 3, 33, 33, 1, 1, 'FD');
      doc.addImage(qrBase64, 'PNG', marginX + 3.5, postTableY + 4, 31, 31);
    } catch (e) {
      console.warn('Error incrustando QR en PDF:', e);
    }
  }

  const textoDianX = qrBase64 ? marginX + 38.5 : marginX + 4;
  const textoDianMaxW = leftW - (qrBase64 ? 41.5 : 8);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('VALIDACIÓN DIAN UBL 2.1', textoDianX, postTableY + 6.5);

  doc.setFontSize(7);
  const estadoColor =
    factura.estadoDian === 'ACEPTADA'
      ? EXEC_COLORS.emeraldDark
      : factura.estadoDian === 'RECHAZADA'
        ? EXEC_COLORS.danger
        : EXEC_COLORS.amber;
  doc.setTextColor(...estadoColor);
  const estadoLabel =
    factura.estadoDian === 'ACEPTADA'
      ? 'Estado: ACEPTADA POR LA DIAN'
      : `Estado: ${factura.estadoDian}`;
  doc.text(estadoLabel, textoDianX, postTableY + 11.2, { maxWidth: textoDianMaxW });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...EXEC_COLORS.muted);
  doc.text('TrackID DIAN:', textoDianX, postTableY + 16);
  doc.setFont('courier', 'normal');
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(factura.trackIdDian || 'Pendiente de transmisión directa', textoDianX, postTableY + 19.8, {
    maxWidth: textoDianMaxW,
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.3);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('SON:', textoDianX, postTableY + 26);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(numeroALetrasCop(factura.totalPagar), textoDianX, postTableY + 29.8, {
    maxWidth: textoDianMaxW,
  });

  // Bloque Derecho: Totales
  doc.setFillColor(...EXEC_COLORS.white);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(rightX, postTableY, rightW, altoTotales, 1.2, 1.2, 'FD');

  let filaY = postTableY + 6;
  totalRows.forEach((row) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.3);
    doc.setTextColor(...EXEC_COLORS.muted);
    doc.text(row.label, rightX + 4, filaY);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(row.highlight === 'danger' ? EXEC_COLORS.danger : EXEC_COLORS.navy));
    doc.text(row.value, rightX + rightW - 4, filaY, { align: 'right' });
    filaY += filaH;
  });

  // Franja Total a Pagar (Navy elegante sin negro plano)
  const totalStripY = postTableY + altoTotales - totalStripH;
  doc.setFillColor(...EXEC_COLORS.navy);
  doc.roundedRect(rightX, totalStripY, rightW, totalStripH, 1.2, 1.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...EXEC_COLORS.white);
  doc.text('TOTAL FACTURA:', rightX + 4, totalStripY + 7.2);

  doc.setFontSize(10);
  doc.text(formatearMoneda(factura.totalPagar), rightX + rightW - 4, totalStripY + 7.4, {
    align: 'right',
  });

  // Observaciones + Bloque CUFE
  const cufeY = postTableY + altoTotales + 4.5;
  doc.setFillColor(...EXEC_COLORS.warmBg);
  doc.setDrawColor(...EXEC_COLORS.border);
  doc.roundedRect(marginX, cufeY, contentWidth, cufeBoxH, 1.2, 1.2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...EXEC_COLORS.navy);
  doc.text('CUFE (Código Único de Facturación Electrónica - SHA-384):', marginX + 4, cufeY + 5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...EXEC_COLORS.textBody);
  doc.text(factura.cufe || 'Pendiente de generación de CUFE', marginX + 4, cufeY + 9.4, {
    maxWidth: contentWidth - 8,
  });

  doc.setDrawColor(...EXEC_COLORS.border);
  doc.line(marginX + 4, cufeY + 14.2, marginX + contentWidth - 4, cufeY + 14.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(...EXEC_COLORS.muted);
  const obsFooter = factura.observaciones
    ? `Observaciones: ${factura.observaciones}`
    : `Representación gráfica emitida por ${empresa.razonSocial} conforme al Decreto 2242 y Resolución DIAN 000165.`;
  doc.text(obsFooter, marginX + 4, cufeY + 18.5, { maxWidth: contentWidth - 8 });

  drawExecutiveFooter(doc, empresa, `Factura Electrónica ${factura.numeroCompleto}`);
  return doc;
}
