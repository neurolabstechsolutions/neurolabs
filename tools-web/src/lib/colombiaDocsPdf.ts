import { formatCOP, numeroAPesosLetras } from './numberToWordsEs';
import type { LiquidacionInput, LiquidacionResult } from './laborCalc';

async function createLetterDoc() {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'letter' });
}

function addWrappedParagraph(
  doc: import('jspdf').jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight = 15,
): number {
  const lines = doc.splitTextToSize(text, maxWidth) as string[];
  for (const line of lines) {
    if (y > 730) {
      doc.addPage();
      y = 60;
    }
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

export interface CuentaCobroData {
  consecutivo: string;
  ciudad: string;
  fecha: string;
  deudorNombre: string;
  deudorNit: string;
  acreedorNombre: string;
  acreedorDocumento: string;
  acreedorTelefono: string;
  acreedorCorreo: string;
  concepto: string;
  valor: number;
  medioPago: string;
  declaracionArt383: boolean;
  noResponsableIva: boolean;
}

export async function generateCuentaCobroPdf(data: CuentaCobroData): Promise<void> {
  const doc = await createLetterDoc();
  const margin = 56;
  const maxW = 612 - margin * 2;
  let y = 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(87, 83, 75);
  doc.text(`${data.ciudad || 'Colombia'}, ${data.fecha}`, margin, y);
  doc.text(`Cuenta de Cobro N.° ${data.consecutivo || '001'}`, 612 - margin, y, { align: 'right' });

  y += 32;
  doc.setFontSize(16);
  doc.setTextColor(25, 24, 22);
  doc.text('CUENTA DE COBRO', 306, y, { align: 'center' });

  y += 34;
  doc.setDrawColor(227, 222, 212);
  doc.line(margin, y, 612 - margin, y);
  y += 28;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(data.deudorNombre.toUpperCase() || 'EMPRESA PAGADORA', 306, y, { align: 'center' });
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`NIT / C.C.: ${data.deudorNit || '—'}`, 306, y, { align: 'center' });

  y += 28;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('DEBE A:', 306, y, { align: 'center' });

  y += 22;
  doc.setFontSize(12);
  doc.text(data.acreedorNombre.toUpperCase() || 'PRESTADOR DE SERVICIOS', 306, y, { align: 'center' });
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(`C.C. / NIT: ${data.acreedorDocumento || '—'}`, 306, y, { align: 'center' });

  y += 32;
  doc.setFillColor(242, 239, 232);
  doc.roundedRect(margin, y, maxW, 64, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('LA SUMA DE:', margin + 16, y + 22);
  doc.setFontSize(15);
  doc.setTextColor(31, 78, 61);
  doc.text(formatCOP(data.valor), 612 - margin - 16, y + 24, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(25, 24, 22);
  const letras = numeroAPesosLetras(data.valor);
  doc.text(doc.splitTextToSize(letras, maxW - 32), margin + 16, y + 43);

  y += 88;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('POR CONCEPTO DE:', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  y = addWrappedParagraph(doc, data.concepto || 'Prestación de servicios profesionales independientes.', margin, y, maxW, 15);

  y += 14;
  if (data.medioPago.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Datos para consignación o transferencia:', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    y = addWrappedParagraph(doc, data.medioPago, margin, y, maxW, 14);
    y += 10;
  }

  if (data.noResponsableIva || data.declaracionArt383) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Declaración tributaria bajo gravedad de juramento:', margin, y);
    y += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(87, 83, 75);
    if (data.noResponsableIva) {
      y = addWrappedParagraph(
        doc,
        '• Manifiesto que pertenezco al grupo de NO responsables del Impuesto sobre las Ventas (IVA) y no estoy obligado a expedir factura electrónica de venta según la normativa tributaria vigente.',
        margin,
        y,
        maxW,
        13.5,
      );
      y += 4;
    }
    if (data.declaracionArt383) {
      y = addWrappedParagraph(
        doc,
        '• Para efectos de retención en la fuente (Art. 383 del Estatuto Tributario), informo que los costos y gastos procedentes no superan los topes legales aplicables o solicito aplicación de tabla general conforme al Art. 1.2.4.1.6 del Decreto 1625 de 2016.',
        margin,
        y,
        maxW,
        13.5,
      );
    }
  }

  y = Math.max(y + 42, 620);
  if (y > 690) {
    doc.addPage();
    y = 120;
  }
  doc.setTextColor(25, 24, 22);
  doc.line(margin, y, margin + 220, y);
  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(data.acreedorNombre || 'Firma', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`C.C. / NIT: ${data.acreedorDocumento || '—'}`, margin, y);
  if (data.acreedorTelefono || data.acreedorCorreo) {
    y += 13;
    doc.text(`${[data.acreedorTelefono, data.acreedorCorreo].filter(Boolean).join(' · ')}`, margin, y);
  }

  doc.save(`cuenta-de-cobro-${(data.consecutivo || '001').replace(/[^\w-]/g, '')}.pdf`);
}

export interface CertificadoLaboralData {
  ciudad: string;
  fecha: string;
  empresaNombre: string;
  empresaNit: string;
  trabajadorNombre: string;
  trabajadorDocumento: string;
  cargo: string;
  tipoContrato: string;
  fechaIngreso: string;
  vigente: boolean;
  fechaRetiro: string;
  incluirSalario: boolean;
  salario: number;
  firmanteNombre: string;
  firmanteCargo: string;
}

export async function generateCertificadoLaboralPdf(data: CertificadoLaboralData): Promise<void> {
  const doc = await createLetterDoc();
  const margin = 60;
  const maxW = 612 - margin * 2;
  let y = 76;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(25, 24, 22);
  doc.text(data.empresaNombre.toUpperCase() || 'EMPRESA EMPLEADORA', 306, y, { align: 'center' });
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(87, 83, 75);
  doc.text(`NIT: ${data.empresaNit || '—'}`, 306, y, { align: 'center' });

  y += 52;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(25, 24, 22);
  doc.text('CERTIFICA QUE:', 306, y, { align: 'center' });

  y += 38;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);

  const estadoTexto = data.vigente
    ? `labora actualmente en nuestra compañía desde el ${data.fechaIngreso}`
    : `laboró en nuestra compañía desde el ${data.fechaIngreso} hasta el ${data.fechaRetiro || 'la fecha de terminación'}`;

  const cuerpo1 = `${data.trabajadorNombre.toUpperCase() || 'EL/LA TRABAJADOR(A)'}, identificado(a) con documento de identidad N.° ${data.trabajadorDocumento || '—'}, ${estadoTexto}, desempeñando el cargo de ${data.cargo || 'Colaborador(a)'}, mediante contrato ${data.tipoContrato || 'a término indefinido'}.`;

  y = addWrappedParagraph(doc, cuerpo1, margin, y, maxW, 18);

  if (data.incluirSalario && data.salario > 0) {
    y += 14;
    const salarioTexto = `${data.vigente ? 'Devenga' : 'Devengó'} una asignación básica mensual de ${formatCOP(data.salario)} (${numeroAPesosLetras(data.salario)}).`;
    y = addWrappedParagraph(doc, salarioTexto, margin, y, maxW, 18);
  }

  y += 18;
  const cierre = `La presente certificación se expide a solicitud de la persona interesada en ${data.ciudad || 'Colombia'}, a los días del ${data.fecha}, conforme a lo establecido en el artículo 57 numeral 7 del Código Sustantivo del Trabajo.`;
  y = addWrappedParagraph(doc, cierre, margin, y, maxW, 18);

  y = Math.max(y + 68, 520);
  doc.text('Atentamente,', margin, y);
  y += 56;
  doc.line(margin, y, margin + 220, y);
  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.text(data.firmanteNombre || 'Gestión Humana', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(data.firmanteCargo || 'Talento Humano', margin, y);
  y += 13;
  doc.text(data.empresaNombre || '', margin, y);

  doc.save('certificado-laboral-colombia.pdf');
}

export interface DerechoPeticionData {
  ciudad: string;
  fecha: string;
  entidadDestino: string;
  referencia: string;
  peticionarioNombre: string;
  peticionarioDocumento: string;
  hechos: string;
  peticiones: string;
  anexos: string;
  correoNotificacion: string;
  telefono: string;
  direccion: string;
}

export async function generateDerechoPeticionPdf(data: DerechoPeticionData): Promise<void> {
  const doc = await createLetterDoc();
  const margin = 58;
  const maxW = 612 - margin * 2;
  let y = 60;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(25, 24, 22);
  doc.text(`${data.ciudad || 'Colombia'}, ${data.fecha}`, margin, y);

  y += 28;
  doc.text('Señores', margin, y);
  y += 15;
  doc.setFont('helvetica', 'bold');
  y = addWrappedParagraph(doc, data.entidadDestino.toUpperCase() || 'ENTIDAD / EMPRESA DESTINATARIA', margin, y, maxW, 15);
  doc.setFont('helvetica', 'normal');
  doc.text('E. S. D.', margin, y);

  y += 24;
  doc.setFont('helvetica', 'bold');
  y = addWrappedParagraph(
    doc,
    `ASUNTO: DERECHO DE PETICIÓN (Art. 23 C.P. y Ley 1755 de 2015) — ${data.referencia || 'Solicitud formal'}`,
    margin,
    y,
    maxW,
    15,
  );

  y += 14;
  doc.setFont('helvetica', 'normal');
  const intro = `Yo, ${data.peticionarioNombre || 'El Peticionario'}, mayor de edad, identificado(a) con documento N.° ${data.peticionarioDocumento || '—'}, actuando en nombre propio y en ejercicio del derecho fundamental de petición consagrado en el Artículo 23 de la Constitución Política de Colombia y regulado por la Ley 1755 de 2015, respetuosamente acudo ante ustedes con fundamento en los siguientes:`;
  y = addWrappedParagraph(doc, intro, margin, y, maxW, 15);

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.text('I. HECHOS', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  y = addWrappedParagraph(doc, data.hechos || '1. Descripción cronológica de los hechos.', margin, y, maxW, 15);

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.text('II. PETICIONES', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  y = addWrappedParagraph(doc, data.peticiones || '1. Solicitud clara y concreta.', margin, y, maxW, 15);

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.text('III. FUNDAMENTOS DE DERECHO', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  y = addWrappedParagraph(
    doc,
    'Fundamento esta solicitud en el Artículo 23 de la Constitución Política de Colombia y en los artículos 13 y siguientes de la Ley 1437 de 2011 sustituidos por la Ley 1755 de 2015, recordando los términos legales de respuesta (15 días hábiles por regla general o 10 días hábiles para documentos e información).',
    margin,
    y,
    maxW,
    15,
  );

  if (data.anexos.trim()) {
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.text('IV. ANEXOS / PRUEBAS', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    y = addWrappedParagraph(doc, data.anexos, margin, y, maxW, 15);
  }

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.text('V. NOTIFICACIONES', margin, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  const notif = [
    data.correoNotificacion ? `Correo electrónico: ${data.correoNotificacion}` : '',
    data.telefono ? `Teléfono / WhatsApp: ${data.telefono}` : '',
    data.direccion ? `Dirección física: ${data.direccion}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  y = addWrappedParagraph(doc, notif || 'Correo electrónico de notificación.', margin, y, maxW, 15);

  y += 38;
  if (y > 680) {
    doc.addPage();
    y = 90;
  }
  doc.text('Atentamente,', margin, y);
  y += 46;
  doc.line(margin, y, margin + 220, y);
  y += 15;
  doc.setFont('helvetica', 'bold');
  doc.text(data.peticionarioNombre || 'Peticionario', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.text(`C.C. / NIT: ${data.peticionarioDocumento || '—'}`, margin, y);

  doc.save('derecho-de-peticion-colombia.pdf');
}

export async function generateLiquidacionPdf(
  input: LiquidacionInput,
  result: LiquidacionResult,
): Promise<void> {
  const doc = await createLetterDoc();
  const margin = 56;
  const maxW = 612 - margin * 2;
  let y = 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(25, 24, 22);
  doc.text('RESUMEN ORIENTATIVO DE LIQUIDACIÓN LABORAL', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(87, 83, 75);
  doc.text(`Generado en tools.neurolabsolutions.org · Base comercial 360 días (Colombia)`, margin, y);

  y += 28;
  doc.setDrawColor(227, 222, 212);
  doc.line(margin, y, 612 - margin, y);
  y += 22;

  doc.setTextColor(25, 24, 22);
  doc.setFontSize(10.5);
  const metaRows = [
    ['Fecha de ingreso:', input.fechaIngreso],
    ['Fecha de retiro:', input.fechaRetiro],
    ['Días laborados totales (base 360):', `${result.diasTotales} días`],
    ['Salario mensual base:', formatCOP(input.salarioMensual)],
    ['Auxilio de transporte:', formatCOP(input.aplicaAuxilio ? input.auxilioTransporte : 0)],
    ['Causal de terminación:', input.motivo === 'sin_justa_causa' ? 'Terminación sin justa causa (Art. 64 CST)' : 'Renuncia voluntaria / mutuo acuerdo'],
  ];

  for (const [k, v] of metaRows) {
    doc.setFont('helvetica', 'bold');
    doc.text(k, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.text(v, 612 - margin, y, { align: 'right' });
    y += 18;
  }

  y += 14;
  doc.setFillColor(242, 239, 232);
  doc.rect(margin, y, maxW, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.text('CONCEPTO PRESTACIONAL', margin + 10, y + 16);
  doc.text('VALOR ESTIMADO', 612 - margin - 10, y + 16, { align: 'right' });
  y += 38;

  const items = [
    [`Cesantías (${result.diasCesantias} días pendientes)`, result.cesantias],
    ['Intereses sobre las cesantías (12 % anual)', result.interesesCesantias],
    [`Prima de servicios (${result.diasPrima} días pendientes)`, result.prima],
    [`Vacaciones pendientes (${result.diasVacacionesPendientes.toFixed(1)} días)`, result.vacaciones],
    ['Indemnización Art. 64 CST (si aplica)', result.indemnizacion],
  ] as const;

  doc.setFont('helvetica', 'normal');
  for (const [label, val] of items) {
    doc.text(label, margin + 10, y);
    doc.text(formatCOP(val), 612 - margin - 10, y, { align: 'right' });
    y += 22;
    doc.setDrawColor(235, 231, 224);
    doc.line(margin, y - 8, 612 - margin, y - 8);
  }

  y += 12;
  doc.setFillColor(31, 78, 61);
  doc.roundedRect(margin, y, maxW, 38, 5, 5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL ESTIMADO LIQUIDACIÓN', margin + 14, y + 23);
  doc.text(formatCOP(result.total), 612 - margin - 14, y + 23, { align: 'right' });

  y += 58;
  doc.setTextColor(87, 83, 75);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  addWrappedParagraph(
    doc,
    'Nota: Este cálculo es orientativo según las fórmulas estándar del Código Sustantivo del Trabajo de Colombia (base 360 días) y no sustituye la revisión de un contador o abogado laboral cuando existan salarios variables, deducciones o libranzas.',
    margin,
    y,
    maxW,
    13,
  );

  doc.save('liquidacion-laboral-colombia.pdf');
}
