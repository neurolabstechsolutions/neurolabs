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
    <div className="space-y-3.5">
      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-[#E6E3DC] rounded-[5px] p-2.5">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar por código de cuenta o nombre (ej: 1105, Caja, IVA)..."
            aria-label="Buscar cuentas en el PUC"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-[#FAF9F6] focus:bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132]"
          />
        </div>

        <div className="flex flex-wrap gap-1 bg-[#FAF9F6] border border-[#E6E3DC] p-0.5 rounded-[4px]">
          <button
            type="button"
            onClick={() => setClaseFiltro('TODAS')}
            className={`px-2.5 py-1 rounded-[3px] text-xs font-bold transition cursor-pointer ${
 claseFiltro === 'TODAS'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-700 hover:bg-white'
 }`}
          >
            Todas las Clases
          </button>
          {clasesPuc.map(cl => (
            <button
              type="button"
              key={cl.codigo}
              onClick={() => setClaseFiltro(cl.codigo)}
              className={`px-2.5 py-1 rounded-[3px] text-xs font-mono font-bold transition cursor-pointer ${
 claseFiltro === cl.codigo
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-700 hover:bg-white'
 }`}
            >
              {cl.codigo}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla del PUC */}
      <div className="rounded-[5px] border border-[#E6E3DC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
              <tr>
                <th className="py-3 px-4 w-36">Código PUC</th>
                <th className="py-3 px-4">Nombre de la Cuenta</th>
                <th className="py-3 px-4 text-center w-24">Nivel</th>
                <th className="py-3 px-4 text-center w-24">Naturaleza</th>
                <th className="py-3 px-4 text-center w-28">Movimiento</th>
                <th className="py-3 px-4 text-right w-36">Saldo Base</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] font-mono">
              {cuentasFiltradas.map((c) => {
                const esClase = c.nivel === 1;
                const esGrupo = c.nivel === 2;
                const indentacion = (c.nivel - 1) * 16;

                return (
                  <tr
                    key={c.codigo}
                    className={`hover:bg-[#FAF9F6] transition ${
 esClase ? 'bg-[#FAF9F6]/70 font-extrabold text-slate-900' : esGrupo ? 'bg-[#FAF9F6]/50 font-bold text-slate-800' : 'text-slate-700'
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
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FAF9F6] text-slate-600 border border-[#E6E3DC]">
                        {c.nivel === 1 ? 'Clase' : c.nivel === 2 ? 'Grupo' : c.nivel === 3 ? 'Cuenta' : 'Subcuenta'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
 c.naturaleza === 'D' ? 'text-slate-900 bg-[#FAF9F6] border border-[#D3CEC3]' : 'text-slate-600 bg-[#FAF9F6] border border-[#E6E3DC]'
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
