import { Empresa, DianConfig, EventoRadian } from '../../types';

export function generarXmlEventoRadian(
  empresa: Empresa, 
  config: DianConfig, 
  evento: EventoRadian,
  cude: string
): string {
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const nitProveedorLimpio = evento.proveedorNit.replace(/\D/g, '');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<ApplicationResponse xmlns="urn:oasis:names:specification:ubl:schema:xsd:ApplicationResponse-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  xmlns:sts="dian:gov:co:facturaelectronica:Structures-2-1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>1</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Eventos de la Factura Electrónica de Venta como Título Valor</cbc:ProfileID>
  <cbc:ProfileExecutionID>${config.ambiente}</cbc:ProfileExecutionID>
  <cbc:ID>EV-${evento.tipoEvento}-${evento.id.slice(-6)}</cbc:ID>
  <cbc:UUID schemeID="${config.ambiente}" schemeName="CUDE-SHA384">${cude}</cbc:UUID>
  <cbc:IssueDate>${evento.fecha}</cbc:IssueDate>
  <cbc:IssueTime>${evento.hora}</cbc:IssueTime>

  <!-- Emisor del Evento (Adquiriente: NEUROLABS TECH SOLUTIONS S.A.S.) -->
  <cac:SenderParty>
    <cac:PartyTaxScheme>
      <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
      <cbc:CompanyID schemeAgencyID="195" schemeID="${empresa.dv}">${nitEmisorLimpio}</cbc:CompanyID>
      <cac:TaxScheme>
        <cbc:ID>01</cbc:ID>
        <cbc:Name>IVA</cbc:Name>
      </cac:TaxScheme>
    </cac:PartyTaxScheme>
    <cac:Person>
      <cbc:FirstName><![CDATA[${evento.responsableNombre}]]></cbc:FirstName>
      <cbc:JobTitle><![CDATA[${evento.responsableCargo}]]></cbc:JobTitle>
    </cac:Person>
  </cac:SenderParty>

  <!-- Receptor del Evento (Proveedor / Emisor de la Factura) -->
  <cac:ReceiverParty>
    <cac:PartyTaxScheme>
      <cbc:RegistrationName><![CDATA[${evento.proveedorNombre}]]></cbc:RegistrationName>
      <cbc:CompanyID schemeAgencyID="195">${nitProveedorLimpio}</cbc:CompanyID>
      <cac:TaxScheme>
        <cbc:ID>01</cbc:ID>
        <cbc:Name>IVA</cbc:Name>
      </cac:TaxScheme>
    </cac:PartyTaxScheme>
  </cac:ReceiverParty>

  <!-- Documento Referenciado (Factura de Compra) -->
  <cac:DocumentResponse>
    <cac:Response>
      <cbc:ResponseCode>${evento.tipoEvento}</cbc:ResponseCode>
      <cbc:Description><![CDATA[${evento.nombreEvento}]]></cbc:Description>
    </cac:Response>
    <cac:DocumentReference>
      <cbc:ID>${evento.facturaNumero}</cbc:ID>
      <cbc:UUID schemeName="CUFE-SHA384">${evento.cufe}</cbc:UUID>
      <cbc:DocumentTypeCode>01</cbc:DocumentTypeCode>
    </cac:DocumentReference>
  </cac:DocumentResponse>
</ApplicationResponse>`;
}
