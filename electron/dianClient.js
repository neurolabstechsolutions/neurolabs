const crypto = require('crypto');
const zlib = require('zlib');
const https = require('https');
const forge = require('node-forge');

const DIAN_ENDPOINTS = {
  '1': 'https://vpfe.dian.gov.co/WcfDianCustomerServices.svc',
  '2': 'https://vpfe-hab.dian.gov.co/WcfDianCustomerServices.svc',
};

const DIAN_POLICY_URL = 'https://facturaelectronica.dian.gov.co/politicadefirma/v2/politicadefirmav2.pdf';
const DIAN_POLICY_HASH_BASE64 = 'dMoMvtcG5aIzgYo0tIsSQeVJBDnUnfSOfBpxXrmor0Y=';

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Empaqueta un archivo XML UTF-8 en un archivo ZIP PKZIP estándar en memoria.
 */
function buildSingleFileZipBuffer(entryName, contentUtf8) {
  const nameBuf = Buffer.from(entryName, 'utf8');
  const rawData = Buffer.from(contentUtf8, 'utf8');
  const compressed = zlib.deflateRawSync(rawData);
  const crc = zlib.crc32(rawData) >>> 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  const lfh = Buffer.alloc(30);
  lfh.writeUInt32LE(0x04034b50, 0); // Local file header signature
  lfh.writeUInt16LE(20, 4); // Version needed (2.0)
  lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
  lfh.writeUInt16LE(8, 8); // Compression: Deflate
  lfh.writeUInt16LE(dosTime, 10);
  lfh.writeUInt16LE(dosDate, 12);
  lfh.writeUInt32LE(crc, 14);
  lfh.writeUInt32LE(compressed.length, 18);
  lfh.writeUInt32LE(rawData.length, 22);
  lfh.writeUInt16LE(nameBuf.length, 26);
  lfh.writeUInt16LE(0, 28);

  const localOffset = 0;
  const cdh = Buffer.alloc(46);
  cdh.writeUInt32LE(0x02014b50, 0); // Central directory header
  cdh.writeUInt16LE(20, 4);
  cdh.writeUInt16LE(20, 6);
  cdh.writeUInt16LE(0x0800, 8);
  cdh.writeUInt16LE(8, 10);
  cdh.writeUInt16LE(dosTime, 12);
  cdh.writeUInt16LE(dosDate, 14);
  cdh.writeUInt32LE(crc, 16);
  cdh.writeUInt32LE(compressed.length, 20);
  cdh.writeUInt32LE(rawData.length, 24);
  cdh.writeUInt16LE(nameBuf.length, 28);
  cdh.writeUInt16LE(0, 30);
  cdh.writeUInt16LE(0, 32);
  cdh.writeUInt16LE(0, 34);
  cdh.writeUInt16LE(0, 36);
  cdh.writeUInt32LE(0, 38);
  cdh.writeUInt32LE(localOffset, 42);

  const cdOffset = lfh.length + nameBuf.length + compressed.length;
  const cdSize = cdh.length + nameBuf.length;

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // End of central directory
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdSize, 12);
  eocd.writeUInt32LE(cdOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([lfh, nameBuf, compressed, cdh, nameBuf, eocd]);
}

/**
 * Extrae certificado hoja X.509 y llave privada RSA desde un .p12/.pfx en Base64.
 */
