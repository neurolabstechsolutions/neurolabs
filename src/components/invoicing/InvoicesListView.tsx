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
    <div className="space-y-3.5">
      {/* Barra de Filtros y Acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-[#E6E3DC] rounded-[5px] p-2.5">
        <div className="flex items-center gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por número, cliente, NIT o CUFE..."
              aria-label="Buscar facturas electrónicas"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#FAF9F6] focus:bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition"
            />
          </div>
          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            aria-label="Filtrar por estado DIAN"
            className="px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition cursor-pointer"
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
            className="px-3 py-1.5 bg-white hover:bg-[#FAF9F6] text-slate-800 border border-[#D3CEC3] rounded-[4px] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            title="Consultar estado y retransmitir facturas pendientes directamente con la DIAN"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#0F5132]${sincronizandoTodo ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{sincronizandoTodo ? 'Sincronizando DIAN...' : 'Sincronizar DIAN'}</span>
          </button>
          <button
            type="button"
            onClick={onNuevaFactura}
            className="px-3.5 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 text-emerald-200" aria-hidden="true" />
            <span>Nueva Factura</span>
          </button>
        </div>
      </div>

      {/* Tabla de Documentos */}
      <div 
        tabIndex={0}
        role="region"
        aria-label="Directorio de facturas electrónicas"
        className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
      >
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
            <tr>
              <th className="py-2.5 px-3 whitespace-nowrap">Número</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Fecha y Hora</th>
              <th className="py-2.5 px-3">Adquiriente / Cliente</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Subtotal</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">IVA</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Total Factura</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Estado DIAN</th>
              <th className="py-2.5 px-3 text-center whitespace-nowrap">Cobro</th>
              <th className="py-2.5 px-3 text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {facturasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" aria-hidden="true" />
                  No se encontraron facturas con los filtros aplicados.
                </td>
              </tr>
            ) : (
              facturasFiltradas.map((f) => (
                <tr key={f.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-2 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                    {f.numeroCompleto}
                  </td>
                  <td className="py-2 px-3 text-slate-600 font-mono whitespace-nowrap">
                    <div className="font-semibold text-slate-800">{f.fecha}</div>
                    <div className="text-[10px] text-slate-400">{f.hora}</div>
                  </td>
                  <td className="py-2 px-3 max-w-[220px]">
                    <div className="font-bold text-slate-900 truncate" title={f.cliente.razonSocial}>
                      {f.cliente.razonSocial}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      NIT {f.cliente.numeroDocumento}{f.cliente.dv ? `-${f.cliente.dv}` : ''}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                    ${f.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600 whitespace-nowrap">
                    ${f.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    ${f.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2 px-3 text-center whitespace-nowrap">
                    {f.estadoDian === 'ACEPTADA' ? (
                      <span className="badge-clean inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
                        Aceptada
                      </span>
                    ) : f.estadoDian === 'RECHAZADA' ? (
                      <span className="badge-clean inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                        <XCircle className="w-3 h-3 text-rose-600" aria-hidden="true" />
                        Rechazada
                      </span>
                    ) : (
                      <span className="badge-clean inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold bg-[#FAF9F6] text-slate-700 border border-[#E6E3DC]">
                        <Clock className="w-3 h-3 text-slate-500" aria-hidden="true" />
                        {f.estadoDian}
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-center whitespace-nowrap">
                    <span className={`badge-clean inline-block px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold${
 f.formaPago === '1' || f.saldoPendiente === 0
 ? 'bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]'
 : 'bg-amber-50 text-amber-800 border border-amber-200'
 }`}>
                      {f.formaPago === '1' || f.saldoPendiente === 0 ? 'Pagada' : `Saldo: $${f.saldoPendiente.toLocaleString('es-CO')}`}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right space-x-1 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onVerFactura(f)}
                      aria-label={`Ver detalle y XML de ${f.numeroCompleto}`}
                      className="p-1.5 rounded-[4px] hover:bg-[#EFECE6] text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                      title="Ver Detalle y XML UBL"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => descargarPdf(f)}
                      aria-label={`Descargar PDF de ${f.numeroCompleto}`}
                      className="p-1.5 rounded-[4px] hover:bg-[#EFECE6] text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                      title="Descargar Representación Gráfica PDF"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => descargarXml(f)}
                      aria-label={`Descargar XML de ${f.numeroCompleto}`}
                      className="p-1.5 rounded-[4px] hover:bg-[#EFECE6] text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                      title="Descargar XML UBL 2.1 Firmado"
                    >
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSyncFactura(f)}
                      disabled={sincronizandoId === f.id}
                      aria-label={`Consultar DIAN para ${f.numeroCompleto}`}
                      className="p-1.5 rounded-[4px] hover:bg-emerald-50 text-[#0F5132] transition-colors cursor-pointer disabled:opacity-40"
                      title="Consultar GetStatus o Retransmitir directamente a la DIAN"
                    >
                      <RefreshCw className={`w-3.5 h-3.5${sincronizandoId === f.id ? 'animate-spin' : ''}`} aria-hidden="true" />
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
