import React, { useState } from 'react';
import {
  Building2,
  Users,
  Download,
  TrendingUp,
  Wallet,
  Calculator,
  Percent
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { ACCIONISTAS_INICIALES } from '../../db/initialData';
import { calcularProyeccionLiquidezYUtilidades } from '../../services/accounting/profitProjection';
import { generarPdfProyeccionUtilidades } from '../../services/pdf/profitDistributionPdf';

interface ProfitProjectionPanelProps {
  anioFiltro?: number;
  porcentajeEmpresaInicial?: number;
  onChangePolitica?: (pctEmpresa: number, pctSocios: number) => void;
}

export const ProfitProjectionPanel: React.FC<ProfitProjectionPanelProps> = ({
  anioFiltro,
  porcentajeEmpresaInicial = 60,
  onChangePolitica,
}) => {
  const { state } = useAppStore();
  const { asientos = [], gastosCajaMenor = [], empresa } = state;
  const accionistas = state.accionistas && state.accionistas.length > 0 ? state.accionistas : ACCIONISTAS_INICIALES;

  const [pctEmpresa, setPctEmpresa] = useState<number>(porcentajeEmpresaInicial);
  const [pctImpuestoRenta, setPctImpuestoRenta] = useState<number>(0);
  const [pctReservaLegal, setPctReservaLegal] = useState<number>(0);
  const [generandoPdf, setGenerandoPdf] = useState<boolean>(false);

  const pctSocios = Math.max(0, 100 - pctEmpresa);

  const handleActualizarPctEmpresa = (val: number) => {
    const clean = Math.max(0, Math.min(100, Math.round(val)));
    setPctEmpresa(clean);
    onChangePolitica?.(clean, 100 - clean);
  };

  const proyeccion = calcularProyeccionLiquidezYUtilidades(
    asientos,
    accionistas,
    gastosCajaMenor,
    {
      anio: anioFiltro,
      porcentajeEmpresa: pctEmpresa,
      porcentajeSocios: pctSocios,
      porcentajeImpuestoRenta: pctImpuestoRenta,
      porcentajeReservaLegal: pctReservaLegal,
    }
  );

  const handleDescargarPdf = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfProyeccionUtilidades(
        empresa,
        proyeccion,
        anioFiltro ? `Año Fiscal ${anioFiltro}` : 'Acumulado Real a la Fecha'
      );
      pdf.save(`Proyeccion_Utilidades_${pctEmpresa}_${pctSocios}_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de proyección:', err);
      alert('No se pudo generar el PDF de proyección de utilidades.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  return (
    <div className="space-y-4 text-xs text-slate-900">
      {/* Cabecera de Parámetros & Política 60 / 40 */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-slate-900" />
              <h3 className="text-sm font-extrabold text-slate-900">
                Proyección de Liquidez y Repartición por Participación Accionaria ({pctEmpresa}% Empresa / {pctSocios}% Socios)
              </h3>
            </div>
            <p className="text-[11px] text-slate-500">
              Resta automáticamente costos, nómina, honorarios de contador, caja menor, gastos administrativos e impuestos para proyectar cuánto retiene la empresa y cuánto corresponde a cada accionista.
            </p>
          </div>

          <button
            onClick={handleDescargarPdf}
            disabled={generandoPdf}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold transition text-xs shrink-0 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{generandoPdf ? 'Generando PDF...' : `PDF Proyección ${pctEmpresa}/${pctSocios}`}</span>
          </button>
        </div>

        {/* Controles interactivos de política y deducciones fiscales */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span>Política Empresa / Socios</span>
              <span className="font-mono text-slate-900">{pctEmpresa}% / {pctSocios}%</span>
            </label>
            <div className="flex items-center gap-1.5">
              {[60, 70, 50].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => handleActualizarPctEmpresa(v)}
                  className={`px-2 py-1 rounded text-[10.5px] font-bold font-mono border transition ${
                    pctEmpresa === v
                      ? 'bg-[#0F5132] text-white border-[#0F5132]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {v}/{100 - v}
                </button>
              ))}
              <input
                type="number"
                min={0}
                max={100}
                value={pctEmpresa}
                onChange={(e) => handleActualizarPctEmpresa(Number(e.target.value))}
                className="w-16 px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-center text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Provisión Impuesto de Renta DIAN (%)
            </label>
            <select
              value={pctImpuestoRenta}
              onChange={(e) => setPctImpuestoRenta(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
            >
              <option value={0}>0% (Antes de Impuesto de Renta)</option>
              <option value={35}>35% (Tarifa General Renta Colombia)</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Reserva Legal Adicional (%)
            </label>
            <select
              value={pctReservaLegal}
              onChange={(e) => setPctReservaLegal(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono"
            >
              <option value={0}>0% (Incluida en retención empresarial)</option>
              <option value={10}>10% (Reserva Legal PUC 330505)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Franja Ejecutiva Unificada 60 / 40 + Liquidez */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-slate-700" />
            Utilidad Neta Distribuible
          </span>
          <div className={`text-xl font-bold font-mono mt-1 ${proyeccion.utilidadNetaDistribuible >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
            ${proyeccion.utilidadNetaDistribuible.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Ingresos ${proyeccion.totalIngresos.toLocaleString('es-CO')} − Gastos ${proyeccion.totalCostosYGastos.toLocaleString('es-CO')}
          </p>
        </div>

        <div className="p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-emerald-700" />
            Liquidez Neta Tesorería
          </span>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
            ${proyeccion.liquidezNetaDisponible.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            Caja + Bancos (${proyeccion.liquidezBrutaTesoreria.toLocaleString('es-CO')}) − Pasivos (${proyeccion.pasivosCorrientesPorPagar.toLocaleString('es-CO')})
          </p>
        </div>

        <div className="p-4 bg-slate-50/70">
          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-slate-800" />
            Se queda en la Empresa ({pctEmpresa}%)
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            ${proyeccion.utilidadRetenidaEmpresa60.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            En flujo/liquidez: <strong className="font-mono text-slate-800">${proyeccion.liquidezRetenidaEmpresa60.toLocaleString('es-CO')}</strong>
          </p>
        </div>

        <div className="p-4 bg-emerald-50/40">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-emerald-700" />
            Repartición Socios ({pctSocios}%)
          </span>
          <div className="text-xl font-bold font-mono text-emerald-800 mt-1">
            ${proyeccion.utilidadRepartirSocios40.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-emerald-700 mt-0.5">
            En flujo/liquidez: <strong className="font-mono">${proyeccion.liquidezRepartirSocios40.toLocaleString('es-CO')}</strong>
          </p>
        </div>
      </div>

      {/* Dos columnas: Depuración Total de Costos/Gastos + Tabla Accionaria 40% */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Depuración de Gastos */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <span className="font-extrabold text-slate-900 uppercase text-[11px]">
              1. Depuración (Restando Todos los Gastos)
            </span>
            <Percent className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="p-3.5 space-y-2 text-[11.5px] font-mono">
            <div className="flex justify-between text-emerald-800">
              <span className="font-sans">(+) Ingresos Operacionales (41)</span>
              <span className="font-bold">${proyeccion.ingresosOperacionales.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span className="font-sans">(+) Ingresos No Operacionales / Participaciones (42)</span>
              <span className="font-bold">${proyeccion.ingresosNoOperacionales.toLocaleString('es-CO')}</span>
            </div>
            <div className="border-t border-slate-100 my-1" />
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Costo de Ventas (Clase 6)</span>
              <span>-${proyeccion.costosVentas.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Nómina y Seguridad Social (5105)</span>
              <span>-${proyeccion.gastosPersonalNomina.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Honorarios / Firma Contador (5110)</span>
              <span>-${proyeccion.gastosHonorarios.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Gastos Adm., Notaría, Arriendo, Serv. (51xx)</span>
              <span>-${proyeccion.gastosGeneralesAdm.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Vales Caja Menor Pendientes</span>
              <span>-${proyeccion.valesCajaMenorPendientes.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between text-rose-700">
              <span className="font-sans">(-) Depreciaciones y Otros (5160 / 52+)</span>
              <span>-${(proyeccion.depreciaciones + proyeccion.otrosGastosYFinancieros).toLocaleString('es-CO')}</span>
            </div>
            {(proyeccion.impuestoRentaEstimado > 0 || proyeccion.reservaLegalEstimada > 0) && (
              <div className="flex justify-between text-amber-800">
                <span className="font-sans">(-) Impuesto Renta ({pctImpuestoRenta}%) + Reserva ({pctReservaLegal}%)</span>
                <span>-${(proyeccion.impuestoRentaEstimado + proyeccion.reservaLegalEstimada).toLocaleString('es-CO')}</span>
              </div>
            )}
            <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 bg-slate-50 px-2 py-1.5 rounded">
              <span className="font-sans">(=) Utilidad Neta Base</span>
              <span>${proyeccion.utilidadNetaDistribuible.toLocaleString('es-CO')}</span>
            </div>
          </div>
        </div>

        {/* Tabla de Repartición por Accionista */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-extrabold text-slate-900 uppercase text-[11px]">
                2. Repartición del {pctSocios}% por Participación Accionaria
              </span>
              <p className="text-[10px] text-slate-500">
                La empresa retiene el {pctEmpresa}% (${proyeccion.utilidadRetenidaEmpresa60.toLocaleString('es-CO')} utilidad / ${proyeccion.liquidezRetenidaEmpresa60.toLocaleString('es-CO')} liquidez)
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold">
              {accionistas.length} Accionistas
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Accionista</th>
                  <th className="py-2.5 px-3 text-right">Acciones</th>
                  <th className="py-2.5 px-3 text-center">% Part.</th>
                  <th className="py-2.5 px-3 text-right">Utilidad ({pctSocios}%)</th>
                  <th className="py-2.5 px-3 text-right">Liquidez ({pctSocios}%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proyeccion.reparticionSocios.map((s) => (
                  <tr key={s.accionistaId} className="hover:bg-slate-50">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{s.nombreCompleto}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {s.cargoRepresentacion} • Doc. {s.numeroDocumento}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700">
                      {s.acciones.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono font-bold text-slate-900 text-[10.5px]">
                        {s.porcentajeParticipacion.toFixed(2)}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">
                      ${s.utilidadProyectadaCop.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      ${s.liquidezProyectadaCop.toLocaleString('es-CO')}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                <tr>
                  <td className="py-2.5 px-3 text-slate-800">TOTAL DISTRIBUIDO ({pctSocios}%)</td>
                  <td className="py-2.5 px-3 text-right font-mono">
                    {proyeccion.reparticionSocios.reduce((acc, s) => acc + s.acciones, 0).toLocaleString('es-CO')}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono">100.00%</td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                    ${proyeccion.utilidadRepartirSocios40.toLocaleString('es-CO')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                    ${proyeccion.liquidezRepartirSocios40.toLocaleString('es-CO')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
