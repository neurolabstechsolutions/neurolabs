import { Empresa, DianConfig, NotaDebito } from '../../types';
import { calcularSoftwareSecurityCode } from './cufe';

export function generarXmlUblNotaDebito(
  empresa: Empresa, 
  config: DianConfig, 
  nota: NotaDebito, 
  cude: string, 
  qrUrl: string
): string {
  const softwareSecurityCode = calcularSoftwareSecurityCode(
    config.softwareId,
    config.softwarePin,
    nota.numeroCompleto
  );
  const f2 = (n: number) => (n || 0).toFixed(2);
  const horaConZona = nota.hora.includes('-05:00') ? nota.hora : `${nota.hora}-05:00`;
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const docClienteLimpio = nota.cliente.numeroDocumento.replace(/\D/g, '');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<DebitNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:DebitNote-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  xmlns:sts="dian:gov:co:facturaelectronica:Structures-2-1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="urn:oasis:names:specification:ubl:schema:xsd:DebitNote-2 http://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/maindoc/UBL-DebitNote-2.1.xsd">
  <ext:UBLExtensions>
    <ext:UBLExtension>
      <ext:ExtensionContent>
        <sts:DianExtensions>
          <sts:SoftwareProvider>
            <sts:ProviderID schemeAgencyID="195" schemeID="${empresa.dv}">${nitEmisorLimpio}</sts:ProviderID>
            <sts:SoftwareID schemeAgencyID="195">${config.softwareId}</sts:SoftwareID>
          </sts:SoftwareProvider>
          <sts:SoftwareSecurityCode schemeAgencyID="195">${softwareSecurityCode}</sts:SoftwareSecurityCode>
          <sts:AuthorizationProvider>
            <sts:AuthorizationProviderID schemeAgencyID="195" schemeID="6">800197268</sts:AuthorizationProviderID>
          </sts:AuthorizationProvider>
          <sts:QRCode>${qrUrl}</sts:QRCode>
        </sts:DianExtensions>
      </ext:ExtensionContent>
    </ext:UBLExtension>
  </ext:UBLExtensions>
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>20</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Nota Débito de Factura Electrónica de Venta</cbc:ProfileID>
  <cbc:ProfileExecutionID>${config.ambiente}</cbc:ProfileExecutionID>
  <cbc:ID>${nota.numeroCompleto}</cbc:ID>
  <cbc:UUID schemeID="${config.ambiente}" schemeName="CUDE-SHA384">${cude}</cbc:UUID>
  <cbc:IssueDate>${nota.fecha}</cbc:IssueDate>
  <cbc:IssueTime>${horaConZona}</cbc:IssueTime>
  <cbc:DebitNoteTypeCode>92</cbc:DebitNoteTypeCode>
  <cbc:DocumentCurrencyCode>COP</cbc:DocumentCurrencyCode>

  <!-- Motivo DIAN de la Nota Débito -->
  <cac:DiscrepancyResponse>
    <cbc:ReferenceID>${nota.facturaNumero}</cbc:ReferenceID>
    <cbc:ResponseCode>${nota.motivoCodigo}</cbc:ResponseCode>
    <cbc:Description>${nota.motivoDescripcion}</cbc:Description>
  </cac:DiscrepancyResponse>

  <!-- Factura de Referencia -->
  <cac:BillingReference>
    <cac:InvoiceDocumentReference>
      <cbc:ID>${nota.facturaNumero}</cbc:ID>
      <cbc:UUID schemeName="CUFE-SHA384">${nota.facturaCufe}</cbc:UUID>
    </cac:InvoiceDocumentReference>
  </cac:BillingReference>

  <!-- Emisor: NEUROLABS TECH SOLUTIONS S.A.S. -->
  <cac:AccountingSupplierParty>
    <cbc:AdditionalAccountID>${empresa.tipoPersona}</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${empresa.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeID="${empresa.dv}">${nitEmisorLimpio}</cbc:CompanyID>
        <cbc:TaxLevelCode listName="${empresa.regimen}">${empresa.responsabilidadFiscal}</cbc:TaxLevelCode>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>

  <!-- Cliente -->
  <cac:AccountingCustomerParty>
    <cbc:AdditionalAccountID>${nota.cliente.tipoPersona}</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${nota.cliente.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${nota.cliente.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeID="${nota.cliente.dv || '0'}">${docClienteLimpio}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingCustomerParty>

  <!-- Total IVA -->
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="COP">${f2(nota.totalIva)}</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="COP">${f2(nota.subtotal)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="COP">${f2(nota.totalIva)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:Percent>${f2(nota.tarifaIva)}</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>

  <!-- Totales Monetarios -->
  <cac:RequestedMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="COP">${f2(nota.subtotal)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="COP">${f2(nota.subtotal)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="COP">${f2(nota.subtotal + nota.totalIva)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="COP">${f2(nota.total)}</cbc:PayableAmount>
  </cac:RequestedMonetaryTotal>

  <!-- Línea del cobro / recargo -->
  <cac:DebitNoteLine>
    <cbc:ID>1</cbc:ID>
    <cbc:DebitedQuantity unitCode="94">1</cbc:DebitedQuantity>
    <cbc:LineExtensionAmount currencyID="COP">${f2(nota.subtotal)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description><![CDATA[${nota.conceptoCobro}]]></cbc:Description>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="COP">${f2(nota.subtotal)}</cbc:PriceAmount>
    </cac:Price>
  </cac:DebitNoteLine>
</DebitNote>`;
}
