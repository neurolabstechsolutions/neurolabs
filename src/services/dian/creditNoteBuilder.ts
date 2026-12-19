import { Empresa, DianConfig, NotaCredito } from '../../types';
import { calcularSoftwareSecurityCode } from './cufe';

export function generarXmlUblNotaCredito(empresa: Empresa, config: DianConfig, nota: NotaCredito, cude: string, qrUrl: string): string {
  const softwareSecurityCode = calcularSoftwareSecurityCode(
    config.softwareId,
    config.softwarePin,
    nota.numeroCompleto
  );
  const f2 = (n: number) => (n || 0).toFixed(2);
  const horaConZona = nota.hora.includes('-05:00') ? nota.hora : `${nota.hora}-05:00`;
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const docClienteLimpio = nota.cliente.numeroDocumento.replace(/\D/g, '');

  const lineasXml = nota.detalles.map((d, index) => {
    return `
    <cac:CreditNoteLine>
      <cbc:ID>${index + 1}</cbc:ID>
      <cbc:CreditedQuantity unitCode="${d.unidadMedida || '94'}">${d.cantidad}</cbc:CreditedQuantity>
      <cbc:LineExtensionAmount currencyID="COP">${f2(d.subtotal)}</cbc:LineExtensionAmount>
      <cac:TaxTotal>
        <cbc:TaxAmount currencyID="COP">${f2(d.valorIva)}</cbc:TaxAmount>
        <cac:TaxSubtotal>
          <cbc:TaxableAmount currencyID="COP">${f2(d.subtotal)}</cbc:TaxableAmount>
          <cbc:TaxAmount currencyID="COP">${f2(d.valorIva)}</cbc:TaxAmount>
          <cac:TaxCategory>
            <cbc:Percent>${f2(d.tarifaIva)}</cbc:Percent>
            <cac:TaxScheme>
              <cbc:ID>01</cbc:ID>
              <cbc:Name>IVA</cbc:Name>
            </cac:TaxScheme>
          </cac:TaxCategory>
        </cac:TaxSubtotal>
      </cac:TaxTotal>
      <cac:Item>
        <cbc:Description><![CDATA[${d.descripcion}]]></cbc:Description>
        <cac:StandardItemIdentification>
          <cbc:ID schemeID="999">${d.codigo || 'ITEM-' + (index + 1)}</cbc:ID>
        </cac:StandardItemIdentification>
      </cac:Item>
      <cac:Price>
        <cbc:PriceAmount currencyID="COP">${f2(d.precioUnitario)}</cbc:PriceAmount>
        <cbc:BaseQuantity unitCode="${d.unidadMedida || '94'}">1.00</cbc:BaseQuantity>
      </cac:Price>
    </cac:CreditNoteLine>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<CreditNote xmlns="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  xmlns:sts="dian:gov:co:facturaelectronica:Structures-2-1"
  xmlns:xades="http://uri.etsi.org/01903/v1.3.2#"
  xmlns:xades141="http://uri.etsi.org/01903/v1.4.1#"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2 http://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/maindoc/UBL-CreditNote-2.1.xsd">
  <ext:UBLExtensions>
    <ext:UBLExtension>
      <ext:ExtensionContent>
        <sts:DianExtensions>
          <sts:SoftwareProvider>
            <sts:ProviderID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}">${nitEmisorLimpio}</sts:ProviderID>
            <sts:SoftwareID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)">${config.softwareId}</sts:SoftwareID>
          </sts:SoftwareProvider>
          <sts:SoftwareSecurityCode schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)">${softwareSecurityCode}</sts:SoftwareSecurityCode>
          <sts:AuthorizationProvider>
            <sts:AuthorizationProviderID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="6">800197268</sts:AuthorizationProviderID>
          </sts:AuthorizationProvider>
          <sts:QRCode>${qrUrl}</sts:QRCode>
        </sts:DianExtensions>
      </ext:ExtensionContent>
    </ext:UBLExtension>
    <ext:UBLExtension>
      <ext:ExtensionContent>
        <!-- Espacio reservado para firma digital XMLDSig -->
      </ext:ExtensionContent>
    </ext:UBLExtension>
  </ext:UBLExtensions>
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>10</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Nota Crédito de Factura Electrónica de Venta</cbc:ProfileID>
  <cbc:ProfileExecutionID>${config.ambiente}</cbc:ProfileExecutionID>
  <cbc:ID>${nota.numeroCompleto}</cbc:ID>
  <cbc:UUID schemeID="${config.ambiente}" schemeName="CUDE-SHA384">${cude}</cbc:UUID>
  <cbc:IssueDate>${nota.fecha}</cbc:IssueDate>
  <cbc:IssueTime>${horaConZona}</cbc:IssueTime>
  <cbc:CreditNoteTypeCode>91</cbc:CreditNoteTypeCode>
  <cbc:DocumentCurrencyCode>COP</cbc:DocumentCurrencyCode>

  <!-- Discrepancia / Causa de la Nota Crédito -->
  <cac:DiscrepancyResponse>
    <cbc:ReferenceID>${nota.facturaNumero}</cbc:ReferenceID>
    <cbc:ResponseCode>${nota.motivoCodigo}</cbc:ResponseCode>
    <cbc:Description>${nota.motivoDescripcion}</cbc:Description>
  </cac:DiscrepancyResponse>

  <!-- Referencia a la Factura Afectada -->
  <cac:BillingReference>
    <cac:InvoiceDocumentReference>
      <cbc:ID>${nota.facturaNumero}</cbc:ID>
      <cbc:UUID schemeName="CUFE-SHA384">${nota.facturaCufe}</cbc:UUID>
    </cac:InvoiceDocumentReference>
  </cac:BillingReference>

  <!-- Obligado a Facturar (Emisor: NEUROLABS TECH SOLUTIONS S.A.S.) -->
  <cac:AccountingSupplierParty>
    <cbc:AdditionalAccountID>${empresa.tipoPersona}</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${empresa.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PhysicalLocation>
        <cac:Address>
          <cbc:ID>${empresa.codigoDaneMunicipio}</cbc:ID>
          <cbc:CityName>${empresa.ciudad}</cbc:CityName>
          <cbc:CountrySubentity>${empresa.departamento}</cbc:CountrySubentity>
          <cbc:CountrySubentityCode>${empresa.codigoDaneDepartamento}</cbc:CountrySubentityCode>
          <cac:AddressLine>
            <cbc:Line><![CDATA[${empresa.direccion}]]></cbc:Line>
          </cac:AddressLine>
          <cac:Country>
            <cbc:IdentificationCode>${empresa.codigoPais}</cbc:IdentificationCode>
            <cbc:Name languageID="es">${empresa.pais}</cbc:Name>
          </cac:Country>
        </cac:Address>
      </cac:PhysicalLocation>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}" schemeName="${empresa.tipoDocumento}">${nitEmisorLimpio}</cbc:CompanyID>
        <cbc:TaxLevelCode listName="${empresa.regimen}">${empresa.responsabilidadFiscal}</cbc:TaxLevelCode>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}" schemeName="${empresa.tipoDocumento}">${nitEmisorLimpio}</cbc:CompanyID>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingSupplierParty>

  <!-- Adquiriente (Cliente) -->
  <cac:AccountingCustomerParty>
    <cbc:AdditionalAccountID>${nota.cliente.tipoPersona}</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${nota.cliente.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${nota.cliente.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${nota.cliente.dv || '0'}" schemeName="${nota.cliente.tipoDocumento}">${docClienteLimpio}</cbc:CompanyID>
        <cbc:TaxLevelCode listName="${nota.cliente.regimen || '49'}">${nota.cliente.responsabilidadFiscal || 'R-99-PN'}</cbc:TaxLevelCode>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName><![CDATA[${nota.cliente.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${nota.cliente.dv || '0'}" schemeName="${nota.cliente.tipoDocumento}">${docClienteLimpio}</cbc:CompanyID>
      </cac:PartyLegalEntity>
    </cac:Party>
  </cac:AccountingCustomerParty>

  <!-- Totales de Impuestos de la Nota Crédito -->
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="COP">${f2(nota.totalIva)}</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="COP">${f2(nota.subtotal)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="COP">${f2(nota.totalIva)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:Percent>19.00</cbc:Percent>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>

  <!-- Totales Monetarios -->
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="COP">${f2(nota.subtotal)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="COP">${f2(nota.subtotal)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="COP">${f2(nota.subtotal + nota.totalIva)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="COP">${f2(nota.total)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>

  <!-- Líneas de la Nota Crédito -->
  ${lineasXml}
</CreditNote>`;
}
