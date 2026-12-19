import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Empresa, NotaCredito, DianConfig } from '../../types';
import { generarImagenQrBase64 } from '../dian/qrGenerator';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

async function obtenerLogoBase64(): Promise<string> {
  return LOGO_NEUROLABS_BASE64;
}

export async function generarPdfNotaCredito(empresa: Empresa, config: DianConfig, nc: NotaCredito): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const negroSolido = [0, 0, 0];
  const grisOscuro = [39, 39, 42];
  const grisClaro = [244, 244, 245];
  const bordeGris = [228, 228, 231];

  // 1. Logo Oficial de NeuroLabs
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
  doc.text(`Email: ${empresa.emailFacturacion || empresa.email} • Innovación sin límites`, inicioTextoX, 28);

  // Recuadro Nota Crédito
  doc.setFillColor(grisClaro[0], grisClaro[1], grisClaro[2]);
  doc.setDrawColor(negroSolido[0], negroSolido[1], negroSolido[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(138, 8, 58, 26, 1.5, 1.5, 'FD');

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('NOTA CRÉDITO ELECTRÓNICA', 167, 14, { align: 'center' });

  doc.setFontSize(13);
  doc.text(nc.numeroCompleto, 167, 21, { align: 'center' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(70, 70, 70);
  doc.text(`Afecta Factura: ${nc.facturaNumero}`, 167, 27, { align: 'center' });
  doc.text(`Fecha Emisión: ${nc.fecha}`, 167, 31, { align: 'center' });

  // Motivo de anulación / discrepancia
  doc.setDrawColor(bordeGris[0], bordeGris[1], bordeGris[2]);
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(14, 38, 182, 12, 1, 1, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(`Motivo DIAN [Código ${nc.motivoCodigo}]:`, 18, 44);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(nc.motivoDescripcion, 65, 44);

  // Datos del Cliente
  doc.setFillColor(grisClaro[0], grisClaro[1], grisClaro[2]);
  doc.roundedRect(14, 53, 182, 22, 1, 1, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('DATOS DEL CLIENTE / ADQUIRIENTE', 18, 58);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(50, 50, 50);
  doc.text(`Razón Social: ${nc.cliente.razonSocial}`, 18, 63);
  doc.text(`NIT / C.C.: ${nc.cliente.numeroDocumento}${nc.cliente.dv ? '-' + nc.cliente.dv : ''}`, 18, 68);
  doc.text(`Dirección: ${nc.cliente.direccion || 'S/D'}, ${nc.cliente.ciudad || 'Colombia'}`, 110, 63);
  doc.text(`Email: ${nc.cliente.emailFacturacion || nc.cliente.email}`, 110, 68);

  // Tabla de Conceptos Revertidos
  const columnasTabla = ['Ítem', 'Descripción del Bien o Servicio Revertido', 'Cant', 'V. Unitario', 'IVA', 'Total'];
  const filasTabla = nc.detalles.map((d, index) => [
    (index + 1).toString(),
    d.descripcion,
    d.cantidad.toString(),
    `$ ${d.precioUnitario.toLocaleString('es-CO')}`,
    `${d.tarifaIva}%`,
    `$ ${d.total.toLocaleString('es-CO')}`,
  ]);

  autoTable(doc, {
    startY: 78,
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

  const finalY = (doc as any).lastAutoTable.finalY || 130;

  // Totales
  const posXEtiqueta = 135;
  const posXValor = 194;
  let posY = finalY + 6;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text('Subtotal Revertido:', posXEtiqueta, posY);
  doc.text(`$ ${nc.subtotal.toLocaleString('es-CO')}`, posXValor, posY, { align: 'right' });

  posY += 5;
  doc.text('IVA Revertido (19%):', posXEtiqueta, posY);
  doc.text(`$ ${nc.totalIva.toLocaleString('es-CO')}`, posXValor, posY, { align: 'right' });

  posY += 6;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(posXEtiqueta - 2, posY - 4, 63, 8, 1, 1, 'FD');
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('TOTAL NOTA CRÉDITO:', posXEtiqueta + 2, posY + 1.5);
  doc.text(`$ ${nc.total.toLocaleString('es-CO')}`, posXValor - 1, posY + 1.5, { align: 'right' });

  // Pie de página DIAN con CUDE y QR
  const pieY = 225;
  doc.setDrawColor(bordeGris[0], bordeGris[1], bordeGris[2]);
  doc.line(14, pieY, 196, pieY);

  if (nc.qrUrl) {
    try {
      const qrDataUrl = await generarImagenQrBase64(nc.qrUrl);
      doc.addImage(qrDataUrl, 'PNG', 14, pieY + 4, 30, 30);
    } catch (e) {
      console.warn('Error incrustando QR en PDF:', e);
    }
  }

  const textoDianX = nc.qrUrl ? 48 : 14;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('REPRESENTACIÓN GRÁFICA DE NOTA CRÉDITO ELECTRÓNICA (UBL 2.1)', textoDianX, pieY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(80, 80, 80);
  doc.text(`CUDE (Código Único de Documento Electrónico):`, textoDianX, pieY + 12);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(30, 30, 30);
  const cudeTexto = nc.cude || 'CUDE-GENERADO-SIMULADOR-DIAN-SHA384';
  const cudeLineas = doc.splitTextToSize(cudeTexto, 145);
  doc.text(cudeLineas, textoDianX, pieY + 16);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 100, 100);
  doc.text(`Software Propio Neurolabs ERP • NEUROLABS TECH SOLUTIONS S.A.S. • NIT: ${empresa.nit}-${empresa.dv}`, textoDianX, pieY + 28);

  return doc;
}
