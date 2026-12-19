import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, Factura, DianConfig } from '../../types';
import { generarImagenQrBase64 } from '../dian/qrGenerator';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

async function obtenerLogoBase64(): Promise<string> {
  return LOGO_NEUROLABS_BASE64;
}

export async function generarPdfFactura(empresa: Empresa, config: DianConfig, factura: Factura): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Paleta Ejecutiva Corporativa (Slate & Pure White - Cero Parches Negros)
  const colorTextoPrincipal = [15, 23, 42];     // Slate 900
  const colorTextoSecundario = [71, 85, 105];   // Slate 600
  const colorTextoMuted = [100, 116, 139];     // Slate 500
  const fondoTarjeta = [248, 250, 252];         // Slate 50
  const fondoCabecera = [241, 245, 249];        // Slate 100
  const bordeSuave = [226, 232, 240];           // Slate 200
  const bordeMedio = [203, 213, 225];           // Slate 300
  const verdeExito = [22, 101, 52];             // Emerald 800

  // 1. Logotipo Oficial NeuroLabs
  const logoDataUrl = await obtenerLogoBase64();
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'JPEG', 14, 8, 24, 24);
    } catch (e) {
      console.warn('No se pudo incrustar el logo en el PDF:', e);
    }
  }

  // Encabezado Corporativo NeuroLabs (Alineado junto al logo)
  const inicioTextoX = logoDataUrl ? 42 : 14;

  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('NEUROLABS TECH SOLUTIONS S.A.S.', inicioTextoX, 13.5);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text(`Sigla: ${empresa.sigla}  •  NIT: ${empresa.nit}-${empresa.dv}`, inicioTextoX, 18);
  doc.text(`Domicilio Principal: ${empresa.direccion}, ${empresa.ciudad} - ${empresa.departamento}`, inicioTextoX, 22.5);
  doc.text(`Email: ${empresa.emailFacturacion || empresa.email}  •  Tel: ${empresa.telefono || '3000000000'}`, inicioTextoX, 27);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(colorTextoMuted[0], colorTextoMuted[1], colorTextoMuted[2]);
  doc.text(`Actividad Económica CIIU ${empresa.actividadEconomicaCIIU || '6201'}  •  Régimen: ${empresa.regimen || '48'}`, inicioTextoX, 31.5);

  // Recuadro del Número de Factura (Elegante tarjeta ejecutiva blanca con borde slate)
  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeMedio[0], bordeMedio[1], bordeMedio[2]);
  doc.setLineWidth(0.35);
  doc.roundedRect(136, 8, 60, 25, 1.5, 1.5, 'FD');

  // Franja superior de la tarjeta
  doc.setFillColor(fondoCabecera[0], fondoCabecera[1], fondoCabecera[2]);
  doc.setDrawColor(bordeMedio[0], bordeMedio[1], bordeMedio[2]);
  doc.roundedRect(136, 8, 60, 7.5, 1.5, 1.5, 'F');
  doc.line(136, 15.5, 196, 15.5);

  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('FACTURA ELECTRÓNICA DE VENTA', 166, 13, { align: 'center' });

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(factura.numeroCompleto, 166, 22, { align: 'center' });

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoMuted[0], colorTextoMuted[1], colorTextoMuted[2]);
  doc.text('Validación Previa DIAN • Anexo 1.9', 166, 29, { align: 'center' });

  // 2. Información de Resolución DIAN (Ancho completo 182 mm)
  doc.setTextColor(colorTextoMuted[0], colorTextoMuted[1], colorTextoMuted[2]);
  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  const textoResolucion = `Resolución DIAN No. ${config.resolucionNumero || '18760000001'} del ${config.resolucionFecha || '2026-01-01'} al ${config.resolucionFechaHasta || '2027-01-01'}. Rango autorizado: ${config.prefijo} ${config.rangoDesde} al ${config.rangoHasta}. Régimen: ${empresa.regimen} - ${empresa.responsabilidadFiscal}`;
  doc.text(textoResolucion, 14, 37, { maxWidth: 182 });

  // 3. Cuadros de Datos de la Factura y Adquiriente (Alineación exacta de 182 mm: 98mm + 4mm + 80mm = 182mm)
  // Caja Izquierda: Datos del Cliente (x = 14 a 112, ancho = 98)
  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, 40, 98, 33, 1.5, 1.5, 'FD');

  doc.setFillColor(fondoCabecera[0], fondoCabecera[1], fondoCabecera[2]);
  doc.rect(14, 40, 98, 6.5, 'F');
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.line(14, 46.5, 112, 46.5);

  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('ADQUIRENTE / CLIENTE', 18, 44.8);

  // Contenido Cliente
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(factura.cliente.razonSocial, 18, 51.5, { maxWidth: 90 });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('NIT / C.C.:', 18, 56.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(`${factura.cliente.numeroDocumento}${factura.cliente.dv ? '-' + factura.cliente.dv : ''}`, 34, 56.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Dirección:', 18, 61.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(`${factura.cliente.direccion || 'S/D'}, ${factura.cliente.ciudad || ''}`, 34, 61.5, { maxWidth: 74 });

  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Tel / Email:', 18, 66.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  const contactoTexto = `${factura.cliente.telefono || 'N/A'} • ${factura.cliente.emailFacturacion || factura.cliente.email || 'N/A'}`;
  doc.text(contactoTexto, 34, 66.5, { maxWidth: 74 });

  // Caja Derecha: Fechas y Pago (x = 116 a 196, ancho = 80)
  // IMPORTANTE: Se establece explícitamente setFillColor y setDrawColor para evitar cualquier arrastre de color
  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(116, 40, 80, 33, 1.5, 1.5, 'FD');

  doc.setFillColor(fondoCabecera[0], fondoCabecera[1], fondoCabecera[2]);
  doc.rect(116, 40, 80, 6.5, 'F');
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.line(116, 46.5, 196, 46.5);

  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text('CONDICIONES DE PAGO Y EMISIÓN', 120, 44.8);

  // Contenido Condiciones de Pago
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Fecha Emisión:', 120, 51.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(`${factura.fecha}  ${factura.hora || ''}`, 148, 51.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Vencimiento:', 120, 56.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(factura.fechaVencimiento || factura.fecha, 148, 56.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Forma de Pago:', 120, 61.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(factura.formaPago === '1' ? 'Contado' : `Crédito (${factura.plazoDias || 30} días)`, 148, 61.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Medio de Pago:', 120, 66.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  const medioTexto = factura.medioPago === '10' ? 'Efectivo' : factura.medioPago === '48' ? 'Tarjeta Crédito' : factura.medioPago === '49' ? 'Tarjeta Débito' : 'Transferencia Bancaria';
  doc.text(medioTexto, 148, 66.5);

  // 4. Tabla de Ítems (AutoTable Ejecutiva Monocromática Clara)
  // Ancho total de columnas: 8 + 22 + 62 + 12 + 24 + 14 + 18 + 22 = 182 mm exactos
  const itemsData = factura.detalles.map((d, i) => [
    (i + 1).toString(),
    d.codigo || '-',
    d.descripcion,
    d.cantidad.toString(),
    `$ ${d.precioUnitario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
    `${d.tarifaIva}%`,
    `$ ${d.valorIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
    `$ ${d.total.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`,
  ]);

  autoTable(doc, {
    startY: 77,
    margin: { left: 14, right: 14 },
    tableWidth: 182,
    head: [['#', 'Código', 'Descripción', 'Cant.', 'Vr. Unitario', 'IVA %', 'Vr. IVA', 'Total']],
    body: itemsData,
    theme: 'plain',
    headStyles: {
      fillColor: [fondoCabecera[0], fondoCabecera[1], fondoCabecera[2]],
      textColor: [colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
      cellPadding: 2.8,
      lineColor: [bordeMedio[0], bordeMedio[1], bordeMedio[2]],
      lineWidth: 0.25,
    },
    bodyStyles: {
      fontSize: 7.2,
      textColor: [colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]],
      cellPadding: 2.4,
      lineColor: [bordeSuave[0], bordeSuave[1], bordeSuave[2]],
      lineWidth: 0.15,
    },
    alternateRowStyles: {
      fillColor: [fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]],
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 62 },
      3: { cellWidth: 12, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 14, halign: 'center' },
      6: { cellWidth: 18, halign: 'right' },
      7: { cellWidth: 22, halign: 'right' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 5;

  // 5. Sección Posterior a la Tabla (Alineada en cuadrícula de 182mm)
  // Bloque Izquierdo: QR y Validación DIAN (x = 14 a 112, ancho = 98mm)
  const altoBloqueTotales = 43;
  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, finalY, 98, altoBloqueTotales, 1.5, 1.5, 'FD');

  // Código QR oficial DIAN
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
      doc.addImage(qrBase64, 'PNG', 16, finalY + 4.5, 34, 34);
    } catch (e) {
      console.warn('Error incrustando QR en PDF:', e);
    }
  }

  // Información y Estado DIAN
  const textoDianX = qrBase64 ? 54 : 18;
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text('VALIDACIÓN DIAN UBL 2.1', textoDianX, finalY + 8);

  doc.setFontSize(7.2);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(verdeExito[0], verdeExito[1], verdeExito[2]);
  doc.text(factura.estadoDian === 'ACEPTADA' ? '✓ Aceptada por la DIAN' : `Estado: ${factura.estadoDian}`, textoDianX, finalY + 13.5);

  doc.setFontSize(6.8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('TrackID DIAN:', textoDianX, finalY + 19);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(factura.trackIdDian || 'dian-XJR5SN-782957', textoDianX, finalY + 23.5, { maxWidth: 54 });

  if (factura.observaciones) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
    doc.text(`Obs: ${factura.observaciones.slice(0, 50)}`, textoDianX, finalY + 31, { maxWidth: 54 });
  }

  // Bloque Derecho: Totales (x = 116 a 196, ancho = 80mm)
  const startXTotal = 116;
  const anchoTotal = 80;

  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(startXTotal, finalY, anchoTotal, altoBloqueTotales, 1.5, 1.5, 'FD');

  let filaTotalY = finalY + 6.5;

  // Subtotal
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Subtotal:', startXTotal + 5, filaTotalY);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(`$ ${factura.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, startXTotal + anchoTotal - 5, filaTotalY, { align: 'right' });

  // Descuentos
  filaTotalY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('Descuentos:', startXTotal + 5, filaTotalY);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(`-$ ${(factura.descuentos || 0).toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, startXTotal + anchoTotal - 5, filaTotalY, { align: 'right' });

  // IVA Total
  filaTotalY += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text('IVA Total (19% / 5%):', startXTotal + 5, filaTotalY);
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text(`$ ${factura.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, startXTotal + anchoTotal - 5, filaTotalY, { align: 'right' });

  // Retención en la fuente (si aplica)
  if (factura.reteFuenteValor > 0) {
    filaTotalY += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
    doc.text(`Retención Fuente (${factura.reteFuentePorcentaje}%):`, startXTotal + 5, filaTotalY);
    doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
    doc.text(`-$ ${factura.reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, startXTotal + anchoTotal - 5, filaTotalY, { align: 'right' });
  }

  // Franja destacada de TOTAL A PAGAR (Fondo sutil slate-100 con borde, CERO negro sólido)
  const totalBoxY = finalY + 28;
  const totalBoxHeight = altoBloqueTotales - 28;

  doc.setFillColor(fondoCabecera[0], fondoCabecera[1], fondoCabecera[2]);
  doc.setDrawColor(bordeMedio[0], bordeMedio[1], bordeMedio[2]);
  doc.roundedRect(startXTotal, totalBoxY, anchoTotal, totalBoxHeight, 1.5, 1.5, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.text('TOTAL A PAGAR:', startXTotal + 5, totalBoxY + 9.5);

  doc.setFontSize(10.5);
  doc.text(`$ ${factura.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}`, startXTotal + anchoTotal - 5, totalBoxY + 9.5, { align: 'right' });

  // 6. Bloque inferior del CUFE y Leyendas DIAN (x = 14 a 196, ancho = 182mm)
  const bottomY = Math.max(finalY + altoBloqueTotales + 6, 260);

  doc.setFillColor(fondoTarjeta[0], fondoTarjeta[1], fondoTarjeta[2]);
  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, bottomY, 182, 24, 1.5, 1.5, 'FD');

  doc.setTextColor(colorTextoPrincipal[0], colorTextoPrincipal[1], colorTextoPrincipal[2]);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.text('CUFE (Código Único de Facturación Electrónica - SHA-384):', 18, bottomY + 5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(colorTextoSecundario[0], colorTextoSecundario[1], colorTextoSecundario[2]);
  doc.text(factura.cufe || 'Pendiente de generación de CUFE', 18, bottomY + 9.5, { maxWidth: 174 });

  doc.setDrawColor(bordeSuave[0], bordeSuave[1], bordeSuave[2]);
  doc.line(18, bottomY + 16, 192, bottomY + 16);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.2);
  doc.setTextColor(colorTextoMuted[0], colorTextoMuted[1], colorTextoMuted[2]);
  doc.text('Factura electrónica de venta generada por NeuroLabs Tech Solutions S.A.S. conforme al Decreto 2242 y Resoluciones vigentes DIAN.', 18, bottomY + 20.5);

  return doc;
}
