import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Plus,
  Trash2,
  Download,
  Save,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Calculator,
  ShieldCheck,
  Package,
  RefreshCw,
  ArrowDownRight,
  ArrowUpRight,
  Cloud,
  FileSpreadsheet,
  Award,
  Layers
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { EscenarioSimulador, ItemSimuladorInversion, MovimientoTesoreria } from '../../types';
import {
  simularInversionYAhorro,
  compararEstrategiasEscenario,
  analizarUnitEconomics,
  generarDictamenProyeccion,
} from '../../services/accounting/investmentSimulator';
import { generarPdfPlanInversionYAhorro } from '../../services/pdf/investmentPlanPdf';

const ESCENARIO_BASE_PAPELERIA: EscenarioSimulador = {
  id: 'proj-papeleria-base',
  nombre: 'Proyecto Papelería (Compras & Participación)',
  fechaCreacion: new Date().toISOString().split('T')[0],
  frecuencia: 'MENSUAL',
  numeroPeriodos: 6,
  gastoOperativoPeriodo: 0,
  porcentajeAhorro: 25,
  aplicarRegla6040: true,
  estrategiaCrecimiento: 'REINVERSION_INCREMENTO',
  porcentajeIncrementoPeriodo: 10,
  porcentajeReinversionUtilidad: 35,
  modoGastosOperativos: 'AUTOMATICO',
  porcentajeGastoVariableVenta: 4,
  usarGastosRealesContabilidad: true,
  porcentajeProrrateoGastoFijo: 20,
  items: [
    {
      id: 'it-1',
      nombre: 'Lote Papelería (Resmas, Útiles, Tintas y Copias)',
      tipoItem: 'REVENTA',
      cantidadCompra: 30,
      costoUnitarioCompra: 25000,
      gastosAdicionalesCompra: 30000,
      precioVentaUnidad: 42000,
      unidadesPorPeriodo: 10,
    },
  ],
};

const ESCENARIO_EQUIPO_PRODUCTIVO: EscenarioSimulador = {
  id: 'proj-equipo-base',
  nombre: 'Equipo Productivo (Impresoras / Servicios)',
  fechaCreacion: new Date().toISOString().split('T')[0],
  frecuencia: 'MENSUAL',
  numeroPeriodos: 12,
  gastoOperativoPeriodo: 0,
  porcentajeAhorro: 30,
  aplicarRegla6040: true,
  estrategiaCrecimiento: 'CRECIMIENTO_VENTAS',
  porcentajeIncrementoPeriodo: 5,
  porcentajeReinversionUtilidad: 0,
  modoGastosOperativos: 'AUTOMATICO',
  porcentajeGastoVariableVenta: 8,
  usarGastosRealesContabilidad: true,
  porcentajeProrrateoGastoFijo: 25,
  items: [
    {
      id: 'it-eq-1',
      nombre: 'Impresora Multifuncional Producción',
      tipoItem: 'EQUIPO_PRODUCTIVO',
      cantidadCompra: 1,
      costoUnitarioCompra: 950000,
      gastosAdicionalesCompra: 50000,
      precioVentaUnidad: 650000,
      unidadesPorPeriodo: 1,
    },
  ],
};