function parseP12(base64P12, password = '') {
  if (!base64P12 || typeof base64P12 !== 'string') {
    throw new Error('No hay certificado digital (.p12 / .pfx) cargado en Parámetros DIAN.');
  }

  const cleanBase64 = base64P12.replace(/\s+/g, '');
  const p12Der = forge.util.decode64(cleanBase64);
  const p12Asn1 = forge.asn1.fromDer(p12Der);
  const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, false, password || '');

  const shroudedBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] || [];
  const keyBags = p12.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] || [];
  const allKeyBags = [...shroudedBags, ...keyBags].filter((b) => b && b.key);

  if (allKeyBags.length === 0) {
    throw new Error('El archivo .p12/.pfx no contiene una llave privada RSA utilizable para firmar.');
  }

  const privateKey = allKeyBags[0].key;
  const certBags = (p12.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || []).filter((b) => b && b.cert);

  if (certBags.length === 0) {
    throw new Error('El archivo .p12/.pfx no contiene ningún certificado X.509 válido.');
  }

  // Emparejar el certificado hoja cuya llave pública coincida con la llave privada
  let leafCert = certBags[0].cert;
  if (privateKey.n) {
    const matched = certBags.find((b) => b.cert.publicKey && b.cert.publicKey.n && b.cert.publicKey.n.compareTo(privateKey.n) === 0);
    if (matched) leafCert = matched.cert;
  }

  const certDerBytes = forge.asn1.toDer(forge.pki.certificateToAsn1(leafCert)).getBytes();
  const certBuffer = Buffer.from(certDerBytes, 'binary');
  const certBase64 = certBuffer.toString('base64');
  const certSha256Base64 = crypto.createHash('sha256').update(certBuffer).digest('base64');
  const privateKeyPem = forge.pki.privateKeyToPem(privateKey);

  const issuerRdns = leafCert.issuer.attributes
    .slice()
    .reverse()
    .map((a) => `${a.shortName || a.name}=${a.value}`)
    .join(', ');
  const subjectRdns = leafCert.subject.attributes
    .map((a) => `${a.shortName || a.name}=${a.value}`)
    .join(', ');
  const serialDec = BigInt('0x' + leafCert.serialNumber).toString(10);

  const ahora = new Date();
  const vencido = ahora > leafCert.validity.notAfter;

  return {
    privateKeyPem,
    certBase64,
    certSha256Base64,
    issuerRdns,
    subjectRdns,
    serialDec,
    validoDesde: leafCert.validity.notBefore.toISOString().split('T')[0],
    validoHasta: leafCert.validity.notAfter.toISOString().split('T')[0],
    vencido,
  };
}

/**
 * Firma un documento XML UBL 2.1 con XAdES-BES Enveloped (RSA-SHA256) conforme a DIAN Anexo 1.9.
 */
