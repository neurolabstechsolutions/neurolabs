import React, { useMemo, useState } from 'react';
import {
  Presentation,
  ShieldCheck,
  Search,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Paperclip,
  PieChart,
  Users,
  FileCheck2,
  Scale,
  Maximize2,
  Minimize2,
  X,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { ACCIONISTAS_INICIALES } from '../../db/initialData';
import { calcularBalanceGeneral, calcularEstadoResultados } from '../../services/accounting/reports';
import { ejecutarPeritajeFinanciero, TrazabilidadMovimientoPericial } from '../../services/accounting/financialForensics';
import { generarPdfBalanceYPyG } from '../../services/pdf/financialStatementsPdf';
import { generarPdfActaYDossierAsamblea } from '../../services/pdf/assemblyReportPdf';
import { generarPdfBalanceRealAsamblea } from '../../services/pdf/realBalanceAssemblyPdf';
import { ProfitProjectionPanel } from '../accounting/ProfitProjectionPanel';

export const AssemblyAndForensicsView: React.FC = () => {
  const { state, guardarActaAsamblea, eliminarActaAsamblea, sincronizarConSupabase } = useAppStore();
  const { puc = [], asientos = [], actasAsamblea = [], supabaseConfig, empresa } = state;
  const accionistas = state.accionistas && state.accionistas.length > 0 ? state.accionistas : ACCIONISTAS_INICIALES;

  const [subTab, setSubTab] = useState<'indicadores' | 'peritaje' | 'proyeccion' | 'acta'>('indicadores');
  const [modoProyeccion, setModoProyeccion] = useState(false);
  const [pctEmpresa, setPctEmpresa] = useState(60);
  const [generandoPdf, setGenerandoPdf] = useState(false);

  // Filtros Peritaje
  const [busquedaPerito, setBusquedaPerito] = useState('');
  const [filtroClasif, setFiltroClasif] = useState<'TODOS' | 'DIAN' | 'INTERNO' | 'SIN_SOPORTE'>('TODOS');
  const [itemInspeccion, setItemInspeccion] = useState<TrazabilidadMovimientoPericial | null>(null);
  const [soporteModal, setSoporteModal] = useState<{ url: string; nombre: string } | null>(null);

  // Datos Acta de Asamblea
  const repLegal = accionistas.find((a) => a.cargoRepresentacion?.toLowerCase().includes('representante')) || accionistas[0];
  const [numeroActa, setNumeroActa] = useState('001-2026');
  const [tipoReunion, setTipoReunion] = useState<'ORDINARIA' | 'EXTRAORDINARIA'>('ORDINARIA');
  const [fechaActa, setFechaActa] = useState(new Date().toISOString().split('T')[0]);
  const [horaActa, setHoraActa] = useState('09:00 AM');
  const [ciudadActa, setCiudadActa] = useState(`${empresa.ciudad}, ${empresa.departamento}`);
  const [presidenteNombre, setPresidenteNombre] = useState(repLegal?.nombreCompleto || 'Jesús David Cantillo Parejo');
  const [secretarioNombre, setSecretarioNombre] = useState(accionistas[1]?.nombreCompleto || 'Secretario Ad-Hoc');
  const [contadorNombre, setContadorNombre] = useState('Contador Público');
  const [tarjetaContador, setTarjetaContador] = useState('');
  const [presentesIds, setPresentesIds] = useState<string[]>(() => accionistas.map((a) => a.id));
  const [observacionesActa, setObservacionesActa] = useState(
    'La Asamblea General de Accionistas aprueba por unanimidad los Estados Financieros de propósito general, el dictamen de auditoría interna y la política de retención empresarial del 60% y distribución de utilidades del 40% conforme a la participación accionaria.'
  );

  const stateConAccionistas = useMemo(() => ({ ...state, accionistas }), [state, accionistas]);

  const balGeneral = useMemo(() => calcularBalanceGeneral(puc, asientos), [puc, asientos]);
  const pyg = useMemo(() => calcularEstadoResultados(puc, asientos), [puc, asientos]);
  const diagnostico = useMemo(
    () => ejecutarPeritajeFinanciero(stateConAccionistas, pctEmpresa, 0, 0),
    [stateConAccionistas, pctEmpresa]
  );

  const { indicadores, proyeccion6040, hallazgos, puntajeIntegridadPct, dictamenGeneral, trazabilidadMovimientos } = diagnostico;

  const trazabilidadFiltrada = trazabilidadMovimientos.filter((t) => {
    const q = busquedaPerito.toLowerCase();
    const matchText =
      !q ||
      t.documento.toLowerCase().includes(q) ||
      t.tercero.toLowerCase().includes(q) ||
      t.concepto.toLowerCase().includes(q) ||
      t.cuentaPuc.toLowerCase().includes(q);
    if (!matchText) return false;
    if (filtroClasif === 'DIAN') return t.clasificacion === 'Operacional DIAN';
    if (filtroClasif === 'INTERNO') return t.clasificacion !== 'Operacional DIAN';
    if (filtroClasif === 'SIN_SOPORTE') return !t.tieneSoporte;
    return true;
  });

  const togglePresente = (id: string) => {
    setPresentesIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalAccionesEmp = accionistas.reduce((s, a) => s + Number(a.acciones || 0), 0);
  const accionesPresentes = accionistas
    .filter((a) => presentesIds.includes(a.id))
    .reduce((s, a) => s + Number(a.acciones || 0), 0);
  const quorumPct = totalAccionesEmp > 0 ? (accionesPresentes / totalAccionesEmp) * 100 : 100;

  const handleDescargarEstadosPdf = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfBalanceYPyG(empresa, balGeneral, pyg, tarjetaContador, contadorNombre);
      pdf.save(`Estados_Financieros_Certificados_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Error generando Balance/PyG PDF:', e);
      alert('No se pudo generar el PDF certificado.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarBalanceRealAsamblea = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfBalanceRealAsamblea(stateConAccionistas);
      pdf.save(`Informe_Balance_Real_Asamblea_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Error generando Informe de Balance Real:', e);
      alert('No se pudo generar el Informe Financiero de Balance Real.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarActaAsamblea = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      setGenerandoPdf(true);
      const actaRegistro = {
        id: `acta-${numeroActa.replace(/[^a-zA-Z0-9_-]/g, '')}-${fechaActa}`,
        numeroActa,
        tipoReunion,
        fecha: fechaActa,
        hora: horaActa,
        ciudad: ciudadActa,
        presidenteNombre,
        secretarioNombre,
        contadorNombre,
        tarjetaProfesionalContador: tarjetaContador,
        quorumPct: Number(quorumPct.toFixed(2)),
        puntajeIntegridadPct,
        dictamenGeneral,
        utilidadNetaDistribuible: proyeccion6040.utilidadNetaDistribuible,
        liquidezNetaDisponible: proyeccion6040.liquidezNetaDisponible,
        porcentajeEmpresa: pctEmpresa,
        porcentajeSocios: 100 - pctEmpresa,
        accionistasPresentesIds: presentesIds,
        observaciones: observacionesActa,
        creadoEn: new Date().toISOString(),
      };
      guardarActaAsamblea(actaRegistro);
      if (supabaseConfig?.conectado) {
        sincronizarConSupabase('SUBIR').catch(() => undefined);
      }

      const pdf = await generarPdfActaYDossierAsamblea(
        empresa,
        accionistas,
        diagnostico,
        balGeneral,
        pyg,
        {
          numeroActa,
          tipoReunion,
          fecha: fechaActa,
          hora: horaActa,
          ciudad: ciudadActa,
          presidenteNombre,
          secretarioNombre,
          contadorNombre,
          tarjetaProfesionalContador: tarjetaContador,
          accionistasPresentesIds: presentesIds,
          observacionesAdicionales: observacionesActa,
        }
      );
      pdf.save(`Acta_Asamblea_${numeroActa}_Peritaje_${empresa.sigla}.pdf`);
    } catch (err) {
      console.error('Error generando Acta de Asamblea PDF:', err);
      alert('No se pudo generar el Acta de Asamblea y Dossier Pericial.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  // Valores para gráficas SVG / barras
  const maxPyG = Math.max(
    1,
    proyeccion6040.totalIngresos,
    proyeccion6040.totalCostosYGastos,
    Math.abs(proyeccion6040.utilidadNetaDistribuible)
  );
  const totalCajaBancos = Math.max(1, indicadores.disponibleTesoreria);

  return (
    <div
      className={`space-y-5 text-xs text-slate-900 ${
 modoProyeccion ? 'bg-[#FAF9F6] p-4 sm:p-6 rounded-[5px] border-2 border-slate-900 shadow-2xl' : ''
 }`}
    >
      {/* Barra Superior Ejecutiva de Asamblea y Peritaje */}
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setSubTab('indicadores')}
            className={`px-3 py-2 rounded-[4px] font-bold transition flex items-center gap-1.5 ${
 subTab === 'indicadores' ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Indicadores & Gráficas</span>
          </button>
          <button
            onClick={() => setSubTab('peritaje')}
            className={`px-3 py-2 rounded-[4px] font-bold transition flex items-center gap-1.5 ${
 subTab === 'peritaje' ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
          >
            <Scale className="w-3.5 h-3.5 text-amber-500" />
            <span>Peritaje & Auditoría</span>
            <span
              className={`px-1.5 py-0.2 rounded-[4px] text-[9.5px] font-bold font-mono ${
 diagnostico.criticas > 0
 ? 'bg-rose-600 text-white'
 : diagnostico.advertencias > 0
 ? 'bg-amber-500 text-white'
 : 'bg-emerald-600 text-white'
 }`}
            >
              {puntajeIntegridadPct}%
            </span>
          </button>
          <button
            onClick={() => setSubTab('proyeccion')}
            className={`px-3 py-1.5 rounded-[4px] font-bold transition-colors flex items-center gap-1.5 ${
 subTab === 'proyeccion' ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
          >
            <PieChart className="w-3.5 h-3.5 text-emerald-400" />
            <span>Proyección 60/40 & Estados</span>
          </button>
          <button
            onClick={() => setSubTab('acta')}
            className={`px-3 py-1.5 rounded-[4px] font-bold transition-colors flex items-center gap-1.5 ${
 subTab === 'acta' ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Acta de Asamblea (PDF)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setModoProyeccion((v) => !v)}
            className={`px-3 py-1.5 rounded-[4px] font-bold border transition-colors flex items-center gap-1.5 text-[11px] ${
 modoProyeccion
 ? 'bg-[#0F5132] text-white border-[#0F5132]'
 : 'bg-white text-slate-700 border-[#D3CEC3] hover:bg-[#EFECE6]'
 }`}
          >
            {modoProyeccion ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{modoProyeccion ? 'Salir Modo Proyección' : 'Modo Proyección TV'}</span>
          </button>
          <button
            onClick={handleDescargarEstadosPdf}
            disabled={generandoPdf}
            className="px-3 py-1.5 bg-white hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] font-bold flex items-center gap-1.5 transition-colors text-[11px] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Balance & PyG PDF</span>
          </button>
          <button
            onClick={handleDescargarBalanceRealAsamblea}
            disabled={generandoPdf}
            className="px-3 py-1.5 bg-white hover:bg-[#EFECE6] text-[#0F5132] border border-[#0F5132]/40 rounded-[4px] font-bold flex items-center gap-1.5 transition-colors text-[11px] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Balance Real & Sustentación (PDF)</span>
          </button>
          <button
            onClick={() => handleDescargarActaAsamblea()}
            disabled={generandoPdf}
            className="px-3 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center gap-1.5 transition-colors text-[11px] disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Acta + Dossier Completo</span>
          </button>
        </div>
      </div>

      {/* =========================================================
          SUB-VISTA 1: INDICADORES GERENCIALES & GRÁFICAS ASAMBLEA
          ========================================================= */}
      {subTab === 'indicadores' && (
        <div className="space-y-5">
          {/* Franja Ejecutiva de 6 Indicadores NIIF Clave */}
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px">
            <div className="bg-white p-4 sm:p-5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Liquidez Total en Tesorería
              </span>
              <div className={`font-bold font-mono tabular-nums text-[#0F5132] mt-1 ${modoProyeccion ? 'text-3xl' : 'text-2xl'}`}>
                ${indicadores.disponibleTesoreria.toLocaleString('es-CO')}
              </div>
              <p className="text-[10.5px] text-slate-500 mt-1 font-mono tabular-nums">
                Caja Gral ${indicadores.cajaGeneral.toLocaleString('es-CO')} • C. Menor ${indicadores.cajaMenor.toLocaleString('es-CO')} • Bancos ${indicadores.bancos.toLocaleString('es-CO')}
              </p>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Capital de Trabajo Neto & Razón Corriente
              </span>
              <div className={`font-bold font-mono tabular-nums text-slate-900 mt-1 ${modoProyeccion ? 'text-3xl' : 'text-2xl'}`}>
                ${indicadores.capitalTrabajoNeto.toLocaleString('es-CO')}
              </div>
              <p className="text-[10.5px] text-slate-600 mt-1">
                Razón Corriente:{' '}
                <strong className="font-mono text-slate-900">
                  {indicadores.razonCorriente !== null ? `${indicadores.razonCorriente}x` : 'Sin Pasivo Exigible (Solidez Total)'}
                </strong>
              </p>
            </div>

            <div className="bg-white p-4 sm:p-5">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Patrimonio Total & Dictamen Pericial
              </span>
              <div className={`font-bold font-mono text-slate-900 mt-1 ${modoProyeccion ? 'text-3xl' : 'text-2xl'}`}>
                ${balGeneral.totalPatrimonio.toLocaleString('es-CO')}
              </div>
              <p className="text-[10.5px] text-slate-600 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Solidez <strong>{indicadores.solidezPatrimonialPct}%</strong> • Integridad <strong>{puntajeIntegridadPct}%</strong>
                </span>
              </p>
            </div>
          </div>

          {/* Segunda Franja: Márgenes & Endeudamiento */}
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[#E6E3DC]">
            <div className="p-3.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Margen Bruto</span>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{indicadores.margenBrutoPct}%</div>
            </div>
            <div className="p-3.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Margen Operacional</span>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{indicadores.margenOperacionalPct}%</div>
            </div>
            <div className="p-3.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Margen Neto</span>
              <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">{indicadores.margenNetoPct}%</div>
            </div>
            <div className="p-3.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Endeudamiento</span>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{indicadores.nivelEndeudamientoPct}%</div>
            </div>
            <div className="p-3.5 col-span-2 lg:col-span-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">ROE (Retorno Pat.)</span>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{indicadores.roePatrimonioPct}%</div>
            </div>
          </div>

          {/* Gráficas Visuales para Proyección en Asamblea */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Gráfica 1: Ingresos vs Costos/Gastos vs Utilidad */}
            <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 uppercase text-[11px]">
                  1. Desempeño Ingresos vs Gastos
                </h4>
                <TrendingUp className="w-4 h-4 text-slate-500" />
              </div>
              <div className="space-y-3 pt-1">
                {[
                  { label: 'Ingresos Totales', val: proyeccion6040.totalIngresos, color: 'bg-emerald-600' },
                  { label: 'Costos y Gastos Totales', val: proyeccion6040.totalCostosYGastos, color: 'bg-rose-500' },
                  {
                    label: 'Utilidad Neta Distribuible',
                    val: Math.max(0, proyeccion6040.utilidadNetaDistribuible),
                    color: 'bg-slate-900',
                  },
                ].map((bar) => {
                  const widthPct = Math.max(bar.val > 0 ? 4 : 0, Math.round((bar.val / maxPyG) * 100));
                  return (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">{bar.label}</span>
                        <span className="font-mono font-bold text-slate-900">${bar.val.toLocaleString('es-CO')}</span>
                      </div>
                      <div className="w-full h-2.5 bg-[#FAF9F6] rounded-[4px] overflow-hidden">
                        <div className={`h-full rounded-[4px] transition-all ${bar.color}`} style={{ width: `${widthPct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gráfica 2: Composición de Liquidez (Cajas y Bancos) */}
            <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 uppercase text-[11px]">
                  2. Distribución de Liquidez Real
                </h4>
                <Wallet className="w-4 h-4 text-slate-500" />
              </div>
              <div className="space-y-3 pt-1">
                {[
                  { label: '111005 • Bancos Nacionales', val: indicadores.bancos, color: 'bg-slate-900' },
                  { label: '110505 • Caja General', val: indicadores.cajaGeneral, color: 'bg-emerald-600' },
                  { label: '110510 • Caja Menor', val: indicadores.cajaMenor, color: 'bg-amber-500' },
                ].map((item) => {
                  const pct = indicadores.disponibleTesoreria > 0 ? Math.round((item.val / totalCajaBancos) * 100) : 0;
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-semibold text-slate-700">{item.label}</span>
                        <span className="font-mono font-bold text-slate-900">
                          ${item.val.toLocaleString('es-CO')} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-[#FAF9F6] rounded-[4px] overflow-hidden">
                        <div className={`h-full rounded-[4px] transition-all ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gráfica 3: Reparto Estatutario 60/40 y Participación */}
            <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-slate-900 uppercase text-[11px]">
                  3. Participación & Política {pctEmpresa}/{100 - pctEmpresa}
                </h4>
                <Users className="w-4 h-4 text-slate-500" />
              </div>
              <div className="w-full h-4 rounded-[4px] overflow-hidden flex border border-[#E6E3DC]">
                <div
                  className="bg-slate-900 text-white text-[9.5px] font-bold flex items-center justify-center"
                  style={{ width: `${pctEmpresa}%` }}
                >
                  Empresa {pctEmpresa}%
                </div>
                <div
                  className="bg-emerald-600 text-white text-[9.5px] font-bold flex items-center justify-center"
                  style={{ width: `${100 - pctEmpresa}%` }}
                >
                  Socios {100 - pctEmpresa}%
                </div>
              </div>
              <div className="space-y-2 pt-1">
                {proyeccion6040.reparticionSocios.map((s) => (
                  <div key={s.accionistaId} className="space-y-0.5">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="font-semibold text-slate-800 truncate max-w-[165px]">{s.nombreCompleto}</span>
                      <span className="font-mono font-bold text-slate-900">{s.porcentajeParticipacion}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#FAF9F6] rounded-full overflow-hidden">
                      <div className="h-full bg-slate-800 rounded-[4px]" style={{ width: `${s.porcentajeParticipacion}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-VISTA 2: PERITAJE CONTABLE & AUDITORÍA FORENSE
          ========================================================= */}
      {subTab === 'peritaje' && (
        <div className="space-y-5">
          {/* Dictamen Pericial General */}
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`w-12 h-12 rounded-[5px] flex items-center justify-center shrink-0 font-mono font-extrabold text-sm ${
 diagnostico.criticas > 0
 ? 'bg-rose-50 text-rose-700 border border-rose-200'
 : diagnostico.advertencias > 0
 ? 'bg-amber-50 text-amber-800 border border-amber-200'
 : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
 }`}
              >
                {puntajeIntegridadPct}%
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Dictamen Automático de Peritaje Contable
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold border ${
 diagnostico.criticas > 0
 ? 'bg-rose-50 text-rose-800 border-rose-200'
 : diagnostico.advertencias > 0
 ? 'bg-amber-50 text-amber-900 border-amber-200'
 : 'bg-emerald-50 text-emerald-800 border-emerald-200'
 }`}
                  >
                    {dictamenGeneral}
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900 mt-1">
                  {diagnostico.aprobadas} pruebas aprobadas • {diagnostico.advertencias} advertencias menores • {diagnostico.criticas} hallazgos críticos
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Revisión en vivo de partida doble, ecuación patrimonial, saldos de caja/bancos, soportes digitales, capital social y cumplimiento DIAN.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleDescargarActaAsamblea()}
              disabled={generandoPdf}
              className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center gap-1.5 text-xs shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Dictamen Pericial PDF</span>
            </button>
          </div>

          {/* Matriz de 8 Pruebas Periciales */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {hallazgos.map((h) => (
              <div
                key={h.id}
                className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  {h.estado === 'APROBADO' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : h.estado === 'ADVERTENCIA' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-1.5 py-0.2 rounded bg-[#FAF9F6] text-[9.5px] font-bold text-slate-600">
                        {h.categoria}
                      </span>
                      <h4 className="font-bold text-slate-900 text-xs">{h.titulo}</h4>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{h.detalle}</p>
                  </div>
                </div>
                {h.valorReferencia && (
                  <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E6E3DC] font-mono text-[10px] font-bold text-slate-800 shrink-0">
                    {h.valorReferencia}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Inspector Forense de Trazabilidad Contable & Soportes */}
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] overflow-hidden">
            <div className="p-4 border-b border-[#E6E3DC] bg-[#FAF9F6] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase">
                  Inspector Forense de Movimientos, Asientos y Soportes
                </h4>
                <p className="text-[10.5px] text-slate-500">
                  Audita cualquier comprobante (`RC`, `ACT`, `TR`, `CE`), su partida doble y evidencia adjunta (foto/PDF)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-white border border-[#E6E3DC] p-1 rounded-[4px]">
                  {[
                    { id: 'TODOS', label: 'Todos' },
                    { id: 'DIAN', label: 'DIAN' },
                    { id: 'INTERNO', label: 'Internos' },
                    { id: 'SIN_SOPORTE', label: 'Sin Soporte' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFiltroClasif(f.id as any)}
                      className={`px-2 py-1 rounded text-[10.5px] font-bold transition ${
 filtroClasif === f.id ? 'bg-[#0F5132] text-white' : 'text-slate-600 hover:bg-[#EFECE6]'
 }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    type="search"
                    value={busquedaPerito}
                    onChange={(e) => setBusquedaPerito(e.target.value)}
                    placeholder="Filtrar comprobante, tercero o PUC..."
                    className="pl-8 pr-3 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#FAF9F6] text-slate-700 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                  <tr>
                    <th className="py-2.5 px-3">Documento</th>
                    <th className="py-2.5 px-3">Fecha</th>
                    <th className="py-2.5 px-3">Clasificación</th>
                    <th className="py-2.5 px-3">Tercero</th>
                    <th className="py-2.5 px-3">Cuentas PUC</th>
                    <th className="py-2.5 px-3 text-center">Auditoría</th>
                    <th className="py-2.5 px-3 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {trazabilidadFiltrada.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No hay movimientos que coincidan con el filtro pericial actual.
                      </td>
                    </tr>
                  ) : (
                    trazabilidadFiltrada.map((t) => (
                      <tr key={t.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{t.documento}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">{t.fecha}</td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]">
                            {t.clasificacion}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{t.tercero}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{t.cuentaPuc}</td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => setItemInspeccion(t)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px] font-bold hover:bg-black"
                              title="Inspeccionar asiento contable y detalle completo"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Asiento</span>
                            </button>
                            {t.movimientoOriginal?.soporteUrl ? (
                              <button
                                onClick={() =>
                                  setSoporteModal({
                                    url: t.movimientoOriginal!.soporteUrl!,
                                    nombre: t.movimientoOriginal!.soporteNombre || 'Soporte',
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold"
                              >
                                <Paperclip className="w-3 h-3" />
                                <span>Soporte</span>
                              </button>
                            ) : (
                              <span className="text-[10px] text-amber-700 font-semibold">Sin archivo</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ${t.valor.toLocaleString('es-CO')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-VISTA 3: PROYECCIÓN 60/40 & ESTADOS CERTIFICADOS
          ========================================================= */}
      {subTab === 'proyeccion' && (
        <div className="space-y-5">
          <ProfitProjectionPanel
            porcentajeEmpresaInicial={pctEmpresa}
            onChangePolitica={(emp) => setPctEmpresa(emp)}
          />
          <div className="p-4 bg-white border border-[#E6E3DC] rounded-[5px] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-extrabold text-slate-900">
                Estados Financieros Certificados (Art. 37 Ley 222 de 1995)
              </h4>
              <p className="text-[11px] text-slate-500">
                Descarga el Balance General y Estado de Resultados Integral con espacio oficial para Representante Legal y Contador Público ({balGeneral.ecuacionBalanceada ? 'Balance Cuadrado' : 'Revisar Ecuación'}).
              </p>
            </div>
            <button
              onClick={handleDescargarEstadosPdf}
              disabled={generandoPdf}
              className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center gap-2 text-xs shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Descargar Balance & PyG Certificado (PDF)</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          SUB-VISTA 4: GENERADOR DE ACTA DE ASAMBLEA DE ACCIONISTAS
          ========================================================= */}
      {subTab === 'acta' && (
        <form onSubmit={handleDescargarActaAsamblea} className="bg-white border border-[#E6E3DC] rounded-[5px] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E6E3DC] pb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Generador Oficial de Acta de Asamblea General de Accionistas + Dossier Pericial
              </h3>
              <p className="text-[11px] text-slate-500">
                Genera un PDF completo con quórum real ({quorumPct.toFixed(2)}%), indicadores NIIF, dictamen pericial, repartición {pctEmpresa}/{100 - pctEmpresa} y firmas de todos los socios.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-[4px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono font-bold text-[11px]">
              Quórum: {quorumPct.toFixed(2)}%
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">N° de Acta *</label>
              <input
                type="text"
                value={numeroActa}
                onChange={(e) => setNumeroActa(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipo de Asamblea</label>
              <select
                value={tipoReunion}
                onChange={(e) => setTipoReunion(e.target.value as 'ORDINARIA' | 'EXTRAORDINARIA')}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
              >
                <option value="ORDINARIA">Reunión Ordinaria de Accionistas</option>
                <option value="EXTRAORDINARIA">Reunión Extraordinaria</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Ciudad / Lugar</label>
              <input
                type="text"
                value={ciudadActa}
                onChange={(e) => setCiudadActa(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha Reunión *</label>
              <input
                type="date"
                value={fechaActa}
                onChange={(e) => setFechaActa(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Hora</label>
              <input
                type="text"
                value={horaActa}
                onChange={(e) => setHoraActa(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Presidente de la Asamblea</label>
              <input
                type="text"
                value={presidenteNombre}
                onChange={(e) => setPresidenteNombre(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Secretario de la Asamblea</label>
              <input
                type="text"
                value={secretarioNombre}
                onChange={(e) => setSecretarioNombre(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nombre del Contador Público</label>
              <input
                type="text"
                value={contadorNombre}
                onChange={(e) => setContadorNombre(e.target.value)}
                placeholder="Nombre completo del Contador"
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tarjeta Profesional (T.P.) Contador</label>
              <input
                type="text"
                value={tarjetaContador}
                onChange={(e) => setTarjetaContador(e.target.value)}
                placeholder="Ej: 129840-T"
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
              />
            </div>
          </div>

          {/* Control de Quórum por Accionista */}
          <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-2">
            <label className="block font-bold text-slate-800 text-[11px] uppercase">
              Verificación de Quórum (Marca los Accionistas Presentes):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {accionistas.map((acc) => {
                const checked = presentesIds.includes(acc.id);
                return (
                  <label
                    key={acc.id}
                    className={`flex items-center gap-2 p-2.5 rounded-[4px] border cursor-pointer transition ${
 checked ? 'bg-white border-slate-900' : 'bg-white/60 border-[#E6E3DC] opacity-70'
 }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePresente(acc.id)}
                      className="rounded text-slate-900"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{acc.nombreCompleto}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {acc.acciones.toLocaleString('es-CO')} acc. ({acc.porcentajeParticipacion}%)
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Proposiciones, Aprobaciones y Constancias de la Asamblea
            </label>
            <textarea
              rows={3}
              value={observacionesActa}
              onChange={(e) => setObservacionesActa(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-800"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={generandoPdf}
              className="px-5 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center gap-2 text-xs disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{generandoPdf ? 'Generando Dossier...' : 'Guardar en BD & Generar Acta + Dossier (PDF)'}</span>
            </button>
          </div>

          {actasAsamblea.length > 0 && (
            <div className="pt-4 border-t border-[#E6E3DC] space-y-2.5">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase">
                Actas de Asamblea Guardadas en Base de Datos ({actasAsamblea.length})
              </h4>
              <div className="space-y-2">
                {actasAsamblea.map((a) => (
                  <div key={a.id} className="p-3 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 font-mono">
                        Acta No. {a.numeroActa} • {a.tipoReunion} ({a.fecha})
                      </div>
                      <div className="text-[10.5px] text-slate-600">
                        Quórum: <strong>{a.quorumPct}%</strong> • Integridad Pericial: <strong>{a.puntajeIntegridadPct}% ({a.dictamenGeneral})</strong> • Reparto {a.porcentajeEmpresa}/{a.porcentajeSocios}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar registro del Acta #${a.numeroActa}?`)) eliminarActaAsamblea(a.id);
                      }}
                      className="text-rose-600 hover:text-rose-800 text-[11px] font-bold px-2 py-1"
                    >
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      {/* MODAL INSPECCIÓN DE ASIENTO PERICIAL */}
      {itemInspeccion && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-2xl shadow-2xl overflow-hidden text-xs">
            <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  Inspección Pericial: {itemInspeccion.documento} ({itemInspeccion.clasificacion})
                </h4>
                <p className="text-[10.5px] text-slate-500">
                  {itemInspeccion.fecha} • {itemInspeccion.tercero} • {itemInspeccion.concepto}
                </p>
              </div>
              <button onClick={() => setItemInspeccion(null)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {itemInspeccion.asientoOriginal ? (
                <table className="w-full text-left text-xs border border-[#E6E3DC] rounded-[4px] overflow-hidden">
                  <thead className="bg-[#FAF9F6] text-slate-700 uppercase text-[10px] font-bold">
                    <tr>
                      <th className="py-2 px-3">PUC</th>
                      <th className="py-2 px-3">Cuenta</th>
                      <th className="py-2 px-3">Detalle</th>
                      <th className="py-2 px-3 text-right">Débito</th>
                      <th className="py-2 px-3 text-right">Crédito</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE6] font-mono">
                    {itemInspeccion.asientoOriginal.lineas.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 px-3 font-bold text-slate-900">{l.cuentaCodigo}</td>
                        <td className="py-2 px-3 font-sans">{l.cuentaNombre}</td>
                        <td className="py-2 px-3 font-sans text-slate-500">{l.detalle}</td>
                        <td className="py-2 px-3 text-right">{l.debito > 0 ? `$${l.debito.toLocaleString('es-CO')}` : '-'}</td>
                        <td className="py-2 px-3 text-right">{l.credito > 0 ? `$${l.credito.toLocaleString('es-CO')}` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-[4px] text-amber-900">
                  No se encontró asiento contable vinculado directamente a este comprobante.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL VISOR DE SOPORTE ADJUNTO */}
      {soporteModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[5px] max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-3.5 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <span className="font-bold text-slate-900 truncate">{soporteModal.nombre}</span>
              <button onClick={() => setSoporteModal(null)} className="text-slate-500 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-[#FAF9F6] min-h-[300px]">
              {soporteModal.url.startsWith('data:application/pdf') ? (
                <iframe src={soporteModal.url} className="w-full h-[65vh] rounded border" title={soporteModal.nombre} />
              ) : (
                <img src={soporteModal.url} alt={soporteModal.nombre} className="max-h-[70vh] object-contain rounded" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
