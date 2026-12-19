import { DianConfig, Factura } from '../../types';
import { sendDocumentDianDirecto } from './dianBridge';

export interface DianResponse {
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
}

/**
 * Cliente SOAP directo para los Servicios Web de la DIAN (WcfDianCustomerServices)
 * ejecutado en Node/Electron con firma XAdES-BES + PKZIP + WS-Security.
 */
export async function enviarFacturaDianSoap(
  config: DianConfig,
  factura: Factura,
  xmlFirmado: string
): Promise<DianResponse> {
  const fileNameXml = `${factura.numeroCompleto.replace(/[^A-Za-z0-9_-]/g, '')}.xml`;
  const method = config.ambiente === '2' && config.testSetId ? 'SendTestSetAsync' : 'SendBillSync';

  return await sendDocumentDianDirecto({
    config,
    method,
    fileNameXml,
    xmlContent: factura.xmlUbl || xmlFirmado,
  });
}

export async function enviarDocumentoDianSoap(params: {
  config: DianConfig;
  method: 'SendBillSync' | 'SendTestSetAsync' | 'SendEventUpdateStatus';
  numeroCompleto: string;
  xmlContent: string;
}): Promise<DianResponse> {
  const fileNameXml = `${params.numeroCompleto.replace(/[^A-Za-z0-9_-]/g, '')}.xml`;
  return await sendDocumentDianDirecto({
    config: params.config,
    method: params.method,
    fileNameXml,
    xmlContent: params.xmlContent,
  });
}
