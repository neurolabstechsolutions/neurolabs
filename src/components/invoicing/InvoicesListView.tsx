import React, { useMemo, useState } from 'react';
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
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Factura } from '../../types';
import { generarPdfFactura } from '../../services/pdf/invoicePdf';

interface InvoicesListViewProps {
  onNuevaFactura: () => void;
  onVerFactura: (factura: Factura) => void;
}

type FiltroRapido = 'TODOS' | 'ACEPTADA' | 'POR_COBRAR' | 'PENDIENTES';

export const InvoicesListView: React.FC<InvoicesListViewProps> = ({
  onNuevaFactura,
  onVerFactura,
}) => {
  const { state, sincronizarEstadoFacturaDian, sincronizarPendientesDian } = useAppStore();
  const { facturas, empresa, dianConfig } = state;
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [filtroRapido, setFiltroRapido] = useState<FiltroRapido>('TODOS');
  const [sincronizandoId, setSincronizandoId] = useState<string | null>(null);
  const [sincronizandoTodo, setSincronizandoTodo] = useState(false);

  const metricas = useMemo(() => {
    const totalFacturado = facturas.reduce((acc, f) => acc + (Number(f.totalPagar) || 0), 0);
    const totalIva = facturas.reduce((acc, f) => acc + (Number(f.totalIva) || 0), 0);
    const aceptadas = facturas.filter((f) => f.estadoDian === 'ACEPTADA').length;
    const pendientesDian = facturas.filter(
      (f) => f.estadoDian !== 'ACEPTADA'
    ).length;
    const carteraPendiente = facturas.reduce((acc, f) => acc + (Number(f.saldoPendiente) || 0), 0);
    const conSaldo = facturas.filter((f) => (Number(f.saldoPendiente) || 0) > 0).length;
    return {
      totalFacturado,
      totalIva,
      aceptadas,
      pendientesDian,
      carteraPendiente,
      conSaldo,
    };
  }, [facturas]);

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
      alert(
        `Sincronización DIAN finalizada — Revisadas: ${res.total}, Aceptadas: ${res.aceptadas}, Rechazadas: ${res.rechazadas}, Pendientes/Error: ${res.errores}`
      );
    } finally {
      setSincronizandoTodo(false);
    }
  };

  const facturasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return facturas.filter((f) => {
      const coincideTexto =
        !q ||
        f.numeroCompleto.toLowerCase().includes(q) ||
        f.cliente.razonSocial.toLowerCase().includes(q) ||
        f.cliente.numeroDocumento.includes(q) ||
        (f.cufe && f.cufe.toLowerCase().includes(q));

      const coincideEstado = filtroEstado === 'TODOS' || f.estadoDian === filtroEstado;

      const coincideRapido =
        filtroRapido === 'TODOS' ||
        (filtroRapido === 'ACEPTADA' && f.estadoDian === 'ACEPTADA') ||
        (filtroRapido === 'POR_COBRAR' && (Number(f.saldoPendiente) || 0) > 0) ||
        (filtroRapido === 'PENDIENTES' && f.estadoDian !== 'ACEPTADA');

      return coincideTexto && coincideEstado && coincideRapido;
    });
  }, [facturas, busqueda, filtroEstado, filtroRapido]);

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
      {/* Matriz Continua 1px: Indicadores de Facturación y Cartera (Arquitectura Ramp/Retool sin tarjetas) */}
      <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Total Facturado (FE)
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {facturas.length} doc(s)
            </span>
          </div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1 tabular-nums">
            ${metricas.totalFacturado.toLocaleString('es-CO')}
          </div>
          <p className="text-[10.5px] text-slate-500 mt-0.5 font-mono">
            IVA generado: ${metricas.totalIva.toLocaleString('es-CO')}
          </p>
        </div>

        <div className="bg-white p-4">
          <span className="text-[10px] font-mono font-bold text-[#0F5132] uppercase tracking-wider">
            Validación DIAN
          </span>
          <div className="text-xl font-bold font-mono text-[#0F5132] mt-1 tabular-nums">
            {metricas.aceptadas} / {facturas.length}
          </div>
          <p className="text-[10.5px] text-slate-500 mt-0.5">
            {metricas.pendientesDian > 0
              ? `${metricas.pendientesDian} pendiente(s) o en revisión`
              : 'Todas aceptadas UBL 2.1'}
          </p>
        </div>

        <div className="bg-white p-4">
          <span className="text-[10px] font-mono font-bold text-amber-800 uppercase tracking-wider">
            Cartera por Cobrar
          </span>
          <div className="text-xl font-bold font-mono text-amber-800 mt-1 tabular-nums">
            ${metricas.carteraPendiente.toLocaleString('es-CO')}
          </div>
          <p className="text-[10.5px] text-slate-500 mt-0.5">
            {metricas.conSaldo} factura(s) con saldo abierto
          </p>
        </div>

        <div className="bg-[#FAF9F6] p-4 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              Consecutivo Autorizado
            </span>
            <div className="text-base font-bold font-mono text-slate-900 mt-1">
              {dianConfig.prefijo}-{dianConfig.consecutivoActual}
            </div>
          </div>
          <p className="text-[10.5px] text-slate-600 font-mono truncate">
            {dianConfig.usarSimuladorDian
              ? 'Modo Pruebas / Representación'
              : dianConfig.ambiente === '1'
                ? 'Producción Directa DIAN'
                : 'Habilitación DIAN'}
          </p>
        </div>
      </div>

      {/* Consola de Filtros, Vistas Rápidas y Acciones */}
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] divide-y divide-[#EFECE6]">
        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 bg-[#FAF9F6]">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtros rápidos de facturación">
            {[
              { id: 'TODOS' as FiltroRapido, label: `Todas (${facturas.length})` },
              { id: 'ACEPTADA' as FiltroRapido, label: `Aceptadas (${metricas.aceptadas})` },
              { id: 'POR_COBRAR' as FiltroRapido, label: `Por Cobrar (${metricas.conSaldo})` },
              { id: 'PENDIENTES' as FiltroRapido, label: `Pendientes DIAN (${metricas.pendientesDian})` },
            ].map((chip) => {
              const active = filtroRapido === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setFiltroRapido(chip.id)}
                  className={`px-2.5 py-1 rounded-[4px] text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0F172A] text-white'
                      : 'bg-white text-slate-600 border border-[#E6E3DC] hover:text-slate-900 hover:bg-[#EFECE6]'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncTodas}
              disabled={sincronizandoTodo}
              className="px-3 py-1.5 bg-white hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition"
              title="Consultar estado y retransmitir facturas pendientes directamente con la DIAN"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#0F5132] ${sincronizandoTodo ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{sincronizandoTodo ? 'Sincronizando...' : 'Sincronizar DIAN'}</span>
            </button>
            <button
              type="button"
              onClick={onNuevaFactura}
              className="px-3.5 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-200" aria-hidden="true" />
              <span>Nueva Factura</span>
            </button>
          </div>
        </div>

        <div className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por número, cliente, NIT o CUFE..."
              aria-label="Buscar facturas electrónicas"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#FAF9F6] focus:bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F5132] transition"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="inv-status-filter" className="text-[11px] font-semibold text-slate-500">
              Estado XML:
            </label>
            <select
              id="inv-status-filter"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#0F5132] transition cursor-pointer"
            >
              <option value="TODOS">Todos los estados</option>
              <option value="ACEPTADA">Aceptadas</option>
              <option value="ENVIADA">En Cola DIAN (Enviadas)</option>
              <option value="RECHAZADA">Rechazadas</option>
              <option value="ERROR_TRANSMISION">Error Transmisión</option>
              <option value="FIRMADA">Firmadas</option>
              <option value="BORRADOR">Borrador</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla Financiera Densa & Accesible */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="facturas-table-caption"
        className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white"
      >
        <table className="w-full text-xs text-left border-separate border-spacing-0">
          <caption id="facturas-table-caption" className="sr-only">
            Directorio de facturas electrónicas emitidas y su estado DIAN y de recaudo
          </caption>
          <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold">
            <tr>
              <th scope="col" className="py-2.5 px-3.5 border-b border-[#E6E3DC] whitespace-nowrap">Número</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] whitespace-nowrap">Emisión / Vence</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC]">Adquiriente / Cliente</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] text-right whitespace-nowrap">Subtotal</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] text-right whitespace-nowrap">IVA</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] text-right whitespace-nowrap">Total Factura</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] text-center whitespace-nowrap">Estado DIAN</th>
              <th scope="col" className="py-2.5 px-3 border-b border-[#E6E3DC] text-center whitespace-nowrap">Recaudo</th>
              <th scope="col" className="py-2.5 px-3.5 border-b border-[#E6E3DC] text-right whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {facturasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" aria-hidden="true" />
                  <p className="text-xs font-medium text-slate-500">
                    No hay facturas registradas con los filtros actuales.
                  </p>
                </td>
              </tr>
            ) : (
              facturasFiltradas.map((f) => (
                <tr key={f.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onVerFactura(f)}
                      className="hover:text-[#0F5132] hover:underline cursor-pointer text-left"
                    >
                      {f.numeroCompleto}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 font-mono whitespace-nowrap">
                    <div className="font-semibold text-slate-800">{f.fecha}</div>
                    <div className="text-[10px] text-slate-400">
                      Vence: {f.fechaVencimiento || f.fecha}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 max-w-[230px]">
                    <div className="font-bold text-slate-900 truncate" title={f.cliente.razonSocial}>
                      {f.cliente.razonSocial}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      NIT {f.cliente.numeroDocumento}{f.cliente.dv ? `-${f.cliente.dv}` : ''} · {f.cliente.ciudad}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap tabular-nums">
                    ${f.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600 whitespace-nowrap tabular-nums">
                    ${f.totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                    <div>${f.totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</div>
                    {(f.reteFuenteValor > 0 || f.reteIcaValor > 0) && (
                      <div className="text-[9.5px] font-normal text-slate-500">
                        Ret: -${((f.reteFuenteValor || 0) + (f.reteIcaValor || 0)).toLocaleString('es-CO')}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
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
                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                    <span
                      className={`badge-clean inline-block px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold ${
                        f.formaPago === '1' || f.saldoPendiente === 0
                          ? 'bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {f.formaPago === '1' || f.saldoPendiente === 0
                        ? 'Pagada'
                        : `Saldo: $${f.saldoPendiente.toLocaleString('es-CO')}`}
                    </span>
                  </td>
                  <td className="py-2.5 px-3.5 text-right space-x-1 whitespace-nowrap">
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
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${sincronizandoId === f.id ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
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