function signXmlXadesBes(xmlString, base64P12, password = '', docTagHint = 'doc') {
  const certData = parseP12(base64P12, password);
  if (certData.vencido) {
    throw new Error(`El certificado digital expiró el ${certData.validoHasta}. Renueva el .p12 para transmitir ante la DIAN.`);
  }

  // Limpiar firma previa / comentarios placeholder
  let cleanXml = String(xmlString)
    .replace(/\r\n/g, '\n')
    .replace(/<!--\s*Espacio reservado[^>]*-->/gi, '')
    .replace(/<ds:Signature[\s\S]*?<\/ds:Signature>/gi, '')
    .trim();

  // Asegurar que existan 2 bloques UBLExtension para incrustar la firma en el segundo
  if (!/<ext:UBLExtensions>/i.test(cleanXml)) {
    cleanXml = cleanXml.replace(
      /(<(?:Invoice|CreditNote|DebitNote|ApplicationResponse)\b[^>]*>)/i,
      `$1\n  <ext:UBLExtensions>\n    <ext:UBLExtension>\n      <ext:ExtensionContent/>\n    </ext:UBLExtension>\n    <ext:UBLExtension>\n      <ext:ExtensionContent>\n      </ext:ExtensionContent>\n    </ext:UBLExtension>\n  </ext:UBLExtensions>`
    );
  } else {
    const extCount = (cleanXml.match(/<ext:ExtensionContent\b/gi) || []).length;
    if (extCount === 1) {
      cleanXml = cleanXml.replace(
        /<\/ext:UBLExtensions>/i,
        `  <ext:UBLExtension>\n      <ext:ExtensionContent>\n      </ext:ExtensionContent>\n    </ext:UBLExtension>\n  </ext:UBLExtensions>`
      );
    }
  }

  // Obtener namespaces declarados en el nodo raíz para la digestión de SignedProperties / KeyInfo
  const rootTagMatch = cleanXml.match(/<([A-Za-z0-9:_-]+)\b([^>]*)>/);
  const rootTagName = rootTagMatch ? rootTagMatch[1] : 'Invoice';
  const rootNsAttr = rootTagMatch ? rootTagMatch[2] : '';

  const sigId = `xmldsig-${String(docTagHint).replace(/[^A-Za-z0-9_-]/g, '')}-${Date.now().toString().slice(-6)}`;
  const propsId = `${sigId}-signedprops`;
  const keyInfoId = `${sigId}-keyinfo`;
  const refDocId = `${sigId}-ref0`;
  const sigValId = `${sigId}-sigvalue`;

  // Hora Colombia (-05:00)
  const nowCol = new Date(Date.now() - 5 * 60 * 60 * 1000);
  const signingTime = nowCol.toISOString().replace('Z', '-05:00');

  const signedPropsInner = `<xades:SignedProperties Id="${propsId}"><xades:SignedSignatureProperties><xades:SigningTime>${signingTime}</xades:SigningTime><xades:SigningCertificate><xades:Cert><xades:CertDigest><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${certData.certSha256Base64}</ds:DigestValue></xades:CertDigest><xades:IssuerSerial><ds:X509IssuerName>${escapeXml(certData.issuerRdns)}</ds:X509IssuerName><ds:X509SerialNumber>${certData.serialDec}</ds:X509SerialNumber></xades:IssuerSerial></xades:Cert></xades:SigningCertificate><xades:SignaturePolicyIdentifier><xades:SignaturePolicyId><xades:SigPolicyId><xades:Identifier>${DIAN_POLICY_URL}</xades:Identifier><xades:Description>Política de firma para facturas electrónicas de la República de Colombia</xades:Description></xades:SigPolicyId><xades:SigPolicyHash><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${DIAN_POLICY_HASH_BASE64}</ds:DigestValue></xades:SigPolicyHash></xades:SignaturePolicyId></xades:SignaturePolicyIdentifier><xades:SignerRole><xades:ClaimedRoles><xades:ClaimedRole>supplier</xades:ClaimedRole></xades:ClaimedRoles></xades:SignerRole></xades:SignedSignatureProperties></xades:SignedProperties>`;

  // Digest SignedProperties (con namespaces explícitos en contexto C14N)
  const signedPropsForDigest = signedPropsInner.replace(
    `<xades:SignedProperties Id="${propsId}">`,
    `<xades:SignedProperties xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:xades="http://uri.etsi.org/01903/v1.3.2#" Id="${propsId}">`
  );
  const digestSignedProps = crypto.createHash('sha256').update(signedPropsForDigest, 'utf8').digest('base64');

  const keyInfoXml = `<ds:KeyInfo Id="${keyInfoId}"><ds:X509Data><ds:X509Certificate>${certData.certBase64}</ds:X509Certificate></ds:X509Data></ds:KeyInfo>`;
  const keyInfoForDigest = keyInfoXml.replace(
    `<ds:KeyInfo Id="${keyInfoId}">`,
    `<ds:KeyInfo xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="${keyInfoId}">`
  );
  const digestKeyInfo = crypto.createHash('sha256').update(keyInfoForDigest, 'utf8').digest('base64');

  // Digest documento completo sin prólogo XML (con el segundo ExtensionContent vacío, equivalente a Enveloped Transform)
  const docBodyForDigest = cleanXml.replace(/^<\?xml[^>]*\?>\s*/i, '');
  const digestDoc = crypto.createHash('sha256').update(docBodyForDigest, 'utf8').digest('base64');

  const signedInfoXml = `<ds:SignedInfo><ds:CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"></ds:CanonicalizationMethod><ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"></ds:SignatureMethod><ds:Reference Id="${refDocId}" URI=""><ds:Transforms><ds:Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"></ds:Transform></ds:Transforms><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${digestDoc}</ds:DigestValue></ds:Reference><ds:Reference URI="#${keyInfoId}"><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${digestKeyInfo}</ds:DigestValue></ds:Reference><ds:Reference Type="http://uri.etsi.org/01903#SignedProperties" URI="#${propsId}"><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${digestSignedProps}</ds:DigestValue></ds:Reference></ds:SignedInfo>`;

  const signedInfoForSign = signedInfoXml.replace(
    '<ds:SignedInfo>',
    '<ds:SignedInfo xmlns:ds="http://www.w3.org/2000/09/xmldsig#">'
  );

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signedInfoForSign, 'utf8');
  const signatureValue = signer.sign(certData.privateKeyPem, 'base64');

  const signatureBlock = `<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="${sigId}">${signedInfoXml}<ds:SignatureValue Id="${sigValId}">${signatureValue}</ds:SignatureValue>${keyInfoXml}<ds:Object><xades:QualifyingProperties xmlns:xades="http://uri.etsi.org/01903/v1.3.2#" xmlns:xades141="http://uri.etsi.org/01903/v1.4.1#" Target="#${sigId}">${signedPropsInner}</xades:QualifyingProperties></ds:Object></ds:Signature>`;

  // Insertar la firma en el ÚLTIMO <ext:ExtensionContent> dentro de <ext:UBLExtensions>
  let matchIndex = -1;
  const regex = /<ext:ExtensionContent\b[^>]*>[\s\S]*?<\/ext:ExtensionContent>|<ext:ExtensionContent\s*\/>/gi;
  let m;
  let lastMatch = null;
  while ((m = regex.exec(cleanXml)) !== null) {
    lastMatch = m;
  }

  let xmlFirmado;
  if (lastMatch) {
    matchIndex = lastMatch.index;
    const before = cleanXml.slice(0, matchIndex);
    const after = cleanXml.slice(matchIndex + lastMatch[0].length);
    xmlFirmado = `${before}<ext:ExtensionContent>${signatureBlock}</ext:ExtensionContent>${after}`;
  } else {
    xmlFirmado = cleanXml.replace(`</${rootTagName}>`, `${signatureBlock}</${rootTagName}>`);
  }

  return {
    xmlFirmado,
    certificado: {
      sujeto: certData.subjectRdns,
      emisor: certData.issuerRdns,
      validoDesde: certData.validoDesde,
      validoHasta: certData.validoHasta,
      serial: certData.serialDec,
    },
    rootNsDetected: Boolean(rootNsAttr),
  };
}