export const InvestmentSimulatorView: React.FC = () => {
  const {
    state,
    guardarEscenarioSimulador,
    eliminarEscenarioSimulador,
    registrarMovimientoTesoreria,
    registrarVentaRapida,
    sincronizarConSupabase,
  } = useAppStore();

  const {
    asientos = [],
    gastosCajaMenor = [],
    movimientosTesoreria = [],
    ventasRapidas = [],
    escenariosSimulador = [],
    empresa,
    supabaseConfig,
  } = state;

  const [escenario, setEscenario] = useState<EscenarioSimulador>(() => {
    if (escenariosSimulador.length > 0) return escenariosSimulador[0];
    return {
      ...ESCENARIO_BASE_PAPELERIA,
      id: `proj-${Date.now()}`,
    };
  });
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [periodoHover, setPeriodoHover] = useState<number | null>(null);

  // Formulario Real A: Compra Real de Inversión (Descuenta Caja / Banco + Asiento PUC)
  const [mostrarCompraReal, setMostrarCompraReal] = useState(false);
  const [compraProveedor, setCompraProveedor] = useState('');
  const [compraConcepto, setCompraConcepto] = useState('');
  const [compraValor, setCompraValor] = useState<number>(0);
  const [compraOrigen, setCompraOrigen] = useState<'110510' | '110505' | '111005'>('110510');
  const [compraDestinoPuc, setCompraDestinoPuc] = useState<'1435' | '152405' | '519530'>('1435');

  // Formulario Real B: Reportar Ganancia / Ingreso Real (%) hacia la Empresa
  const [mostrarIngresoReal, setMostrarIngresoReal] = useState(false);
  const [ingConcepto, setIngConcepto] = useState('');
  const [ingValorBase, setIngValorBase] = useState<number>(0);
  const [ingPorcentajeEmpresa, setIngPorcentajeEmpresa] = useState<number>(30);
  const [ingCuentaCaja, setIngCuentaCaja] = useState<'110510' | '110505'>('110510');
  const [ingCuentaPuc, setIngCuentaPuc] = useState<'429505' | '417515'>('429505');

  // Liquidez real actual en Caja General (110505) + Caja Menor (110510) + Bancos (1110)
  const liquidezActual = useMemo(() => {
    let cajaGral = 0;
    let cajaMenor = 0;
    let bancos = 0;
    asientos.forEach((a) => {
      (a.lineas || []).forEach((l) => {
        const deb = Number(l.debito) || 0;
        const cred = Number(l.credito) || 0;
        if (l.cuentaCodigo?.startsWith('110505')) cajaGral += deb - cred;
        else if (l.cuentaCodigo?.startsWith('110510')) cajaMenor += deb - cred;
        else if (l.cuentaCodigo?.startsWith('1110')) bancos += deb - cred;
      });
    });
    const valesPend = gastosCajaMenor
      .filter((g) => g.estado === 'PENDIENTE_REEMBOLSO')
      .reduce((s, g) => s + Number(g.valor || 0), 0);
    return Math.max(0, cajaGral + Math.max(0, cajaMenor - valesPend) + bancos);
  }, [asientos, gastosCajaMenor]);

  // Promedio mensual REAL de gastos administrativos (PUC 51xx excluyendo nómina/depreciación + vales pendientes)
  const gastoRealMensualPuc51 = useMemo(() => {
    const porMes = new Map<string, number>();
    asientos.forEach((a) => {
      if (a.origenTipo === 'CIERRE_ANUAL') return;
      const mes = (a.fecha || '').slice(0, 7) || 'actual';
      let sum = 0;
      (a.lineas || []).forEach((l) => {
        if (l.cuentaCodigo?.startsWith('51') && !l.cuentaCodigo.startsWith('5160')) {
          sum += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        }
      });
      if (sum > 0) {
        porMes.set(mes, (porMes.get(mes) || 0) + sum);
      }
    });
    const valesPendMes = gastosCajaMenor
      .filter((g) => g.estado === 'PENDIENTE_REEMBOLSO')
      .reduce((s, g) => s + Number(g.valor || 0), 0);
    if (porMes.size === 0) return valesPendMes;
    const totalMeses = Array.from(porMes.values()).reduce((s, v) => s + v, 0);
    return Math.round(totalMeses / porMes.size + valesPendMes);
  }, [asientos, gastosCajaMenor]);

  const resultado = useMemo(
    () => simularInversionYAhorro(escenario, liquidezActual, gastoRealMensualPuc51),
    [escenario, liquidezActual, gastoRealMensualPuc51]
  );

  const comparativaEstrategias = useMemo(
    () => compararEstrategiasEscenario(escenario, liquidezActual, gastoRealMensualPuc51),
    [escenario, liquidezActual, gastoRealMensualPuc51]
  );

  const unitEconomics = useMemo(
    () => analizarUnitEconomics(escenario, resultado.inversionInicialTotal),
    [escenario, resultado.inversionInicialTotal]
  );

  const dictamen = useMemo(
    () => generarDictamenProyeccion(escenario, resultado, unitEconomics),
    [escenario, resultado, unitEconomics]
  );

  // Avance REAL vinculado en BD al proyecto activo
  const comprasRealesProyecto = useMemo(
    () =>
      movimientosTesoreria.filter(
        (m) => m.proyectoInversionId === escenario.id && m.tipo === 'COMPROBANTE_EGRESO'
      ),
    [movimientosTesoreria, escenario.id]
  );
  const ingresosRealesProyecto = useMemo(
    () => ventasRapidas.filter((v) => v.proyectoInversionId === escenario.id),
    [ventasRapidas, escenario.id]
  );

  const totalInvertidoReal = comprasRealesProyecto.reduce((s, c) => s + Number(c.valor || 0), 0);
  const totalIngresadoReal = ingresosRealesProyecto.reduce((s, v) => s + Number(v.total || 0), 0);
  const totalAhorradoReal = ingresosRealesProyecto.reduce(
    (s, v) =>
      s +
      Math.round(
        Number(v.total || 0) * ((Number(v.porcentajeAhorroAplicado ?? escenario.porcentajeAhorro) || 0) / 100)
      ),
    0
  );
  const recuperacionRealNeta = totalIngresadoReal - totalInvertidoReal;
  const cumplimientoMetaPct =
    resultado.ingresosTotalesHorizonte > 0
      ? Math.min(100, Math.round((totalIngresadoReal / resultado.ingresosTotalesHorizonte) * 100))
      : 0;

  const agregarItem = () => {
    const nuevo: ItemSimuladorInversion = {
      id: `it-${Date.now()}`,
      nombre: 'Nuevo artículo de papelería o equipo',
      tipoItem: 'REVENTA',
      cantidadCompra: 5,
      costoUnitarioCompra: 50000,
      gastosAdicionalesCompra: 0,
      precioVentaUnidad: 85000,
      unidadesPorPeriodo: 5,
    };
    setEscenario((prev) => ({ ...prev, items: [...prev.items, nuevo] }));
  };

  const actualizarItem = (id: string, patch: Partial<ItemSimuladorInversion>) => {
    setEscenario((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const eliminarItem = (id: string) => {
    if (escenario.items.length <= 1) {
      alert('Debe existir al menos 1 ítem en la proyección de compra.');
      return;
    }
    setEscenario((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
  };

  const aplicarPreset = (preset: EscenarioSimulador) => {
    setEscenario({
      ...preset,
      id: `proj-${Date.now()}`,
      fechaCreacion: new Date().toISOString().split('T')[0],
      items: preset.items.map((i, idx) => ({ ...i, id: `it-${Date.now()}-${idx}` })),
    });
  };

  const asegurarProyectoGuardado = (esc: EscenarioSimulador) => {
    const existe = escenariosSimulador.some((e) => e.id === esc.id);
    if (!existe) {
      guardarEscenarioSimulador({
        ...esc,
        nombre: esc.nombre.trim() || 'Proyecto de Inversión',
        fechaCreacion: esc.fechaCreacion || new Date().toISOString().split('T')[0],
      });
    }
  };

  const handleGuardarEscenario = async () => {
    if (!escenario.nombre.trim()) {
      alert('Ingresa un nombre para guardar este proyecto/meta.');
      return;
    }
    const paraGuardar: EscenarioSimulador = {
      ...escenario,
      nombre: escenario.nombre.trim(),
      fechaCreacion: new Date().toISOString().split('T')[0],
    };
    guardarEscenarioSimulador(paraGuardar);
    if (supabaseConfig?.conectado) {
      try {
        setSincronizando(true);
        await sincronizarConSupabase('SUBIR');
      } finally {
        setSincronizando(false);
      }
    }
    alert(`Proyecto "${paraGuardar.nombre}" guardado en la base de datos.`);
  };

  const handleRegistrarCompraReal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compraProveedor.trim() || compraValor <= 0) {
      alert('Ingresa proveedor y monto real de compra mayor a $0.');
      return;
    }
    asegurarProyectoGuardado(escenario);

    const mov: MovimientoTesoreria = {
      id: `mov-proj-comp-${Date.now()}`,
      tipo: 'COMPROBANTE_EGRESO',
      clasificacionDian: 'NO_OPERACIONAL_INTERNO',
      numero: movimientosTesoreria.length + 1,
      fecha: new Date().toISOString().split('T')[0],
      terceroId: 'tercero-manual',
      terceroNombre: compraProveedor.trim(),
      cuentaBancariaOCaja: compraOrigen,
      cuentaContrapartida: compraDestinoPuc,
      formaPago: compraOrigen === '111005' ? 'Transferencia' : 'Efectivo',
      valor: Number(compraValor),
      concepto: compraConcepto.trim() || `Compra real proyecto: ${escenario.nombre}`,
      esCajaMenor: compraOrigen === '110510',
      proyectoInversionId: escenario.id,
    };
    registrarMovimientoTesoreria(mov);
    setCompraValor(0);
    setCompraConcepto('');
    setMostrarCompraReal(false);
    alert(`Compra real de $${mov.valor.toLocaleString('es-CO')} registrada en Tesorería (${compraOrigen}) y Libro Diario PUC (${compraDestinoPuc}).`);
  };

  const handleRegistrarIngresoRealProyecto = (e: React.FormEvent) => {
    e.preventDefault();
    if (ingValorBase <= 0) {
      alert('Ingresa el valor base de venta o ganancia mayor a $0.');
      return;
    }
    asegurarProyectoGuardado(escenario);

    const netoIngreso = Math.round(ingValorBase * (Math.max(1, Math.min(100, ingPorcentajeEmpresa)) / 100));
    registrarVentaRapida({
      concepto: ingConcepto.trim() || `Ganancia ${escenario.nombre}`,
      cantidad: 1,
      valorUnitario: ingValorBase,
      porcentajeParticipacion: ingPorcentajeEmpresa,
      cuentaDestinoPuc: ingCuentaCaja,
      cuentaIngresoPuc: ingCuentaPuc,
      proyectoInversionId: escenario.id,
      porcentajeAhorroAplicado: escenario.porcentajeAhorro,
    });
    setIngValorBase(0);
    setIngConcepto('');
    setMostrarIngresoReal(false);
    alert(`Ingreso real de $${netoIngreso.toLocaleString('es-CO')} (${ingPorcentajeEmpresa}%) sumado a ${ingCuentaCaja === '110510' ? 'Caja Menor (110510)' : 'Caja General (110505)'} y al avance del proyecto.`);
  };

  const handleDescargarPdf = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfPlanInversionYAhorro(
        empresa,
        escenario,
        resultado,
        liquidezActual,
        gastoRealMensualPuc51
      );
      pdf.save(`Informe_Proyecciones_${escenario.nombre.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Error generando PDF del proyecto:', err);
      alert('No se pudo generar el PDF del proyecto.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleExportarCsv = () => {
    const sep = ';';
    const filas: string[] = [
      `INFORME DE PROYECCIONES FINANCIERAS - ${empresa.razonSocial}`,
      `Proyecto${sep}${escenario.nombre}${sep}Frecuencia${sep}${escenario.frecuencia}${sep}Horizonte${sep}${escenario.numeroPeriodos}`,
      `Estrategia${sep}${escenario.estrategiaCrecimiento || 'FIJA'}${sep}Meta Ahorro %${sep}${escenario.porcentajeAhorro}%${sep}ROI %${sep}${resultado.roiHorizontePct}%`,
      '',
      ['Periodo', 'Vendidas', 'Stock Final', 'Recompra Lote', 'Ventas', 'Gastos Auto', 'Utilidad Neta', 'Ahorro Periodo', 'Ahorro Acumulado', 'Flujo vs Inversion'].join(sep),
      ...resultado.tablaPeriodos.map((f) =>
        [
          f.etiqueta,
          f.unidadesVendidasPeriodo,
          f.stockFinalPeriodo,
          f.compraRecompraPeriodo,
          f.ingresosPeriodo,
          f.gastoOperativoPeriodo,
          f.gananciaNetaPeriodo,
          f.ahorroPeriodo,
          f.ahorroAcumulado,
          f.flujoRecuperacionAcumulado,
        ].join(sep)
      ),
      [
        'TOTAL HORIZONTE',
        resultado.unidadesTotalesVendidasHorizonte,
        resultado.stockFinalHorizonte,
        resultado.totalRecomprasHorizonte,
        resultado.ingresosTotalesHorizonte,
        resultado.gastosOperativosTotalesHorizonte,
        resultado.gananciaTotalHorizonte,
        resultado.ahorroTotalAcumulado,
        resultado.ahorroTotalAcumulado,
        resultado.flujoCajaNetoHorizonte,
      ].join(sep),
    ];

    const blob = new Blob(['\uFEFF' + filas.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Proyecciones_${escenario.nombre.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSincronizarNube = async () => {
    if (!supabaseConfig?.conectado) {
      alert('Configura primero Supabase en el menú "Conexión Supabase".');
      return;
    }
    try {
      setSincronizando(true);
      const res = await sincronizarConSupabase('SUBIR');
      if (res.success) {
        alert('Todos los proyectos, compras, ingresos y asientos fueron guardados en Supabase.');
      }
    } finally {
      setSincronizando(false);
    }
  };

  const formatShortCop = (v: number) => {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
    return `${sign}$${abs}`;
  };

  const chartGeom = useMemo(() => {
    const rows = resultado.tablaPeriodos;
    const minVal = Math.min(0, ...rows.map((p) => Math.min(p.flujoRecuperacionAcumulado, p.gananciaNetaAcumulada)));
    const maxVal = Math.max(
      1,
      ...rows.map((p) => Math.max(p.ingresosPeriodo, p.gananciaNetaAcumulada, p.ahorroAcumulado, p.flujoRecuperacionAcumulado))
    );
    const range = Math.max(1, maxVal - minVal);
    const svgW = 860;
    const svgH = 260;
    const padL = 68;
    const padR = 20;
    const padT = 18;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const yOf = (val: number) => padT + plotH - ((val - minVal) / range) * plotH;
    const slotW = plotW / Math.max(1, rows.length);
    const xOf = (idx: number) => padL + idx * slotW + slotW / 2;
    const zeroY = yOf(0);
    const ticks = [maxVal, minVal + range * 0.66, minVal + range * 0.33, minVal];
    return { rows, minVal, maxVal, svgW, svgH, padL, padR, padT, padB, plotW, plotH, slotW, yOf, xOf, zeroY, ticks };
  }, [resultado.tablaPeriodos]);

  const periodoInspeccionado =
    (periodoHover !== null ? resultado.tablaPeriodos.find((p) => p.periodo === periodoHover) : null) ||
    resultado.tablaPeriodos[resultado.tablaPeriodos.length - 1] ||
    null;

  return (
    <div className="space-y-5 text-xs text-slate-900">
      {/* Cabecera & Acciones Reales */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Calculator className="w-5 h-5 text-slate-900" />
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
              Metas de Inversión, Compras &amp; Ahorro Real (Papelería / Equipos)
            </h2>
            <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
              Conectado a Tesorería, PUC &amp; Supabase
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Programa tu meta de compras y ahorro por meses, registra las compras reales y reporta las ganancias (%) que ingresan directamente a la empresa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => aplicarPreset(ESCENARIO_BASE_PAPELERIA)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition"
          >
            Plantilla: Papelería / Reventa
          </button>
          <button
            type="button"
            onClick={() => aplicarPreset(ESCENARIO_EQUIPO_PRODUCTIVO)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition"
          >
            Plantilla: Equipo Productivo
          </button>
          <button
            type="button"
            onClick={handleGuardarEscenario}
            disabled={sincronizando}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold text-[11px] flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar Proyecto BD</span>
          </button>
          <button
            type="button"
            onClick={handleSincronizarNube}
            disabled={sincronizando}
            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] flex items-center gap-1.5 disabled:opacity-50"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{sincronizando ? 'Subiendo...' : 'Sync Supabase'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportarCsv}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-bold text-[11px] flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Excel (.csv)</span>
          </button>
          <button
            type="button"
            onClick={handleDescargarPdf}
            disabled={generandoPdf}
            className="px-3 py-1.5 rounded-lg bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[11px] flex items-center gap-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{generandoPdf ? 'Generando...' : 'Informe PDF'}</span>
          </button>
        </div>
      </div>

      {/* PANEL DE EJECUCIÓN REAL DEL PROYECTO (COMPRAR REAL + REPORTAR GANANCIAS REALES %) */}
      <div className="bg-white border-2 border-slate-900 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Control Real en Base de Datos • Proyecto Activo: {escenario.nombre}
            </span>
            <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
              Ejecución Real vs. Meta Programada ({cumplimientoMetaPct}% alcanzado)
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMostrarCompraReal((v) => !v);
                setMostrarIngresoReal(false);
                if (!compraConcepto) setCompraConcepto(`Compra stock: ${escenario.nombre}`);
                if (!compraValor) setCompraValor(resultado.inversionInicialTotal);
              }}
              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 rounded-lg font-bold flex items-center gap-1.5 text-xs transition"
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>1. Registrar Compra Real (CE)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMostrarIngresoReal((v) => !v);
                setMostrarCompraReal(false);
                if (!ingConcepto) setIngConcepto(`Ganancia ${escenario.nombre}`);
              }}
              className="px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg font-bold flex items-center gap-1.5 text-xs transition shadow-xs"
            >
              <ArrowDownRight className="w-4 h-4 text-emerald-400" />
              <span>2. Reportar Ganancia Real a Empresa (%)</span>
            </button>
          </div>
        </div>

        {/* Franja Real vs Meta */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Invertido Real (Compras CE)</span>
            <div className="text-lg font-bold font-mono text-rose-700 mt-0.5">
              ${totalInvertidoReal.toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              Presupuestado: ${resultado.inversionInicialTotal.toLocaleString('es-CO')}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Ingresos Reales a NeuroLabs</span>
            <div className="text-lg font-bold font-mono text-emerald-700 mt-0.5">
              ${totalIngresadoReal.toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-slate-500 font-mono">
              Meta {escenario.numeroPeriodos} per.: ${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
            <span className="text-[10px] font-bold text-emerald-800 uppercase">Ahorro Real Acumulado</span>
            <div className="text-lg font-bold font-mono text-emerald-800 mt-0.5">
              ${totalAhorradoReal.toLocaleString('es-CO')}
            </div>
            <span className="text-[10px] text-emerald-700 font-mono">
              Meta ahorro: ${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')} ({escenario.porcentajeAhorro}%)
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Balance Real Proyecto</span>
            <div className={`text-lg font-bold font-mono mt-0.5 ${recuperacionRealNeta >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
              ${recuperacionRealNeta.toLocaleString('es-CO')}
            </div>
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1.5">
              <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${cumplimientoMetaPct}%` }} />
            </div>
          </div>
        </div>

        {/* Formulario Inline A: Compra Real */}
        {mostrarCompraReal && (
          <form onSubmit={handleRegistrarCompraReal} className="p-4 bg-rose-50/40 border border-rose-200 rounded-xl space-y-3">
            <div className="font-bold text-rose-950 text-xs">
              Registrar Compra Real (Descuenta de Caja/Banco y contabiliza en PUC + Supabase)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Proveedor / Almacén *</label>
                <input
                  type="text"
                  value={compraProveedor}
                  onChange={(e) => setCompraProveedor(e.target.value)}
                  placeholder="Ej: Distribuidora Papelería"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Detalle Compra *</label>
                <input
                  type="text"
                  value={compraConcepto}
                  onChange={(e) => setCompraConcepto(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Valor Real ($)</label>
                <input
                  type="number"
                  min={1}
                  value={compraValor || ''}
                  onChange={(e) => setCompraValor(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono font-bold text-xs"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Sale de</label>
                <select
                  value={compraOrigen}
                  onChange={(e) => setCompraOrigen(e.target.value as '110510' | '110505' | '111005')}
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs"
                >
                  <option value="110510">110510 Caja Menor</option>
                  <option value="110505">110505 Caja Gral</option>
                  <option value="111005">111005 Bancos</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Cuenta PUC</label>
                <select
                  value={compraDestinoPuc}
                  onChange={(e) => setCompraDestinoPuc(e.target.value as '1435' | '152405' | '519530')}
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs"
                >
                  <option value="1435">1435 Mercancía / Stock</option>
                  <option value="152405">152405 Equipo Oficina</option>
                  <option value="519530">519530 Papelería Gasto</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMostrarCompraReal(false)}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded font-bold"
              >
                Confirmar Compra Real en Tesorería
              </button>
            </div>
          </form>
        )}

        {/* Formulario Inline B: Reportar Ganancia Real (%) hacia la Empresa */}
        {mostrarIngresoReal && (
          <form onSubmit={handleRegistrarIngresoRealProyecto} className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-3">
            <div className="font-bold text-emerald-950 text-xs">
              Reportar Ganancia / Ingreso Real (%) hacia NeuroLabs (Entra a Caja + Libro Diario + PyG + Proyección 60/40)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-4">
                <label className="block font-bold text-slate-700 mb-1">Concepto / Periodo *</label>
                <input
                  type="text"
                  value={ingConcepto}
                  onChange={(e) => setIngConcepto(e.target.value)}
                  placeholder="Ej: Ganancia Papelería Semana 1"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Venta / Base ($)</label>
                <input
                  type="number"
                  min={1}
                  value={ingValorBase || ''}
                  onChange={(e) => setIngValorBase(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded font-mono font-bold text-xs"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">% Para Empresa</label>
                <div className="flex gap-1 mb-1">
                  {[30, 50, 100].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setIngPorcentajeEmpresa(p)}
                      className={`px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold border ${
                        ingPorcentajeEmpresa === p ? 'bg-[#0F5132] text-white border-[#0F5132]' : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={ingPorcentajeEmpresa}
                  onChange={(e) => setIngPorcentajeEmpresa(Number(e.target.value))}
                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono font-bold text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Entra a</label>
                <select
                  value={ingCuentaCaja}
                  onChange={(e) => setIngCuentaCaja(e.target.value as '110510' | '110505')}
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs"
                >
                  <option value="110510">110510 Caja Menor</option>
                  <option value="110505">110505 Caja Gral</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Cuenta PUC</label>
                <select
                  value={ingCuentaPuc}
                  onChange={(e) => setIngCuentaPuc(e.target.value as '429505' | '417515')}
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs"
                >
                  <option value="429505">429505 Otros Ing.</option>
                  <option value="417515">417515 Papelería/Imp.</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="font-mono text-xs text-slate-700">
                Neto real a Caja:{' '}
                <strong className="text-emerald-800">
                  ${Math.round((ingValorBase || 0) * (ingPorcentajeEmpresa / 100)).toLocaleString('es-CO')}
                </strong>{' '}
                (Ahorro meta {escenario.porcentajeAhorro}%: $
                {Math.round(
                  Math.round((ingValorBase || 0) * (ingPorcentajeEmpresa / 100)) * (escenario.porcentajeAhorro / 100)
                ).toLocaleString('es-CO')}
                )
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMostrarIngresoReal(false)}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded font-bold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded font-bold"
                >
                  Reportar Ingreso Real a Empresa
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Historial real vinculado al proyecto */}
        {(comprasRealesProyecto.length > 0 || ingresosRealesProyecto.length > 0) && (
          <div className="pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="text-[11px] space-y-1">
              <span className="font-bold text-slate-700 uppercase text-[10px]">
                Compras Reales Ejecutadas ({comprasRealesProyecto.length})
              </span>
              {comprasRealesProyecto.map((c) => (
                <div key={c.id} className="flex justify-between p-2 rounded bg-slate-50 border border-slate-200">
                  <span>{c.fecha} • {c.concepto}</span>
                  <strong className="font-mono text-rose-700">-${c.valor.toLocaleString('es-CO')}</strong>
                </div>
              ))}
            </div>
            <div className="text-[11px] space-y-1">
              <span className="font-bold text-slate-700 uppercase text-[10px]">
                Ganancias Reales Asignadas a Empresa ({ingresosRealesProyecto.length})
              </span>
              {ingresosRealesProyecto.map((v) => (
                <div key={v.id} className="flex justify-between p-2 rounded bg-emerald-50/40 border border-emerald-200">
                  <span>{v.fecha} • {v.concepto} ({v.porcentajeParticipacion ?? 100}%)</span>
                  <strong className="font-mono text-emerald-700">+${v.total.toLocaleString('es-CO')}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Alerta Inteligente de Liquidez Real vs Inversión Requerida */}
      <div
        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] ${
          resultado.viabilidadLiquidez
            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
            : 'bg-amber-50 border-amber-200 text-amber-950'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {resultado.viabilidadLiquidez ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          )}
          <div>
            <strong>
              {resultado.viabilidadLiquidez
                ? 'Tu liquidez actual cubre esta inversión:'
                : 'Inversión superior a tu liquidez actual:'}
            </strong>{' '}
            Hoy tienes <span className="font-mono font-bold">${liquidezActual.toLocaleString('es-CO')}</span> disponibles en Cajas + Bancos.{' '}
            {resultado.viabilidadLiquidez ? (
              <span>
                Después de comprar quedarían <strong className="font-mono">${resultado.diferenciaLiquidez.toLocaleString('es-CO')}</strong> de respaldo operativo.
              </span>
            ) : (
              <span>
                Faltarían <strong className="font-mono">${Math.abs(resultado.diferenciaLiquidez).toLocaleString('es-CO')}</strong> (o requerirías aporte de socios / financiación).
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Franja Ejecutiva KPI (4 Métricas Clave) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Package className="w-3.5 h-3.5 text-slate-600" />
            Inversión &amp; Stock Final
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            ${resultado.inversionInicialTotal.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
            Stock al cierre: {resultado.stockFinalHorizonte} u. (${resultado.valorInventarioFinalHorizonte.toLocaleString('es-CO')})
          </p>
        </div>

        <div className="p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
            Rotación &amp; Equilibrio
          </span>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">
            {resultado.unidadesTotalesVendidasHorizonte.toLocaleString('es-CO')} u. vendidas
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5">
            {resultado.puntoEquilibrioPeriodos !== null
              ? `Recupera en ${resultado.puntoEquilibrioPeriodos} per. • ${resultado.cantidadRecompras} recompra(s)`
              : `Requiere mayor margen (${resultado.cantidadRecompras} recompra(s))`}
          </p>
        </div>

        <div className="p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
            Utilidad Meta ({escenario.numeroPeriodos} per.)
          </span>
          <div className={`text-xl font-bold font-mono mt-1 ${resultado.gananciaTotalHorizonte >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            ${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
            Gasto auto prom: ${resultado.gastoOperativoPorPeriodo.toLocaleString('es-CO')}/per • ROI {resultado.roiHorizontePct}%
          </p>
        </div>

        <div className="p-4 bg-emerald-50/40">
          <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-emerald-700" />
            Meta Ahorro ({escenario.porcentajeAhorro}%)
          </span>
          <div className="text-xl font-bold font-mono text-emerald-800 mt-1">
            ${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}
          </div>
          <p className="text-[10px] text-emerald-700 mt-0.5 font-mono">
            +${resultado.ahorroPorPeriodo.toLocaleString('es-CO')} ahorro prom/per
          </p>
        </div>
      </div>

      {/* Configuración de Meta y Compras Pensadas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Panel Izquierdo */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase border-b border-slate-100 pb-2">
            1. Estrategia, Gastos Automáticos &amp; Ahorro
          </h3>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Nombre del Proyecto / Negocio *</label>
            <input
              type="text"
              value={escenario.nombre}
              onChange={(e) => setEscenario({ ...escenario, nombre: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Frecuencia</label>
              <select
                value={escenario.frecuencia}
                onChange={(e) => setEscenario({ ...escenario, frecuencia: e.target.value as EscenarioSimulador['frecuencia'] })}
                className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg text-xs"
              >
                <option value="SEMANAL">Semanal</option>
                <option value="QUINCENAL">Quincenal</option>
                <option value="MENSUAL">Mensual</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Meses / Periodos</label>
              <input
                type="number"
                min={1}
                max={60}
                value={escenario.numeroPeriodos}
                onChange={(e) => setEscenario({ ...escenario, numeroPeriodos: Number(e.target.value) })}
                className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono font-bold text-xs"
              />
            </div>
          </div>

          {/* Estrategia de Utilidad y Ahorro en Incremento */}
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <label className="block font-bold text-slate-800 text-[11px]">
              Estrategia de Crecimiento &amp; Ahorro
            </label>
            <select
              value={escenario.estrategiaCrecimiento || 'FIJA'}
              onChange={(e) =>
                setEscenario({
                  ...escenario,
                  estrategiaCrecimiento: e.target.value as EscenarioSimulador['estrategiaCrecimiento'],
                })
              }
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold"
            >
              <option value="FIJA">Rotación Fija (Inventario Real por Lotes)</option>
              <option value="CRECIMIENTO_VENTAS">Incremento Comercial (+% Ventas cada periodo)</option>
              <option value="REINVERSION_INCREMENTO">Bola de Nieve (Reinversión de Utilidad en Stock)</option>
            </select>

            {(escenario.estrategiaCrecimiento === 'CRECIMIENTO_VENTAS' ||
              escenario.estrategiaCrecimiento === 'REINVERSION_INCREMENTO') && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-0.5">% Incremento / Per.</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={escenario.porcentajeIncrementoPeriodo ?? 10}
                    onChange={(e) =>
                      setEscenario({ ...escenario, porcentajeIncrementoPeriodo: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                  />
                </div>
                {escenario.estrategiaCrecimiento === 'REINVERSION_INCREMENTO' && (
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">% Reinversión Stock</label>
                    <input
                      type="number"
                      min={0}
                      max={100 - escenario.porcentajeAhorro}
                      value={escenario.porcentajeReinversionUtilidad ?? 35}
                      onChange={(e) =>
                        setEscenario({ ...escenario, porcentajeReinversionUtilidad: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Gastos Operativos Automáticos vs Manual */}
          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-[11px]">Gastos Operativos</label>
              <div className="flex gap-1">
                {(['AUTOMATICO', 'MANUAL'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEscenario({ ...escenario, modoGastosOperativos: m })}
                    className={`px-2 py-0.5 rounded text-[9.5px] font-bold border ${
                      (escenario.modoGastosOperativos || 'AUTOMATICO') === m
                        ? 'bg-[#0F5132] text-white border-[#0F5132]'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    {m === 'AUTOMATICO' ? 'Automático' : 'Manual'}
                  </button>
                ))}
              </div>
            </div>

            {(escenario.modoGastosOperativos || 'AUTOMATICO') === 'AUTOMATICO' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      % Variable / Venta
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={escenario.porcentajeGastoVariableVenta ?? 4}
                      onChange={(e) =>
                        setEscenario({ ...escenario, porcentajeGastoVariableVenta: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                      % Prorrateo PUC 51
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={escenario.usarGastosRealesContabilidad === false}
                      value={escenario.porcentajeProrrateoGastoFijo ?? 20}
                      onChange={(e) =>
                        setEscenario({ ...escenario, porcentajeProrrateoGastoFijo: Number(e.target.value) })
                      }
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs disabled:opacity-40"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-1.5 text-[10.5px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={escenario.usarGastosRealesContabilidad !== false}
                    onChange={(e) =>
                      setEscenario({ ...escenario, usarGastosRealesContabilidad: e.target.checked })
                    }
                    className="rounded text-slate-900"
                  />
                  <span>
                    Tomar gastos reales PUC 51 (Base: <strong className="font-mono">${gastoRealMensualPuc51.toLocaleString('es-CO')}/mes</strong>)
                  </span>
                </label>
                <div className="text-[10px] font-mono text-slate-600 bg-white px-2 py-1 rounded border border-slate-200">
                  Gasto auto promedio: <strong className="text-rose-700">${resultado.gastoOperativoPorPeriodo.toLocaleString('es-CO')}/per</strong>
                </div>
              </div>
            ) : (
              <input
                type="number"
                min={0}
                value={escenario.gastoOperativoPeriodo}
                onChange={(e) => setEscenario({ ...escenario, gastoOperativoPeriodo: Number(e.target.value) })}
                className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded font-mono text-xs"
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">Meta de Ahorro (%)</label>
              <span className="font-mono font-bold text-emerald-700">{escenario.porcentajeAhorro}%</span>
            </div>
            <div className="flex items-center gap-1.5 mb-1.5">
              {[10, 20, 25, 30, 50].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setEscenario({ ...escenario, porcentajeAhorro: pct })}
                  className={`px-2 py-1 rounded text-[10.5px] font-mono font-bold border transition ${
                    escenario.porcentajeAhorro === pct
                      ? 'bg-[#0F5132] text-white border-[#0F5132]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
            <input
              type="number"
              min={0}
              max={100}
              value={escenario.porcentajeAhorro}
              onChange={(e) => setEscenario({ ...escenario, porcentajeAhorro: Number(e.target.value) })}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg font-mono text-xs"
            />
          </div>

          <label className="flex items-start gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={escenario.aplicarRegla6040}
              onChange={(e) => setEscenario({ ...escenario, aplicarRegla6040: e.target.checked })}
              className="mt-0.5 rounded text-slate-900"
            />
            <div className="text-[11px]">
              <span className="font-bold text-slate-900">Proyectar reparto 60/40</span>
              <p className="text-slate-500 text-[10px]">
                Remanente tras ahorrar: 60% Empresa (${resultado.parteEmpresa60.toLocaleString('es-CO')}) / 40% Socios (${resultado.parteSocios40.toLocaleString('es-CO')}).
              </p>
            </div>
          </label>
        </div>

        {/* Panel Derecho */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase">
                2. Plan de Compras &amp; Meta de Ingresos
              </h3>
              <p className="text-[10.5px] text-slate-500">
                Define qué compras para tu papelería o servicios y proyecta cuánto acumularás en meses
              </p>
            </div>
            <button
              type="button"
              onClick={agregarItem}
              className="px-3 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg font-bold text-[11px] flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Ítem</span>
            </button>
          </div>

          <div className="space-y-2.5 max-h-[370px] overflow-y-auto pr-1">
            {escenario.items.map((it) => {
              const invItem = it.cantidadCompra * it.costoUnitarioCompra + (it.gastosAdicionalesCompra || 0);
              const ingPeriodoItem = it.precioVentaUnidad * it.unidadesPorPeriodo;
              return (
                <div key={it.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                    <div className="sm:col-span-5">
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10.5px]">Producto o Equipo *</label>
                      <input
                        type="text"
                        value={it.nombre}
                        onChange={(e) => actualizarItem(it.id, { nombre: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block font-bold text-slate-700 mb-0.5 text-[10.5px]">Tipo</label>
                      <select
                        value={it.tipoItem}
                        onChange={(e) => actualizarItem(it.id, { tipoItem: e.target.value as ItemSimuladorInversion['tipoItem'] })}
                        className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs"
                      >
                        <option value="REVENTA">Compra para Reventa (Stock / Papelería)</option>
                        <option value="EQUIPO_PRODUCTIVO">Equipo Productivo (Servicios)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 text-right font-mono">
                      <span className="block text-[9.5px] text-slate-500">Inv. Inicial</span>
                      <strong className="text-slate-900">${invItem.toLocaleString('es-CO')}</strong>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => eliminarItem(it.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                        title="Quitar ítem"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Cant. Compra</label>
                      <input
                        type="number"
                        min={1}
                        value={it.cantidadCompra}
                        onChange={(e) => actualizarItem(it.id, { cantidadCompra: Number(e.target.value) })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Costo Unit. ($)</label>
                      <input
                        type="number"
                        min={0}
                        value={it.costoUnitarioCompra}
                        onChange={(e) => actualizarItem(it.id, { costoUnitarioCompra: Number(e.target.value) })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">Flete / Extras ($)</label>
                      <input
                        type="number"
                        min={0}
                        value={it.gastosAdicionalesCompra}
                        onChange={(e) => actualizarItem(it.id, { gastosAdicionalesCompra: Number(e.target.value) })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        {it.tipoItem === 'REVENTA' ? 'Precio Venta ($)' : 'Ingreso/Uso ($)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={it.precioVentaUnidad}
                        onChange={(e) => actualizarItem(it.id, { precioVentaUnidad: Number(e.target.value) })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs font-bold text-emerald-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        {it.tipoItem === 'REVENTA' ? 'Ventas / Per.' : 'Usos / Per.'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={it.unidadesPorPeriodo}
                        onChange={(e) => actualizarItem(it.id, { unidadesPorPeriodo: Number(e.target.value) })}
                        className="w-full px-2 py-1 bg-white border border-slate-300 rounded font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="text-right text-[10.5px] font-mono text-slate-600">
                    Venta / Ingreso meta por periodo: <strong className="text-emerald-700">${ingPeriodoItem.toLocaleString('es-CO')}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. Gráfica Financiera Interactiva SVG */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase">
              3. Gráfica Financiera Ejecutiva ({escenario.numeroPeriodos} Periodos • Equilibrio &amp; Crecimiento)
            </h3>
            <p className="text-[10.5px] text-slate-500">
              Pasa el cursor o haz clic sobre cualquier período para inspeccionar ventas, recompras, utilidad acumulada y recuperación.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 border border-slate-400 inline-block" /> Ventas / Per.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-slate-900 inline-block" /> Utilidad Acum.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Ahorro Acum.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" /> Flujo Recuperación ($0 = Equilibrio)
            </span>
          </div>
        </div>

        {/* Cinta inspectora del período activo */}
        {periodoInspeccionado && (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 font-mono text-[10.5px]">
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Período</span>
              <strong className="text-slate-900">{periodoInspeccionado.etiqueta} ({periodoInspeccionado.unidadesVendidasPeriodo} u.)</strong>
            </div>
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Ventas Per.</span>
              <strong className="text-slate-900">${periodoInspeccionado.ingresosPeriodo.toLocaleString('es-CO')}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Recompra Lote</span>
              <strong className="text-amber-800">${periodoInspeccionado.compraRecompraPeriodo.toLocaleString('es-CO')}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Utilidad Acum.</span>
              <strong className="text-slate-900">${periodoInspeccionado.gananciaNetaAcumulada.toLocaleString('es-CO')}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Ahorro Acum.</span>
              <strong className="text-emerald-700">${periodoInspeccionado.ahorroAcumulado.toLocaleString('es-CO')}</strong>
            </div>
            <div>
              <span className="block text-[9.5px] font-sans font-bold text-slate-500 uppercase">Flujo vs Inv.</span>
              <strong className={periodoInspeccionado.flujoRecuperacionAcumulado >= 0 ? 'text-emerald-700' : 'text-amber-700'}>
                ${periodoInspeccionado.flujoRecuperacionAcumulado.toLocaleString('es-CO')}
              </strong>
            </div>
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartGeom.svgW} ${chartGeom.svgH}`}
            className="w-full min-w-[600px] h-64 select-none"
            role="img"
            aria-label={`Gráfica financiera de ${escenario.numeroPeriodos} periodos para ${escenario.nombre}`}
          >
            {/* Líneas guía horizontales */}
            {chartGeom.ticks.map((tick, idx) => {
              const y = chartGeom.yOf(tick);
              return (
                <g key={idx}>
                  <line
                    x1={chartGeom.padL}
                    y1={y}
                    x2={chartGeom.svgW - chartGeom.padR}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chartGeom.padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#64748b"
                    fontFamily="ui-monospace, monospace"
                  >
                    {formatShortCop(Math.round(tick))}
                  </text>
                </g>
              );
            })}

            {/* Línea de Equilibrio $0 */}
            <line
              x1={chartGeom.padL}
              y1={chartGeom.zeroY}
              x2={chartGeom.svgW - chartGeom.padR}
              y2={chartGeom.zeroY}
              stroke="#94a3b8"
              strokeWidth="1.2"
            />
            <text
              x={chartGeom.padL - 8}
              y={chartGeom.zeroY + 3}
              textAnchor="end"
              fontSize="9"
              fontWeight="bold"
              fill="#475569"
              fontFamily="ui-monospace, monospace"
            >
              $0
            </text>

            {/* Barras de Ventas por período */}
            {chartGeom.rows.map((p, idx) => {
              const barW = Math.max(4, Math.min(28, chartGeom.slotW * 0.56));
              const x = chartGeom.xOf(idx) - barW / 2;
              const topY = chartGeom.yOf(Math.max(0, p.ingresosPeriodo));
              const h = Math.max(1, chartGeom.zeroY - topY);
              const isHover = periodoHover === p.periodo;
              return (
                <g
                  key={p.periodo}
                  onMouseEnter={() => setPeriodoHover(p.periodo)}
                  onClick={() => setPeriodoHover(p.periodo)}
                  className="cursor-pointer"
                >
                  <rect
                    x={chartGeom.padL + idx * chartGeom.slotW}
                    y={chartGeom.padT}
                    width={chartGeom.slotW}
                    height={chartGeom.plotH}
                    fill={isHover ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                  />
                  <rect
                    x={x}
                    y={topY}
                    width={barW}
                    height={h}
                    rx={2}
                    fill={isHover ? '#94a3b8' : '#cbd5e1'}
                  />
                </g>
              );
            })}

            {/* Curva Utilidad Neta Acumulada */}
            {chartGeom.rows.length > 1 && (
              <polyline
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.4"
                strokeLinejoin="round"
                points={chartGeom.rows
                  .map((p, idx) => `${chartGeom.xOf(idx)},${chartGeom.yOf(p.gananciaNetaAcumulada)}`)
                  .join(' ')}
              />
            )}

            {/* Curva Ahorro Acumulado */}
            {chartGeom.rows.length > 1 && (
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.2"
                strokeLinejoin="round"
                points={chartGeom.rows
                  .map((p, idx) => `${chartGeom.xOf(idx)},${chartGeom.yOf(p.ahorroAcumulado)}`)
                  .join(' ')}
              />
            )}

            {/* Curva Flujo de Recuperación */}
            {chartGeom.rows.length > 1 && (
              <polyline
                fill="none"
                stroke="#d97706"
                strokeWidth="2"
                strokeDasharray="5 3"
                strokeLinejoin="round"
                points={chartGeom.rows
                  .map((p, idx) => `${chartGeom.xOf(idx)},${chartGeom.yOf(p.flujoRecuperacionAcumulado)}`)
                  .join(' ')}
              />
            )}

            {/* Puntos y etiquetas del eje X */}
            {chartGeom.rows.map((p, idx) => {
              const cx = chartGeom.xOf(idx);
              const step = Math.max(1, Math.ceil(chartGeom.rows.length / 12));
              const showLabel = idx % step === 0 || idx === chartGeom.rows.length - 1;
              return (
                <g key={`pts-${p.periodo}`} className="pointer-events-none">
                  <circle cx={cx} cy={chartGeom.yOf(p.gananciaNetaAcumulada)} r="3" fill="#0f172a" />
                  <circle cx={cx} cy={chartGeom.yOf(p.ahorroAcumulado)} r="3" fill="#059669" />
                  <circle
                    cx={cx}
                    cy={chartGeom.yOf(p.flujoRecuperacionAcumulado)}
                    r={p.inversionRecuperada ? '3.5' : '2.5'}
                    fill={p.inversionRecuperada ? '#10b981' : '#d97706'}
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                  {showLabel && (
                    <text
                      x={cx}
                      y={chartGeom.svgH - 12}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="600"
                      fill="#475569"
                      fontFamily="ui-monospace, monospace"
                    >
                      {p.etiqueta.replace('Mes ', 'M').replace('Semana ', 'S').replace('Quincena ', 'Q')}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 4. Informe Analítico: P&G Proyectado, Estructura del Peso Vendido & Dictamen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* P&G en Cascada */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-extrabold text-slate-900 uppercase">
              4. Estado de Resultados Proyectado (P&amp;G del Horizonte)
            </h3>
            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              Retorno {resultado.indicePaybackMultiple}x • ROI {resultado.roiHorizontePct}%
            </span>
          </div>

          <div className="space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="font-sans font-bold text-slate-800">(+) Ingresos Brutos Proyectados (100%)</span>
              <strong className="text-slate-900">${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-rose-700">
              <span className="font-sans">(-) Costo de Mercancía Vendida (CMV)</span>
              <span>-${resultado.costoMercanciaVendidaHorizonte.toLocaleString('es-CO')}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-200 bg-slate-50 px-2 rounded">
              <span className="font-sans font-bold text-slate-900">(=) Utilidad Bruta ({resultado.margenBrutoPct}%)</span>
              <strong className="text-slate-900">${resultado.utilidadBrutaHorizonte.toLocaleString('es-CO')}</strong>
            </div>
            {escenario.modoGastosOperativos !== 'MANUAL' ? (
              <>
                <div className="flex justify-between py-1 border-b border-slate-100 text-rose-700">
                  <span className="font-sans">(-) Gastos Variables s/ Venta ({escenario.porcentajeGastoVariableVenta ?? 4}%)</span>
                  <span>-${resultado.gastoVariableHorizonte.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100 text-rose-700">
                  <span className="font-sans">(-) Gastos Fijos PUC 51 Prorrateados ({escenario.porcentajeProrrateoGastoFijo ?? 20}%)</span>
                  <span>-${resultado.gastoFijoProrrateadoHorizonte.toLocaleString('es-CO')}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between py-1 border-b border-slate-100 text-rose-700">
                <span className="font-sans">(-) Gastos Operativos Manuales</span>
                <span>-${resultado.gastosOperativosTotalesHorizonte.toLocaleString('es-CO')}</span>
              </div>
            )}
            <div className="flex justify-between py-1.5 border-b border-slate-200 bg-emerald-50/50 px-2 rounded">
              <span className="font-sans font-extrabold text-slate-900">(=) Utilidad Neta Operativa ({resultado.margenNetoPct}%)</span>
              <strong className={resultado.gananciaTotalHorizonte >= 0 ? 'text-emerald-800' : 'text-rose-700'}>
                ${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}
              </strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 text-emerald-700">
              <span className="font-sans">(-) Reserva Meta de Ahorro ({escenario.porcentajeAhorro}%)</span>
              <strong>-${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}</strong>
            </div>
            <div className="flex justify-between py-1 text-slate-700">
              <span className="font-sans font-bold">(=) Remanente Libre Distribuible (60% Emp. / 40% Soc.)</span>
              <strong>
                ${resultado.parteEmpresa60.toLocaleString('es-CO')} / ${resultado.parteSocios40.toLocaleString('es-CO')}
              </strong>
            </div>
          </div>

          {/* Barra 100% Distribución de cada $100 Vendido */}
          {resultado.ingresosTotalesHorizonte > 0 && (() => {
            const tot = resultado.ingresosTotalesHorizonte;
            const pCmv = Math.max(0, Math.round((resultado.costoMercanciaVendidaHorizonte / tot) * 100));
            const pGas = Math.max(0, Math.round((resultado.gastosOperativosTotalesHorizonte / tot) * 100));
            const pAho = Math.max(0, Math.round((resultado.ahorroTotalAcumulado / tot) * 100));
            const pRem = Math.max(0, 100 - pCmv - pGas - pAho);
            return (
              <div className="pt-2 space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-slate-600">
                  <span>Distribución de cada $100 vendidos</span>
                  <span className="font-mono">CMV {pCmv}% • Gastos {pGas}% • Ahorro {pAho}% • Reparto {pRem}%</span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100 border border-slate-200">
                  <div className="bg-amber-500 h-full" style={{ width: `${pCmv}%` }} title={`CMV ${pCmv}%`} />
                  <div className="bg-rose-500 h-full" style={{ width: `${pGas}%` }} title={`Gastos ${pGas}%`} />
                  <div className="bg-emerald-600 h-full" style={{ width: `${pAho}%` }} title={`Ahorro ${pAho}%`} />
                  <div className="bg-slate-900 h-full" style={{ width: `${pRem}%` }} title={`Remanente 60/40 ${pRem}%`} />
                </div>
              </div>
            );
          })()}
        </div>

        {/* Dictamen Automático + Unit Economics */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-700" />
                <span>5. Dictamen Financiero &amp; Rentabilidad Unitaria</span>
              </h3>
              <span
                className={`px-2 py-0.5 rounded text-[9.5px] font-extrabold border ${
                  dictamen.nivel === 'OPTIMO'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : dictamen.nivel === 'MODERADO'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {dictamen.nivel}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-extrabold text-[11px] text-slate-900">{dictamen.titulo}</div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{dictamen.resumen}</p>
              <ul className="space-y-1 pt-1">
                {dictamen.recomendaciones.map((rec, i) => (
                  <li key={i} className="text-[10.5px] text-slate-700 flex items-start gap-1.5">
                    <span className="text-emerald-700 font-bold">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-extrabold text-slate-500 uppercase mb-1.5">
              Unit Economics por Ítem del Plan
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-[10.5px] border-collapse">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-1.5 px-2.5 text-left">Producto / Equipo</th>
                    <th className="py-1.5 px-2 text-right">Costo</th>
                    <th className="py-1.5 px-2 text-right">Precio</th>
                    <th className="py-1.5 px-2 text-right">Margen Unit.</th>
                    <th className="py-1.5 px-2 text-right">% Inv.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {unitEconomics.map((u) => (
                    <tr key={u.id}>
                      <td className="py-1.5 px-2.5 font-sans font-semibold text-slate-800">{u.nombre}</td>
                      <td className="py-1.5 px-2 text-right">${u.costoUnitario.toLocaleString('es-CO')}</td>
                      <td className="py-1.5 px-2 text-right">${u.precioVenta.toLocaleString('es-CO')}</td>
                      <td className={`py-1.5 px-2 text-right font-bold ${u.margenPct >= 25 ? 'text-emerald-700' : 'text-amber-700'}`}>
                        ${u.margenUnitario.toLocaleString('es-CO')} ({u.margenPct}%)
                      </td>
                      <td className="py-1.5 px-2 text-right text-slate-500">{u.participacionInversionPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Matriz Comparativa de las 3 Estrategias */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-slate-700" />
              <span>6. Matriz Comparativa de Estrategias ({escenario.numeroPeriodos} Periodos)</span>
            </h3>
            <p className="text-[10.5px] text-slate-500">
              Compara en tiempo real el rendimiento de tus mismos productos bajo las 3 modalidades de crecimiento
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {comparativaEstrategias.map((comp) => {
            const activa = (escenario.estrategiaCrecimiento || 'FIJA') === comp.estrategia;
            return (
              <div
                key={comp.estrategia}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition ${
                  activa
                    ? 'border-slate-900 bg-slate-50/70 ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900 text-xs">{comp.titulo}</span>
                    {activa && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">
                        ACTIVA
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500">{comp.subtitulo}</p>
                </div>

                <div className="space-y-1 text-[11px] font-mono border-t border-b border-slate-200 py-2">
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Ventas Totales:</span>
                    <strong>${comp.resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Utilidad Neta:</span>
                    <strong className="text-slate-900">${comp.resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Ahorro Meta ({escenario.porcentajeAhorro}%):</span>
                    <strong className="text-emerald-700">${comp.resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Socios 40%:</span>
                    <strong>${comp.resultado.parteSocios40.toLocaleString('es-CO')}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-600">Equilibrio / ROI:</span>
                    <strong>
                      {comp.resultado.puntoEquilibrioPeriodos !== null ? `${comp.resultado.puntoEquilibrioPeriodos} per.` : 'N/A'} • {comp.resultado.roiHorizontePct}%
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={activa}
                  onClick={() =>
                    setEscenario((prev) => ({
                      ...prev,
                      estrategiaCrecimiento: comp.estrategia,
                      porcentajeIncrementoPeriodo:
                        comp.estrategia === 'FIJA' ? 0 : Math.max(5, Number(prev.porcentajeIncrementoPeriodo || 10)),
                      porcentajeReinversionUtilidad:
                        comp.estrategia === 'REINVERSION_INCREMENTO'
                          ? Math.min(100 - prev.porcentajeAhorro, Math.max(15, Number(prev.porcentajeReinversionUtilidad || 35)))
                          : 0,
                    }))
                  }
                  className={`w-full py-1.5 rounded-lg font-bold text-[10.5px] transition ${
                    activa
                      ? 'bg-slate-200 text-slate-600 cursor-default'
                      : 'bg-[#0F5132] hover:bg-[#0B3D26] text-white'
                  }`}
                >
                  {activa ? 'Estrategia en Uso' : 'Aplicar esta Estrategia'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. Tabla Detallada con Stock Vivo y Recompras */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase">
            7. Tabla Detallada de Inventario Vivo, Recompras &amp; Ahorro
          </h3>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[10.5px] font-mono text-slate-600">
              Comprado: <strong>{resultado.unidadesTotalesCompradasHorizonte} u.</strong> • Vendido: <strong>{resultado.unidadesTotalesVendidasHorizonte} u.</strong> • Stock final: <strong>{resultado.stockFinalHorizonte} u.</strong>
            </span>
            <button
              type="button"
              onClick={handleExportarCsv}
              className="px-2.5 py-1 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold text-[10.5px] flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">Proyección detallada período a período del proyecto {escenario.nombre}</caption>
            <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th scope="col" className="py-2.5 px-3">Periodo</th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Vend.</th>
                <th scope="col" className="py-2.5 px-2.5 text-right">Stock</th>
                <th scope="col" className="py-2.5 px-3 text-right">Recompra Lote</th>
                <th scope="col" className="py-2.5 px-3 text-right">Ventas</th>
                <th scope="col" className="py-2.5 px-3 text-right">Gastos Auto</th>
                <th scope="col" className="py-2.5 px-3 text-right">Utilidad Neta</th>
                <th scope="col" className="py-2.5 px-3 text-right">Ahorro Per.</th>
                <th scope="col" className="py-2.5 px-3 text-right">Ahorro Acum.</th>
                <th scope="col" className="py-2.5 px-3 text-right">Flujo vs Inv.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {resultado.tablaPeriodos.map((f) => (
                <tr
                  key={f.periodo}
                  onMouseEnter={() => setPeriodoHover(f.periodo)}
                  className={`hover:bg-slate-50 ${periodoHover === f.periodo ? 'bg-slate-50/80' : ''}`}
                >
                  <td className="py-2.5 px-3 font-sans font-bold text-slate-900 whitespace-nowrap">
                    {f.etiqueta}{' '}
                    {f.inversionRecuperada && (
                      <span className="ml-1 px-1.5 py-0.2 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[9px] font-bold">
                        Recuperado
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-bold">{f.unidadesVendidasPeriodo}</td>
                  <td className="py-2.5 px-2.5 text-right text-slate-600">{f.stockFinalPeriodo}</td>
                  <td className="py-2.5 px-3 text-right text-amber-800">
                    {f.compraRecompraPeriodo > 0 ? `-$${f.compraRecompraPeriodo.toLocaleString('es-CO')}` : '$0'}
                  </td>
                  <td className="py-2.5 px-3 text-right">${f.ingresosPeriodo.toLocaleString('es-CO')}</td>
                  <td className="py-2.5 px-3 text-right text-rose-700">
                    -${f.gastoOperativoPeriodo.toLocaleString('es-CO')}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-bold ${f.gananciaNetaPeriodo >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
                    ${f.gananciaNetaPeriodo.toLocaleString('es-CO')}
                  </td>
                  <td className="py-2.5 px-3 text-right text-emerald-700">+${f.ahorroPeriodo.toLocaleString('es-CO')}</td>
                  <td className="py-2.5 px-3 text-right font-bold text-emerald-800">
                    ${f.ahorroAcumulado.toLocaleString('es-CO')}
                  </td>
                  <td className={`py-2.5 px-3 text-right font-bold ${f.flujoRecuperacionAcumulado >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                    ${f.flujoRecuperacionAcumulado.toLocaleString('es-CO')}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-900 text-white font-mono text-[11px] font-bold">
              <tr>
                <td className="py-2.5 px-3 font-sans uppercase">TOTAL HORIZONTE ({escenario.numeroPeriodos} per.)</td>
                <td className="py-2.5 px-2.5 text-right">{resultado.unidadesTotalesVendidasHorizonte}</td>
                <td className="py-2.5 px-2.5 text-right">{resultado.stockFinalHorizonte}</td>
                <td className="py-2.5 px-3 text-right text-amber-300">-${resultado.totalRecomprasHorizonte.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right">${resultado.ingresosTotalesHorizonte.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right text-rose-300">-${resultado.gastosOperativosTotalesHorizonte.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right text-emerald-300">${resultado.gananciaTotalHorizonte.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right text-emerald-300">+${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right text-emerald-300">${resultado.ahorroTotalAcumulado.toLocaleString('es-CO')}</td>
                <td className="py-2.5 px-3 text-right">${resultado.flujoCajaNetoHorizonte.toLocaleString('es-CO')}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Proyectos Guardados */}
      {escenariosSimulador.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-slate-700" />
            <h3 className="text-xs font-extrabold text-slate-900 uppercase">
              Proyectos &amp; Metas Guardados en Base de Datos ({escenariosSimulador.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {escenariosSimulador.map((esc) => {
              const sim = simularInversionYAhorro(esc, liquidezActual);
              const ingReal = ventasRapidas
                .filter((v) => v.proyectoInversionId === esc.id)
                .reduce((s, v) => s + Number(v.total || 0), 0);
              return (
                <div
                  key={esc.id}
                  className={`p-3 border rounded-lg flex flex-col justify-between gap-2 ${
                    esc.id === escenario.id ? 'border-slate-900 bg-white ring-1 ring-slate-900' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900">{esc.nombre}</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {esc.numeroPeriodos} per. ({esc.frecuencia}) • Inv. Meta: ${sim.inversionInicialTotal.toLocaleString('es-CO')}
                    </div>
                    <div className="text-[10.5px] font-mono font-bold text-emerald-700 mt-1">
                      Ingresado Real: ${ingReal.toLocaleString('es-CO')} / Meta Ahorro: ${sim.ahorroTotalAcumulado.toLocaleString('es-CO')}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setEscenario(esc)}
                      className="px-2.5 py-1 bg-slate-900 text-white rounded font-bold text-[10.5px]"
                    >
                      {esc.id === escenario.id ? 'Proyecto Activo' : 'Abrir Proyecto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`¿Eliminar proyecto "${esc.nombre}"?`)) eliminarEscenarioSimulador(esc.id);
                      }}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
