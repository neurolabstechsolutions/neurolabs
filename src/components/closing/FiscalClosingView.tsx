import React, { useState } from 'react';
import { 
  Calendar, 
  Lock, 
  CheckCircle2, 
  AlertTriangle, 
  FileCheck2, 
  TrendingUp, 
  TrendingDown, 
  BookOpen, 
  Layers,
  ShieldCheck,
  Building2
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { ProfitProjectionPanel } from '../accounting/ProfitProjectionPanel';

export const FiscalClosingView: React.FC = () => {
  const { state, ejecutarCierreContableAnual } = useAppStore();
  const [anioSeleccionado, setAnioSeleccionado] = useState<number>(2026);
  const [ejecutando, setEjecutando] = useState(false);
  const [aplicarDistribucionCierre, setAplicarDistribucionCierre] = useState(true);
  const [pctEmpresaCierre, setPctEmpresaCierre] = useState(60);
  const pctSociosCierre = 100 - pctEmpresaCierre;

  // Buscar si ya existe asiento de cierre para este año
  const asientoCierreExistente = state.asientos.find(
    a => a.origenTipo === 'CIERRE_ANUAL' && a.fecha === `${anioSeleccionado}-12-31`
  );

  // Calcular totales de Ingresos, Gastos y Costos del año
  const ingresosMap = new Map<string, { codigo: string; nombre: string; saldo: number }>();
  const gastosCostosMap = new Map<string, { codigo: string; nombre: string; saldo: number }>();

  state.asientos.forEach(a => {
    if (a.fecha.startsWith(String(anioSeleccionado)) && a.origenTipo !== 'CIERRE_ANUAL') {
      a.lineas.forEach(l => {
        if (l.cuentaCodigo.startsWith('4')) {
          const current = ingresosMap.get(l.cuentaCodigo) || { codigo: l.cuentaCodigo, nombre: l.cuentaNombre, saldo: 0 };
          current.saldo += (l.credito - l.debito);
          ingresosMap.set(l.cuentaCodigo, current);
        } else if (l.cuentaCodigo.startsWith('5') || l.cuentaCodigo.startsWith('6')) {
          const current = gastosCostosMap.get(l.cuentaCodigo) || { codigo: l.cuentaCodigo, nombre: l.cuentaNombre, saldo: 0 };
          current.saldo += (l.debito - l.credito);
          gastosCostosMap.set(l.cuentaCodigo, current);
        }
      });
    }
  });

  const cuentasIngresos = Array.from(ingresosMap.values()).filter(c => c.saldo > 0);
  const cuentasGastosCostos = Array.from(gastosCostosMap.values()).filter(c => c.saldo > 0);

  const totalIngresos = cuentasIngresos.reduce((acc, c) => acc + c.saldo, 0);
  const totalGastosCostos = cuentasGastosCostos.reduce((acc, c) => acc + c.saldo, 0);
  const resultadoNeto = totalIngresos - totalGastosCostos;
  const esUtilidad = resultadoNeto >= 0;

  const handleEjecutarCierre = () => {
    if (asientoCierreExistente) {
      alert(`El ejercicio fiscal ${anioSeleccionado} ya tiene un asiento de cierre registrado (#${asientoCierreExistente.numero}).`);
      return;
    }

    if (cuentasIngresos.length === 0 && cuentasGastosCostos.length === 0) {
      alert(`No se registran movimientos en cuentas de resultados (clases 4, 5 o 6) para el año ${anioSeleccionado}.`);
      return;
    }

    const mensajeDistribucion = esUtilidad && aplicarDistribucionCierre
      ? `Distribución estatutaria al cierre: ${pctEmpresaCierre}% Empresa (330515) / ${pctSociosCierre}% Accionistas (236005).`
      : `Se trasladará el 100% del resultado a la cuenta ${esUtilidad ? '360505' : '361005'}.`;

    const confirmar = window.confirm(
      `¿Confirmas ejecutar el Cierre Contable y Fiscal Anual al 31 de Diciembre de ${anioSeleccionado}?\n\n` +
      `Resultado Neto del Ejercicio: $${resultadoNeto.toLocaleString('es-CO')} (${esUtilidad ? 'UTILIDAD' : 'PÉRDIDA'})\n\n` +
      mensajeDistribucion
    );

    if (!confirmar) return;

    setEjecutando(true);
    try {
      ejecutarCierreContableAnual(anioSeleccionado, {
        aplicarDistribucion: aplicarDistribucionCierre,
        porcentajeEmpresa: pctEmpresaCierre,
        porcentajeSocios: pctSociosCierre,
      });
      alert(`¡Cierre fiscal del año ${anioSeleccionado} ejecutado exitosamente con balance de partida doble!`);
    } catch (err) {
      console.error(err);
      alert('Error ejecutando cierre anual.');
    } finally {
      setEjecutando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector de Periodo y Estado de Cierre */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-800" />
            <h2 className="text-base font-black text-slate-900 tracking-tight">
              Cierre Contable y Fiscal Anual (31 de Diciembre)
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Cancelación automática de cuentas nominales de resultado (Ingresos 4, Gastos 5, Costos 6) y traslado del balance a la cuenta patrimonial 3605 / 3610 según PUC Colombia.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl cursor-pointer text-[11px] font-bold text-slate-800">
            <input
              type="checkbox"
              checked={aplicarDistribucionCierre}
              onChange={(e) => setAplicarDistribucionCierre(e.target.checked)}
              className="rounded text-slate-900"
            />
            <span>Distribuir al cierre ({pctEmpresaCierre}/{pctSociosCierre})</span>
          </label>
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl p-1">
            {[2025, 2026, 2027].map((ano) => (
              <button
                key={ano}
                onClick={() => setAnioSeleccionado(ano)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  anioSeleccionado === ano
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Año {ano}
              </button>
            ))}
          </div>

          <button
            onClick={handleEjecutarCierre}
            disabled={ejecutando || !!asientoCierreExistente}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-sm ${
              asientoCierreExistente
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-not-allowed'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {asientoCierreExistente ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Año Fiscal Cerrado
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                {ejecutando ? 'Procesando Cierre...' : `Ejecutar Cierre ${anioSeleccionado}`}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Resumen de Resultados del Ejercicio en Franja Unificada */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">
        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Total Ingresos (Clase 4)</p>
            <p className="text-xl font-bold text-slate-900 mt-1 font-mono">${totalIngresos.toLocaleString('es-CO')}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{cuentasIngresos.length} cuentas con movimiento</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">Gastos & Costos (Clases 5 y 6)</p>
            <p className="text-xl font-bold text-slate-900 mt-1 font-mono">${totalGastosCostos.toLocaleString('es-CO')}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{cuentasGastosCostos.length} cuentas con saldo acumulado</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-700 shrink-0">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <p className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
              {esUtilidad ? 'Utilidad del Ejercicio' : 'Pérdida del Ejercicio'}
            </p>
            <p className={`text-xl font-bold mt-1 font-mono ${esUtilidad ? 'text-emerald-700' : 'text-rose-700'}`}>
              ${Math.abs(resultadoNeto).toLocaleString('es-CO')}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Cuenta Patrimonio: <span className="font-mono font-bold">{esUtilidad ? '360505' : '361005'}</span>
            </p>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${esUtilidad ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Simulación de Asiento de Cierre Contable */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Lado Ingresos */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 uppercase">
              1. Cancelación de Ingresos (Débitos)
            </span>
            <span className="text-xs font-mono font-bold text-emerald-700">
              ${totalIngresos.toLocaleString('es-CO')}
            </span>
          </div>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {cuentasIngresos.length === 0 ? (
              <p className="p-4 text-center text-slate-400 text-xs">Sin ingresos acumulados</p>
            ) : (
              cuentasIngresos.map((c) => (
                <div key={c.codigo} className="p-3 text-xs flex justify-between items-center hover:bg-slate-50">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{c.codigo}</span>
                    <p className="text-slate-600 text-[11px]">{c.nombre}</p>
                  </div>
                  <span className="font-mono font-bold text-slate-900">${c.saldo.toLocaleString('es-CO')}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Lado Gastos y Costos */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 uppercase">
              2. Cancelación de Gastos y Costos (Créditos)
            </span>
            <span className="text-xs font-mono font-bold text-rose-700">
              ${totalGastosCostos.toLocaleString('es-CO')}
            </span>
          </div>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {cuentasGastosCostos.length === 0 ? (
              <p className="p-4 text-center text-slate-400 text-xs">Sin gastos ni costos acumulados</p>
            ) : (
              cuentasGastosCostos.map((c) => (
                <div key={c.codigo} className="p-3 text-xs flex justify-between items-center hover:bg-slate-50">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{c.codigo}</span>
                    <p className="text-slate-600 text-[11px]">{c.nombre}</p>
                  </div>
                  <span className="font-mono font-bold text-slate-900">${c.saldo.toLocaleString('es-CO')}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Proyección en tiempo real y Liquidación 60/40 por Participación Accionaria */}
      <ProfitProjectionPanel
        anioFiltro={anioSeleccionado}
        porcentajeEmpresaInicial={pctEmpresaCierre}
        onChangePolitica={(emp) => setPctEmpresaCierre(emp)}
      />

      {/* Detalle del Asiento Registrado si ya se ejecutó */}
      {asientoCierreExistente && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-emerald-600" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Comprobante de Cierre Anual #{asientoCierreExistente.numero} Registrado
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500">{asientoCierreExistente.fecha}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 font-bold text-[11px] text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Cuenta PUC</th>
                  <th className="py-2.5 px-3">Nombre Cuenta</th>
                  <th className="py-2.5 px-3">Detalle</th>
                  <th className="py-2.5 px-3 text-right">Débito</th>
                  <th className="py-2.5 px-3 text-right">Crédito</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                {asientoCierreExistente.lineas.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 px-3 font-bold text-slate-900">{l.cuentaCodigo}</td>
                    <td className="py-2 px-3 text-slate-800">{l.cuentaNombre}</td>
                    <td className="py-2 px-3 text-slate-500 font-sans text-xs">{l.detalle}</td>
                    <td className="py-2 px-3 text-right">{l.debito > 0 ? `$${l.debito.toLocaleString('es-CO')}` : '-'}</td>
                    <td className="py-2 px-3 text-right">{l.credito > 0 ? `$${l.credito.toLocaleString('es-CO')}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-300 font-mono font-bold text-xs bg-slate-50">
                <tr>
                  <td colSpan={3} className="py-2.5 px-3 text-right uppercase">Sumas Iguales (Partida Doble):</td>
                  <td className="py-2.5 px-3 text-right text-slate-900">
                    ${asientoCierreExistente.totalDebito.toLocaleString('es-CO')}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-900">
                    ${asientoCierreExistente.totalCredito.toLocaleString('es-CO')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