/**
 * Construye sobre SOAP 1.2 con WS-Addressing + WS-Security firmado con el certificado .p12.
 */
function buildWsSecuritySoapEnvelope({ action, toUrl, bodyXml, certData }) {
  const uid = crypto.randomBytes(8).toString('hex');
  const toId = `TO-${uid}`;
  const tsId = `TS-${uid}`;
  const tokenId = `X509-${uid}`;

  const now = new Date();
  const expires = new Date(now.getTime() + 5 * 60 * 1000);
  const createdIso = now.toISOString();
  const expiresIso = expires.toISOString();

  const wsuNs = 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd';
  const wsaNs = 'http://www.w3.org/2005/08/addressing';
  const wsseNs = 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd';

  const timestampCanon = `<wsu:Timestamp xmlns:wsu="${wsuNs}" wsu:Id="${tsId}"><wsu:Created>${createdIso}</wsu:Created><wsu:Expires>${expiresIso}</wsu:Expires></wsu:Timestamp>`;
  const toCanon = `<wsa:To xmlns:wsa="${wsaNs}" xmlns:wsu="${wsuNs}" wsu:Id="${toId}">${escapeXml(toUrl)}</wsa:To>`;

  const digestTs = crypto.createHash('sha256').update(timestampCanon, 'utf8').digest('base64');
  const digestTo = crypto.createHash('sha256').update(toCanon, 'utf8').digest('base64');

  const signedInfo = `<ds:SignedInfo xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"></ds:CanonicalizationMethod><ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"></ds:SignatureMethod><ds:Reference URI="#${tsId}"><ds:Transforms><ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"></ds:Transform></ds:Transforms><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${digestTs}</ds:DigestValue></ds:Reference><ds:Reference URI="#${toId}"><ds:Transforms><ds:Transform Algorithm="http://www.w3.org/2001/10/xml-exc-c14n#"></ds:Transform></ds:Transforms><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"></ds:DigestMethod><ds:DigestValue>${digestTo}</ds:DigestValue></ds:Reference></ds:SignedInfo>`;

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signedInfo, 'utf8');
  const signatureValue = signer.sign(certData.privateKeyPem, 'base64');

  return `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope" xmlns:wcf="http://wcf.dian.colombia" xmlns:wsa="${wsaNs}">
  <soap:Header>
    <wsse:Security xmlns:wsse="${wsseNs}" xmlns:wsu="${wsuNs}" soap:mustUnderstand="true">
      <wsu:Timestamp wsu:Id="${tsId}">
        <wsu:Created>${createdIso}</wsu:Created>
        <wsu:Expires>${expiresIso}</wsu:Expires>
      </wsu:Timestamp>
      <wsse:BinarySecurityToken EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary" ValueType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-x509-token-profile-1.0#X509v3" wsu:Id="${tokenId}">${certData.certBase64}</wsse:BinarySecurityToken>
      <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#">
        ${signedInfo}
        <ds:SignatureValue>${signatureValue}</ds:SignatureValue>
        <ds:KeyInfo>
          <wsse:SecurityTokenReference>
            <wsse:Reference URI="#${tokenId}" ValueType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-x509-token-profile-1.0#X509v3"/>
          </wsse:SecurityTokenReference>
        </ds:KeyInfo>
      </ds:Signature>
    </wsse:Security>
    <wsa:Action soap:mustUnderstand="true">${escapeXml(action)}</wsa:Action>
    <wsa:To xmlns:wsu="${wsuNs}" wsu:Id="${toId}" soap:mustUnderstand="true">${escapeXml(toUrl)}</wsa:To>
  </soap:Header>
  <soap:Body>${bodyXml}</soap:Body>
</soap:Envelope>`;
}

