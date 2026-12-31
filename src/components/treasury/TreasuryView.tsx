import React, { useState } from 'react';
import { 
  Wallet, 
  Plus, 
  ArrowDownRight, 
  ArrowUpRight, 
  Search, 
  Paperclip, 
  Download, 
  Receipt, 
  RefreshCw, 
  ShieldCheck, 
  AlertCircle, 
  Trash2, 
  X, 
  FileText, 
  Settings,
  Zap,
  FileCheck2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  ArrowLeftRight
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { CashMovementModal } from './CashMovementModal';
import { PettyCashExpenseModal } from './PettyCashExpenseModal';
import { PettyCashConfigModal } from './PettyCashConfigModal';
import { generarPdfPlanillaCajaMenor } from '../../services/pdf/pettyCashPdf';
import { generarPdfComprobanteTesoreria } from '../../services/pdf/treasuryReceiptPdf';
import { generarPdfDocumentoSoporte } from '../../services/pdf/supportDocPdf';
import { generarPdfReporteIngresosRapidos } from '../../services/pdf/quickIncomeReportPdf';
import { generarPdfReporteGastosAdministrativos, ItemGastoAdministrativo } from '../../services/pdf/adminExpensesReportPdf';
import { generarPdfBalanceRealAsamblea } from '../../services/pdf/realBalanceAssemblyPdf';
import {
  calcularResumenCajaMenor,
  calcularSaldoCuentaAsientos,
  consolidarGastosYComprasPagadas,
  construirResumenEfectivoReal,
  construirTrazabilidadCajaMenor,
} from '../../services/accounting/treasuryBalances';
import { FONDO_CAJA_MENOR_INICIAL } from '../../db/initialData';
import { GastoCajaMenor, MovimientoTesoreria, Tercero } from '../../types';

export const TreasuryView: React.FC = () => {
  const { 
    state, 
    eliminarGastoCajaMenor, 
    legalizarYReembolsarCajaMenor,
    sincronizarFondoCajaMenorConSaldoReal,
    devolverExcedenteCajaMenor,
    reubicarEfectivoEntreCajas,
    registrarVentaRapida,
    eliminarVentaRapida,
    eliminarMovimientoTesoreria,
    emitirDocumentoSoporte,
    guardarTercero
  } = useAppStore();

  const { 
    asientos = [],
    movimientosTesoreria = [], 
    compras = [],
    ventasRapidas = [],
    documentosSoporte = [],
    terceros = [],
    empresa, 
    gastosCajaMenor = [], 
    fondoCajaMenor = FONDO_CAJA_MENOR_INICIAL 
  } = state;

  const [tabActivo, setTabActivo] = useState<'control_efectivo' | 'movimientos' | 'menudeo' | 'gastos_admin' | 'caja_menor'>('movimientos');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalGastoAbierto, setModalGastoAbierto] = useState(false);
  const [modalConfigFondoAbierto, setModalConfigFondoAbierto] = useState(false);
  const [tipoModal, setTipoModal] = useState<'RECIBO_CAJA' | 'COMPROBANTE_EGRESO'>('RECIBO_CAJA');
  const [cuentaModalInicial, setCuentaModalInicial] = useState<'110505' | '111005' | '110510'>('111005');
  const [esGastoAdminModal, setEsGastoAdminModal] = useState(false);
  const [movimientoEditando, setMovimientoEditando] = useState<MovimientoTesoreria | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [soporteSeleccionado, setSoporteSeleccionado] = useState<{ url: string; nombre: string } | null>(null);
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [reembolsando, setReembolsando] = useState(false);
  const [cuentaReembolso, setCuentaReembolso] = useState<'111005' | '110505'>('111005');
  const [montoObjetivoReubicar, setMontoObjetivoReubicar] = useState<number>(300000);

  // Estado formulario Ingresos Rápidos / Participación (%) - Solo Reporte Interno
  const [posConcepto, setPosConcepto] = useState('');
  const [posCantidad, setPosCantidad] = useState<number>(1);
  const [posValorUnitario, setPosValorUnitario] = useState<number>(0);
  const [posPorcentaje, setPosPorcentaje] = useState<number>(30);
  const [posCuentaDestino, setPosCuentaDestino] = useState<'110505' | '110510'>('110505');
  const [posCuentaIngreso, setPosCuentaIngreso] = useState<'429505' | '417515'>('429505');

  // Estado modal rápido de Documento Soporte desde Caja Menor
  const [valeParaDs, setValeParaDs] = useState<GastoCajaMenor | null>(null);
  const [dsDocumentoProv, setDsDocumentoProv] = useState('');
  const [dsReteFuentePct, setDsReteFuentePct] = useState<number>(0);

  // Cálculo dinámico y en tiempo real de saldos conectando exclusivamente Asientos Contables reales
  const saldoCajaGeneralReal = calcularSaldoCuentaAsientos(asientos, '110505');
  const saldoBancosReal = calcularSaldoCuentaAsientos(asientos, '111005');

  // Cálculos reales de Caja Menor (110510): deriva 100% de asientos en 110510 menos vales pendientes (sin doble conteo)
  const {
    fondoConfigurado,
    valesPendientes,
    totalValesPendientes: totalGastadoPendiente,
    saldoContable110510,
    saldoDisponibleCajaMenor,
    fondoSinFondeoContable,
    fondeoNeto110510,
    totalEgresosDirectos110510,
    totalGastadoRealCajaMenor,
    baseEfectivaCajaMenor,
    diferenciaFondeoVsAsignado,
    porcentajeConsumo,
  } = calcularResumenCajaMenor({ asientos, gastosCajaMenor, fondoCajaMenor });

  const trazabilidadCajaMenor = construirTrazabilidadCajaMenor({
    asientos,
    movimientosTesoreria,
    ventasRapidas,
  });

  const resumenEfectivoReal = construirResumenEfectivoReal({
    asientos,
    movimientosTesoreria,
    ventasRapidas,
    gastosCajaMenor,
  });

  // Cálculos de Ingresos Rápidos / Participación (%)
  const totalBaseReferencia = ventasRapidas.reduce((acc, v) => acc + (v.valorBaseVenta ?? v.total), 0);
  const totalIngresoNetoEmpresa = ventasRapidas.reduce((acc, v) => acc + v.total, 0);
  const valorBasePreview = Math.round(posCantidad * posValorUnitario);
  const ingresoNetoPreview = Math.round(valorBasePreview * (Math.max(1, Math.min(100, posPorcentaje || 0)) / 100));

  const movimientosFiltrados = movimientosTesoreria.filter(m =>
    m.terceroNombre?.toLowerCase().includes(busqueda.toLowerCase()) ||
    m.concepto?.toLowerCase().includes(busqueda.toLowerCase()) ||
    (m.consecutivoTipo || '').toLowerCase().includes(busqueda.toLowerCase()) ||
    m.numero.toString().includes(busqueda)
  );

  const abrirModal = (
    tipo: 'RECIBO_CAJA' | 'COMPROBANTE_EGRESO',
    cuenta: '110505' | '111005' | '110510' = tipo === 'RECIBO_CAJA' ? '110505' : '111005',
    esGastoAdmin = false
  ) => {
    setMovimientoEditando(null);
    setTipoModal(tipo);
    setCuentaModalInicial(cuenta);
    setEsGastoAdminModal(esGastoAdmin);
    setModalAbierto(true);
  };

  const abrirEdicionMovimiento = (mov: MovimientoTesoreria) => {
    setMovimientoEditando(mov);
    setTipoModal(mov.tipo);
    setCuentaModalInicial((mov.cuentaBancariaOCaja as '110505' | '111005' | '110510') || '110505');
    setEsGastoAdminModal(Boolean(mov.cuentaContrapartida?.startsWith('51') || mov.cuentaContrapartida?.startsWith('52')));
    setModalAbierto(true);
  };

  // Consolidado en tiempo real de Gastos Administrativos (51xx/52xx), Costos (61xx) y Compras Pagadas
  const gastosAdministrativos: ItemGastoAdministrativo[] = consolidarGastosYComprasPagadas({
    movimientosTesoreria,
    gastosCajaMenor,
    compras,
  });

  const totalGastosAdmin = gastosAdministrativos.reduce((acc, g) => acc + g.valor, 0);
  const totalGastosDesdeCajaGeneral = gastosAdministrativos
    .filter((g) => g.origenCuenta === '110505')
    .reduce((acc, g) => acc + g.valor, 0);
  const totalGastosDesdeBancosOCajaMenor = totalGastosAdmin - totalGastosDesdeCajaGeneral;

  const handleDescargarReporteGastosAdmin = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfReporteGastosAdministrativos(
        empresa,
        gastosAdministrativos,
        saldoCajaGeneralReal
      );
      pdf.save(`Reporte_Gastos_Administrativos_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de gastos administrativos:', err);
      alert('No se pudo generar el PDF de gastos administrativos.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarBalanceRealAsamblea = async () => {
    try {
      setGenerandoPdf(true);
      const pdf = await generarPdfBalanceRealAsamblea(state);
      pdf.save(`Informe_Balance_Real_Asamblea_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando Informe Financiero de Balance Real:', err);
      alert('No se pudo generar el Informe Financiero de Balance Real para Asamblea.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleDescargarComprobantePdf = async (mov: MovimientoTesoreria) => {
    try {
      const pdf = await generarPdfComprobanteTesoreria(empresa, mov);
      const nombre = mov.consecutivoTipo || `${mov.tipo === 'RECIBO_CAJA' ? 'RC' : 'CE'}-${mov.numero}`;
      pdf.save(`Comprobante_${nombre}_${mov.fecha}.pdf`);
    } catch (err) {
      console.error('Error generando PDF del comprobante:', err);
      alert('No se pudo generar el PDF del comprobante.');
    }
  };

  const handleDescargarPlanillaPdf = async () => {
    try {
      setGenerandoPdf(true);
      const doc = await generarPdfPlanillaCajaMenor(
        empresa,
        fondoCajaMenor,
        gastosCajaMenor,
        undefined,
        saldoContable110510
      );
      doc.save(`Planilla_Caja_Menor_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando planilla de caja menor:', err);
      alert('No se pudo generar el PDF de la planilla de caja menor.');
    } finally {
      setGenerandoPdf(false);
    }
  };

  const handleLegalizarReembolso = () => {
    if (!fondoConfigurado) {
      alert('Debes configurar o aperturar el fondo de caja menor primero.');
      setModalConfigFondoAbierto(true);
      return;
    }
    if (valesPendientes.length === 0) {
      alert('No hay vales pendientes por reembolsar en este momento.');
      return;
    }
    const origenNombre = cuentaReembolso === '110505' ? 'Caja General (110505)' : 'Bancos Nacionales (111005)';
    if (!window.confirm(`¿Deseas legalizar y reembolsar ${valesPendientes.length} vales por $${totalGastadoPendiente.toLocaleString('es-CO')} desde ${origenNombre}?`)) {
      return;
    }
    setReembolsando(true);
    try {
      const res = legalizarYReembolsarCajaMenor(cuentaReembolso);
      if (res) {
        alert(`Reembolso de Caja Menor ejecutado con éxito.\nTotal reembolsado: $${totalGastadoPendiente.toLocaleString('es-CO')} COP.`);
      }
    } catch (err) {
      console.error('Error al reembolsar caja menor:', err);
    } finally {
      setReembolsando(false);
    }
  };

  const handleRegistrarVentaRapida = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posConcepto.trim() || posCantidad <= 0 || posValorUnitario <= 0) {
      alert('Ingresa el concepto, cantidad y valor base mayor a $0.');
      return;
    }
    if (posPorcentaje <= 0 || posPorcentaje > 100) {
      alert('El porcentaje de participación debe estar entre 1% y 100%.');
      return;
    }
    registrarVentaRapida({
      concepto: posConcepto,
      cantidad: Number(posCantidad),
      valorUnitario: Number(posValorUnitario),
      porcentajeParticipacion: Number(posPorcentaje),
      cuentaDestinoPuc: posCuentaDestino,
      cuentaIngresoPuc: posCuentaIngreso,
    });
    setPosConcepto('');
    setPosCantidad(1);
    setPosValorUnitario(0);
  };

  const handleDescargarReporteIngresosPdf = async () => {
    if (ventasRapidas.length === 0) {
      alert('No hay registros de ingresos rápidos para generar el reporte.');
      return;
    }
    try {
      const pdf = await generarPdfReporteIngresosRapidos(empresa, ventasRapidas);
      pdf.save(`Reporte_Ingresos_Rapidos_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando reporte PDF:', err);
      alert('No se pudo generar el reporte PDF.');
    }
  };

  const handleAbrirEmitirDsDesdeVale = (g: GastoCajaMenor) => {
    setValeParaDs(g);
    setDsDocumentoProv(g.proveedorDocumento || '');
    setDsReteFuentePct(0);
  };

  const handleConfirmarEmitirDsDesdeVale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valeParaDs) return;
    if (!dsDocumentoProv.trim()) {
      alert('Ingresa la Cédula o NIT del proveedor no obligado a facturar para el XML ante la DIAN.');
      return;
    }

    let prov: Tercero | undefined = terceros.find(t => t.id === valeParaDs.terceroId || t.numeroDocumento === dsDocumentoProv.trim());
    if (!prov) {
      prov = {
        id: `ter-noobl-${Date.now()}`,
        tipoDocumento: '13',
        numeroDocumento: dsDocumentoProv.trim(),
        dv: '0',
        tipoPersona: '2',
        razonSocial: valeParaDs.proveedor,
        esCliente: false,
        esProveedor: true,
        direccion: empresa.direccion,
        ciudad: empresa.ciudad,
        codigoDaneMunicipio: empresa.codigoDaneMunicipio || '47745',
        departamento: empresa.departamento,
        codigoDaneDepartamento: empresa.codigoDaneDepartamento || '47',
        telefono: '0000000000',
        email: '',
        emailFacturacion: '',
        responsabilidadFiscal: 'R-99-PN',
        regimen: '49',
      };
      guardarTercero(prov);
    }

    const reteVal = Math.round(valeParaDs.valor * (dsReteFuentePct / 100));
    const ds = emitirDocumentoSoporte(
      {
        fecha: valeParaDs.fecha,
        proveedorId: prov.id,
        proveedor: prov,
        descripcionServicio: `Vale Caja Menor #${valeParaDs.numeroVale}: ${valeParaDs.concepto}`,
        cuentaGastoPuc: valeParaDs.cuentaGastoPuc,
        valorBruto: valeParaDs.valor,
        porcentajeReteFuente: dsReteFuentePct,
        valorReteFuente: reteVal,
        valorNetoPagar: valeParaDs.valor - reteVal,
      },
      valeParaDs.id
    );

    setValeParaDs(null);
    if (ds) {
      alert(`Documento Soporte Electrónico ${ds.numeroCompleto} emitido y validado ante la DIAN.\nCUDS: ${ds.cuds?.slice(0, 24)}...`);
    }
  };

  const handleDescargarDsPdf = async (docId: string) => {
    const ds = documentosSoporte.find(d => d.id === docId);
    if (!ds) return;
    const pdf = await generarPdfDocumentoSoporte(empresa, ds);
    pdf.save(`Documento_Soporte_${ds.numeroCompleto}.pdf`);
  };

  return (
    <div className="space-y-4 text-xs text-slate-900">
      {/* Selector de Pestañas de Tesorería */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 bg-white border border-[#E6E3DC] rounded-[5px]">
        <div className="flex flex-wrap items-center gap-1 bg-[#FAF9F6] border border-[#E6E3DC] p-0.5 rounded-[4px]">
          <button
            type="button"
            onClick={() => setTabActivo('movimientos')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tabActivo === 'movimientos'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Entradas, Actas &amp; Bancos</span>
          </button>

          <button
            type="button"
            onClick={() => setTabActivo('control_efectivo')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
              tabActivo === 'control_efectivo'
                ? 'bg-[#0F5132] text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Control Efectivo Real</span>
            {resumenEfectivoReal.hayDesbalanceCajas && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-[3px] font-mono text-[9.5px] bg-amber-100 text-amber-900 border border-amber-300 font-bold">
                !
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTabActivo('menudeo')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tabActivo === 'menudeo'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <Zap className={`w-3.5 h-3.5 ${tabActivo === 'menudeo' ? 'text-emerald-200' : 'text-[#0F5132]'}`} aria-hidden="true" />
            <span>Ingresos Rápidos (%)</span>
            {ventasRapidas.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-[3px] font-mono text-[9.5px] bg-emerald-50 text-[#0F5132] border border-emerald-200 font-bold">
                {ventasRapidas.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTabActivo('gastos_admin')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tabActivo === 'gastos_admin'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <FileText className={`w-3.5 h-3.5 ${tabActivo === 'gastos_admin' ? 'text-rose-200' : 'text-rose-600'}`} aria-hidden="true" />
            <span>Gastos Administrativos</span>
            {gastosAdministrativos.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-[3px] font-mono text-[9.5px] bg-rose-50 text-rose-800 border border-rose-200 font-bold">
                {gastosAdministrativos.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTabActivo('caja_menor')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer ${
 tabActivo === 'caja_menor'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Caja Menor &amp; Doc. Soporte</span>
            {valesPendientes.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-[3px] font-mono text-[9.5px] bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                {valesPendientes.length}
              </span>
            )}
          </button>
        </div>

        <div className="text-slate-500 text-[11px] font-mono">
          {empresa.sigla} · NIT {empresa.nit}-{empresa.dv}
        </div>
      </div>

      {/* Matriz Continua 1px de Saldos de Tesorería */}
      <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-3 gap-px">
        <div className="bg-white p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              110505 · Caja General
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1 truncate">
              ${saldoCajaGeneralReal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">Efectivo físico disponible</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => abrirModal('RECIBO_CAJA', '110505', false)}
              className="px-3 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer"
            >
              <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Entrada</span>
            </button>
            <button
              type="button"
              onClick={() => abrirModal('COMPROBANTE_EGRESO', '110505', true)}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer"
              title="Pagar y reportar gasto administrativo directamente desde Caja General (110505)"
            >
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gasto Adm.</span>
            </button>
          </div>
        </div>

        <div className="bg-white p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              111005 · Bancos Nacionales
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1 truncate">
              ${saldoBancosReal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5">Cuentas bancarias corrientes/ahorros</p>
          </div>
          <button
            type="button"
            onClick={() => abrirModal('COMPROBANTE_EGRESO', '111005', false)}
            className="px-3 py-1.5 bg-[#FAF9F6] hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] font-bold flex items-center gap-1.5 transition text-xs shrink-0 cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Egreso (CE)</span>
          </button>
        </div>

        <div className="bg-white p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              110510 · Caja Menor
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 mt-1 truncate">
              ${saldoDisponibleCajaMenor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
            </div>
            <p className="text-[10px] text-slate-500 mt-0.5 truncate">
              {fondoSinFondeoContable
                ? `Fondo autorizado $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')} sin traslado contable en 110510`
                : fondoConfigurado
                  ? diferenciaFondeoVsAsignado > 0
                    ? `Asignado: $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')} · En libros 110510: $${saldoContable110510.toLocaleString('es-CO')}`
                    : `Asignado: $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')} · Gastado: $${totalGastadoRealCajaMenor.toLocaleString('es-CO')}`
                  : saldoDisponibleCajaMenor > 0
                    ? `En libros 110510: $${saldoContable110510.toLocaleString('es-CO')} · Gastado: $${totalGastadoRealCajaMenor.toLocaleString('es-CO')}`
                    : 'Fondo rotatorio sin fondear'}
            </p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => abrirModal('COMPROBANTE_EGRESO', '110510', true)}
              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer"
              title="Pagar gasto administrativo (Contador, Notaría, Papelería, etc.) desde Caja Menor (110510)"
            >
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gasto Adm.</span>
            </button>
            <button
              type="button"
              onClick={() => setTabActivo('caja_menor')}
              className="px-3 py-1.5 bg-[#FAF9F6] hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px] cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{fondoConfigurado ? 'Gestionar' : 'Aperturar'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Franja Directa de Efectivo Real Consolidado (110505 + 110510) */}
      <div className={`px-4 py-2.5 rounded-[5px] border flex flex-wrap items-center justify-between gap-2 text-[11px] ${
        resumenEfectivoReal.hayDesbalanceCajas
          ? 'bg-amber-50 border-amber-300 text-amber-950'
          : 'bg-[#FAF9F6] border-[#E6E3DC] text-slate-700'
      }`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            Efectivo Real Total Hoy (110505 + 110510 − Vales):{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              ${resumenEfectivoReal.efectivoRealDisponibleHoy.toLocaleString('es-CO')}
            </strong>
          </span>
          <span className="text-slate-500">
            Entró en efectivo (sin traslados):{' '}
            <strong className="font-mono tabular-nums text-[#0F5132]">
              ${resumenEfectivoReal.totalEntradasRealesExternas.toLocaleString('es-CO')}
            </strong>
          </span>
          <span className="text-slate-500">
            Gastado en efectivo:{' '}
            <strong className="font-mono tabular-nums text-rose-700">
              -${resumenEfectivoReal.totalGastosEfectivoConsolidado.toLocaleString('es-CO')}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDescargarBalanceRealAsamblea}
            disabled={generandoPdf}
            className="px-2.5 py-1 rounded-[4px] bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[10.5px] flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            <span>Balance Real Asamblea (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => setTabActivo('control_efectivo')}
            className="px-2.5 py-1 rounded-[4px] bg-white hover:bg-[#EFECE6] text-[#0F5132] border border-[#D3CEC3] font-bold text-[10.5px] transition cursor-pointer"
          >
            {resumenEfectivoReal.hayDesbalanceCajas ? 'Revisar Desbalance de Cajas →' : 'Ver Cuadre Directo →'}
          </button>
        </div>
      </div>

      {/* =========================================================
          PESTAÑA CONTROL DE EFECTIVO REAL (110505 + 110510 SIN INFLACIÓN POR TRASLADOS)
          ========================================================= */}
      {tabActivo === 'control_efectivo' && (
        <div className="space-y-4">
          <div className="p-4 rounded-[5px] bg-white border border-[#E6E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
                <span>Balance Real Consolidado &amp; Sustentación de Asamblea</span>
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Genera el informe oficial con Balance General, PyG, Arqueo de Efectivo (1105/1110), sustentación de gastos y sello SHA-256 validable
              </p>
            </div>
            <button
              type="button"
              onClick={handleDescargarBalanceRealAsamblea}
              disabled={generandoPdf}
              className="px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{generandoPdf ? 'Generando Informe...' : 'Descargar Balance Real Asamblea (PDF)'}</span>
            </button>
          </div>
          {resumenEfectivoReal.hayDesbalanceCajas && (
            <div className="p-4 rounded-[5px] bg-amber-50 border border-amber-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-xs font-extrabold text-amber-950 uppercase tracking-wide">
                  Desbalance Interno entre Caja General (110505) y Caja Menor (110510)
                </h3>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  {resumenEfectivoReal.motivoDesbalance}
                </p>
              </div>
            </div>
          )}

          {/* Ecuación Directa del Efectivo Real */}
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                1. Entró Realmente (Sin TR)
              </span>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0F5132] mt-1">
                ${resumenEfectivoReal.totalEntradasRealesExternas.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                {resumenEfectivoReal.entradasReales.length} entradas · Bancos→Caja:{' '}
                <span className="font-mono">
                  {resumenEfectivoReal.totalNetoTrasladosBanco >= 0 ? '+' : '-'}$
                  {Math.abs(resumenEfectivoReal.totalNetoTrasladosBanco).toLocaleString('es-CO')}
                </span>
              </span>
            </div>

            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                2. Se Gastó en Efectivo
              </span>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-700 mt-1">
                -${resumenEfectivoReal.totalGastosEfectivoConsolidado.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Directos CE: <span className="font-mono">${resumenEfectivoReal.totalGastosDirectosEfectivo.toLocaleString('es-CO')}</span> · Vales:{' '}
                <span className="font-mono">${resumenEfectivoReal.totalValesPendientes.toLocaleString('es-CO')}</span>
              </span>
            </div>

            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                3. Efectivo Real Disponible Hoy
              </span>
              <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${
                resumenEfectivoReal.efectivoRealDisponibleHoy < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}>
                ${resumenEfectivoReal.efectivoRealDisponibleHoy.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Suma exacta de 110505 + 110510 − Vales
              </span>
            </div>

            <div className="bg-[#FAF9F6] p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Traslados Internos (No Suman)
              </span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-700 mt-1">
                ${resumenEfectivoReal.totalTrasladosEntreCajas.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                {resumenEfectivoReal.trasladosEntreCajas.length} movimientos entre 110505 ↔ 110510
              </span>
            </div>
          </div>

          {/* Asistente Directo de Distribución Real entre Caja General y Caja Menor */}
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="w-4 h-4 text-[#0F5132]" />
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                    Repartir Efectivo Real entre Caja General (110505) y Caja Menor (110510)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Reubica tu efectivo contable real (${resumenEfectivoReal.saldoContableTotal1105.toLocaleString('es-CO')}) sin inflar ni duplicar saldos
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[0, 300000, 500000]
                  .filter((v) => v <= Math.max(0, resumenEfectivoReal.saldoContableTotal1105))
                  .map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMontoObjetivoReubicar(preset)}
                      className="px-2.5 py-1 rounded-[4px] bg-[#FAF9F6] hover:bg-[#EFECE6] border border-[#D3CEC3] text-slate-800 font-mono text-[10.5px] font-bold cursor-pointer"
                    >
                      Dejar ${preset.toLocaleString('es-CO')} en C. Menor
                    </button>
                  ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-4">
                <label className="block font-bold text-slate-700 mb-1">
                  ¿Cuánto dinero real debe quedar en Caja Menor (110510)?
                </label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, Math.round(resumenEfectivoReal.saldoContableTotal1105))}
                  step={10000}
                  value={montoObjetivoReubicar}
                  onChange={(e) => setMontoObjetivoReubicar(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-mono font-bold text-slate-900"
                />
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-2 text-[11px] bg-[#FAF9F6] p-2.5 rounded-[4px] border border-[#E6E3DC]">
                <div>
                  <span className="text-slate-500 block text-[10px]">Nueva Caja Menor (110510)</span>
                  <strong className="font-mono text-slate-900">
                    ${Math.max(0, montoObjetivoReubicar || 0).toLocaleString('es-CO')}
                  </strong>
                </div>
                <div className="border-l border-[#E6E3DC] pl-2">
                  <span className="text-slate-500 block text-[10px]">Nueva Caja General (110505)</span>
                  <strong className={`font-mono ${
                    resumenEfectivoReal.saldoContableTotal1105 - (montoObjetivoReubicar || 0) < 0
                      ? 'text-rose-700'
                      : 'text-[#0F5132]'
                  }`}>
                    ${(resumenEfectivoReal.saldoContableTotal1105 - (montoObjetivoReubicar || 0)).toLocaleString('es-CO')}
                  </strong>
                </div>
              </div>

              <div className="lg:col-span-3">
                <button
                  type="button"
                  disabled={
                    resumenEfectivoReal.saldoContableTotal1105 <= 0 ||
                    montoObjetivoReubicar < 0 ||
                    montoObjetivoReubicar > resumenEfectivoReal.saldoContableTotal1105
                  }
                  onClick={() => {
                    const obj = Math.round(Number(montoObjetivoReubicar) || 0);
                    const res = reubicarEfectivoEntreCajas(obj);
                    if (res) {
                      alert(
                        `Saldos cuadrados sin inflar efectivo:\n• Caja Menor (110510): $${res.objetivoCajaMenor.toLocaleString('es-CO')}\n• Caja General (110505): $${res.cajaGeneralResultante.toLocaleString('es-CO')}`
                      );
                    }
                  }}
                  className="w-full px-3 py-2 bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-40 text-white font-bold rounded-[4px] text-xs transition cursor-pointer"
                >
                  Aplicar Reparto Real
                </button>
              </div>
            </div>
          </div>

          {/* 3 Tablas Directas: Entradas Reales | Traslados Internos (Posibles Infladores) | Gastos */}
          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <div className="px-4 py-2.5 border-b border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                A. Dinero Real Que Entró a Efectivo (110505 / 110510)
              </h4>
              <span className="font-mono font-bold text-[#0F5132]">
                Total: ${resumenEfectivoReal.totalEntradasRealesExternas.toLocaleString('es-CO')}
              </span>
            </div>
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-500 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-2 px-3.5">Comprobante</th>
                  <th className="py-2 px-3.5">Fecha</th>
                  <th className="py-2 px-3.5">Caja</th>
                  <th className="py-2 px-3.5">Tercero / Socio</th>
                  <th className="py-2 px-3.5">Concepto</th>
                  <th className="py-2 px-3.5 text-right">Valor</th>
                  <th className="py-2 px-3.5 text-center">Anular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {resumenEfectivoReal.entradasReales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      No hay entradas reales en efectivo registradas.
                    </td>
                  </tr>
                ) : (
                  resumenEfectivoReal.entradasReales.map((item) => (
                    <tr key={`${item.asientoId}-${item.comprobante}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-2 px-3.5 font-mono font-bold text-slate-900">{item.comprobante}</td>
                      <td className="py-2 px-3.5 font-mono text-slate-600">{item.fecha}</td>
                      <td className="py-2 px-3.5 font-mono text-slate-700">{item.cuentaEfectivo}</td>
                      <td className="py-2 px-3.5 font-semibold text-slate-900">{item.tercero}</td>
                      <td className="py-2 px-3.5 text-slate-600 max-w-[240px] truncate" title={item.concepto}>{item.concepto}</td>
                      <td className="py-2 px-3.5 text-right font-mono font-bold text-emerald-700">
                        +${item.valor.toLocaleString('es-CO')}
                      </td>
                      <td className="py-2 px-3.5 text-center">
                        {item.movimientoId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Anular entrada ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?`)) {
                                eliminarMovimientoTesoreria(item.movimientoId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Anular entrada"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : item.ventaRapidaId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar ingreso rápido ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?`)) {
                                eliminarVentaRapida(item.ventaRapidaId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Eliminar ingreso rápido"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <div className="px-4 py-2.5 border-b border-[#E6E3DC] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  B. Traslados Internos entre Cajas y Bancos (No Suman Dinero Nuevo)
                </h4>
                <p className="text-[10.5px] text-slate-500">
                  Si ves traslados repetidos hacia 110510 aquí, anúlalos para quitar el saldo duplicado de Caja Menor
                </p>
              </div>
              <span className="font-mono font-bold text-slate-700">
                {resumenEfectivoReal.trasladosEntreCajas.length + resumenEfectivoReal.trasladosBancoCaja.length} traslados
              </span>
            </div>
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-500 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-2 px-3.5">Comprobante</th>
                  <th className="py-2 px-3.5">Fecha</th>
                  <th className="py-2 px-3.5">Ruta</th>
                  <th className="py-2 px-3.5">Concepto</th>
                  <th className="py-2 px-3.5 text-right">Monto Movido</th>
                  <th className="py-2 px-3.5 text-center">Anular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {resumenEfectivoReal.trasladosEntreCajas.length === 0 && resumenEfectivoReal.trasladosBancoCaja.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No hay traslados internos entre cajas ni retiros desde bancos.
                    </td>
                  </tr>
                ) : (
                  [...resumenEfectivoReal.trasladosEntreCajas, ...resumenEfectivoReal.trasladosBancoCaja].map((item) => (
                    <tr key={`${item.asientoId}-${item.comprobante}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-2 px-3.5 font-mono font-bold text-slate-900">{item.comprobante}</td>
                      <td className="py-2 px-3.5 font-mono text-slate-600">{item.fecha}</td>
                      <td className="py-2 px-3.5 font-mono text-blue-800 font-semibold">{item.cuentaContrapartida}</td>
                      <td className="py-2 px-3.5 text-slate-600 max-w-[280px] truncate" title={item.concepto}>
                        {item.concepto}
                      </td>
                      <td className="py-2 px-3.5 text-right font-mono font-bold text-slate-800">
                        ${item.valor.toLocaleString('es-CO')}
                      </td>
                      <td className="py-2 px-3.5 text-center">
                        {item.movimientoId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `¿Anular el traslado ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?\nEsto devolverá los saldos exactamente a como estaban antes de este traslado.`
                                )
                              ) {
                                eliminarMovimientoTesoreria(item.movimientoId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Anular traslado duplicado"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <div className="px-4 py-2.5 border-b border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                C. Gastos y Vales Pagados con Efectivo (110505 / 110510)
              </h4>
              <span className="font-mono font-bold text-rose-700">
                Total: -${resumenEfectivoReal.totalGastosEfectivoConsolidado.toLocaleString('es-CO')}
              </span>
            </div>
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-500 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-2 px-3.5">Comprobante</th>
                  <th className="py-2 px-3.5">Fecha</th>
                  <th className="py-2 px-3.5">Salió de</th>
                  <th className="py-2 px-3.5">Beneficiario</th>
                  <th className="py-2 px-3.5">Concepto</th>
                  <th className="py-2 px-3.5 text-right">Valor</th>
                  <th className="py-2 px-3.5 text-center">Anular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {resumenEfectivoReal.gastosEfectivo.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      No hay gastos en efectivo registrados.
                    </td>
                  </tr>
                ) : (
                  resumenEfectivoReal.gastosEfectivo.map((item) => (
                    <tr key={`${item.id}-${item.comprobante}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-2 px-3.5 font-mono font-bold text-slate-900">{item.comprobante}</td>
                      <td className="py-2 px-3.5 font-mono text-slate-600">{item.fecha}</td>
                      <td className="py-2 px-3.5 font-mono text-slate-700">{item.cuentaEfectivo}</td>
                      <td className="py-2 px-3.5 font-semibold text-slate-900">{item.tercero}</td>
                      <td className="py-2 px-3.5 text-slate-600 max-w-[240px] truncate" title={item.concepto}>{item.concepto}</td>
                      <td className="py-2 px-3.5 text-right font-mono font-bold text-rose-700">
                        -${item.valor.toLocaleString('es-CO')}
                      </td>
                      <td className="py-2 px-3.5 text-center">
                        {item.movimientoId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Anular gasto ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?`)) {
                                eliminarMovimientoTesoreria(item.movimientoId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Anular gasto directo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : item.gastoCajaMenorId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`¿Eliminar vale ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?`)) {
                                eliminarGastoCajaMenor(item.gastoCajaMenorId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                            title="Eliminar vale"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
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

      {/* =========================================================
          PESTAÑA 1: HISTORIAL DE ENTRADAS, ACTAS Y EGRESOS
          ========================================================= */}
      {tabActivo === 'movimientos' && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-white rounded-[5px] border border-[#E6E3DC]">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                Historial Inteligente de Entradas, Actas Internas &amp; Egresos
              </h3>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Distingue operaciones DIAN, Actas de Aportes de Socios (ACT), Traslados Internos (TR) y Egresos (CE) con PDF firmable
              </p>
            </div>
            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                placeholder="Buscar por ACT, RC, tercero o concepto..."
                aria-label="Buscar movimientos de tesorería"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-[#FAF9F6] focus:bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-3 px-3.5 whitespace-nowrap">Comprobante</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Fecha</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Clasificación Tributaria</th>
                  <th className="py-3 px-3.5">Tercero / Socio</th>
                  <th className="py-3 px-3.5">Concepto</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Cuenta PUC</th>
                  <th className="py-3 px-3.5 text-center whitespace-nowrap">Soporte & PDF</th>
                  <th className="py-3 px-3.5 text-right whitespace-nowrap">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {movimientosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      <Wallet className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                      No hay movimientos registrados aún. Haz clic en <strong>"Registrar Entrada"</strong> para iniciar.
                    </td>
                  </tr>
                ) : (
                  movimientosFiltrados.map((m) => {
                    const docLabel = m.consecutivoTipo || (m.tipo === 'RECIBO_CAJA' ? `RC-${m.numero}` : `CE-${m.numero}`);
                    const esDian = m.clasificacionDian === 'OPERACIONAL_DIAN';
                    const esTraslado = m.clasificacionDian === 'TRASLADO_INTERNO' || m.esCajaMenor;
                    return (
                      <tr key={m.id} className="hover:bg-[#FAF9F6] transition-colors">
                        <td className="py-3 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {docLabel}
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 font-mono whitespace-nowrap">{m.fecha}</td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          {esDian ? (
                            <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              Operacional (DIAN)
                            </span>
                          ) : esTraslado ? (
                            <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              Traslado Interno (No DIAN)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                              {m.esAporteEspecie ? 'Aporte Especie (No DIAN)' : 'Soporte Interno (No DIAN)'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-slate-900 font-semibold">{m.terceroNombre}</td>
                        <td className="py-3 px-3.5 text-slate-600 max-w-[220px] truncate" title={m.concepto}>{m.concepto}</td>
                        <td className="py-3 px-3.5 font-mono text-slate-700 whitespace-nowrap">{m.cuentaBancariaOCaja}</td>
                        <td className="py-3 px-3.5 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleDescargarComprobantePdf(m)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold text-[10px] transition"
                              title="Descargar Comprobante / Acta en PDF con firmas"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF</span>
                            </button>
                            {m.soporteUrl && (
                              <button
                                onClick={() => setSoporteSeleccionado({ url: m.soporteUrl!, nombre: m.soporteNombre || 'Soporte adjunto' })}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#FAF9F6] hover:bg-slate-200 text-slate-800 font-bold border border-[#D3CEC3] text-[10px]"
                                title="Ver voucher/soporte adjunto"
                              >
                                <Paperclip className="w-3 h-3 text-slate-600" />
                                <span>Ver</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => abrirEdicionMovimiento(m)}
                              className="p-1 text-slate-500 hover:text-[#0F5132] rounded transition cursor-pointer"
                              title="Editar titular, concepto, fecha o clasificación contable"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`¿Deseas anular/revertir el movimiento ${docLabel} por $${m.valor.toLocaleString('es-CO')}?\nEsto eliminará también su asiento contable y restaurará los saldos anteriores.`)) {
                                  eliminarMovimientoTesoreria(m.id);
                                }
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                              title="Anular / Revertir movimiento y su asiento contable"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className={`py-3 px-3.5 text-right font-mono font-bold whitespace-nowrap ${
 m.tipo === 'RECIBO_CAJA' ? 'text-emerald-700' : 'text-slate-700'
 }`}>
                          {m.tipo === 'RECIBO_CAJA' ? '+' : '-'}${m.valor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* =========================================================
          PESTAÑA 2: INGRESOS RÁPIDOS / PARTICIPACIÓN (%) — SOLO REPORTE INTERNO
          ========================================================= */}
      {tabActivo === 'menudeo' && (
        <div className="space-y-4">
          {/* Franja Métrica Unificada */}
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-3 gap-px">
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Registros de Ingreso Interno</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">{ventasRapidas.length} registros</div>
              <p className="text-[10.5px] text-slate-500 mt-0.5">Solo control interno • No va a la DIAN</p>
            </div>
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Venta Base de Referencia</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-700 mt-1">${totalBaseReferencia.toLocaleString('es-CO')}</div>
              <p className="text-[10.5px] text-slate-500 mt-0.5">Valor bruto antes de aplicar %</p>
            </div>
            <div className="bg-white p-4 flex items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Neto Ingresado a NeuroLabs</span>
                <div className="text-xl font-bold font-mono tabular-nums text-[#0F5132] mt-1">${totalIngresoNetoEmpresa.toLocaleString('es-CO')}</div>
                <p className="text-[10px] text-slate-500 mt-0.5">Sumado en tiempo real a Caja</p>
              </div>
              <button
                onClick={handleDescargarReporteIngresosPdf}
                disabled={ventasRapidas.length === 0}
                className="px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 transition shrink-0"
              >
                <Download className="w-4 h-4 text-emerald-300" />
                <span>Reporte PDF</span>
              </button>
            </div>
          </div>

          {/* Banner Explicativo */}
          <div className="p-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] flex items-start gap-2.5 text-[11px] text-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
            <div>
              <strong>Modo Reporte de Ingreso por Participación (%):</strong> Ingresa el valor de la venta de referencia (ej. impresiones, copias) y define qué porcentaje entra a NeuroLabs (ej. <strong>30%</strong>). El sistema suma a tu caja únicamente ese porcentaje neto y genera el <strong>Reporte PDF interno con firmas</strong>, sin emitir factura ni reportar a la DIAN.
            </div>
          </div>

          {/* Formulario Ágil con Porcentaje */}
          <form onSubmit={handleRegistrarVentaRapida} className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-slate-900" />
                <h3 className="text-sm font-bold text-slate-900">
                  Registrar Ingreso Rápido / Participación (%)
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Impresiones', 'Fotocopias', 'Participación Punto', 'Soporte Rápido'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPosConcepto(preset)}
                    className="px-2 py-1 rounded bg-[#FAF9F6] hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold transition"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Concepto *</label>
                <input
                  type="text"
                  value={posConcepto}
                  onChange={(e) => setPosConcepto(e.target.value)}
                  placeholder="Ej: Impresiones del día"
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900"
                  required
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block font-bold text-slate-700 mb-1">Cant.</label>
                <input
                  type="number"
                  min={1}
                  value={posCantidad}
                  onChange={(e) => setPosCantidad(Number(e.target.value))}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono font-bold text-slate-900"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Valor Base Venta ($)</label>
                <input
                  type="number"
                  min={1}
                  value={posValorUnitario || ''}
                  onChange={(e) => setPosValorUnitario(Number(e.target.value))}
                  placeholder="Ej: 10000"
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono font-bold text-slate-900"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">% Empresa</label>
                  <div className="flex gap-1">
                    {[30, 50, 100].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPosPorcentaje(pct)}
                        className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold font-mono border ${
 posPorcentaje === pct
 ? 'bg-[#0F5132] text-white border-[#0F5132]'
 : 'bg-[#FAF9F6] text-slate-600 border-[#E6E3DC]'
 }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  value={posPorcentaje}
                  onChange={(e) => setPosPorcentaje(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono font-bold text-slate-900"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Entra a Caja *</label>
                <select
                  value={posCuentaDestino}
                  onChange={(e) => setPosCuentaDestino(e.target.value as '110505' | '110510')}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono"
                >
                  <option value="110505">110505 Caja Gral.</option>
                  <option value="110510">110510 Caja Menor</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Cuenta PUC</label>
                <select
                  value={posCuentaIngreso}
                  onChange={(e) => setPosCuentaIngreso(e.target.value as '429505' | '417515')}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono"
                >
                  <option value="429505">429505 Otros Ing.</option>
                  <option value="417515">417515 Impresiones</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#EFECE6]">
              <div className="text-slate-600 font-mono text-xs flex flex-wrap items-center gap-2">
                <span>Venta Base: <strong className="text-slate-800">${valorBasePreview.toLocaleString('es-CO')}</strong></span>
                <span>×</span>
                <span className="px-1.5 py-0.5 rounded bg-[#FAF9F6] font-bold text-slate-900">{posPorcentaje || 0}%</span>
                <span>=</span>
                <strong className="text-emerald-700 text-sm">
                  Ingreso Neto a Caja: ${ingresoNetoPreview.toLocaleString('es-CO')} COP
                </strong>
                <span className="text-[10px] font-sans text-slate-400">(No va a DIAN)</span>
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Ingreso ({posPorcentaje}%)</span>
              </button>
            </div>
          </form>

          {/* Tabla de Reportes de Ingresos Rápidos */}
          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-700 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-3 px-3.5">No.</th>
                  <th className="py-3 px-3.5">Fecha & Hora</th>
                  <th className="py-3 px-3.5">Concepto</th>
                  <th className="py-3 px-3.5 text-right">Venta Base Ref.</th>
                  <th className="py-3 px-3.5 text-center">% NeuroLabs</th>
                  <th className="py-3 px-3.5">Destino Efectivo</th>
                  <th className="py-3 px-3.5">Control Tributario</th>
                  <th className="py-3 px-3.5 text-right">Neto Ingresado</th>
                  <th className="py-3 px-3.5 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {ventasRapidas.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      <Zap className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      No hay ingresos rápidos registrados aún. Usa el formulario arriba e indica el porcentaje que entra a NeuroLabs (ej. 30%).
                    </td>
                  </tr>
                ) : (
                  ventasRapidas.map((v) => (
                    <tr key={v.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-3.5 font-mono font-bold text-slate-900">#{v.numeroTicket}</td>
                      <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap">{v.fecha} {v.hora.slice(0, 5)}</td>
                      <td className="py-3 px-3.5 font-semibold text-slate-900">{v.concepto}</td>
                      <td className="py-3 px-3.5 text-right font-mono text-slate-500">
                        ${(v.valorBaseVenta ?? v.total).toLocaleString('es-CO')}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E6E3DC] font-mono font-bold text-slate-800 text-[10.5px]">
                          {v.porcentajeParticipacion ?? 100}%
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600">
                        {v.cuentaDestinoPuc === '110510' ? '110510 Caja Menor' : '110505 Caja General'}
                      </td>
                      <td className="py-3 px-3.5">
                        <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                          Reporte Interno (No DIAN)
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-700">
                        +${v.total.toLocaleString('es-CO')}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          onClick={() => {
                            if (window.confirm(`¿Eliminar el registro #${v.numeroTicket}?`)) eliminarVentaRapida(v.id);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* =========================================================
          PESTAÑA 3: REPORTE DE GASTOS ADMINISTRATIVOS DESDE CAJA / BANCOS
          ========================================================= */}
      {tabActivo === 'gastos_admin' && (
        <div className="space-y-4">
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-4 gap-px">
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Gastos Adm.</span>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-700 mt-1">
                ${totalGastosAdmin.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Clase 51xx consolidada</p>
            </div>
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pagado de Caja General</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                ${totalGastosDesdeCajaGeneral.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">Descontado de 110505</p>
            </div>
            <div className="bg-white p-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bancos y Caja Menor</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-700 mt-1">
                ${totalGastosDesdeBancosOCajaMenor.toLocaleString('es-CO')}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">111005 &amp; 110510</p>
            </div>
            <div className="p-4 flex flex-col justify-center gap-1.5 bg-[#FAF9F6]">
              <button
                onClick={() => abrirModal('COMPROBANTE_EGRESO', '110510', true)}
                className="w-full px-3 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Reportar Gasto Adm. (Caja Menor / Gral)</span>
              </button>
              <button
                onClick={handleDescargarReporteGastosAdmin}
                disabled={generandoPdf || gastosAdministrativos.length === 0}
                className="w-full px-3 py-1.5 bg-white hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition text-[11px] disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Reporte PDF Gastos Adm.</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <div className="px-4 py-3 border-b border-[#E6E3DC] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Relación Oficial de Gastos Administrativos (Descontados de Caja / Bancos)
                </h3>
                <p className="text-[10.5px] text-slate-500">
                  Cada gasto registrado resta automáticamente de tu Caja General (110505) o Bancos (111005) y genera su asiento contable PUC Clase 51
                </p>
              </div>
              <span className="text-[10.5px] font-mono text-slate-600">
                Saldo actual Caja General: <strong className="text-slate-900">${saldoCajaGeneralReal.toLocaleString('es-CO')}</strong>
              </span>
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-700 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
                <tr>
                  <th className="py-3 px-3.5">Comprobante</th>
                  <th className="py-3 px-3.5">Fecha</th>
                  <th className="py-3 px-3.5">Sale de</th>
                  <th className="py-3 px-3.5">Cuenta PUC</th>
                  <th className="py-3 px-3.5">Beneficiario / Proveedor</th>
                  <th className="py-3 px-3.5">Concepto del Gasto</th>
                  <th className="py-3 px-3.5 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {gastosAdministrativos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No hay gastos administrativos reportados desde Caja General o Bancos todavía. Usa <strong>“Reportar Gasto de Caja”</strong> para descontar un gasto de tus $ {saldoCajaGeneralReal.toLocaleString('es-CO')} disponibles.
                    </td>
                  </tr>
                ) : (
                  gastosAdministrativos.map((g, idx) => (
                    <tr key={`${g.comprobante}-${idx}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-3.5 font-mono font-bold text-slate-900">{g.comprobante}</td>
                      <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap">{g.fecha}</td>
                      <td className="py-3 px-3.5">
                        <span className="px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E6E3DC] font-semibold text-slate-800 text-[10.5px]">
                          {g.origenLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-700">{g.cuentaPuc}</td>
                      <td className="py-3 px-3.5 font-semibold text-slate-900">
                        <div>{g.beneficiario}</div>
                        {g.tarjetaProfesional && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[10px] font-bold">
                            T.P. {g.tarjetaProfesional}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-slate-700">
                        <div>{g.concepto}</div>
                        {g.valorRetefuente ? (
                          <span className="text-[10px] font-mono text-amber-800">
                            Retefuente: -${g.valorRetefuente.toLocaleString('es-CO')} • Neto desembolsado: ${(g.valor - g.valorRetefuente).toLocaleString('es-CO')}
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-rose-700">
                        -${g.valor.toLocaleString('es-CO')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* =========================================================
          PESTAÑA 3: CAJA MENOR & DOCUMENTO SOPORTE DIAN (1 CLIC)
          ========================================================= */}
      {tabActivo === 'caja_menor' && (
        <div className="space-y-4">
          {(!fondoConfigurado || fondoSinFondeoContable) && (
            <div className="p-4 rounded-[5px] bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                    {fondoSinFondeoContable
                      ? 'Fondo Autorizado Sin Traslado Contable en 110510'
                      : 'Fondo de Caja Menor Sin Aperturar'}
                  </h4>
                  <p className="text-[11px] text-amber-900 mt-0.5">
                    {fondoSinFondeoContable
                      ? `Autorizaste un fondo de $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')}, pero aún no tiene asiento de traslado en la cuenta 110510. Transfiere el dinero desde Caja General o Bancos para evitar saldos fantasma.`
                      : 'Configura el monto fijo y el custodio responsable antes de registrar vales de gasto en efectivo.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalConfigFondoAbierto(true)}
                className="px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px] text-xs flex items-center gap-1.5 shrink-0"
              >
                <Settings className="w-3.5 h-3.5 text-emerald-400" />
                <span>{fondoSinFondeoContable ? 'Fondear Desde Caja/Bancos' : 'Aperturar Fondo Ahora'}</span>
              </button>
            </div>
          )}

          {/* Banner de Cuadre Real cuando En Libros 110510 != Monto Asignado */}
          {fondoConfigurado && !fondoSinFondeoContable && Math.abs(saldoContable110510 - fondoCajaMenor.montoFijo) >= 1 && (
            <div className="p-4 rounded-[5px] bg-[#FAF9F6] border border-[#D3CEC3] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    {saldoContable110510 > fondoCajaMenor.montoFijo
                      ? `Diferencia Detectada: En Libros 110510 ($${saldoContable110510.toLocaleString('es-CO')}) supera el Monto Asignado ($${fondoCajaMenor.montoFijo.toLocaleString('es-CO')})`
                      : `En Libros 110510 ($${saldoContable110510.toLocaleString('es-CO')}) es menor al Monto Asignado ($${fondoCajaMenor.montoFijo.toLocaleString('es-CO')})`}
                  </h4>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {saldoContable110510 > fondoCajaMenor.montoFijo
                      ? `Existen $${(saldoContable110510 - fondoCajaMenor.montoFijo).toLocaleString('es-CO')} adicionales en 110510 respecto al monto asignado. Puedes igualar el asignado a ese saldo o devolver el excedente a Caja General.`
                      : 'Esto ocurre cuando se han pagado gastos directos desde 110510 sin reponer, o puedes igualar el monto asignado al saldo actual en libros.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`¿Actualizar el Valor Asignado de Caja Menor a $${saldoContable110510.toLocaleString('es-CO')} para igualar el saldo real en libros (110510)?`)) {
                      sincronizarFondoCajaMenorConSaldoReal(saldoContable110510);
                    }
                  }}
                  className="px-3 py-1.5 bg-white hover:bg-[#EFECE6] text-slate-900 border border-[#D3CEC3] rounded-[4px] font-bold text-[11px] transition cursor-pointer"
                >
                  Igualar Asignado a Saldo Real (${saldoContable110510.toLocaleString('es-CO')})
                </button>
                {saldoContable110510 > fondoCajaMenor.montoFijo && (
                  <button
                    type="button"
                    onClick={() => {
                      const excedente = saldoContable110510 - fondoCajaMenor.montoFijo;
                      if (excedente <= 0) return;
                      if (window.confirm(`¿Devolver el excedente de $${excedente.toLocaleString('es-CO')} desde Caja Menor (110510) hacia Caja General (110505)?\nEsto dejará En Libros 110510 en $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')}.`)) {
                        devolverExcedenteCajaMenor('110505', excedente);
                      }
                    }}
                    className="px-3 py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold text-[11px] transition cursor-pointer"
                  >
                    Devolver Excedente a Caja Gral
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Cabecera y Acciones de Caja Menor */}
          <div className="p-4 rounded-[5px] bg-white border border-[#E6E3DC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm sm:text-base font-bold text-slate-900">Caja Menor & Documento Soporte DIAN</h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC] font-mono">
                  PUC 110510
                </span>
              </div>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Custodio: <strong className="text-slate-900">{fondoConfigurado ? fondoCajaMenor.responsableNombre : 'Sin asignar'}</strong>
                {fondoCajaMenor.responsableDocumento ? ` (C.C. ${fondoCajaMenor.responsableDocumento})` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setModalConfigFondoAbierto(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-white border border-[#D3CEC3] text-slate-800 font-bold hover:bg-[#EFECE6] transition"
              >
                <Settings className="w-4 h-4 text-slate-600" />
                <span>{fondoConfigurado ? 'Modificar Fondo' : 'Aperturar Fondo'}</span>
              </button>

              <button
                onClick={() => {
                  if (!fondoConfigurado && saldoDisponibleCajaMenor <= 0) {
                    alert('Primero apertura el fondo de caja menor o registra un Ingreso Rápido hacia 110510.');
                    setModalConfigFondoAbierto(true);
                    return;
                  }
                  setModalGastoAbierto(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-slate-900 text-white font-bold hover:bg-slate-800 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Vale de Gasto</span>
              </button>

              <div className="flex items-center gap-1 bg-[#FAF9F6] p-1 rounded-[4px] border border-[#E6E3DC]">
                <select
                  value={cuentaReembolso}
                  onChange={(e) => setCuentaReembolso(e.target.value as '111005' | '110505')}
                  className="bg-white border border-[#E6E3DC] rounded px-2 py-1 text-[11px] font-mono"
                >
                  <option value="111005">Desde Bancos</option>
                  <option value="110505">Desde Caja Gral</option>
                </select>
                <button
                  onClick={handleLegalizarReembolso}
                  disabled={reembolsando || valesPendientes.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-700 text-white font-bold hover:bg-emerald-800 transition disabled:opacity-40"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reembolsar</span>
                </button>
              </div>

              <button
                onClick={handleDescargarPlanillaPdf}
                disabled={generandoPdf || gastosCajaMenor.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-white border border-[#D3CEC3] text-slate-800 font-bold hover:bg-[#EFECE6] transition disabled:opacity-40"
              >
                <Download className="w-4 h-4" />
                <span>Planilla PDF</span>
              </button>
            </div>
          </div>

          {/* Franja Unificada KPIs de Caja Menor */}
          <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Valor Asignado / Fondeado</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                ${(fondoConfigurado ? fondoCajaMenor.montoFijo : fondeoNeto110510).toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Fondeo neto en 110510: <strong className="font-mono text-slate-700">${fondeoNeto110510.toLocaleString('es-CO')}</strong>
              </span>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Total Gastado (Proporcional)</span>
              <div className="text-xl font-bold font-mono tabular-nums text-rose-700 mt-1">
                ${totalGastadoRealCajaMenor.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-600 font-medium mt-0.5 block">
                Vales ({valesPendientes.length}): <span className="font-mono font-bold text-amber-800">${totalGastadoPendiente.toLocaleString('es-CO')}</span> · Directos CE: <span className="font-mono font-bold text-rose-800">${totalEgresosDirectos110510.toLocaleString('es-CO')}</span>
              </span>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Saldo Real Disponible</span>
              <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${saldoContable110510 - totalGastadoPendiente < 50000 ? 'text-rose-700' : 'text-[#0F5132]'}`}>
                {saldoContable110510 - totalGastadoPendiente < 0
                  ? `-$${Math.abs(saldoContable110510 - totalGastadoPendiente).toLocaleString('es-CO')}`
                  : `$${saldoDisponibleCajaMenor.toLocaleString('es-CO')}`}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Libros 110510: <strong className="font-mono text-slate-700">${saldoContable110510.toLocaleString('es-CO')}</strong> − Vales: <strong className="font-mono text-slate-700">${totalGastadoPendiente.toLocaleString('es-CO')}</strong>
              </span>
              {saldoContable110510 - totalGastadoPendiente < 0 && (
                <span className="text-[10px] text-rose-700 font-semibold mt-0.5 block">
                  Los vales superan los libros en ${Math.abs(saldoContable110510 - totalGastadoPendiente).toLocaleString('es-CO')} (requiere reembolso o revisión).
                </span>
              )}
            </div>
            <div className="bg-white p-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Consumo del Fondo</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 text-xs">{porcentajeConsumo.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-[#EFECE6] rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full ${porcentajeConsumo > 80 ? 'bg-rose-500' : porcentajeConsumo > 50 ? 'bg-amber-500' : 'bg-[#0F5132]'}`}
                  style={{ width: `${porcentajeConsumo}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-500 mt-1.5 block">
                Base: <span className="font-mono">${baseEfectivaCajaMenor.toLocaleString('es-CO')}</span> · Disp: <strong className="font-mono text-[#0F5132]">{Math.max(0, 100 - porcentajeConsumo).toFixed(1)}%</strong>
              </span>
            </div>
          </div>

          {/* Tabla de Vales con Botón 1-Clic Documento Soporte DIAN */}
          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-500 uppercase text-[10px] font-bold border-b border-[#E6E3DC] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-center">Vale</th>
                  <th className="py-3 px-3.5">Fecha</th>
                  <th className="py-3 px-3.5">Proveedor</th>
                  <th className="py-3 px-3.5">Concepto</th>
                  <th className="py-3 px-3.5 font-mono">PUC</th>
                  <th className="py-3 px-3.5 text-center">Foto Recibo</th>
                  <th className="py-3 px-3.5 text-center">Documento Soporte DIAN</th>
                  <th className="py-3 px-3.5 text-right">Valor</th>
                  <th className="py-3 px-3.5 text-center">Estado</th>
                  <th className="py-3 px-3.5 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {gastosCajaMenor.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-slate-400">
                      <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      No hay vales de caja menor registrados todavía.
                    </td>
                  </tr>
                ) : (
                  gastosCajaMenor.map((g) => (
                    <tr key={g.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-3.5 text-center font-mono font-bold text-slate-900">#{g.numeroVale}</td>
                      <td className="py-3 px-3.5 text-slate-600 font-mono whitespace-nowrap">{g.fecha}</td>
                      <td className="py-3 px-3.5 font-bold text-slate-900">
                        <div>{g.proveedor}</div>
                        {g.proveedorDocumento && (
                          <div className="text-[10px] text-slate-400 font-mono">Doc: {g.proveedorDocumento}</div>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 max-w-[180px] truncate" title={g.concepto}>{g.concepto}</td>
                      <td className="py-3 px-3.5 font-mono text-slate-700 font-bold">{g.cuentaGastoPuc}</td>
                      <td className="py-3 px-3.5 text-center">
                        {g.soporteUrl ? (
                          <button
                            onClick={() => setSoporteSeleccionado({ url: g.soporteUrl!, nombre: g.soporteNombre || `Recibo Vale #${g.numeroVale}` })}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#FAF9F6] hover:bg-slate-200 text-slate-800 font-bold border border-[#D3CEC3] text-[10px]"
                          >
                            <Paperclip className="w-3 h-3" /> Ver Foto
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Sin foto</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-center whitespace-nowrap">
                        {g.documentoSoporteId ? (
                          <div className="inline-flex items-center gap-1">
                            <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono">
                              DS Transmitido
                            </span>
                            <button
                              onClick={() => handleDescargarDsPdf(g.documentoSoporteId!)}
                              title="Descargar PDF del Documento Soporte DIAN"
                              className="p-1 bg-[#FAF9F6] hover:bg-slate-200 rounded text-slate-700"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                          </div>
                        ) : g.esNoObligadoFacturar !== false ? (
                          <button
                            onClick={() => handleAbrirEmitirDsDesdeVale(g)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[10px] transition"
                            title="Proveedor sin factura electrónica: Emitir Documento Soporte DIAN en 1 clic"
                          >
                            <AlertTriangle className="w-3 h-3 text-amber-700" />
                            <span>Emitir Doc. Soporte DIAN</span>
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-500">Con Factura Elec.</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900">
                        ${g.valor.toLocaleString('es-CO')}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
 g.estado === 'PENDIENTE_REEMBOLSO'
 ? 'bg-amber-50 text-amber-900 border border-amber-200'
 : 'bg-[#FAF9F6] text-slate-700 border border-[#E6E3DC]'
 }`}>
                          {g.estado === 'PENDIENTE_REEMBOLSO' ? 'Pendiente' : 'Legalizado'}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        {g.estado === 'PENDIENTE_REEMBOLSO' && (
                          <button
                            onClick={() => {
                              if (window.confirm(`¿Eliminar el vale #${g.numeroVale}?`)) eliminarGastoCajaMenor(g.id);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Eliminar vale"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Trazabilidad Contable Directa de la Cuenta 110510 (Entradas, Ingresos Rápidos y Egresos/Compras directos) */}
          <div className="overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white">
            <div className="px-4 py-3 border-b border-[#E6E3DC] bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Trazabilidad de Entradas y Gastos Directos en Cuenta 110510
                </h4>
                <p className="text-[10.5px] text-slate-500 mt-0.5">
                  Muestra todos los fondeos, ingresos rápidos y gastos/compras pagados directamente desde Caja Menor que forman el saldo en libros (${saldoContable110510.toLocaleString('es-CO')})
                </p>
              </div>
              <span className="font-mono text-[10.5px] font-bold text-slate-700 bg-white px-2.5 py-1 rounded border border-[#E6E3DC]">
                {trazabilidadCajaMenor.length} registros en 110510
              </span>
            </div>
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-[#FAF9F6] text-slate-500 uppercase text-[10px] font-bold border-b border-[#E6E3DC] tracking-wider">
                <tr>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Comprobante</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Fecha</th>
                  <th className="py-2.5 px-3.5 whitespace-nowrap">Tipo</th>
                  <th className="py-2.5 px-3.5">Tercero / Beneficiario</th>
                  <th className="py-2.5 px-3.5">Concepto</th>
                  <th className="py-2.5 px-3.5 font-mono">Contrapartida</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Impacto 110510</th>
                  <th className="py-2.5 px-3.5 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6]">
                {trazabilidadCajaMenor.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400">
                      No hay asientos contables registrados en la cuenta 110510 todavía.
                    </td>
                  </tr>
                ) : (
                  trazabilidadCajaMenor.map((item) => (
                    <tr key={`${item.asientoId}-${item.comprobante}`} className="hover:bg-[#FAF9F6]">
                      <td className="py-2.5 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {item.comprobante}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-600 whitespace-nowrap">{item.fecha}</td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold border ${
                            item.tipo === 'ENTRADA'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : item.tipo === 'DEVOLUCION'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {item.tipo === 'ENTRADA'
                            ? 'Fondeo / Entrada'
                            : item.tipo === 'DEVOLUCION'
                              ? 'Devolución a Caja/Banco'
                              : 'Gasto / Pago Directo'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900">{item.tercero}</td>
                      <td className="py-2.5 px-3.5 text-slate-600 max-w-[220px] truncate" title={item.concepto}>
                        {item.concepto}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-700">{item.cuentaContrapartida}</td>
                      <td
                        className={`py-2.5 px-3.5 text-right font-mono font-bold whitespace-nowrap ${
                          item.tipo === 'ENTRADA' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {item.tipo === 'ENTRADA' ? '+' : '-'}${item.valor.toLocaleString('es-CO')}
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        {item.movimientoId ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `¿Deseas anular/revertir ${item.comprobante} por $${item.valor.toLocaleString('es-CO')}?\nEsto eliminará su asiento contable y recalculará los saldos reales de Caja Menor y Caja General/Bancos.`
                                )
                              ) {
                                eliminarMovimientoTesoreria(item.movimientoId!);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                            title="Anular / Revertir este movimiento y su asiento contable"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono">—</span>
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

      {/* MODAL 1: CLASIFICADOR INTELIGENTE DE ENTRADAS / EGRESOS */}
      <CashMovementModal
        isOpen={modalAbierto}
        onClose={() => {
          setModalAbierto(false);
          setMovimientoEditando(null);
        }}
        tipoInicial={tipoModal}
        cuentaInicial={cuentaModalInicial}
        esGastoAdminInicial={esGastoAdminModal}
        movimientoEditar={movimientoEditando}
      />

      {/* MODAL 2: REGISTRAR VALE DE CAJA MENOR */}
      <PettyCashExpenseModal
        isOpen={modalGastoAbierto}
        onClose={() => setModalGastoAbierto(false)}
      />

      {/* MODAL 3: APERTURA Y CONFIGURACIÓN CAJA MENOR */}
      <PettyCashConfigModal
        isOpen={modalConfigFondoAbierto}
        onClose={() => setModalConfigFondoAbierto(false)}
      />

      {/* MODAL 4: EMISIÓN RÁPIDA DE DOCUMENTO SOPORTE DESDE CAJA MENOR */}
      {valeParaDs && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-md shadow-2xl overflow-hidden text-xs">
            <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-700" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Emitir Documento Soporte DIAN (1 Clic)</h4>
                  <p className="text-[10.5px] text-slate-500">Vale #{valeParaDs.numeroVale} • {valeParaDs.proveedor}</p>
                </div>
              </div>
              <button onClick={() => setValeParaDs(null)} className="text-slate-400 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmarEmitirDsDesdeVale} className="p-5 space-y-3.5">
              <div className="p-3 bg-[#FAF9F6] rounded-[4px] border border-[#E6E3DC] space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Concepto:</span>
                  <span className="font-bold text-slate-900">{valeParaDs.concepto}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Monto Bruto:</span>
                  <span className="font-mono font-bold text-slate-900">${valeParaDs.valor.toLocaleString('es-CO')} COP</span>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cédula o NIT del Proveedor No Obligado *</label>
                <input
                  type="text"
                  value={dsDocumentoProv}
                  onChange={(e) => setDsDocumentoProv(e.target.value)}
                  placeholder="Ej: 1080000000"
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tarifa Retención en la Fuente (%)</label>
                <select
                  value={dsReteFuentePct}
                  onChange={(e) => setDsReteFuentePct(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono"
                >
                  <option value={0}>0% (Sin Retención / Menor a base)</option>
                  <option value={2.5}>2.5% (Compras Declarantes)</option>
                  <option value={3.5}>3.5% (Compras No Declarantes)</option>
                  <option value={4}>4% / 6% (Servicios)</option>
                  <option value={10}>10% (Honorarios)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFECE6]">
                <button
                  type="button"
                  onClick={() => setValeParaDs(null)}
                  className="px-4 py-2 bg-[#FAF9F6] text-slate-700 font-bold rounded-[4px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px]"
                >
                  Generar CUDS & Transmitir DIAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: VISOR DE SOPORTES Y VOUCHERS */}
      {soporteSeleccionado && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-3.5 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <div className="flex items-center gap-2">
                <Paperclip className="w-4 h-4 text-slate-700" />
                <h4 className="font-bold text-slate-900 text-xs truncate max-w-md">{soporteSeleccionado.nombre}</h4>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={soporteSeleccionado.url}
                  download={soporteSeleccionado.nombre}
                  className="px-2.5 py-1 rounded-[4px] bg-slate-900 text-white font-bold text-xs flex items-center gap-1 hover:bg-slate-800 transition"
                >
                  <Download className="w-3 h-3" /> Descargar
                </a>
                <button
                  onClick={() => setSoporteSeleccionado(null)}
                  className="p-1 text-slate-400 hover:text-slate-900 rounded-[4px]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 flex items-center justify-center bg-[#FAF9F6] overflow-auto flex-1 max-h-[75vh]">
              {soporteSeleccionado.url.startsWith('data:image') ? (
                <img
                  src={soporteSeleccionado.url}
                  alt={soporteSeleccionado.nombre}
                  className="max-w-full max-h-[70vh] object-contain rounded-[4px] border border-[#E6E3DC]"
                />
              ) : (
                <div className="text-center p-8 bg-white rounded-[5px] border border-[#E6E3DC] space-y-3">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto" />
                  <p className="font-bold text-slate-800 text-xs">{soporteSeleccionado.nombre}</p>
                  <p className="text-[11px] text-slate-500">Documento digital adjunto (PDF / Archivo).</p>
                  <a
                    href={soporteSeleccionado.url}
                    download={soporteSeleccionado.nombre}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[4px] bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition"
                  >
                    <Download className="w-4 h-4" /> Abrir o Descargar Archivo
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
