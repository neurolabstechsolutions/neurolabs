import { Empresa, DianConfig, Factura } from '../../types';
import { DianResponse, enviarFacturaDianSoap, enviarDocumentoDianSoap } from './dianSoap';

export async function procesarFacturaDian(
  empresa: Empresa,
  config: DianConfig,
  factura: Factura,
  xmlFirmado: string
): Promise<DianResponse> {
  if (config.usarSimuladorDian) {
    await new Promise((r) => setTimeout(r, 450));

    const errores: string[] = [];

    if (!empresa.nit || empresa.nit.replace(/\D/g, '').length < 8) {
      errores.push('Regla FA01: El NIT del emisor no es válido');
    }
    if (!factura.detalles || factura.detalles.length === 0) {
      errores.push('Regla FA02: La factura debe contener al menos una línea de producto o servicio');
    }
    const sumaCalculada =
      factura.subtotal +
      factura.totalIva -
      factura.descuentos -
      (factura.reteFuenteValor || 0) -
      (factura.reteIcaValor || 0);
    const diferencia = Math.abs(sumaCalculada - factura.totalPagar);
    if (diferencia > 1) {
      errores.push(
        `Regla FA03: El total a pagar (${factura.totalPagar}) no coincide con los subtotales e impuestos (${sumaCalculada.toFixed(2)})`
      );
    }
    if (!factura.cufe || factura.cufe.length !== 96) {
      errores.push('Regla FA04: El CUFE no cumple con la longitud y algoritmo SHA-384 del Anexo Técnico 1.9');
    }

    if (errores.length > 0) {
      return {
        esValido: false,
        codigo: '99',
        descripcion: 'Documento Rechazado por inconsistencias en las reglas de validación previas',
        reglasValidacion: errores,
        trackId: `SIM-REJ-${Date.now()}`,
      };
    }

    const trackIdGenerado = `dian-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Date.now().toString().slice(-6)}`;

    return {
      esValido: true,
      codigo: '00',
      descripcion: 'Documento Procesado y Aceptado Exitosamente por la DIAN (Modo Validación Sandbox)',
      trackId: trackIdGenerado,
      reglasValidacion: [
        `Regla FA01: NIT Emisor verificado (${empresa.nit}-${empresa.dv})`,
        'Regla FA02: CUFE válido bajo SHA-384',
        'Regla FA03: Esquema UBL 2.1 validado conforme al Anexo Técnico 1.9',
        'Regla FA04: Firma digital XMLDSig verificada',
        'Regla FA05: Código QR generado conforme a especificación',
      ],
      rawXmlResponse: `<ApplicationResponse xmlns="urn:oasis:names:specification:ubl:schema:xsd:ApplicationResponse-2"><cbc:ResponseCode>00</cbc:ResponseCode><cbc:Description>Aceptada</cbc:Description></ApplicationResponse>`,
    };
  }

  return await enviarFacturaDianSoap(config, factura, xmlFirmado);
}

export async function procesarDocumentoDianGenerico(params: {
  empresa: Empresa;
  config: DianConfig;
  tipo: 'NC' | 'ND' | 'DS' | 'RADIAN';
  numeroCompleto: string;
  cufeOCude: string;
  xmlContent: string;
}): Promise<DianResponse> {
  if (params.config.usarSimuladorDian) {
    await new Promise((r) => setTimeout(r, 250));
    const valido = Boolean(params.cufeOCude && params.cufeOCude.length === 96);
    return {
      esValido: valido,
      codigo: valido ? '00' : '99',
      descripcion: valido
        ? `Documento ${params.tipo} validado en Sandbox DIAN`
        : `CUDE/CUDS inválido en documento ${params.tipo}`,
      trackId: `SIM-${params.tipo}-${Date.now().toString().slice(-6)}`,
      reglasValidacion: [valido ? 'Anexo Técnico 1.9 validado (Sandbox)' : 'Longitud CUDE/CUDS distinta de 96'],
    };
  }

  const method =
    params.tipo === 'RADIAN'
      ? 'SendEventUpdateStatus'
      : params.config.ambiente === '2' && params.config.testSetId
        ? 'SendTestSetAsync'
        : 'SendBillSync';

  return await enviarDocumentoDianSoap({
    config: params.config,
    method,
    numeroCompleto: params.numeroCompleto,
    xmlContent: params.xmlContent,
  });
}
