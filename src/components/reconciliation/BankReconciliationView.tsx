import React, { useState } from 'react';
import { 
  Building2, 
  CheckCircle2, 
  Clock, 
  ArrowDownLeft, 
  ArrowUpRight, 
  Plus, 
  Search, 
  X,
  FileCheck,
  AlertCircle,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { PartidaExtracto } from '../../types';

export const BankReconciliationView: React.FC = () => {
  const { state, conciliarPartidaExtracto, agregarPartidaExtracto } = useAppStore();
  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [filtroEstado, setFiltroEstado] = useState<'TODOS' | 'PENDIENTE' | 'CONCILIADO'>('TODOS');

  // Form State
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [descripcion, setDescripcion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [monto, setMonto] = useState<number>(100000);
  const [tipo, setTipo] = useState<'ENTRADA' | 'SALIDA'>('ENTRADA');

  // Calcular métricas dinámicas desde los asientos contables reales
  let saldoLibros = 0;
  state.asientos.forEach(a => {
    a.lineas.forEach(l => {
      if (l.cuentaCodigo.startsWith('111005')) {
        saldoLibros += (l.debito - l.credito);
      }
    });
  });

  // Saldo extracto = sum(entradas) - sum(salidas) de partidas de extracto bancario cargadas
  const totalEntradasExtracto = state.partidasExtracto
    .filter(p => p.tipo === 'ENTRADA')
    .reduce((acc, p) => acc + p.monto, 0);

  const totalSalidasExtracto = state.partidasExtracto
    .filter(p => p.tipo === 'SALIDA')
    .reduce((acc, p) => acc + p.monto, 0);

  // El extracto parte del saldo real en libros más el neto de partidas del extracto
  const saldoExtractoCalculado = saldoLibros + totalEntradasExtracto - totalSalidasExtracto;

  const partidasPendientes = state.partidasExtracto.filter(p => p.estadoConciliacion === 'PENDIENTE');
  const totalPendientesValor = partidasPendientes.reduce((acc, p) => acc + (p.tipo === 'ENTRADA' ? p.monto : -p.monto), 0);
  const diferenciaConciliacion = saldoExtractoCalculado - saldoLibros;

  const partidasFiltradas = state.partidasExtracto.filter(p => {
    if (filtroEstado === 'TODOS') return true;
    return p.estadoConciliacion === filtroEstado;
  });

  const handleCrearPartida = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descripcion || monto <= 0) return;

    agregarPartidaExtracto({
      fecha,
      descripcion,
      referencia: referencia || `EXT-${Date.now().toString().slice(-4)}`,
      monto,
      tipo,
    });

    setModalNuevoAbierto(false);
    setDescripcion('');
    setReferencia('');
    setMonto(100000);
  };

  return (
    <div className="space-y-6">
      {/* Indicadores de Conciliación Bancaria (Flat Unified Metrics Strip) */}
      <div className="bg-white border border-slate-200/90 rounded-lg overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-200 grid grid-cols-1 md:grid-cols-4 shadow-2xs">
        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Saldo en Libros (PUC 111005)</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">${saldoLibros.toLocaleString('es-CO')}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Registrado en contabilidad interna</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700">
            <Wallet className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Saldo Según Extracto</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 font-mono">${saldoExtractoCalculado.toLocaleString('es-CO')}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Bancolombia Cta Ahorros / Corriente</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700">
            <Building2 className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Partidas Pendientes</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{partidasPendientes.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pendientes por cruzar vs libro bancos</p>
          </div>
          <div className="w-8 h-8 rounded-md bg-amber-50 flex items-center justify-center text-amber-700">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">Diferencia Neta</p>
            <p className={`text-2xl font-bold mt-1 font-mono ${diferenciaConciliacion === 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
              ${Math.abs(diferenciaConciliacion).toLocaleString('es-CO')}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {diferenciaConciliacion === 0 ? 'Conciliación al 100% cuadrada' : 'Diferencia en tránsito'}
            </p>
          </div>
          <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center text-slate-700">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Barra de Filtros y Acción */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-600">Filtrar:</span>
          {(['TODOS', 'PENDIENTE', 'CONCILIADO'] as const).map((est) => (
            <button
              key={est}
              onClick={() => setFiltroEstado(est)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                filtroEstado === est
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {est === 'TODOS' ? 'Todas' : est === 'PENDIENTE' ? 'Pendientes' : 'Conciliadas'}
            </button>
          ))}
        </div>

        <button
          onClick={() => setModalNuevoAbierto(true)}
          className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Agregar Partida de Extracto
        </button>
      </div>

      {/* Tabla de Partidas de Extracto Bancario */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-800" />
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Movimientos del Extracto Bancario vs Contabilidad
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {partidasFiltradas.length} Registros
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4">Referencia Bancaria</th>
                <th className="py-3 px-4">Descripción en Extracto</th>
                <th className="py-3 px-4 text-center">Tipo</th>
                <th className="py-3 px-4 text-right">Monto</th>
                <th className="py-3 px-4 text-center">Estado</th>
                <th className="py-3 px-4 text-center">Acción de Conciliación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {partidasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No hay partidas para este filtro.
                  </td>
                </tr>
              ) : (
                partidasFiltradas.map((partida) => {
                  const esEntrada = partida.tipo === 'ENTRADA';
                  const conciliada = partida.estadoConciliacion === 'CONCILIADO';

                  return (
                    <tr key={partida.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-mono text-slate-500">{partida.fecha}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{partida.referencia}</td>
                      <td className="py-3 px-4 text-slate-800 font-medium">{partida.descripcion}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          esEntrada ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {esEntrada ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {esEntrada ? 'Crédito Banco (Entrada)' : 'Débito Banco (Salida)'}
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-right font-mono font-bold ${esEntrada ? 'text-emerald-700' : 'text-slate-900'}`}>
                        {esEntrada ? '+' : '-'}${partida.monto.toLocaleString('es-CO')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {conciliada ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Conciliado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {conciliada ? (
                          <span className="text-[11px] text-slate-400 font-medium">Cruzado en libros</span>
                        ) : (
                          <button
                            onClick={() => conciliarPartidaExtracto(partida.id)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[11px] font-bold transition shadow-xs inline-flex items-center gap-1"
                          >
                            <FileCheck className="w-3 h-3" />
                            Conciliar Partida
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Agregar Partida Manual de Extracto */}
      {modalNuevoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">Agregar Partida de Extracto Bancario</h3>
              </div>
              <button onClick={() => setModalNuevoAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCrearPartida} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Fecha del Movimiento *
                </label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Descripción / Concepto en Extracto *
                </label>
                <input
                  type="text"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Ej: TRANSFERENCIA BANCARIA RECIBIDA CLIENTE TECH"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Referencia / N° Transacción Bancaria
                </label>
                <input
                  type="text"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                  placeholder="Ej: TRF-908129"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Tipo de Partida *
                  </label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value as 'ENTRADA' | 'SALIDA')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                  >
                    <option value="ENTRADA">Entrada (Abono / Pago de Cliente)</option>
                    <option value="SALIDA">Salida (Gasto / Pago Proveedor / 4x1000)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Monto ($ COP) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={monto}
                    onChange={(e) => setMonto(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalNuevoAbierto(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-sm"
                >
                  Registrar Partida
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
