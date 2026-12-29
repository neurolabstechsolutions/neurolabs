import React, { useState } from 'react';
import { Layers, Plus, Search, ChevronDown, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { AsientoContable } from '../../types';
import { NewEntryModal } from './NewEntryModal';

export const AccountingEntriesView: React.FC = () => {
  const { state } = useAppStore();
  const { asientos } = state;

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<string>('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [filaExpandida, setFilaExpandida] = useState<string | null>(null);

  const asientosFiltrados = asientos.filter(a => {
    const coincideTexto =
      a.numero.toString().includes(busqueda) ||
      a.concepto.toLowerCase().includes(busqueda.toLowerCase()) ||
      a.lineas.some(l => l.cuentaCodigo.includes(busqueda) || l.cuentaNombre.toLowerCase().includes(busqueda.toLowerCase()));

    const coincideTipo = filtroTipo === 'TODOS' || a.tipoComprobante === filtroTipo;

    return coincideTexto && coincideTipo;
  });

  const toggleExpandir = (id: string) => {
    setFilaExpandida(filaExpandida === id ? null : id);
  };

  return (
    <div className="space-y-3.5">
      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-[#E6E3DC] rounded-[5px] p-2.5">
        <div className="flex items-center gap-2 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por concepto, número de comprobante o cuenta..."
              aria-label="Buscar asientos contables"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-[#FAF9F6] focus:bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition"
            />
          </div>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            aria-label="Filtrar por tipo de comprobante"
            className="px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition cursor-pointer"
          >
            <option value="TODOS">Todos los Comprobantes</option>
            <option value="FAC">Facturas de Venta (FAC)</option>
            <option value="ING">Ingresos / Recaudos (ING)</option>
            <option value="EGR">Egresos / Pagos (EGR)</option>
            <option value="AJU">Ajustes Contables (AJU)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalAbierto(true)}
          className="px-3.5 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-200" aria-hidden="true" />
          <span>Nuevo Asiento Manual</span>
        </button>
      </div>

      {/* Listado de Asientos */}
      <div 
        tabIndex={0}
        role="region"
        aria-label="Libro diario de asientos contables y partida doble"
        className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
      >
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
            <tr>
              <th className="py-2.5 px-3 w-8"></th>
              <th className="py-2.5 px-3 w-28 whitespace-nowrap">Comprobante</th>
              <th className="py-2.5 px-3 w-24 whitespace-nowrap">Fecha</th>
              <th className="py-2.5 px-3">Concepto / Glosa</th>
              <th className="py-2.5 px-3 text-right w-36 whitespace-nowrap">Total Débito</th>
              <th className="py-2.5 px-3 text-right w-36 whitespace-nowrap">Total Crédito</th>
              <th className="py-2.5 px-3 text-center w-28 whitespace-nowrap">Partida Doble</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {asientosFiltrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-slate-400">
                  <Layers className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                  No se encontraron asientos contables registrados.
                </td>
              </tr>
            ) : (
              asientosFiltrados.map((a) => {
                const expandido = filaExpandida === a.id;

                return (
                  <React.Fragment key={a.id}>
                    <tr
                      onClick={() => toggleExpandir(a.id)}
                      className="hover:bg-[#FAF9F6] cursor-pointer transition-colors select-none"
                    >
                      <td className="py-3 px-3 text-slate-400">
                        {expandido ? <ChevronDown className="w-4 h-4 text-slate-700" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                      </td>
                      <td className="py-3 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {a.tipoComprobante}-{a.numero.toString().padStart(4, '0')}
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 font-mono whitespace-nowrap">
                        {a.fecha}
                      </td>
                      <td className="py-3 px-3.5 text-slate-900 font-semibold max-w-[240px] truncate" title={a.concepto}>
                        {a.concepto}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-slate-900 font-bold whitespace-nowrap">
                        ${a.totalDebito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-slate-900 font-bold whitespace-nowrap">
                        ${a.totalCredito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-2 px-3 text-center whitespace-nowrap">
                        <span className="badge-clean inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
                          Cuadrado
                        </span>
                      </td>
                    </tr>

                    {expandido && (
                      <tr className="bg-[#FAF9F6] border-b border-[#E6E3DC]">
                        <td colSpan={7} className="p-3">
                          <div className="border border-[#E6E3DC] rounded-[4px] overflow-hidden bg-white">
                            <table className="w-full text-[11px] text-left border-collapse">
                              <thead className="bg-[#F6F5F1] text-slate-600 uppercase text-[9.5px] font-bold border-b border-[#E6E3DC]">
                                <tr>
                                  <th className="py-2 px-3">Cuenta</th>
                                  <th className="py-2 px-3">Nombre Cuenta</th>
                                  <th className="py-2 px-3">Tercero / Detalle</th>
                                  <th className="py-2 px-3 text-right">Débito</th>
                                  <th className="py-2 px-3 text-right">Crédito</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#EFECE6] font-mono">
                                {a.lineas.map(l => (
                                  <tr key={l.id} className="hover:bg-[#FAF9F6]/50">
                                    <td className="py-2 px-3 text-slate-900 font-bold">{l.cuentaCodigo}</td>
                                    <td className="py-2 px-3 font-sans text-slate-800">{l.cuentaNombre}</td>
                                    <td className="py-2 px-3 font-sans text-slate-500 text-[10px]">{l.detalle || l.terceroNombre || '-'}</td>
                                    <td className="py-2 px-3 text-right text-slate-800">
                                      {l.debito > 0 ? `$${l.debito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}` : '-'}
                                    </td>
                                    <td className="py-2 px-3 text-right text-slate-800">
                                      {l.credito > 0 ? `$${l.credito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}` : '-'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <NewEntryModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onGuardado={() => {}}
      />
    </div>
  );
};
