import React, { useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { CuentaPuc } from '../../types';

export const PucTreeView: React.FC = () => {
  const { state } = useAppStore();
  const { puc } = state;

  const [busqueda, setBusqueda] = useState('');
  const [claseFiltro, setClaseFiltro] = useState<string>('TODAS');

  const cuentasFiltradas = puc.filter(c => {
    const coincideTexto =
      c.codigo.includes(busqueda) ||
      c.nombre.toLowerCase().includes(busqueda.toLowerCase());

    const coincideClase =
      claseFiltro === 'TODAS' || c.codigo.startsWith(claseFiltro);

    return coincideTexto && coincideClase;
  });

  const clasesPuc = [
    { codigo: '1', nombre: '1 - ACTIVO' },
    { codigo: '2', nombre: '2 - PASIVO' },
    { codigo: '3', nombre: '3 - PATRIMONIO' },
    { codigo: '4', nombre: '4 - INGRESOS' },
    { codigo: '5', nombre: '5 - GASTOS' },
    { codigo: '6', nombre: '6 - COSTOS DE VENTAS' },
  ];

  return (
    <div className="space-y-4">
      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar por código de cuenta o nombre (ej: 1105, Caja, IVA)..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setClaseFiltro('TODAS')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
              claseFiltro === 'TODAS'
                ? 'bg-[#0F5132] text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
            }`}
          >
            Todas las Clases
          </button>
          {clasesPuc.map(cl => (
            <button
              key={cl.codigo}
              onClick={() => setClaseFiltro(cl.codigo)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                claseFiltro === cl.codigo
                  ? 'bg-[#0F5132] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-300'
              }`}
            >
              {cl.codigo}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla del PUC en Fondo Blanco */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-36">Código PUC</th>
                <th className="py-3 px-4">Nombre de la Cuenta</th>
                <th className="py-3 px-4 text-center w-24">Nivel</th>
                <th className="py-3 px-4 text-center w-24">Naturaleza</th>
                <th className="py-3 px-4 text-center w-28">Movimiento</th>
                <th className="py-3 px-4 text-right w-36">Saldo Base</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {cuentasFiltradas.map((c) => {
                const esClase = c.nivel === 1;
                const esGrupo = c.nivel === 2;
                const indentacion = (c.nivel - 1) * 16;

                return (
                  <tr
                    key={c.codigo}
                    className={`hover:bg-slate-50 transition ${
                      esClase ? 'bg-slate-100/70 font-extrabold text-slate-900' : esGrupo ? 'bg-slate-50/50 font-bold text-slate-800' : 'text-slate-700'
                    }`}
                  >
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {c.codigo}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-900">
                      <div style={{ paddingLeft: `${indentacion}px` }} className="flex items-center gap-1.5">
                        {c.permiteMovimiento ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-900 shrink-0" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                        )}
                        <span className={esClase ? 'text-sm font-bold text-slate-900' : ''}>
                          {c.nombre}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                        {c.nivel === 1 ? 'Clase' : c.nivel === 2 ? 'Grupo' : c.nivel === 3 ? 'Cuenta' : 'Subcuenta'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.naturaleza === 'D' ? 'text-slate-900 bg-slate-100 border border-slate-300' : 'text-slate-600 bg-slate-50 border border-slate-200'
                      }`}>
                        {c.naturaleza === 'D' ? 'Débito' : 'Crédito'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      {c.permiteMovimiento ? (
                        <span className="text-[10px] text-slate-900 font-bold">Sí (Afectable)</span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Grupo</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-slate-900 font-bold">
                      ${c.saldoActual.toLocaleString('es-CO', { minimumFractionDigits: 0 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