function httpsRequestRaw(urlString, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const urlObj = new URL(urlString);
    const req = https.request(
      {
        hostname: urlObj.hostname,
        port: urlObj.port || 443,
        path: urlObj.pathname + urlObj.search,
        method: options.method || 'GET',
        headers: options.headers || {},
        timeout: options.timeout || 25000,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          const cipher = res.socket && typeof res.socket.getCipher === 'function' ? res.socket.getCipher() : null;
          const tlsProto = res.socket && typeof res.socket.getProtocol === 'function' ? res.socket.getProtocol() : null;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: text,
            latencyMs: Date.now() - start,
            tlsProtocol: tlsProto,
            tlsCipher: cipher ? cipher.name : null,
          });
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error(`Tiempo de espera agotado conectando con ${urlObj.hostname} (25s).`));
    });
    req.on('error', (err) => reject(err));
    if (body) req.write(body);
    req.end();
  });
}

function extractTagValue(xml, tagLocalName) {
  const re = new RegExp(`<(?:[A-Za-z0-9_-]+:)?${tagLocalName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_-]+:)?${tagLocalName}>`, 'i');
  const m = xml.match(re);
  return m ? m[1].trim() : '';
}

function extractAllTagValues(xml, tagLocalName) {
  const re = new RegExp(`<(?:[A-Za-z0-9_-]+:)?${tagLocalName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[A-Za-z0-9_-]+:)?${tagLocalName}>`, 'gi');
  const results = [];
  let m;
  while ((m = re.exec(xml)) !== null) {
    const val = m[1].trim();
    if (val) results.push(val);
  }
  return results;
}

