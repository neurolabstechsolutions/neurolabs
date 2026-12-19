import { DianConfig, Empresa } from '../../types';

export interface DianConnectionTestResult {
  ok: boolean;
  ambiente: '1' | '2';
  endpointUrl: string;
  wsdlOk: boolean;
  httpStatus: number;
  latencyMs: number;
  tlsProtocol?: string | null;
  networkError?: string | null;
  certInfo?: {
    sujeto: string;
    emisor: string;
    validoDesde: string;
    validoHasta: string;
    vencido: boolean;
    serial: string;
  } | null;
  certError?: string | null;
}

export interface DianNumberingRangeItem {
  resolucionNumero: string;
  resolucionFecha: string;
  prefijo: string;
  rangoDesde: number;
  rangoHasta: number;
  fechaDesde: string;
  fechaHasta: string;
  claveTecnica: string;
}

export interface DianNumberingRangeResult {
  ok: boolean;
  operationCode: string;
  operationDescription: string;
  rangos: DianNumberingRangeItem[];
  httpStatus?: number;
  latencyMs?: number;
  rawXmlResponse?: string;
}

export interface DianDirectSendResult {
  esValido: boolean;
  pendienteAsincrono?: boolean;
  codigo: string;
  descripcion: string;
  trackId?: string;
  reglasValidacion?: string[];
  applicationResponseXml?: string;
  rawXmlResponse?: string;
  xmlFirmado?: string;
  soapMethodUsed?: string;
  endpointUrl?: string;
  httpStatus?: number;
  latencyMs?: number;
}

interface ElectronDianBridge {
  testConnection: (payload: any) => Promise<DianConnectionTestResult>;
  signXml: (payload: any) => Promise<{ exito: boolean; xmlFirmado: string; error?: string }>;
  sendDocument: (payload: any) => Promise<DianDirectSendResult>;
  getStatus: (payload: any) => Promise<DianDirectSendResult>;
  getNumberingRange: (payload: any) => Promise<DianNumberingRangeResult>;
  getXmlByKey: (payload: any) => Promise<{ ok: boolean; code?: string; message?: string; xmlContent?: string }>;
}

function getDianIpc(): ElectronDianBridge | null {
  const api = (window as any)?.electronAPI?.dian;
  return api || null;
}

export function isElectronDianAvailable(): boolean {
  return Boolean(getDianIpc());
}

export async function testConnectionDianDirecto(config: DianConfig): Promise<DianConnectionTestResult> {
  const ipc = getDianIpc();
  if (!ipc) {
    return {
      ok: false,
      ambiente: config.ambiente,
      endpointUrl:
        config.ambiente === '1'
          ? 'https://vpfe.dian.gov.co/WcfDianCustomerServices.svc'
          : 'https://vpfe-hab.dian.gov.co/WcfDianCustomerServices.svc',
      wsdlOk: false,
      httpStatus: 0,
      latencyMs: 0,
      networkError: 'La conexión directa DIAN (WS-Security + TLS) debe ejecutarse desde la app de escritorio NeuroLabs ERP.',
    };
  }
  return await ipc.testConnection({
    ambiente: config.ambiente,
    base64P12: config.certificadoP12Base64,
    password: config.certificadoPassword || '',
  });
}

export async function signXmlDianDirecto(
  xmlContent: string,
  config: DianConfig,
  docTagHint: string
): Promise<{ exito: boolean; xmlFirmado: string; error?: string }> {
  const ipc = getDianIpc();
  if (!ipc || !config.certificadoP12Base64) {
    return { exito: false, xmlFirmado: xmlContent, error: 'Bridge Electron o certificado .p12 no disponible.' };
  }
  return await ipc.signXml({
    xmlContent,
    base64P12: config.certificadoP12Base64,
    password: config.certificadoPassword || '',
    docTagHint,
  });
}

export async function sendDocumentDianDirecto(params: {
  config: DianConfig;
  method: 'SendBillSync' | 'SendTestSetAsync' | 'SendEventUpdateStatus';
  fileNameXml: string;
  xmlContent: string;
}): Promise<DianDirectSendResult> {
  const ipc = getDianIpc();
  if (!ipc) {
    throw new Error(
      'Transmisión directa DIAN requiere abrir el sistema desde la aplicación de escritorio Electron (NeuroLabs ERP Contable.exe).'
    );
  }
  if (!params.config.certificadoP12Base64) {
    throw new Error(
      'Falta cargar el Certificado Digital (.p12 / .pfx) en Parámetros DIAN para firmar y conectar directamente con la DIAN.'
    );
  }
  return await ipc.sendDocument({
    ambiente: params.config.ambiente,
    method: params.method,
    fileNameXml: params.fileNameXml,
    xmlContent: params.xmlContent,
    base64P12: params.config.certificadoP12Base64,
    password: params.config.certificadoPassword || '',
    testSetId: params.config.testSetId || '',
    alreadySigned: false,
  });
}

export async function getStatusDianDirecto(params: {
  config: DianConfig;
  trackId: string;
  useZip?: boolean;
}): Promise<DianDirectSendResult> {
  const ipc = getDianIpc();
  if (!ipc) {
    throw new Error('La consulta directa a la DIAN requiere ejecutar la app de escritorio Electron.');
  }
  if (!params.config.certificadoP12Base64) {
    throw new Error('Falta cargar el Certificado Digital (.p12 / .pfx) en Parámetros DIAN.');
  }
  return await ipc.getStatus({
    ambiente: params.config.ambiente,
    trackId: params.trackId,
    useZip: Boolean(params.useZip),
    base64P12: params.config.certificadoP12Base64,
    password: params.config.certificadoPassword || '',
  });
}

export async function getNumberingRangeDianDirecto(params: {
  config: DianConfig;
  empresa: Empresa;
}): Promise<DianNumberingRangeResult> {
  const ipc = getDianIpc();
  if (!ipc) {
    return {
      ok: false,
      operationCode: 'NO_ELECTRON',
      operationDescription: 'Ejecuta NeuroLabs ERP desde la aplicación de escritorio Windows para consultar rangos en la DIAN.',
      rangos: [],
    };
  }
  if (!params.config.certificadoP12Base64) {
    return {
      ok: false,
      operationCode: 'NO_CERT',
      operationDescription: 'Carga primero tu certificado digital (.p12 / .pfx) y contraseña.',
      rangos: [],
    };
  }
  return await ipc.getNumberingRange({
    ambiente: params.config.ambiente,
    nitEmisor: params.empresa.nit,
    nitProveedorSoftware: params.empresa.nit,
    softwareId: params.config.softwareId,
    base64P12: params.config.certificadoP12Base64,
    password: params.config.certificadoPassword || '',
  });
}

export async function getXmlByKeyDianDirecto(params: {
  config: DianConfig;
  trackId: string;
}) {
  const ipc = getDianIpc();
  if (!ipc) {
    return { ok: false, message: 'Requiere app de escritorio Electron.' };
  }
  return await ipc.getXmlByKey({
    ambiente: params.config.ambiente,
    trackId: params.trackId,
    base64P12: params.config.certificadoP12Base64,
    password: params.config.certificadoPassword || '',
  });
}
