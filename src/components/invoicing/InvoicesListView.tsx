import React, { useState } from 'react';
import {
  FileText,
  PlusCircle,
  Search,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  Code2,
  RefreshCw
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Factura } from '../../types';
import { generarPdfFactura } from '../../services/pdf/invoicePdf';

interface InvoicesListViewProps {
  onNuevaFactura: () => void;
  onVerFactura: (factura: Factura) => void;
}

export const InvoicesListView: React.FC<InvoicesListViewProps> = ({
  onNuevaFactura,
  onVerFactura,
}) => {
  const { state, sincronizarEstadoFacturaDian, sincronizarPendientesDian } = useAppStore();
  const { facturas, empresa, dianConfig } = state;
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [sincronizandoId, setSincronizandoId] = useState<string | null>(null);
  const [sincronizandoTodo, setSincronizandoTodo] = useState(false);

  const handleSyncFactura = async (factura: Factura) => {
    setSincronizandoId(factura.id);
    try {
      const res = await sincronizarEstadoFacturaDian(factura.id);
      if (res?.mensaje) {
        alert(`Factura ${factura.numeroCompleto} (${res.estadoDian}): ${res.mensaje}`);
      }
    } finally {
      setSincronizandoId(null);
    }
  };

  const handleSyncTodas = async () => {
    setSincronizandoTodo(true);
    try {
      const res = await sincronizarPendientesDian();
      alert(`Sincronización DIAN finalizada — Revisadas: ${res.total}, Aceptadas: ${res.aceptadas}, Rechazadas: ${res.rechazadas}, Pendientes/Error: ${res.errores}`);
    } finally {
      setSincronizandoTodo(false);
    }
  };

  const facturasFiltradas = facturas.filter((f) => {
    const coincideTexto =
      f.numeroCompleto.toLowerCase().includes(busqueda.toLowerCase()) ||
      f.cliente.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
      f.cliente.numeroDocumento.includes(busqueda) ||
      (f.cufe && f.cufe.toLowerCase().includes(busqueda.toLowerCase()));

    const coincideEstado =
      filtroEstado === 'TODOS' || f.estadoDian === filtroEstado;

    return coincideTexto && coincideEstado;
  });

  const descargarPdf = async (factura: Factura) => {
    try {
      const doc = await generarPdfFactura(empresa, dianConfig, factura);
      doc.save(`Factura_${factura.numeroCompleto}.pdf`);
    } catch (e) {
      console.error(e);
      alert('Error generando PDF de la factura.');
    }
  };

  const descargarXml = (factura: Factura) => {
    const contenido = factura.xmlFirmado || factura.xmlUbl;
    if (!contenido) {
      alert('No hay XML disponible para esta factura.');
      return;
    }
    const blob = new Blob([contenido], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${factura.numeroCompleto}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Barra de Filtros y Acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              placeholder="Buscar por número, cliente, NIT o CUFE..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition shadow-2xs"
            />
          </div>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition shadow-2xs cursor-pointer"
          >
            <option value="TODOS">Todos los Estados DIAN</option>
            <option value="ACEPTADA">Aceptadas</option>
            <option value="ENVIADA">En Cola DIAN (Enviadas)</option>
            <option value="RECHAZADA">Rechazadas</option>
            <option value="ERROR_TRANSMISION">Error Transmisión</option>
            <option value="FIRMADA">Firmadas</option>
            <option value="BORRADOR">Borrador</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSyncTodas}
            disabled={sincronizandoTodo}
            className="px-3 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            title="Consultar estado y retransmitir facturas pendientes directamente con la DIAN"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${sincronizandoTodo ? 'animate-spin' : ''}`} />
            <span>{sincronizandoTodo ? 'Sincronizando DIAN...' : 'Sincronizar DIAN'}</span>
          </button>
          <button
            onClick={onNuevaFactura}
            className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] active:scale-[0.98] text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-transform cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>Nueva Factura Electrónica</span>
          </button>
        </div>
      </div>

      {/* Tabla de Documentos con Scroll Affordance y Cabeceras Adherentes */}
      <div 
        tabIndex={0}
        role="region"
        aria-label="Directorio de facturas electrónicas"
        className="table-scroll-affordance overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs text-slate-700 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-3.5 whitespace-nowrap" style={{ textWrap: 'balance' }}>Número</th>
              <th className="py-3 px-3.5 whitespace-nowrap" style={{ textWrap: 'balance' }}>Fecha y Hora</th>
              <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Adquiriente / Cliente</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Subtotal</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>IVA</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Total Factura</th>
              <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>Estado DIAN</th>
              <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>Cobro</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {facturasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                  No se encontraron facturas con los filtros aplicados.
                </td>
              </tr>
            ) : (
              facturasFiltradas.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {f.numeroCompleto}
                  </td>
                  <td className="py-3 px-3.5 text-slate-600 font-mono whitespace-nowrap">
                    <div className="font-semibold text-slate-800">{f.fecha}</div>
                    <div className="text-[10px] text-slate-400">{f.hora}</div>
                  </td>
                  <td className="py-3 px-3.5 max-w-[220px]">
                    <div className="font-bold text-slate-900 truncate" title={f.cliente.razonSocial}>
                      {f.cliente.razonSocial}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      NIT: {f.cliente.numeroDocumento}{f.cliente.dv ? `-${f.cliente.dv}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-slate-600 whitespace-nowrap">
                    ${f.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-slate-600 whitespace-nowrap">
                    ${f.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    ${f.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    {f.estadoDian === 'ACEPTADA' ? (
                      <span className="badge-clean inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        Aceptada
                      </span>
                    ) : f.estadoDian === 'RECHAZADA' ? (
                      <span className="badge-clean inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                        <XCircle className="w-3 h-3 text-rose-600" />
                        Rechazada
                      </span>
                    ) : (
                      <span className="badge-clean inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {f.estadoDian}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <span className={`badge-clean inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      f.formaPago === '1' || f.saldoPendiente === 0
                        ? 'bg-slate-100 text-slate-800 border border-slate-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {f.formaPago === '1' || f.saldoPendiente === 0 ? 'Pagada' : `Saldo: $${f.saldoPendiente.toLocaleString('es-CO')}`}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-right space-x-1 whitespace-nowrap">
                    <button
                      onClick={() => onVerFactura(f)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 active:scale-95 text-slate-600 hover:text-slate-900 transition-transform cursor-pointer"
                      title="Ver Detalle y XML UBL"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => descargarPdf(f)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 active:scale-95 text-slate-600 hover:text-slate-900 transition-transform cursor-pointer"
                      title="Descargar Representación Gráfica PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => descargarXml(f)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 active:scale-95 text-slate-600 hover:text-slate-900 transition-transform cursor-pointer"
                      title="Descargar XML UBL 2.1 Firmado"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSyncFactura(f)}
                      disabled={sincronizandoId === f.id}
                      className="p-1.5 rounded-lg hover:bg-emerald-50 active:scale-95 text-emerald-700 hover:text-emerald-900 transition-transform cursor-pointer disabled:opacity-40"
                      title="Consultar GetStatus o Retransmitir directamente a la DIAN"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${sincronizandoId === f.id ? 'animate-spin' : ''}`} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
