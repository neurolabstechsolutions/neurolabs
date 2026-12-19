import forge from 'node-forge';

export interface ParametrosCude {
  numDoc: string; // Ej: NC-101 o DS-1001
  fecDoc: string; // YYYY-MM-DD
  horDoc: string; // HH:mm:ss-05:00
  valSub: number; // Subtotal
  valIva: number; // IVA
  valTot: number; // Total
  nitEmisor: string; // NIT sin DV
  docAdquiriente: string; // Doc cliente o proveedor
  softwarePin: string; // PIN del software propio
  tipoAmbiente: '1' | '2'; // 1: Producción, 2: Habilitación
}

/**
 * Calcula el CUDE (Código Único de Documento Electrónico) para Notas Crédito
 * conforme al Anexo Técnico 1.9 de la DIAN mediante SHA-384.
 */
export function calcularCude(params: ParametrosCude): { cude: string; cadenaOrigen: string } {
  const formatDec = (val: number) => (val || 0).toFixed(2);
  const horaConZona = params.horDoc.includes('-05:00') ? params.horDoc : `${params.horDoc}-05:00`;

  const codImp1 = '01'; // IVA
  const valImp1 = formatDec(params.valIva);
  const codImp2 = '04'; // Impuesto consumo
  const valImp2 = '0.00';
  const codImp3 = '03'; // ICA
  const valImp3 = '0.00';

  const cadena = 
    `${params.numDoc}` +
    `${params.fecDoc}` +
    `${horaConZona}` +
    `${formatDec(params.valSub)}` +
    `${codImp1}` +
    `${valImp1}` +
    `${codImp2}` +
    `${valImp2}` +
    `${codImp3}` +
    `${valImp3}` +
    `${formatDec(params.valTot)}` +
    `${params.nitEmisor.replace(/\D/g, '')}` +
    `${params.docAdquiriente.replace(/\D/g, '')}` +
    `${params.softwarePin.trim()}` +
    `${params.tipoAmbiente}`;

  const md = forge.md.sha384.create();
  md.update(cadena, 'utf8');
  const cude = md.digest().toHex();

  return { cude, cadenaOrigen: cadena };
}

export interface ParametrosCune {
  numNomina: string; // Ej: NOM-2026-02-01
  fecGen: string; // YYYY-MM-DD
  horGen: string; // HH:mm:ss-05:00
  valDevengado: number;
  valDeducciones: number;
  valTotal: number;
  nitEmpleador: string;
  docEmpleado: string;
  softwarePin: string;
  tipoAmbiente: '1' | '2';
}

/**
 * Calcula el CUNE (Código Único de Nómina Electrónica) oficial de la DIAN mediante SHA-384.
 */
export function calcularCune(params: ParametrosCune): { cune: string; cadenaOrigen: string } {
  const formatDec = (val: number) => (val || 0).toFixed(2);
  const horaConZona = params.horGen.includes('-05:00') ? params.horGen : `${params.horGen}-05:00`;

  const cadena =
    `${params.numNomina}` +
    `${params.fecGen}` +
    `${horaConZona}` +
    `${formatDec(params.valDevengado)}` +
    `${formatDec(params.valDeducciones)}` +
    `${formatDec(params.valTotal)}` +
    `${params.nitEmpleador.replace(/\D/g, '')}` +
    `${params.docEmpleado.replace(/\D/g, '')}` +
    `${params.softwarePin.trim()}` +
    `${params.tipoAmbiente}`;

  const md = forge.md.sha384.create();
  md.update(cadena, 'utf8');
  const cune = md.digest().toHex();

  return { cune, cadenaOrigen: cadena };
}
