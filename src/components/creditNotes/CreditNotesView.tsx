import React, { useState } from 'react';
import { 
  FileText, 
  PlusCircle, 
  Search, 
  Download, 
  FileCode, 
  CheckCircle2, 
  AlertCircle,
  ArrowDownLeft,
  X,
  FileCheck
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Factura, MotivoNotaCreditoDian } from '../../types';
import { generarPdfNotaCredito } from '../../services/pdf/creditNotePdf';

export const CreditNotesView: React.FC = () => {
  const { state, emitirNotaCredito } = useAppStore();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  
  // Formulario de emisión
  const [facturaSeleccionadaId, setFacturaSeleccionadaId] = useState('');
  const [motivoCodigo, setMotivoCodigo] = useState<MotivoNotaCreditoDian>('2');
  const [motivoDescripcion, setMotivoDescripcion] = useState('Anulación de factura electrónica por acuerdo mutuo');
  const [cargandoEmision, setCargandoEmision] = useState(false);

  const facturasDisponibles = state.facturas;

  const notasFiltradas = state.notasCredito.filter(nc => 
    nc.numeroCompleto.toLowerCase().includes(busqueda.toLowerCase()) ||
    nc.cliente.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
    nc.facturaNumero.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleDescargarPdf = async (nc: any) => {
    try {
      const doc = await generarPdfNotaCredito(state.empresa, state.dianConfig, nc);
      doc.save(`NotaCredito-${nc.numeroCompleto}.pdf`);
    } catch (e) {
      console.error('Error generando PDF de Nota Crédito:', e);
    }
  };

  const handleDescargarXml = (nc: any) => {
    if (!nc.xmlUbl) return;
    const blob = new Blob([nc.xmlUbl], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nc.numeroCompleto}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitNota = async (e: React.FormEvent) => {
    e.preventDefault();
    const fac = facturasDisponibles.find(f => f.id === facturaSeleccionadaId);
    if (!fac) {
      alert('Por favor selecciona una factura para aplicar la nota crédito.');
      return;
    }

    setCargandoEmision(true);
    try {
      const fechaHoy = new Date().toISOString().split('T')[0];
      const horaHoy = new Date().toLocaleTimeString('es-CO', { hour12: false });

      await emitirNotaCredito({
        prefijo: 'NC',
        fecha: fechaHoy,
        hora: horaHoy,
        facturaId: fac.id,
        facturaNumero: fac.numeroCompleto,
        facturaCufe: fac.cufe || '',
        clienteId: fac.clienteId,
        cliente: fac.cliente,
        motivoCodigo,
        motivoDescripcion,
        detalles: fac.detalles,
        subtotal: fac.subtotal,
        totalIva: fac.totalIva,
        reteFuenteValor: fac.reteFuenteValor,
        reteIcaValor: fac.reteIcaValor,
        total: fac.totalPagar,
      });

      setModalAbierto(false);
      setFacturaSeleccionadaId('');
    } catch (err: any) {
      alert(`Error al emitir Nota Crédito: ${err.message}`);
    } finally {
      setCargandoEmision(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado y Métricas */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ArrowDownLeft className="w-5 h-5 text-rose-600" />
            Notas Crédito Electrónicas (DIAN UBL 2.1)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Anulación y corrección formal de facturas con generación de CUDE SHA-384 y reversión contable automática.
          </p>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Emitir Nota Crédito DIAN</span>
        </button>
      </div>

      {/* Buscador */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por número de NC, cliente o factura afectada..."
          className="w-full text-xs text-slate-900 focus:outline-none placeholder-slate-400"
        />
      </div>

      {/* Listado de Notas Crédito */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">Nota Crédito</th>
              <th className="py-3 px-4">Factura Afectada</th>
              <th className="py-3 px-4">Fecha</th>
              <th className="py-3 px-4">Cliente / Adquiriente</th>
              <th className="py-3 px-4">Motivo DIAN</th>
              <th className="py-3 px-4 text-right">Valor Revertido</th>
              <th className="py-3 px-4 text-center">Estado DIAN</th>
              <th className="py-3 px-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {notasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                  No hay notas crédito emitidas. Haz clic en "Emitir Nota Crédito DIAN" para anular o ajustar una factura.
                </td>
              </tr>
            ) : (
              notasFiltradas.map((nc) => (
                <tr key={nc.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{nc.numeroCompleto}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-slate-600">{nc.facturaNumero}</td>
                  <td className="py-3 px-4 text-slate-600">{nc.fecha}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{nc.cliente.razonSocial}</td>
                  <td className="py-3 px-4 text-slate-500 max-w-[200px] truncate" title={nc.motivoDescripcion}>
                    {nc.motivoDescripcion}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-600">
                    $ {nc.total.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      ACEPTADA DIAN
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleDescargarPdf(nc)}
                        title="Descargar Representación Gráfica PDF"
                        className="p-1.5 hover:bg-slate-100 text-slate-700 rounded transition"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDescargarXml(nc)}
                        title="Descargar XML UBL 2.1"
                        className="p-1.5 hover:bg-slate-100 text-slate-700 rounded transition"
                      >
                        <FileCode className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Emitir Nota Crédito */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-rose-600" />
                <span>Emitir Nota Crédito DIAN (Anexo 1.9)</span>
              </h4>
              <button onClick={() => setModalAbierto(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitNota} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Factura Electrónica a Afectar *
                </label>
                <select
                  value={facturaSeleccionadaId}
                  onChange={(e) => setFacturaSeleccionadaId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium"
                  required
                >
                  <option value="">Selecciona la factura...</option>
                  {facturasDisponibles.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.numeroCompleto} - {f.cliente.razonSocial} (${f.totalPagar.toLocaleString('es-CO')})
                    </option>
                  ))}
                </select>
                {facturasDisponibles.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No tienes facturas emitidas para revertir.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Motivo de la Nota Crédito (Catálogo DIAN) *
                </label>
                <select
                  value={motivoCodigo}
                  onChange={(e) => setMotivoCodigo(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium"
                >
                  <option value="2">2 - Anulación de factura electrónica</option>
                  <option value="1">1 - Devolución de parte de los bienes / servicios</option>
                  <option value="3">3 - Rebaja o descuento parcial o total</option>
                  <option value="4">4 - Ajuste de precio</option>
                  <option value="5">5 - Otros</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Explicación / Detalle de la Anulación *
                </label>
                <textarea
                  rows={3}
                  value={motivoDescripcion}
                  onChange={(e) => setMotivoDescripcion(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  required
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 text-[11px] space-y-1">
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Efectos contables y fiscales automáticos:
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-500">
                  <li>Generación y firma digital del XML UBL 2.1 con CUDE SHA-384.</li>
                  <li>Reversión de la cuenta de ingresos (4175) e IVA generado (2408).</li>
                  <li>Disminución inmediata del saldo pendiente de la cartera del cliente.</li>
                </ul>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cargandoEmision}
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm transition disabled:opacity-50"
                >
                  {cargandoEmision ? 'Emitiendo ante DIAN...' : 'Confirmar & Emitir Nota'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
