import { Empresa, DianConfig, Factura } from '../../types';
import { calcularSoftwareSecurityCode } from './cufe';

export function generarXmlUblFactura(empresa: Empresa, config: DianConfig, factura: Factura, cufe: string, qrUrl: string): string {
  const softwareSecurityCode = calcularSoftwareSecurityCode(
    config.softwareId,
    config.softwarePin,
    factura.numeroCompleto
  );
  const f2 = (n: number) => (n || 0).toFixed(2);
  const horaConZona = factura.hora.includes('-05:00') ? factura.hora : `${factura.hora}-05:00`;
  const nitEmisorLimpio = empresa.nit.replace(/\D/g, '');
  const docClienteLimpio = factura.cliente.numeroDocumento.replace(/\D/g, '');

  const lineasXml = factura.detalles.map((d, index) => {
    return `
    <cac:InvoiceLine>
      <cbc:ID>${index + 1}</cbc:ID>
      <cbc:InvoicedQuantity unitCode="${d.unidadMedida || '94'}">${d.cantidad}</cbc:InvoicedQuantity>
      <cbc:LineExtensionAmount currencyID="COP">${f2(d.subtotal)}</cbc:LineExtensionAmount>
      ${d.descuentoValor > 0 ? `
      <cac:AllowanceCharge>
        <cbc:ChargeIndicator>false</cbc:ChargeIndicator>
        <cbc:AllowanceChargeReason>Descuento comercial</cbc:AllowanceChargeReason>
        <cbc:MultiplierFactorNumeric>${f2(d.descuentoPorcentaje)}</cbc:MultiplierFactorNumeric>
        <cbc:Amount currencyID="COP">${f2(d.descuentoValor)}</cbc:Amount>
        <cbc:BaseAmount currencyID="COP">${f2(d.cantidad * d.precioUnitario)}</cbc:BaseAmount>
      </cac:AllowanceCharge>` : ''}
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
    </cac:InvoiceLine>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2"
  xmlns:ds="http://www.w3.org/2000/09/xmldsig#"
  xmlns:ext="urn:oasis:names:specification:ubl:schema:xsd:CommonExtensionComponents-2"
  xmlns:sts="dian:gov:co:facturaelectronica:Structures-2-1"
  xmlns:xades="http://uri.etsi.org/01903/v1.3.2#"
  xmlns:xades141="http://uri.etsi.org/01903/v1.4.1#"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2 http://docs.oasis-open.org/ubl/os-UBL-2.1/xsd/maindoc/UBL-Invoice-2.1.xsd">
  <ext:UBLExtensions>
    <ext:UBLExtension>
      <ext:ExtensionContent>
        <sts:DianExtensions>
          <sts:InvoiceControl>
            <sts:InvoiceAuthorization>${config.resolucionNumero || '18760000001'}</sts:InvoiceAuthorization>
            <sts:AuthorizationPeriod>
              <cbc:StartDate>${config.resolucionFecha || '2026-01-01'}</cbc:StartDate>
              <cbc:EndDate>${config.resolucionFechaHasta || '2027-01-01'}</cbc:EndDate>
            </sts:AuthorizationPeriod>
            <sts:AuthorizedInvoices>
              <sts:Prefix>${config.prefijo}</sts:Prefix>
              <sts:From>${config.rangoDesde}</sts:From>
              <sts:To>${config.rangoHasta}</sts:To>
            </sts:AuthorizedInvoices>
          </sts:InvoiceControl>
          <sts:InvoiceSource>
            <cbc:IdentificationCode listAgencyID="6" listAgencyName="United Nations Economic Commission for Europe" listSchemeURI="urn:oasis:names:specification:ubl:codelist:gc:CountryIdentificationCode-2.1">CO</cbc:IdentificationCode>
          </sts:InvoiceSource>
          <sts:SoftwareProvider>
            <sts:ProviderID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}" schemeName="31">${nitEmisorLimpio}</sts:ProviderID>
            <sts:SoftwareID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)">${config.softwareId || 'neurolabs-sw-01'}</sts:SoftwareID>
          </sts:SoftwareProvider>
          <sts:SoftwareSecurityCode schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)">${softwareSecurityCode}</sts:SoftwareSecurityCode>
          <sts:AuthorizationProvider>
            <sts:AuthorizationProviderID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="4" schemeName="31">800197268</sts:AuthorizationProviderID>
          </sts:AuthorizationProvider>
          <sts:QRCode>${qrUrl}</sts:QRCode>
        </sts:DianExtensions>
      </ext:ExtensionContent>
    </ext:UBLExtension>
    <ext:UBLExtension>
      <ext:ExtensionContent>
        <!-- Espacio reservado para la Firma Digital XMLDSig -->
        <ds:Signature Id="xmldsig-neurolabs-${factura.numeroCompleto}">
          <ds:SignedInfo>
            <ds:CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>
            <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
            <ds:Reference URI="">
              <ds:Transforms>
                <ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>
              </ds:Transforms>
              <ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>
              <ds:DigestValue>DIGEST_PLACEHOLDER</ds:DigestValue>
            </ds:Reference>
          </ds:SignedInfo>
          <ds:SignatureValue>SIGNATURE_PLACEHOLDER</ds:SignatureValue>
          <ds:KeyInfo>
            <ds:X509Data>
              <ds:X509Certificate>CERTIFICATE_PLACEHOLDER</ds:X509Certificate>
            </ds:X509Data>
          </ds:KeyInfo>
        </ds:Signature>
      </ext:ExtensionContent>
    </ext:UBLExtension>
  </ext:UBLExtensions>
  <cbc:UBLVersionID>UBL 2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>10</cbc:CustomizationID>
  <cbc:ProfileID>DIAN 2.1: Factura Electrónica de Venta</cbc:ProfileID>
  <cbc:ProfileExecutionID>${config.ambiente}</cbc:ProfileExecutionID>
  <cbc:ID>${factura.numeroCompleto}</cbc:ID>
  <cbc:UUID schemeID="${config.ambiente}" schemeName="CUFE-SHA384">${cufe}</cbc:UUID>
  <cbc:IssueDate>${factura.fecha}</cbc:IssueDate>
  <cbc:IssueTime>${horaConZona}</cbc:IssueTime>
  <cbc:InvoiceTypeCode>01</cbc:InvoiceTypeCode>
  <cbc:Note><![CDATA[${factura.observaciones || 'Factura emitida bajo el marco normativo DIAN UBL 2.1 por Neurolabs Tech Solutions S.A.S.'}]]></cbc:Note>
  <cbc:DocumentCurrencyCode>COP</cbc:DocumentCurrencyCode>
  <cbc:LineCountNumeric>${factura.detalles.length}</cbc:LineCountNumeric>
  
  <!-- Datos del Emisor (NEUROLABS TECH SOLUTIONS S.A.S.) -->
  <cac:AccountingSupplierParty>
    <cbc:AdditionalAccountID>1</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${empresa.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PhysicalLocation>
        <cac:Address>
          <cbc:ID>${empresa.codigoDaneMunicipio || '47745'}</cbc:ID>
          <cbc:CityName><![CDATA[${empresa.ciudad || 'Sitionuevo'}]]></cbc:CityName>
          <cbc:CountrySubentity><![CDATA[${empresa.departamento || 'Magdalena'}]]></cbc:CountrySubentity>
          <cbc:CountrySubentityCode>${empresa.codigoDaneDepartamento || '47'}</cbc:CountrySubentityCode>
          <cac:AddressLine>
            <cbc:Line><![CDATA[${empresa.direccion || 'Domicilio Principal Sitionuevo'}]]></cbc:Line>
          </cac:AddressLine>
          <cac:Country>
            <cbc:IdentificationCode>CO</cbc:IdentificationCode>
            <cbc:Name languageID="es">Colombia</cbc:Name>
          </cac:Country>
        </cac:Address>
      </cac:PhysicalLocation>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}" schemeName="31">${nitEmisorLimpio}</cbc:CompanyID>
        <cbc:TaxLevelCode listName="48">${empresa.responsabilidadFiscal || 'R-99-PN'}</cbc:TaxLevelCode>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:PartyLegalEntity>
        <cbc:RegistrationName><![CDATA[${empresa.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${empresa.dv}" schemeName="31">${nitEmisorLimpio}</cbc:CompanyID>
      </cac:PartyLegalEntity>
      <cac:Contact>
        <cbc:Telephone>${empresa.telefono || '3000000000'}</cbc:Telephone>
        <cbc:ElectronicMail>${empresa.emailFacturacion || empresa.email}</cbc:ElectronicMail>
      </cac:Contact>
    </cac:Party>
  </cac:AccountingSupplierParty>

  <!-- Datos del Adquiriente / Cliente -->
  <cac:AccountingCustomerParty>
    <cbc:AdditionalAccountID>${factura.cliente.tipoPersona}</cbc:AdditionalAccountID>
    <cac:Party>
      <cac:PartyName>
        <cbc:Name><![CDATA[${factura.cliente.razonSocial}]]></cbc:Name>
      </cac:PartyName>
      <cac:PhysicalLocation>
        <cac:Address>
          <cbc:ID>${factura.cliente.codigoDaneMunicipio || '11001'}</cbc:ID>
          <cbc:CityName><![CDATA[${factura.cliente.ciudad || 'Bogotá'}]]></cbc:CityName>
          <cbc:CountrySubentity><![CDATA[${factura.cliente.departamento || 'Bogotá D.C.'}]]></cbc:CountrySubentity>
          <cac:AddressLine>
            <cbc:Line><![CDATA[${factura.cliente.direccion || 'Dirección Cliente'}]]></cbc:Line>
          </cac:AddressLine>
          <cac:Country>
            <cbc:IdentificationCode>CO</cbc:IdentificationCode>
            <cbc:Name languageID="es">Colombia</cbc:Name>
          </cac:Country>
        </cac:Address>
      </cac:PhysicalLocation>
      <cac:PartyTaxScheme>
        <cbc:RegistrationName><![CDATA[${factura.cliente.razonSocial}]]></cbc:RegistrationName>
        <cbc:CompanyID schemeAgencyID="195" schemeAgencyName="CO, DIAN (Dirección de Impuestos y Aduanas Nacionales)" schemeID="${factura.cliente.dv || '0'}" schemeName="${factura.cliente.tipoDocumento}">${docClienteLimpio}</cbc:CompanyID>
        <cbc:TaxLevelCode listName="48">${factura.cliente.responsabilidadFiscal || 'R-99-PN'}</cbc:TaxLevelCode>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:PartyTaxScheme>
      <cac:Contact>
        <cbc:Telephone>${factura.cliente.telefono || '0'}</cbc:Telephone>
        <cbc:ElectronicMail>${factura.cliente.emailFacturacion || factura.cliente.email}</cbc:ElectronicMail>
      </cac:Contact>
    </cac:Party>
  </cac:AccountingCustomerParty>

  <!-- Medio y Forma de Pago -->
  <cac:PaymentMeans>
    <cbc:ID>${factura.formaPago}</cbc:ID>
    <cbc:PaymentMeansCode>${factura.medioPago || '10'}</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>${factura.fechaVencimiento || factura.fecha}</cbc:PaymentDueDate>
  </cac:PaymentMeans>

  <!-- Desglose General de Impuestos -->
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="COP">${f2(factura.totalIva)}</cbc:TaxAmount>
    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="COP">${f2(factura.subtotal)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="COP">${f2(factura.totalIva)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cac:TaxScheme>
          <cbc:ID>01</cbc:ID>
          <cbc:Name>IVA</cbc:Name>
        </cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>
  </cac:TaxTotal>

  <!-- Totales Monetarios -->
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="COP">${f2(factura.subtotal)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="COP">${f2(factura.subtotal)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="COP">${f2(factura.subtotal + factura.totalIva)}</cbc:TaxInclusiveAmount>
    <cbc:AllowanceTotalAmount currencyID="COP">${f2(factura.descuentos)}</cbc:AllowanceTotalAmount>
    <cbc:PayableAmount currencyID="COP">${f2(factura.totalPagar)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>

  <!-- Líneas de Factura -->
  ${lineasXml}
</Invoice>`;
}
