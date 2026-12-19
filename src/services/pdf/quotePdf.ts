import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, Cotizacion } from '../../types';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

async function obtenerLogoBase64(): Promise<string> {
  return LOGO_NEUROLABS_BASE64;
}

export async function generarPdfCotizacion(empresa: Empresa, cotizacion: Cotizacion): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const negroSolido = [0, 0, 0];
  const grisClaro = [244, 244, 245];
  const bordeGris = [228, 228, 231];

  // 1. Logotipo Oficial NeuroLabs
  const logoDataUrl = await obtenerLogoBase64();
  if (logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, 'JPEG', 14, 8, 24, 24);
    } catch (e) {
      console.warn('No se pudo incrustar el logo en el PDF:', e);
    }
  }

  const inicioTextoX = logoDataUrl ? 42 : 14;

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('NEUROLABS TECH SOLUTIONS S.A.S.', inicioTextoX, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Sigla: ${empresa.sigla} • NIT: ${empresa.nit}-${empresa.dv}`, inicioTextoX, 19);
  doc.text(`Domicilio Principal: ${empresa.direccion}, ${empresa.ciudad} - ${empresa.departamento}`, inicioTextoX, 23.5);
  doc.text(`Email: ${empresa.email} • Innovación sin límites`, inicioTextoX, 28);

  // Recuadro Cotización
  doc.setFillColor(grisClaro[0], grisClaro[1], grisClaro[2]);
  doc.setDrawColor(negroSolido[0], negroSolido[1], negroSolido[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(138, 8, 58, 26, 1.5, 1.5, 'FD');

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('PROPUESTA COMERCIAL', 167, 14, { align: 'center' });

  doc.setFontSize(13);
  doc.text(cotizacion.numeroCompleto, 167, 21, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(70, 70, 70);
  doc.text(`Fecha: ${cotizacion.fecha}`, 167, 27, { align: 'center' });
  doc.text(`Vence: ${cotizacion.fechaVencimiento}`, 167, 31, { align: 'center' });

  // Datos del Cliente
  doc.setFillColor(grisClaro[0], grisClaro[1], grisClaro[2]);
  doc.roundedRect(14, 38, 182, 22, 1, 1, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('DIRIGIDO A (CLIENTE / PROSPECTO):', 18, 43);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(50, 50, 50);
  doc.text(`Razón Social: ${cotizacion.cliente.razonSocial}`, 18, 48);
  doc.text(`NIT / C.C.: ${cotizacion.cliente.numeroDocumento}${cotizacion.cliente.dv ? '-' + cotizacion.cliente.dv : ''}`, 18, 53);
  doc.text(`Dirección: ${cotizacion.cliente.direccion || 'S/D'}, ${cotizacion.cliente.ciudad || 'Colombia'}`, 110, 48);
  doc.text(`Email: ${cotizacion.cliente.email || 'contacto@cliente.com'}`, 110, 53);

  // Tabla de Servicios
  const columnasTabla = ['Ítem', 'Descripción del Servicio / Solución Tecnológica', 'Cant', 'V. Unitario', 'IVA', 'Total'];
  const filasTabla = cotizacion.detalles.map((d, index) => [
    (index + 1).toString(),
    d.descripcion,
    d.cantidad.toString(),
    `$ ${d.precioUnitario.toLocaleString('es-CO')}`,
    `${d.tarifaIva}%`,
    `$ ${d.total.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    startY: 64,
    head: [columnasTabla],
    body: filasTabla,
    theme: 'plain',
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [15, 23, 42],
    },
    styles: {
      cellPadding: 2.2,
      lineColor: [228, 228, 231],
      lineWidth: 0.15,
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 85 },
      2: { cellWidth: 15, halign: 'center' },
      3: { cellWidth: 25, halign: 'right' },
      4: { cellWidth: 15, halign: 'center' },
      5: { cellWidth: 30, halign: 'right' },
    },
  });

  const finalY = (doc as any).lastAutoTable.finalY || 120;

  // Condiciones Comerciales
  doc.setDrawColor(bordeGris[0], bordeGris[1], bordeGris[2]);
  doc.roundedRect(14, finalY + 5, 110, 32, 1, 1, 'D');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('CONDICIONES COMERCIALES & FORMA DE PAGO:', 18, finalY + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(70, 70, 70);
  const lineasCond = doc.splitTextToSize(cotizacion.condicionesComerciales || 'Oferta válida por 15 días.', 102);
  doc.text(lineasCond, 18, finalY + 16);

  // Totales
  const posXEtiqueta = 135;
  const posXValor = 194;
  let posY = finalY + 8;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text('Subtotal:', posXEtiqueta, posY);
  doc.text(`$ ${cotizacion.subtotal.toLocaleString('es-CO')}`, posXValor, posY, { align: 'right' });

  posY += 5;
  doc.text('IVA Estimado:', posXEtiqueta, posY);
  doc.text(`$ ${cotizacion.totalIva.toLocaleString('es-CO')}`, posXValor, posY, { align: 'right' });

  posY += 6;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(posXEtiqueta - 2, posY - 4, 63, 8, 1, 1, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('TOTAL PROPUESTA:', posXEtiqueta + 2, posY + 1.5);
  doc.text(`$ ${cotizacion.total.toLocaleString('es-CO')}`, posXValor - 1, posY + 1.5, { align: 'right' });

  // Pie de Página
  const pieY = 250;
  doc.setDrawColor(bordeGris[0], bordeGris[1], bordeGris[2]);
  doc.line(14, pieY, 196, pieY);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('NEUROLABS TECH SOLUTIONS S.A.S. • Innovación sin límites', 14, pieY + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text(`NIT: ${empresa.nit}-${empresa.dv} • Sitionuevo, Magdalena • Propuesta generada automáticamente por Neurolabs ERP`, 14, pieY + 11);

  return doc;
}