function parseDianSoapResponse(rawXml) {
  const faultText = extractTagValue(rawXml, 'Text') || extractTagValue(rawXml, 'faultstring');
  if (faultText && !rawXml.includes('IsValid') && !rawXml.includes('ZipKey') && !rawXml.includes('NumberRangeResponse')) {
    return {
      esValido: false,
      codigo: 'SOAP_FAULT',
      descripcion: faultText,
      reglasValidacion: [faultText],
      rawXmlResponse: rawXml,
    };
  }

  const isValidStr = extractTagValue(rawXml, 'IsValid').toLowerCase();
  const statusCode = extractTagValue(rawXml, 'StatusCode');
  const statusDesc = extractTagValue(rawXml, 'StatusDescription');
  const statusMsg = extractTagValue(rawXml, 'StatusMessage');
  const zipKey = extractTagValue(rawXml, 'ZipKey') || extractTagValue(rawXml, 'TrackId');
  const xmlBase64Bytes = extractTagValue(rawXml, 'XmlBase64Bytes') || extractTagValue(rawXml, 'XmlBytesBase64');
  const errorStrings = extractAllTagValues(rawXml, 'string');

  let applicationResponseXml = '';
  if (xmlBase64Bytes) {
    try {
      applicationResponseXml = Buffer.from(xmlBase64Bytes, 'base64').toString('utf8');
    } catch (_) {}
  }

  const esValido = isValidStr === 'true' || statusCode === '00';
  const pendienteAsincrono = !esValido && Boolean(zipKey) && (statusCode === '' || statusCode === '0' || statusCode === '66');

  const descripcion =
    statusDesc ||
    statusMsg ||
    (esValido
      ? 'Documento validado y aceptado oficialmente por la DIAN'
      : pendienteAsincrono
        ? 'Lote recibido por la DIAN en cola asíncrona (usa Sincronizar TrackId para confirmar aceptación)'
        : 'Documento rechazado o con observaciones en validación DIAN');

  return {
    esValido,
    pendienteAsincrono,
    codigo: statusCode || (esValido ? '00' : pendienteAsincrono ? '0' : '99'),
    descripcion,
    trackId: zipKey || undefined,
    reglasValidacion: errorStrings.length > 0 ? errorStrings : statusMsg ? [statusMsg] : [],
    applicationResponseXml: applicationResponseXml || undefined,
    rawXmlResponse: rawXml,
  };
}

async function testDianConnection({ ambiente = '2', base64P12, password = '' }) {
  const endpointUrl = DIAN_ENDPOINTS[ambiente] || DIAN_ENDPOINTS['2'];
  let certInfo = null;
  let certError = null;

  try {
    const parsed = parseP12(base64P12, password);
    certInfo = {
      sujeto: parsed.subjectRdns,
      emisor: parsed.issuerRdns,
      validoDesde: parsed.validoDesde,
      validoHasta: parsed.validoHasta,
      vencido: parsed.vencido,
      serial: parsed.serialDec,
    };
  } catch (err) {
    certError = err.message;
  }

  let wsdlOk = false;
  let httpStatus = 0;
  let latencyMs = 0;
  let tlsProtocol = null;
  let networkError = null;

  try {
    const res = await httpsRequestRaw(`${endpointUrl}?singleWsdl`, { method: 'GET', timeout: 15000 });
    httpStatus = res.statusCode;
    latencyMs = res.latencyMs;
    tlsProtocol = res.tlsProtocol;
    wsdlOk = res.statusCode >= 200 && res.statusCode < 400 && /WcfDianCustomerServices/i.test(res.body);
  } catch (err) {
    networkError = err.message;
  }

  return {
    ok: wsdlOk && Boolean(certInfo) && !certInfo?.vencido,
    ambiente,
    endpointUrl,
    wsdlOk,
    httpStatus,
    latencyMs,
    tlsProtocol,
    networkError,
    certInfo,
    certError,
  };
}

