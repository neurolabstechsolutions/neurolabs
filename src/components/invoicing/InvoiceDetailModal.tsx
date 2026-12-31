import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  CheckCircle2,
  FileText,
  Code2,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import { Factura } from '../../types';
import { useAppStore } from '../../db/store';
import { generarPdfFactura } from '../../services/pdf/invoicePdf';
import { generarImagenQrBase64 } from '../../services/dian/qrGenerator';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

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

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tabActiva, setTabActiva] = useState<'resumen' | 'xml' | 'asiento'>('resumen');
  const [copiadoCufe, setCopiadoCufe] = useState(false);
  const [qrBase64, setQrBase64] = useState<string>('');
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && factura) {
      setTabActiva('resumen');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, factura]);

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
    } else {
      setQrBase64('');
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
      setDescargandoPdf(true);
      const doc = await generarPdfFactura(empresa, dianConfig, factura);
      doc.save(`Factura_${factura.numeroCompleto}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Error descargando PDF');
    } finally {
      setDescargandoPdf(false);
    }
  };

  const asientoContable = asientos.find(
    (a) => a.id === factura.asientoContableId || a.origenId === factura.id
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="detail-invoice-dialog-title"
      {...({ closedby: 'any' } as any)}
      onCancel={onClose}
      className="w-[1020px] max-w-[96vw] max-h-[92vh] rounded-[6px] bg-white border border-[#D3CEC3] shadow-2xl overflow-hidden text-xs text-slate-900 flex flex-col"
    >
      {/* Cabecera Institucional */}
      <header className="px-5 py-3.5 border-b border-[#E6E3DC] flex items-center justify-between gap-3 bg-[#FAF9F6] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-[4px] bg-white border border-[#E6E3DC] flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 id="detail-invoice-dialog-title" className="text-sm sm:text-base font-extrabold text-slate-900">
                Factura Electrónica {factura.numeroCompleto}
              </h1>
              {factura.estadoDian === 'ACEPTADA' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  Aceptada DIAN
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-bold bg-white text-slate-700 border border-[#E6E3DC]">
                  {factura.estadoDian}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-mono truncate">
              Emisión: {factura.fecha} {factura.hora} · Vence: {factura.fechaVencimiento || factura.fecha}
              {factura.trackIdDian ? ` · TrackID: ${factura.trackIdDian}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={descargarPdf}
            disabled={descargandoPdf}
            className="px-3.5 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{descargandoPdf ? 'Generando...' : 'Descargar PDF Oficial'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de factura"
            className="p-1.5 rounded-[4px] text-slate-500 hover:text-slate-900 hover:bg-[#EFECE6] transition cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Pestañas */}
      <nav aria-label="Vistas de factura" className="flex border-b border-[#E6E3DC] bg-white px-5 text-xs font-bold shrink-0">
        <button
          type="button"
          onClick={() => setTabActiva('resumen')}
          className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
            tabActiva === 'resumen'
              ? 'border-[#0F5132] text-[#0F5132]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Documento Visual &amp; QR</span>
        </button>
        <button
          type="button"
          onClick={() => setTabActiva('xml')}
          className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
            tabActiva === 'xml'
              ? 'border-[#0F5132] text-[#0F5132]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>XML UBL 2.1</span>
        </button>
        <button
          type="button"
          onClick={() => setTabActiva('asiento')}
          className={`py-2.5 px-4 border-b-2 flex items-center gap-2 transition cursor-pointer ${
            tabActiva === 'asiento'
              ? 'border-[#0F5132] text-[#0F5132]'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Asiento Contable PUC</span>
        </button>
      </nav>

      {/* Contenido Scrollable */}
      <div className="flex-1 overflow-y-auto p-5 bg-[#F6F5F1]">
        {tabActiva === 'resumen' && (
          /* Hoja Documental Oficial estilo Editorial Financiero */
          <div className="max-w-4xl mx-auto bg-white border border-[#D3CEC3] rounded-[4px] overflow-hidden">
            {/* Banda institucional */}
            <div className="h-1.5 bg-gradient-to-r from-[#0F172A] via-[#0F172A] to-[#0F5132]" />

            <div className="p-6 space-y-5">
              {/* Encabezado Hoja */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#E6E3DC]">
                <div className="flex items-start gap-3.5">
                  <img
                    src={LOGO_NEUROLABS_BASE64}
                    alt={empresa.razonSocial}
                    className="w-12 h-12 rounded-[4px] border border-[#E6E3DC] object-contain p-1 bg-white shrink-0"
                  />
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">{empresa.razonSocial}</h2>
                    <p className="text-[11px] font-mono text-slate-600">
                      NIT {empresa.nit}-{empresa.dv} · Régimen {empresa.regimen === '48' ? 'Responsable de IVA' : empresa.regimen} · CIIU {empresa.actividadEconomicaCIIU || '6201'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {empresa.direccion}, {empresa.ciudad} - {empresa.departamento} · {empresa.emailFacturacion || empresa.email}
                    </p>
                  </div>
                </div>

                <div className="border border-[#E6E3DC] rounded-[4px] overflow-hidden min-w-[200px] text-center">
                  <div className="bg-[#0F172A] text-white px-3 py-1 text-[9.5px] font-mono font-bold tracking-wider uppercase">
                    Factura Electrónica de Venta
                  </div>
                  <div className="px-3 py-2 bg-[#FAF9F6]">
                    <div className="text-lg font-extrabold font-mono text-slate-900">{factura.numeroCompleto}</div>
                    <div className="text-[10px] font-mono text-[#0F5132] font-bold">
                      Res. DIAN {dianConfig.resolucionNumero}
                    </div>
                  </div>
                </div>
              </div>

              {/* Grilla 1px Adquiriente y Condiciones */}
              <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[4px] overflow-hidden grid grid-cols-1 md:grid-cols-2 gap-px">
                <div className="bg-white p-3.5 space-y-1">
                  <span className="block text-[9.5px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    Adquiriente / Cliente
                  </span>
                  <div className="font-bold text-sm text-slate-900">{factura.cliente.razonSocial}</div>
                  <div className="font-mono text-[11px] text-slate-700">
                    NIT/CC: {factura.cliente.numeroDocumento}{factura.cliente.dv ? `-${factura.cliente.dv}` : ''}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {factura.cliente.direccion}, {factura.cliente.ciudad} - {factura.cliente.departamento}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {factura.cliente.emailFacturacion || factura.cliente.email} · {factura.cliente.telefono}
                  </div>
                </div>

                <div className="bg-[#FAF9F6] p-3.5 space-y-1.5 text-[11px]">
                  <span className="block text-[9.5px] font-mono font-bold uppercase tracking-wider text-slate-500">
                    Condiciones de Emisión y Cobro
                  </span>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Fecha de Emisión:</span>
                    <span className="font-mono font-bold text-slate-900">{factura.fecha} {factura.hora}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Vencimiento:</span>
                    <span className="font-mono font-bold text-slate-900">{factura.fechaVencimiento || factura.fecha}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Forma de Pago:</span>
                    <span className="font-bold text-slate-900">
                      {factura.formaPago === '1' ? 'Contado' : `Crédito (${factura.plazoDias || 30} días)`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Estado Recaudo:</span>
                    <span className="font-mono font-bold text-[#0F5132]">
                      {factura.saldoPendiente === 0 ? 'Pagada ($0 pend.)' : `Saldo: $${factura.saldoPendiente.toLocaleString('es-CO')}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tabla de Ítems */}
              <div className="border border-[#E6E3DC] rounded-[4px] overflow-x-auto bg-white">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-[#FAF9F6] text-slate-600 text-[10px] font-bold uppercase border-b border-[#E6E3DC]">
                    <tr>
                      <th className="py-2.5 px-3">Código</th>
                      <th className="py-2.5 px-3">Descripción del Bien / Servicio</th>
                      <th className="py-2.5 px-3 text-right">Cant.</th>
                      <th className="py-2.5 px-3 text-right">Vr. Unitario</th>
                      <th className="py-2.5 px-3 text-center">IVA</th>
                      <th className="py-2.5 px-3 text-right">Total Línea</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE6]">
                    {factura.detalles.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-600">{d.codigo}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{d.descripcion}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">{d.cantidad}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                          ${d.precioUnitario.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono text-slate-700">{d.tarifaIva}%</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          ${d.total.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Bloque QR/CUFE + Totales */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                <div className="md:col-span-7 p-3.5 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC] flex flex-col sm:flex-row items-center gap-3.5">
                  {qrBase64 && (
                    <div className="p-1.5 bg-white rounded-[4px] border border-[#E6E3DC] shrink-0">
                      <img src={qrBase64} alt="Código QR Validación DIAN" className="w-24 h-24" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-bold text-slate-900 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                        CUFE SHA-384
                      </span>
                      <button
                        type="button"
                        onClick={copiarCufe}
                        className="text-[10.5px] font-bold text-[#0F5132] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {copiadoCufe ? <Check className="w-3 h-3" aria-hidden="true" /> : <Copy className="w-3 h-3" aria-hidden="true" />}
                        <span>{copiadoCufe ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                    <div className="p-2 rounded bg-white border border-[#E6E3DC] text-[10px] font-mono text-slate-700 break-all select-all">
                      {factura.cufe || 'CUFE no generado'}
                    </div>
                    {factura.observaciones && (
                      <p className="text-[10.5px] text-slate-600">
                        <strong>Obs:</strong> {factura.observaciones}
                      </p>
                    )}
                  </div>
                </div>

                <div className="md:col-span-5 border border-[#E6E3DC] rounded-[4px] overflow-hidden flex flex-col justify-between bg-white">
                  <div className="p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal Gravable</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        ${factura.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    {(factura.descuentos || 0) > 0 && (
                      <div className="flex justify-between text-amber-800">
                        <span>(-) Descuentos</span>
                        <span className="font-mono tabular-nums">
                          -${factura.descuentos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>(+) IVA Total</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        +${factura.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    {factura.reteFuenteValor > 0 && (
                      <div className="flex justify-between text-rose-700">
                        <span>(-) ReteFuente ({factura.reteFuentePorcentaje}%)</span>
                        <span className="font-mono tabular-nums">
                          -${factura.reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    {factura.reteIcaValor > 0 && (
                      <div className="flex justify-between text-rose-700">
                        <span>(-) ReteICA</span>
                        <span className="font-mono tabular-nums">
                          -${factura.reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="px-3.5 py-2.5 bg-[#0F172A] text-white flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Total Factura</span>
                    <span className="text-base font-extrabold font-mono tabular-nums">
                      ${factura.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tabActiva === 'xml' && (
          <div className="space-y-3 bg-white border border-[#E6E3DC] rounded-[5px] p-4">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Estructura XML estándar UBL 2.1 con extensiones DIAN y firma XMLDSig</span>
              <button
                type="button"
                onClick={() => {
                  const xml = factura.xmlFirmado || factura.xmlUbl || '';
                  navigator.clipboard.writeText(xml);
                  alert('XML copiado al portapapeles');
                }}
                className="text-[#0F5132] hover:underline font-bold flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copiar XML</span>
              </button>
            </div>
            <pre className="p-4 rounded-[5px] bg-[#0F172A] text-slate-100 border border-slate-800 text-[11px] font-mono overflow-x-auto max-h-[500px]">
              {factura.xmlFirmado || factura.xmlUbl || 'No hay XML disponible'}
            </pre>
          </div>
        )}

        {tabActiva === 'asiento' && (
          <div className="space-y-4">
            {asientoContable ? (
              <>
                <div className="p-3 rounded-[5px] bg-white border border-[#E6E3DC] flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900">Comprobante No. {asientoContable.numero}</span>
                    <span className="text-slate-500 ml-2">
                      ({asientoContable.tipoComprobante}) · {asientoContable.concepto}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-mono font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                    Partida Doble Balanceada
                  </span>
                </div>

                <div className="border border-[#E6E3DC] rounded-[5px] overflow-hidden bg-white">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#FAF9F6] text-slate-700 text-[10px] font-bold uppercase border-b border-[#E6E3DC]">
                      <tr>
                        <th className="py-2.5 px-3">Código PUC</th>
                        <th className="py-2.5 px-3">Cuenta</th>
                        <th className="py-2.5 px-3">Detalle</th>
                        <th className="py-2.5 px-3 text-right">Débito</th>
                        <th className="py-2.5 px-3 text-right">Crédito</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE6]">
                      {asientoContable.lineas.map((lin) => (
                        <tr key={lin.id}>
                          <td className="py-2 px-3 font-mono font-bold text-slate-900">{lin.cuentaCodigo}</td>
                          <td className="py-2 px-3 text-slate-800">{lin.cuentaNombre}</td>
                          <td className="py-2 px-3 text-slate-500">{lin.detalle}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {lin.debito > 0 ? `$${lin.debito.toLocaleString('es-CO')}` : '-'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {lin.credito > 0 ? `$${lin.credito.toLocaleString('es-CO')}` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-8 text-center bg-white border border-[#E6E3DC] rounded-[5px] text-slate-500">
                No se encontró el asiento contable vinculado a esta factura.
              </div>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
};
