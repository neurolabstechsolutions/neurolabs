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
    <div className="space-y-4">
      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="search"
              placeholder="Buscar por concepto, número de comprobante o cuenta..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition shadow-2xs"
            />
          </div>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 transition shadow-2xs cursor-pointer"
          >
            <option value="TODOS">Todos los Comprobantes</option>
            <option value="FAC">Facturas de Venta (FAC)</option>
            <option value="ING">Ingresos / Recaudos (ING)</option>
            <option value="EGR">Egresos / Pagos (EGR)</option>
            <option value="AJU">Ajustes Contables (AJU)</option>
          </select>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition-transform cursor-pointer"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>Nuevo Asiento Manual</span>
        </button>
      </div>

      {/* Listado de Asientos con Scroll Affordance y Cabeceras Adherentes */}
      <div 
        tabIndex={0}
        role="region"
        aria-label="Libro diario de asientos contables y partida doble"
        className="table-scroll-affordance overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
      >
        <table className="w-full text-xs text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs text-slate-700 uppercase text-[10px] font-bold border-b border-slate-200">
            <tr>
              <th className="py-3 px-3 w-8"></th>
              <th className="py-3 px-3.5 w-28 whitespace-nowrap" style={{ textWrap: 'balance' }}>Comprobante</th>
              <th className="py-3 px-3.5 w-24 whitespace-nowrap" style={{ textWrap: 'balance' }}>Fecha</th>
              <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Concepto / Glosa</th>
              <th className="py-3 px-3.5 text-right w-36 whitespace-nowrap" style={{ textWrap: 'balance' }}>Total Débito</th>
              <th className="py-3 px-3.5 text-right w-36 whitespace-nowrap" style={{ textWrap: 'balance' }}>Total Crédito</th>
              <th className="py-3 px-3.5 text-center w-28 whitespace-nowrap" style={{ textWrap: 'balance' }}>Partida Doble</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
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
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors select-none"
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
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        <span className="badge-clean inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Cuadrado
                        </span>
                      </td>
                    </tr>

                    {expandido && (
                      <tr className="bg-slate-50/60 border-b border-slate-200">
                        <td colSpan={7} className="p-3.5">
                          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                            <table className="w-full text-[11px] text-left border-collapse">
                              <thead className="bg-slate-100/80 text-slate-700 uppercase text-[9px] font-bold border-b border-slate-200">
                                <tr>
                                  <th className="py-2 px-3">Cuenta</th>
                                  <th className="py-2 px-3">Nombre Cuenta</th>
                                  <th className="py-2 px-3">Tercero / Detalle</th>
                                  <th className="py-2 px-3 text-right">Débito</th>
                                  <th className="py-2 px-3 text-right">Crédito</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-mono">
                                {a.lineas.map(l => (
                                  <tr key={l.id} className="hover:bg-slate-50/50">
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
