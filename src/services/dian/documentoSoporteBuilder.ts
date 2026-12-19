import { Empresa, DianConfig, DocumentoSoporte } from '../../types';

export function generarXmlDocumentoSoporte(empresa: Empresa, config: DianConfig, doc: DocumentoSoporte, cuds: string): string {
  const f2 = (n: number) => (n || 0).toFixed(2);
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const docSujetoLimpio = doc.proveedor.numeroDocumento.replace(/\D/g, '');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  xmlns:sts="dian:gov:co:facturaelectronica:Structures-2-1"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>11</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Documento Soporte en adquisiciones a no obligados a facturar</cbc:ProfileID>
  <cbc:ProfileExecutionID>${config.ambiente}</cbc:ProfileExecutionID>
  <cbc:ID>${doc.numeroCompleto}</cbc:ID>
  <cbc:UUID schemeID="${config.ambiente}" schemeName="CUDS-SHA384">${cuds}</cbc:UUID>
  <cbc:IssueDate>${doc.fecha}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>05</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>COP</cbc:DocumentCurrencyCode>

  <!-- Adquiriente / Obligado a generar (NEUROLABS TECH SOLUTIONS S.A.S.) -->
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeID="${empresa.dv}">${nitEmisorLimpio}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingCustomerParty>

  <!-- Sujeto no obligado a facturar (Proveedor / Persona Natural) -->
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${doc.proveedor.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeID="${doc.proveedor.dv || '0'}">${docSujetoLimpio}</cbc:CompanyID>
        <cac:TaxScheme>
          <cbc:ID>ZZ</cbc:ID>
          <cbc:Name>No aplica</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>

  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="COP">${f2(doc.valorBruto)}</cbc:LineExtensionAmount>
    <cbc:PayableAmount currencyID="COP">${f2(doc.valorNetoPagar)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>

  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="94">1</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="COP">${f2(doc.valorBruto)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Description><![CDATA[${doc.descripcionServicio}]]></cbc:Description>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="COP">${f2(doc.valorBruto)}</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>
</Invoice>`;
}
