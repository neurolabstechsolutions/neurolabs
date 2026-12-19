import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  CheckCircle2,
  FileText,
  Code2,
  Layers,
  ShieldCheck
} from 'lucide-react';
import { Factura } from '../../types';
import { useAppStore } from '../../db/store';
import { generarPdfFactura } from '../../services/pdf/invoicePdf';
import { generarImagenQrBase64 } from '../../services/dian/qrGenerator';

interface InvoiceDetailModalProps {
  factura: Factura | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  factura,
  isOpen,
  onClose,
}) => {
  const { state } = useAppStore();
  const { empresa, dianConfig, asientos } = state;

  const [tabActiva, setTabActiva] = useState<'resumen' | 'xml' | 'asiento'>('resumen');
  const [copiadoCufe, setCopiadoCufe] = useState(false);
  const [qrBase64, setQrBase64] = useState<string>('');

  useEffect(() => {
    if (factura && factura.cufe) {
      generarImagenQrBase64({
        numFac: factura.numeroCompleto,
        fecFac: factura.fecha,
        horFac: factura.hora,
        nitFac: empresa.nit,
        docAdq: factura.cliente.numeroDocumento,
        valFac: factura.subtotal,
        valIva: factura.totalIva,
        valTotal: factura.totalPagar,
        cufe: factura.cufe,
        ambiente: dianConfig.ambiente,
      }).then(setQrBase64);
    }
  }, [factura, empresa, dianConfig]);

  if (!isOpen || !factura) return null;

  const copiarCufe = () => {
    if (factura.cufe) {
      navigator.clipboard.writeText(factura.cufe);
      setCopiadoCufe(true);
      setTimeout(() => setCopiadoCufe(false), 2000);
    }
  };

  const descargarPdf = async () => {
    try {
      const doc = await generarPdfFactura(empresa, dianConfig, factura);
      doc.save(`Factura_${factura.numeroCompleto}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Error descargando PDF');
    }
  };

  const asientoContable = asientos.find(a => a.id === factura.asientoContableId || a.origenId === factura.id);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs text-slate-900">
        {/* Cabecera */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5 text-slate-800" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  Factura {factura.numeroCompleto}
                </h3>
                {factura.estadoDian === 'ACEPTADA' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">
                    <CheckCircle2 className="w-3 h-3" />
                    Aceptada DIAN
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {factura.estadoDian}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Emisión: {factura.fecha} {factura.hora} • TrackID: {factura.trackIdDian || 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={descargarPdf}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF Oficial</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Pestañas de Navegación */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-4 text-xs font-bold">
          <button
            onClick={() => setTabActiva('resumen')}
            className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition ${
              tabActiva === 'resumen'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Resumen & QR DIAN</span>
          </button>
          <button
            onClick={() => setTabActiva('xml')}
            className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition ${
              tabActiva === 'xml'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>XML UBL 2.1 Firmado</span>
          </button>
          <button
            onClick={() => setTabActiva('asiento')}
            className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition ${
              tabActiva === 'asiento'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Asiento Contable PUC</span>
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-5">
          {tabActiva === 'resumen' && (
            <div className="space-y-5">
              {/* Bloque CUFE y QR */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col md:flex-row items-center gap-4">
                {qrBase64 && (
                  <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-200 shrink-0">
                    <img src={qrBase64} alt="QR DIAN" className="w-24 h-24" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-slate-700" />
                      CUFE (Código Único de Facturación Electrónica - SHA-384):
                    </span>
                    <button
                      onClick={copiarCufe}
                      className="text-[11px] font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1 transition"
                    >
                      {copiadoCufe ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiadoCufe ? 'Copiado' : 'Copiar CUFE'}</span>
                    </button>
                  </div>
                  <div className="p-2 rounded bg-white border border-slate-200 text-[11px] font-mono text-slate-800 break-all select-all">
                    {factura.cufe || 'CUFE no generado'}
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Algoritmo SHA-384 conforme al Anexo Técnico 1.9 de la Dirección de Impuestos y Aduanas Nacionales.
                  </p>
                </div>
              </div>

              {/* Datos de Emisor y Adquiriente */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <h4 className="font-bold text-slate-900 uppercase mb-2">Emisor</h4>
                  <div className="space-y-1 text-slate-600">
                    <p className="text-slate-900 font-bold">{empresa.razonSocial}</p>
                    <p>NIT: {empresa.nit}-{empresa.dv} | Régimen: {empresa.regimen}</p>
                    <p>{empresa.direccion}, {empresa.ciudad} - {empresa.departamento}</p>
                    <p>Email: {empresa.emailFacturacion || empresa.email}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <h4 className="font-bold text-slate-900 uppercase mb-2">Adquiriente / Cliente</h4>
                  <div className="space-y-1 text-slate-600">
                    <p className="text-slate-900 font-bold">{factura.cliente.razonSocial}</p>
                    <p>Doc: {factura.cliente.numeroDocumento}{factura.cliente.dv ? `-${factura.cliente.dv}` : ''}</p>
                    <p>{factura.cliente.direccion}, {factura.cliente.ciudad}</p>
                    <p>Email: {factura.cliente.emailFacturacion || factura.cliente.email}</p>
                  </div>
                </div>
              </div>

              {/* Tabla de Productos */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-700 text-[10px] font-bold uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Código</th>
                      <th className="py-2 px-3">Descripción</th>
                      <th className="py-2 px-3 text-right">Cant.</th>
                      <th className="py-2 px-3 text-right">Vr. Unitario</th>
                      <th className="py-2 px-3 text-center">IVA</th>
                      <th className="py-2 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {factura.detalles.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{d.codigo}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{d.descripcion}</td>
                        <td className="py-2.5 px-3 text-right text-slate-600 font-mono">{d.cantidad}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                          ${d.precioUnitario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-700 font-mono">{d.tarifaIva}%</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ${d.total.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totales */}
              <div className="flex justify-end">
                <div className="w-72 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono text-slate-900 font-bold">${factura.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>IVA Total:</span>
                    <span className="font-mono text-slate-900 font-bold">+${factura.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                  {factura.reteFuenteValor > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>ReteFuente:</span>
                      <span className="font-mono text-slate-900">-${factura.reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  {factura.reteIcaValor > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>ReteICA:</span>
                      <span className="font-mono text-slate-900">-${factura.reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-slate-900 text-sm">
                    <span>Total Factura:</span>
                    <span className="font-mono">${factura.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tabActiva === 'xml' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Estructura XML estándar UBL 2.1 con extensiones DIAN y firma XMLDSig</span>
                <button
                  onClick={() => {
                    const xml = factura.xmlFirmado || factura.xmlUbl || '';
                    navigator.clipboard.writeText(xml);
                    alert('XML copiado al portapapeles');
                  }}
                  className="text-slate-900 hover:text-slate-700 font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar XML</span>
                </button>
              </div>
              <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 text-[11px] font-mono overflow-x-auto max-h-[500px]">
                {factura.xmlFirmado || factura.xmlUbl || 'No hay XML disponible'}
              </pre>
            </div>
          )}

          {tabActiva === 'asiento' && (
            <div className="space-y-4">
              {asientoContable ? (
                <>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-slate-900">Comprobante No. {asientoContable.numero}</span>
                      <span className="text-slate-500 ml-2">({asientoContable.tipoComprobante}) - {asientoContable.concepto}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">
                      ✓ Partida Doble Balanceada
                    </span>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-700 text-[10px] font-bold uppercase border-b border-slate-200">
                        <tr>
                          <th className="py-2.5 px-3">Cuenta PUC</th>
                          <th className="py-2.5 px-3">Nombre de Cuenta</th>
                          <th className="py-2.5 px-3">Detalle</th>
                          <th className="py-2.5 px-3 text-right">Débito</th>
                          <th className="py-2.5 px-3 text-right">Crédito</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {asientoContable.lineas.map((l) => (
                          <tr key={l.id}>
                            <td className="py-2 px-3 font-mono font-bold text-slate-900">{l.cuentaCodigo}</td>
                            <td className="py-2 px-3 font-medium text-slate-800">{l.cuentaNombre}</td>
                            <td className="py-2 px-3 text-slate-500 text-[11px]">{l.detalle}</td>
                            <td className="py-2 px-3 text-right font-mono text-slate-700">
                              {l.debito > 0 ? `$${l.debito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}` : '-'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-slate-700">
                              {l.credito > 0 ? `$${l.credito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}` : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-50 font-bold border-t border-slate-200 text-xs">
                        <tr>
                          <td colSpan={3} className="py-2.5 px-3 text-right text-slate-700">SUMAS IGUALES:</td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                            ${asientoContable.totalDebito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                            ${asientoContable.totalCredito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-slate-400 text-xs">
                  No se encontró asiento contable asociado a este documento.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
