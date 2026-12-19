import QRCode from 'qrcode';

export interface ParametrosQR {
  numFac: string;
  fecFac: string;
  horFac: string;
  nitFac: string; // NIT Emisor
  docAdq: string; // Documento Adquiriente
  valFac: number; // Subtotal
  valIva: number; // IVA
  valOtroIm?: number; // Otros impuestos
  valTotal: number; // Total factura
  cufe: string;
  ambiente: '1' | '2';
}

export function construirCadenaQr(params: ParametrosQR): string {
  const urlDian = params.ambiente === '1'
    ? 'https://catalogo-vpfe.dian.gov.co/document/searchqr?documentkey='
    : 'https://catalogo-vpfe-hab.dian.gov.co/document/searchqr?documentkey=';

  const horaConZona = params.horFac.includes('-05:00') ? params.horFac : `${params.horFac}-05:00`;

  return [
    `NumFac: ${params.numFac}`,
    `FecFac: ${params.fecFac}`,
    `HorFac: ${horaConZona}`,
    `NitFac: ${params.nitFac.replace(/\D/g, '')}`,
    `DocAdq: ${params.docAdq.replace(/\D/g, '')}`,
    `ValFac: ${(params.valFac || 0).toFixed(2)}`,
    `ValIva: ${(params.valIva || 0).toFixed(2)}`,
    `ValOtroIm: ${(params.valOtroIm || 0).toFixed(2)}`,
    `ValTotal: ${(params.valTotal || 0).toFixed(2)}`,
    `CUFE: ${params.cufe}`,
    `QRCode: ${urlDian}${params.cufe}`
  ].join('\n');
}

/**
 * Genera la imagen del Código QR en Base64 / Data URL para ser renderizada en UI o insertada en PDF
 */
export async function generarImagenQrBase64(params: ParametrosQR | string): Promise<string> {
  const textoQr = typeof params === 'string' ? params : construirCadenaQr(params);
  try {
    return await QRCode.toDataURL(textoQr, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 256,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  } catch (err) {
    console.error('Error generando QR DIAN:', err);
    return '';
  }
}
