import React, { useState } from 'react';
import { PieChart, FileText, CheckCircle2, Users, Download, ShieldCheck, Award, Building2, PlusCircle, History, ArrowUpRight } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { calcularBalanceComprobacion, calcularEstadoResultados, calcularBalanceGeneral } from '../../services/accounting/reports';
import { generarPdfLibroAccionistas } from '../../services/pdf/shareholderLedgerPdf';
import { generarPdfBalanceYPyG } from '../../services/pdf/financialStatementsPdf';
import { generarPdfBalanceRealAsamblea } from '../../services/pdf/realBalanceAssemblyPdf';
import { ACCIONISTAS_INICIALES } from '../../db/initialData';
import { ShareholderMovementModal } from './ShareholderMovementModal';
import { ProfitProjectionPanel } from './ProfitProjectionPanel';

export const FinancialReportsView: React.FC = () => {
  const { state } = useAppStore();
  const { puc, asientos, empresa } = state;
  const accionistas = (state.accionistas && state.accionistas.length > 0) ? state.accionistas : ACCIONISTAS_INICIALES;
  const movimientosAccionarios = state.movimientosAccionarios || [];

  const [tipoReporte, setTipoReporte] = useState<'comprobacion' | 'balance_general' | 'pyg' | 'accionistas' | 'proyeccion'>('balance_general');
  const [subTabAccionistas, setSubTabAccionistas] = useState<'libro' | 'historial'>('libro');
  const [modalAumentoAbierto, setModalAumentoAbierto] = useState(false);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  const balanceComprobacion = calcularBalanceComprobacion(puc, asientos);
  const pyg = calcularEstadoResultados(puc, asientos);
  const balanceGeneral = calcularBalanceGeneral(puc, asientos);

  const handleDescargarPdfBalanceYPyG = async () => {
    try {
      setGenerandoPdf(true);
      const doc = await generarPdfBalanceYPyG(empresa, balanceGeneral, pyg);
      doc.save(`Balance_y_PyG_Certificado_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando PDF Balance y PyG:', err);
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarBalanceRealAsamblea = async () => {
    try {
      setGenerandoPdf(true);
      const doc = await generarPdfBalanceRealAsamblea(state);
      doc.save(`Informe_Balance_Real_Asamblea_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando Informe Balance Real:', err);
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarPdfAccionistas = async () => {
    try {
      setGenerandoPdf(true);
      const doc = await generarPdfLibroAccionistas(empresa, accionistas);
      doc.save(`Libro_Accionistas_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de accionistas:', err);
    } finally {
      setGenerandoPdf(false);
    }
  };

  const totalAcciones = accionistas.reduce((acc, c) => acc + c.acciones, 0);
  const totalCapitalPagado = accionistas.reduce((acc, c) => acc + c.valorPagado, 0);
  const totalSaldoPendiente = accionistas.reduce((acc, c) => acc + c.saldoPendiente, 0);

  return (
    <div className="space-y-4 text-xs text-slate-900">
      {/* Selector de Informes Financieros */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 bg-white border border-[#E6E3DC] rounded-[5px]">
        <div className="flex flex-wrap items-center gap-1 bg-[#FAF9F6] border border-[#E6E3DC] p-0.5 rounded-[4px]">
          <button
            type="button"
            onClick={() => setTipoReporte('balance_general')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition cursor-pointer ${
 tipoReporte === 'balance_general'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            Balance General
          </button>
          <button
            type="button"
            onClick={() => setTipoReporte('pyg')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition cursor-pointer ${
 tipoReporte === 'pyg'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            Estado de Resultados (PyG)
          </button>
          <button
            type="button"
            onClick={() => setTipoReporte('comprobacion')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition cursor-pointer ${
 tipoReporte === 'comprobacion'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            Balance de Comprobación
          </button>
          <button
            type="button"
            onClick={() => setTipoReporte('accionistas')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tipoReporte === 'accionistas'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Libro de Accionistas</span>
          </button>
          <button
            type="button"
            onClick={() => setTipoReporte('proyeccion')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tipoReporte === 'proyeccion'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <PieChart className={`w-3.5 h-3.5 ${tipoReporte === 'proyeccion' ? 'text-emerald-200' : 'text-[#0F5132]'}`} aria-hidden="true" />
            <span>Proyección 60/40</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDescargarBalanceRealAsamblea}
            disabled={generandoPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white hover:bg-[#EFECE6] text-[#0F5132] border border-[#0F5132]/40 font-bold text-[11px] transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Balance Real &amp; Sustentación (PDF)</span>
          </button>
          <button
            type="button"
            onClick={handleDescargarPdfBalanceYPyG}
            disabled={generandoPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[11px] transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Balance &amp; PyG Certificado (PDF)</span>
          </button>
          <span className="text-slate-500 text-[11px] font-mono">
            {empresa.sigla} ({empresa.nit}-{empresa.dv})
          </span>
        </div>
      </div>

      {/* 1. BALANCE GENERAL */}
      {tipoReporte === 'balance_general' && (
        <div className="space-y-3.5">
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 md:grid-cols-3 gap-px">
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Total Activos (1)</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                ${balanceGeneral.totalActivos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Total Pasivos (2)</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                ${balanceGeneral.totalPasivos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Total Patrimonio (3)</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                ${balanceGeneral.totalPatrimonio.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">
              Ecuación Contable: Activo = Pasivo + Patrimonio
            </span>
            {balanceGeneral.ecuacionBalanceada ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] font-mono text-[10.5px] text-[#0F5132] bg-emerald-50 font-bold border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Balance Cuadrado
              </span>
            ) : (
              <span className="text-amber-800 font-mono font-bold">
                Diferencia: ${balanceGeneral.diferencia.toFixed(2)}
              </span>
            )}
          </div>

          <div className="border border-[#E6E3DC] rounded-[5px] overflow-hidden bg-[#E6E3DC] grid grid-cols-1 md:grid-cols-2 gap-px">
            <div className="p-4 bg-white space-y-2.5">
              <h4 className="font-extrabold text-slate-900 uppercase text-[11px] font-mono border-b border-[#E6E3DC] pb-2">
                1. Activos
              </h4>
              <div className="divide-y divide-[#EFECE6] font-mono">
                {balanceGeneral.activosDetalle.map(a => (
                  <div key={a.codigo} className="flex justify-between items-center py-1.5 text-slate-700">
                    <span className="font-sans text-[11.5px] truncate max-w-[240px]">{a.codigo} · {a.nombre}</span>
                    <span className="font-bold text-slate-900">${a.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#E6E3DC] flex flex-col gap-px">
              <div className="p-4 bg-white space-y-2.5 flex-1">
                <h4 className="font-extrabold text-slate-900 uppercase text-[11px] font-mono border-b border-[#E6E3DC] pb-2">
                  2. Pasivos
                </h4>
                <div className="divide-y divide-[#EFECE6] font-mono">
                  {balanceGeneral.pasivosDetalle.map(p => (
                    <div key={p.codigo} className="flex justify-between items-center py-1.5 text-slate-700">
                      <span className="font-sans text-[11.5px] truncate max-w-[240px]">{p.codigo} · {p.nombre}</span>
                      <span className="font-bold text-slate-900">${p.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-white space-y-2.5 flex-1">
                <h4 className="font-extrabold text-slate-900 uppercase text-[11px] font-mono border-b border-[#E6E3DC] pb-2">
                  3. Patrimonio
                </h4>
                <div className="divide-y divide-[#EFECE6] font-mono">
                  {balanceGeneral.patrimonioDetalle.map(pt => (
                    <div key={pt.codigo} className="flex justify-between items-center py-1.5 text-slate-700">
                      <span className="font-sans text-[11.5px] truncate max-w-[240px]">{pt.codigo} · {pt.nombre}</span>
                      <span className="font-bold text-slate-900">${pt.saldo.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ESTADO DE RESULTADOS (PyG) */}
      {tipoReporte === 'pyg' && (
        <div className="rounded-[5px] bg-white border border-[#E6E3DC] overflow-hidden max-w-2xl mx-auto">
          <div className="px-5 py-3.5 border-b border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Estado de Resultados Integral (PyG)</h3>
              <p className="text-slate-500 text-[11px]">{empresa.razonSocial} · Pesos Colombianos (COP)</p>
            </div>
            <span className="font-mono text-[10px] font-bold text-slate-500 uppercase">NIIF PYMES</span>
          </div>

          <div className="divide-y divide-[#EFECE6] font-mono text-xs">
            <div className="flex justify-between items-center px-5 py-2.5">
              <span className="font-sans font-semibold text-slate-800">INGRESOS OPERACIONALES (4)</span>
              <span className="font-bold text-slate-900">+${pyg.ingresosOperacionales.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-2.5">
              <span className="font-sans font-semibold text-slate-800">COSTO DE VENTAS (6)</span>
              <span className="font-bold text-slate-700">-${pyg.costoVentas.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-2.5 bg-[#FAF9F6] font-bold">
              <span className="font-sans text-slate-900">(=) UTILIDAD BRUTA OPERACIONAL</span>
              <span className="text-slate-900">${pyg.utilidadBruta.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-2.5">
              <span className="font-sans font-semibold text-slate-800">GASTOS OPERACIONALES DE ADMINISTRACIÓN (5)</span>
              <span className="font-bold text-slate-700">-${pyg.gastosOperacionales.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-2.5 bg-[#FAF9F6] font-bold">
              <span className="font-sans text-slate-900">(=) UTILIDAD OPERACIONAL ANTES DE IMPUESTOS</span>
              <span className="text-slate-900">${pyg.utilidadOperacional.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-2.5">
              <span className="font-sans text-slate-700">Provisión Impuesto de Renta (35%)</span>
              <span className="text-slate-700">-${pyg.impuestosEstimados.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>

            <div className="flex justify-between items-center px-5 py-3 bg-[#0F5132] text-white text-sm font-bold">
              <span className="font-sans">(=) UTILIDAD NETA DEL EJERCICIO</span>
              <span className="font-mono">${pyg.utilidadNeta.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. BALANCE DE COMPROBACIÓN */}
      {tipoReporte === 'comprobacion' && (
        <div 
          tabIndex={0}
          role="region"
          aria-label="Balance de comprobación de cuentas PUC"
          className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
        >
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Cuenta PUC</th>
                <th className="py-2.5 px-3">Nombre</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Saldo Inicial</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Débitos</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Créditos</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Saldo Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6] font-mono">
              {balanceComprobacion.items.map(i => (
                <tr key={i.codigo} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-2 px-3 font-bold text-slate-900 whitespace-nowrap">{i.codigo}</td>
                  <td className="py-2 px-3 font-sans text-slate-800">{i.nombre}</td>
                  <td className="py-2 px-3 text-right text-slate-500 whitespace-nowrap">${i.saldoAnterior.toLocaleString('es-CO')}</td>
                  <td className="py-2 px-3 text-right text-slate-900 whitespace-nowrap">${i.movimientoDebito.toLocaleString('es-CO')}</td>
                  <td className="py-2 px-3 text-right text-slate-900 whitespace-nowrap">${i.movimientoCredito.toLocaleString('es-CO')}</td>
                  <td className="py-2 px-3 text-right font-bold text-slate-900 whitespace-nowrap">${i.saldoFinal.toLocaleString('es-CO')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[#FAF9F6] font-bold border-t border-[#E6E3DC] text-xs">
              <tr>
                <td colSpan={3} className="py-2.5 px-3 text-right text-slate-700">SUMAS IGUALES:</td>
                <td className="py-2.5 px-3 text-right font-mono text-slate-900 whitespace-nowrap">
                  ${balanceComprobacion.totalDebitos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-slate-900 whitespace-nowrap">
                  ${balanceComprobacion.totalCreditos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* 4. LIBRO DE ACCIONISTAS & CAPITAL SOCIAL */}
      {tipoReporte === 'accionistas' && (
        <div className="space-y-3.5">
          {/* Cabecera del Libro con Botón de Descarga PDF */}
          <div className="p-3.5 rounded-[5px] bg-white border border-[#E6E3DC] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-slate-900">Libro Oficial de Accionistas &amp; Capital Social</h3>
                <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] font-bold bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]">
                  S.A.S. · Ley 1258/2008
                </span>
              </div>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Estructura de participación societaria y certificación de aportes de capital de {empresa.razonSocial}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModalAumentoAbierto(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold transition cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Registrar Compra / Aumento</span>
              </button>
              <button
                type="button"
                onClick={handleDescargarPdfAccionistas}
                disabled={generandoPdf}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-white hover:bg-[#FAF9F6] text-slate-800 border border-[#D3CEC3] font-bold transition disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                <span>{generandoPdf ? 'Generando PDF...' : 'Certificado Oficial PDF'}</span>
              </button>
            </div>
          </div>

          {/* Franja Ejecutiva de Capital Social */}
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
            <div className="bg-white p-4 flex flex-col justify-between">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Capital Suscrito y Pagado</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                ${totalCapitalPagado.toLocaleString('es-CO')}
              </div>
              <span className="text-[11px] text-[#0F5132] font-semibold mt-1 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> 100% Pagado en Efectivo / Bancos
              </span>
            </div>

            <div className="bg-white p-4 flex flex-col justify-between">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Acciones en Circulación</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                {totalAcciones.toLocaleString('es-CO')}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Acciones Ordinarias de $1.000 COP c/u
              </span>
            </div>

            <div className="bg-white p-4 flex flex-col justify-between">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Saldo Pendiente de Pago</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                ${totalSaldoPendiente.toLocaleString('es-CO')}
              </div>
              <span className="text-[11px] text-[#0F5132] font-bold mt-1 inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Paz y Salvo Total
              </span>
            </div>

            <div className="bg-white p-4 flex flex-col justify-between">
              <span className="text-slate-500 uppercase font-mono font-bold text-[10px] tracking-wider">Composición Accionaria</span>
              <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1">
                {accionistas.length} Accionistas
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                100,00% Participación Distribuida
              </span>
            </div>
          </div>

          {/* Selector de Sub-pestañas: Libro vs Historial */}
          <div className="flex items-center gap-1 border-b border-[#E6E3DC] pb-2">
            <button
              type="button"
              onClick={() => setSubTabAccionistas('libro')}
              className={`px-3 py-1.5 rounded-[4px] font-bold text-xs transition flex items-center gap-1.5 cursor-pointer ${
 subTabAccionistas === 'libro'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:bg-[#FAF9F6] hover:text-slate-900'
 }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Estructura &amp; Participación ({accionistas.length} Socios)</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTabAccionistas('historial')}
              className={`px-3 py-1.5 rounded-[4px] font-bold text-xs transition flex items-center gap-1.5 cursor-pointer ${
 subTabAccionistas === 'historial'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:bg-[#FAF9F6] hover:text-slate-900'
 }`}
            >
              <History className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Historial de Actas y Emisiones ({movimientosAccionarios.length})</span>
            </button>
          </div>

          {/* Tabla Oficial de Accionistas */}
          {subTabAccionistas === 'libro' && (
          <div className="space-y-3">
            <div className="px-4 py-2.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
                <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                  Registro Individual del Libro de Accionistas
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                Cuenta PUC: <strong className="text-slate-900">310505 · Capital Suscrito y Pagado</strong>
              </span>
            </div>

            <div 
              tabIndex={0}
              role="region"
              aria-label="Libro oficial de accionistas y aportes de capital"
              className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                  <tr>
                    <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>No.</th>
                    <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Accionista / Rol</th>
                    <th className="py-3 px-3.5 whitespace-nowrap" style={{ textWrap: 'balance' }}>Identificación</th>
                    <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Domicilio</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>No. Acciones</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Vr. Nominal</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Vr. Pagado</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Saldo Pend.</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>% Participación</th>
                    <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>Distribución</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {accionistas.map((acc, index) => (
                  <tr key={acc.id} className="hover:bg-[#FAF9F6] transition">
                    <td className="py-3 px-3 text-center font-mono text-slate-400 font-bold">{index + 1}</td>
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{acc.nombreCompleto}</div>
                      {acc.cargoRepresentacion ? (
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[9.5px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                          {acc.cargoRepresentacion}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Accionista</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-700">
                      C.C. {acc.numeroDocumento}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {acc.domicilio}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      {acc.acciones.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600">
                      ${acc.valorNominal.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      ${acc.valorPagado.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {acc.saldoPendiente === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                          <CheckCircle2 className="w-3 h-3" /> $0 (Paz y Salvo)
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold">
                          ${acc.saldoPendiente.toLocaleString('es-CO')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-extrabold text-slate-900">
                      {acc.porcentajeParticipacion.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="w-20 bg-[#FAF9F6] rounded-full h-2 mx-auto overflow-hidden">
                        <div
                          className="bg-slate-900 h-2 rounded-full"
                          style={{ width: `${acc.porcentajeParticipacion}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#FAF9F6] font-bold border-t border-[#E6E3DC] text-xs">
                <tr>
                  <td colSpan={4} className="py-3 px-3 text-right text-slate-700 uppercase tracking-wide">
                    TOTALES CONSOLIDADOS:
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 font-extrabold">
                    {totalAcciones.toLocaleString('es-CO')}
                  </td>
                  <td></td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 font-extrabold">
                    ${totalCapitalPagado.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-700 font-extrabold">
                    ${totalSaldoPendiente.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-900 font-extrabold">
                    100,00%
                  </td>
                  <td className="text-center font-mono text-[10px] text-slate-500 font-bold">100%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        )}

        {/* Historial de Emisiones, Suscripciones y Movimientos Accionarios */}
        {subTabAccionistas === 'historial' && (
          <div className="space-y-3">
            <div className="px-4 py-2.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
                <span className="font-extrabold text-slate-900 text-xs uppercase tracking-wide">
                  Historial Cronológico de Movimientos Societarios
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                Total Operaciones: <strong className="text-slate-900">{movimientosAccionarios.length}</strong>
              </span>
            </div>

            <div 
              tabIndex={0}
              role="region"
              aria-label="Historial de movimientos societarios"
              className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                  <tr>
                    <th className="py-3 px-3.5 whitespace-nowrap">Fecha</th>
                    <th className="py-3 px-3.5 whitespace-nowrap">Operación</th>
                    <th className="py-3 px-3.5">Accionista / Beneficiario</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Acciones Delta</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Acciones Total</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Total Inversión</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Pagado</th>
                    <th className="py-3 px-3.5 text-right whitespace-nowrap">Saldo Pendiente</th>
                    <th className="py-3 px-3.5">Detalle / Soporte Legal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6] font-sans">
                  {movimientosAccionarios.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400">
                        No se registran movimientos adicionales al acta de constitución inicial.
                      </td>
                    </tr>
                  ) : (
                    movimientosAccionarios.map(mov => (
                      <tr key={mov.id} className="hover:bg-[#FAF9F6] transition">
                        <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap font-bold">
                          {mov.fecha}
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          {mov.tipo === 'SUSCRIPCION_NUEVA' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Aumento de Capital
                            </span>
                          )}
                          {mov.tipo === 'NUEVO_ACCIONISTA' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              Nuevo Accionista
                            </span>
                          )}
                          {mov.tipo === 'PAGO_CUOTA' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              Abono a Saldo
                            </span>
                          )}
                          {mov.tipo === 'TRANSFERENCIA_SALIDA' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                              Cesión de Acciones
                            </span>
                          )}
                          {mov.tipo === 'CAPITALIZACION' && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                              Capitalización Utilidades
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 font-bold text-slate-900">
                          {mov.accionistaNombre}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                          +{mov.accionesDelta.toLocaleString('es-CO')}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-700 whitespace-nowrap">
                          {mov.accionesDespues.toLocaleString('es-CO')}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                          ${mov.valorTotalMovimiento.toLocaleString('es-CO')}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono text-slate-900 whitespace-nowrap">
                          ${mov.valorPagadoEnEsteMov.toLocaleString('es-CO')}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono whitespace-nowrap">
                          {mov.saldoPendienteDespues === 0 ? (
                            <span className="text-emerald-700 font-bold">$0 (Paz y Salvo)</span>
                          ) : (
                            <span className="text-amber-700 font-bold">${mov.saldoPendienteDespues.toLocaleString('es-CO')}</span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 text-[11px] max-w-xs truncate">
                          {mov.descripcion}
                          {mov.asientoContableId && (
                            <span className="ml-1 text-[10px] text-slate-400 font-mono">
                              ({mov.asientoContableId})
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal de Aumento de Capital & Nuevos Socios */}
        <ShareholderMovementModal
          abierto={modalAumentoAbierto}
          onCerrar={() => setModalAumentoAbierto(false)}
        />

          {/* Nota Legal & Respaldo Estatutario */}
          <div className="p-4 rounded-[5px] bg-[#FAF9F6] border border-[#E6E3DC] text-slate-700 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Building2 className="w-4 h-4 text-slate-700" />
              <span>Respaldo Estatutario y Representación Legal</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600">
              De conformidad con los Estatutos de Constitución por Acciones Simplificada (S.A.S.) de <strong>{empresa.razonSocial}</strong>,
              el capital suscrito de <strong>${totalCapitalPagado.toLocaleString('es-CO')} COP</strong> se encuentra totalmente pagado y
              depositado en cuentas corporativas. La Representación Legal Principal está formalmente registrada a nombre de <strong>JESÚS DAVID CANTILLO PAREJO</strong> (C.C. 1.080.022.532).
              El accionista <strong>Richard Nixon Acosta Almarales</strong> y demás accionistas se encuentran a paz y salvo con saldo pendiente de $0 COP.
            </p>
          </div>
        </div>
      )}
      {/* 5. PROYECCIÓN 60/40 & LIQUIDEZ POR PARTICIPACIÓN ACCIONARIA */}
      {tipoReporte === 'proyeccion' && (
        <ProfitProjectionPanel />
      )}
    </div>
  );
};