async function sendDocumentToDian({
  ambiente = '2',
  method = 'SendBillSync',
  fileNameXml,
  xmlContent,
  base64P12,
  password = '',
  testSetId = '',
  alreadySigned = false,
}) {
  const endpointUrl = DIAN_ENDPOINTS[ambiente] || DIAN_ENDPOINTS['2'];
  const certData = parseP12(base64P12, password);
  if (certData.vencido) {
    throw new Error(`El certificado digital expiró el ${certData.validoHasta}.`);
  }

  let signedXml = xmlContent;
  if (!alreadySigned || /DIGEST_PLACEHOLDER|SIGNATURE_PLACEHOLDER/i.test(xmlContent)) {
    signedXml = signXmlXadesBes(xmlContent, base64P12, password, fileNameXml.replace(/\.xml$/i, '')).xmlFirmado;
  }

  const zipBuffer = buildSingleFileZipBuffer(fileNameXml, signedXml);
  const zipBase64 = zipBuffer.toString('base64');
  const zipFileName = fileNameXml.replace(/\.xml$/i, '') + '.zip';

  let soapMethod = method;
  if (ambiente === '2' && testSetId && method === 'SendBillSync') {
    soapMethod = 'SendTestSetAsync';
  }

  let bodyXml = '';
  if (soapMethod === 'SendTestSetAsync') {
    bodyXml = `<wcf:SendTestSetAsync><wcf:fileName>${escapeXml(zipFileName)}</wcf:fileName><wcf:contentFile>${zipBase64}</wcf:contentFile><wcf:testSetId>${escapeXml(testSetId)}</wcf:testSetId></wcf:SendTestSetAsync>`;
  } else if (soapMethod === 'SendEventUpdateStatus') {
    bodyXml = `<wcf:SendEventUpdateStatus><wcf:contentFile>${zipBase64}</wcf:contentFile></wcf:SendEventUpdateStatus>`;
  } else {
    soapMethod = 'SendBillSync';
    bodyXml = `<wcf:SendBillSync><wcf:fileName>${escapeXml(zipFileName)}</wcf:fileName><wcf:contentFile>${zipBase64}</wcf:contentFile></wcf:SendBillSync>`;
  }

  const action = `http://wcf.dian.colombia/IWcfDianCustomerServices/${soapMethod}`;
  const envelope = buildWsSecuritySoapEnvelope({ action, toUrl: endpointUrl, bodyXml, certData });

  const httpRes = await httpsRequestRaw(
    endpointUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': `application/soap+xml;charset=UTF-8;action="${action}"`,
        'Content-Length': Buffer.byteLength(envelope, 'utf8'),
      },
    },
    envelope
  );

  const parsed = parseDianSoapResponse(httpRes.body);
  return {
    ...parsed,
    httpStatus: httpRes.statusCode,
    latencyMs: httpRes.latencyMs,
    xmlFirmado: signedXml,
    soapMethodUsed: soapMethod,
    endpointUrl,
  };
}

async function getDianStatus({ ambiente = '2', trackId, useZip = false, base64P12, password = '' }) {
  const endpointUrl = DIAN_ENDPOINTS[ambiente] || DIAN_ENDPOINTS['2'];
  const certData = parseP12(base64P12, password);
  const method = useZip ? 'GetStatusZip' : 'GetStatus';
  const action = `http://wcf.dian.colombia/IWcfDianCustomerServices/${method}`;
  const bodyXml = `<wcf:${method}><wcf:trackId>${escapeXml(trackId)}</wcf:trackId></wcf:${method}>`;
  const envelope = buildWsSecuritySoapEnvelope({ action, toUrl: endpointUrl, bodyXml, certData });

  const httpRes = await httpsRequestRaw(
    endpointUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': `application/soap+xml;charset=UTF-8;action="${action}"`,
        'Content-Length': Buffer.byteLength(envelope, 'utf8'),
      },
    },
    envelope
  );

  const parsed = parseDianSoapResponse(httpRes.body);
  return { ...parsed, httpStatus: httpRes.statusCode, latencyMs: httpRes.latencyMs };
}

