import forge from 'node-forge';

export interface ParametrosCufe {
  numFac: string; // Prefijo + Número
  fecFac: string; // YYYY-MM-DD
  horFac: string; // HH:mm:ss-05:00
  valFac: number; // Subtotal sin impuestos
  valIva: number; // Valor total IVA
  valInc?: number; // Impuesto al consumo
  valIca?: number; // ICA retenido/aplicado
  valTot: number; // Total factura
  nitOfe: string; // NIT Emisor sin DV
  numAdq: string; // Doc Cliente sin DV
  claveTecnica: string; // Clave técnica DIAN
  tipoAmbiente: '1' | '2'; // 1: Producción, 2: Habilitación
}

/**
 * Calcula el CUFE (Código Único de Facturación Electrónica) oficial de la DIAN
 * mediante el algoritmo SHA-384 especificado en el Anexo Técnico 1.9.
 */
export function calcularCufe(params: ParametrosCufe): { cufe: string; cadenaOrigen: string } {
  const formatDec = (val: number) => val.toFixed(2);

  // Formato estricto según Anexo Técnico DIAN
  const codImp1 = '01'; // IVA
  const valImp1 = formatDec(params.valIva || 0);

  const codImp2 = '04'; // Impuesto Nacional al Consumo
  const valImp2 = formatDec(params.valInc || 0);

  const codImp3 = '03'; // ICA
  const valImp3 = formatDec(params.valIca || 0);

  const horaConZona = params.horFac.includes('-05:00') ? params.horFac : `${params.horFac}-05:00`;

  // Concatenación exacta de campos
  const cadena = 
    `${params.numFac}` +
    `${params.fecFac}` +
    `${horaConZona}` +
    `${formatDec(params.valFac)}` +
    `${codImp1}` +
    `${valImp1}` +
    `${codImp2}` +
    `${valImp2}` +
    `${codImp3}` +
    `${valImp3}` +
    `${formatDec(params.valTot)}` +
    `${params.nitOfe.replace(/\D/g, '')}` +
    `${params.numAdq.replace(/\D/g, '')}` +
    `${params.claveTecnica.trim()}` +
    `${params.tipoAmbiente}`;

  // Cálculo de SHA-384 con node-forge
  const md = forge.md.sha384.create();
  md.update(cadena, 'utf8');
  const cufe = md.digest().toHex();

  return {
    cufe,
    cadenaOrigen: cadena,
  };
}

/**
 * Calcula el CUDE para Notas Crédito y Débito
 */
export function calcularCude(params: Omit<ParametrosCufe, 'claveTecnica'> & { softwarePin: string }): { cude: string; cadenaOrigen: string } {
  const res = calcularCufe({
    ...params,
    claveTecnica: params.softwarePin,
  });
  return {
    cude: res.cufe,
    cadenaOrigen: res.cadenaOrigen,
  };
}

/**
 * Calcula el SoftwareSecurityCode oficial DIAN Anexo Técnico 1.9:
 * SHA-384(SoftwareID + SoftwarePin + NumeroDocumento)
 */
export function calcularSoftwareSecurityCode(
  softwareId: string,
  softwarePin: string,
  numeroDocumento: string
): string {
  const cadena = `${(softwareId || '').trim()}${(softwarePin || '').trim()}${(numeroDocumento || '').trim()}`;
  const md = forge.md.sha384.create();
  md.update(cadena, 'utf8');
  return md.digest().toHex();
}