async function getDianNumberingRange({
  ambiente = '2',
  nitEmisor,
  nitProveedorSoftware,
  softwareId,
  base64P12,
  password = '',
}) {
  const endpointUrl = DIAN_ENDPOINTS[ambiente] || DIAN_ENDPOINTS['2'];
  const certData = parseP12(base64P12, password);
  const action = 'http://wcf.dian.colombia/IWcfDianCustomerServices/GetNumberingRange';
  const nitClean = String(nitEmisor || '').replace(/\D/g, '');
  const provClean = String(nitProveedorSoftware || nitClean).replace(/\D/g, '');

  const bodyXml = `<wcf:GetNumberingRange><wcf:accountCode>${escapeXml(nitClean)}</wcf:accountCode><wcf:accountCodeT>${escapeXml(provClean)}</wcf:accountCodeT><wcf:softwareCode>${escapeXml(softwareId)}</wcf:softwareCode></wcf:GetNumberingRange>`;
  const envelope = buildWsSecuritySoapEnvelope({ action, toUrl: endpointUrl, bodyXml, certData });

  const httpRes = await httpsRequestRaw(
    endpointUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': `application/soap+xml;charset=UTF-8;action="${action}"`,
        'Content-Length': Buffer.byteLength(envelope, 'utf8'),
      },
    },
    envelope
  );

  const blocks = httpRes.body.match(/<(?:[A-Za-z0-9_-]+:)?NumberRangeResponse\b[^>]*>[\s\S]*?<\/(?:[A-Za-z0-9_-]+:)?NumberRangeResponse>/gi) || [];
  const rangos = blocks.map((b) => ({
    resolucionNumero: extractTagValue(b, 'ResolutionNumber'),
    resolucionFecha: extractTagValue(b, 'ResolutionDate').slice(0, 10),
    prefijo: extractTagValue(b, 'Prefix'),
    rangoDesde: Number(extractTagValue(b, 'FromNumber') || 0),
    rangoHasta: Number(extractTagValue(b, 'ToNumber') || 0),
    fechaDesde: extractTagValue(b, 'ValidDateFrom').slice(0, 10),
    fechaHasta: extractTagValue(b, 'ValidDateTo').slice(0, 10),
    claveTecnica: extractTagValue(b, 'TechnicalKey'),
  }));

  const opCode = extractTagValue(httpRes.body, 'OperationCode');
  const opDesc = extractTagValue(httpRes.body, 'OperationDescription') || extractTagValue(httpRes.body, 'Text');

  return {
    ok: rangos.length > 0 || opCode === '100',
    operationCode: opCode || (rangos.length > 0 ? '100' : '99'),
    operationDescription: opDesc || (rangos.length > 0 ? `${rangos.length} rango(s) sincronizados desde DIAN` : 'Sin rangos devueltos'),
    rangos,
    httpStatus: httpRes.statusCode,
    latencyMs: httpRes.latencyMs,
    rawXmlResponse: httpRes.body,
  };
}

async function getDianXmlByDocumentKey({ ambiente = '2', trackId, base64P12, password = '' }) {
  const endpointUrl = DIAN_ENDPOINTS[ambiente] || DIAN_ENDPOINTS['2'];
  const certData = parseP12(base64P12, password);
  const action = 'http://wcf.dian.colombia/IWcfDianCustomerServices/GetXmlByDocumentKey';
  const bodyXml = `<wcf:GetXmlByDocumentKey><wcf:trackId>${escapeXml(trackId)}</wcf:trackId></wcf:GetXmlByDocumentKey>`;
  const envelope = buildWsSecuritySoapEnvelope({ action, toUrl: endpointUrl, bodyXml, certData });

  const httpRes = await httpsRequestRaw(
    endpointUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': `application/soap+xml;charset=UTF-8;action="${action}"`,
        'Content-Length': Buffer.byteLength(envelope, 'utf8'),
      },
    },
    envelope
  );

  const code = extractTagValue(httpRes.body, 'Code');
  const message = extractTagValue(httpRes.body, 'Message');
  const xmlB64 = extractTagValue(httpRes.body, 'XmlBytesBase64');
  let xmlContent = '';
  if (xmlB64) {
    try {
      xmlContent = Buffer.from(xmlB64, 'base64').toString('utf8');
    } catch (_) {}
  }
  return {
    ok: Boolean(xmlContent) || code === '100',
    code,
    message,
    xmlContent,
    httpStatus: httpRes.statusCode,
    latencyMs: httpRes.latencyMs,
  };
}

module.exports = {
  buildSingleFileZipBuffer,
  parseP12,
  signXmlXadesBes,
  testDianConnection,
  sendDocumentToDian,
  getDianStatus,
  getDianNumberingRange,
  getDianXmlByDocumentKey,
};
