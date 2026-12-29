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
  AlertTriangle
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
import { FONDO_CAJA_MENOR_INICIAL } from '../../db/initialData';
import { GastoCajaMenor, MovimientoTesoreria, Tercero } from '../../types';

export const TreasuryView: React.FC = () => {
  const { 
    state, 
    eliminarGastoCajaMenor, 
    legalizarYReembolsarCajaMenor,
    registrarVentaRapida,
    eliminarVentaRapida,
    eliminarMovimientoTesoreria,
    emitirDocumentoSoporte,
    guardarTercero
  } = useAppStore();

  const { 
    asientos = [],
    movimientosTesoreria = [], 
    ventasRapidas = [],
    documentosSoporte = [],
    terceros = [],
    empresa, 
    gastosCajaMenor = [], 
    fondoCajaMenor = FONDO_CAJA_MENOR_INICIAL 
  } = state;

  const [tabActivo, setTabActivo] = useState<'movimientos' | 'menudeo' | 'gastos_admin' | 'caja_menor'>('movimientos');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalGastoAbierto, setModalGastoAbierto] = useState(false);
  const [modalConfigFondoAbierto, setModalConfigFondoAbierto] = useState(false);
  const [tipoModal, setTipoModal] = useState<'RECIBO_CAJA' | 'COMPROBANTE_EGRESO'>('RECIBO_CAJA');
  const [cuentaModalInicial, setCuentaModalInicial] = useState<'110505' | '111005' | '110510'>('111005');
  const [esGastoAdminModal, setEsGastoAdminModal] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [soporteSeleccionado, setSoporteSeleccionado] = useState<{ url: string; nombre: string } | null>(null);
  const [generandoPdf, setGenerandoPdf] = useState(false);
  const [reembolsando, setReembolsando] = useState(false);
  const [cuentaReembolso, setCuentaReembolso] = useState<'111005' | '110505'>('111005');

  // Estado formulario Ingresos Rápidos / Participación (%) - Solo Reporte Interno
  const [posConcepto, setPosConcepto] = useState('');
  const [posCantidad, setPosCantidad] = useState<number>(1);
  const [posValorUnitario, setPosValorUnitario] = useState<number>(0);
  const [posPorcentaje, setPosPorcentaje] = useState<number>(30);
  const [posCuentaDestino, setPosCuentaDestino] = useState<'110505' | '110510'>('110510');
  const [posCuentaIngreso, setPosCuentaIngreso] = useState<'429505' | '417515'>('429505');

  // Estado modal rápido de Documento Soporte desde Caja Menor
  const [valeParaDs, setValeParaDs] = useState<GastoCajaMenor | null>(null);
  const [dsDocumentoProv, setDsDocumentoProv] = useState('');
  const [dsReteFuentePct, setDsReteFuentePct] = useState<number>(0);

  // Cálculo dinámico y en tiempo real de saldos conectando Asientos Contables reales
  const calcularSaldoRealCuenta = (codigoPrefix: string) => {
    let saldo = 0;
    (asientos || []).forEach(a => {
      (a.lineas || []).forEach(l => {
        if (l.cuentaCodigo && l.cuentaCodigo.startsWith(codigoPrefix)) {
          saldo += (Number(l.debito) || 0) - (Number(l.credito) || 0);
        }
      });
    });

    if (saldo === 0) {
      const saldoMovs = (movimientosTesoreria || [])
        .filter(m => m.cuentaBancariaOCaja && m.cuentaBancariaOCaja.startsWith(codigoPrefix))
        .reduce((acc, m) => acc + (m.tipo === 'RECIBO_CAJA' ? Number(m.valor) : -Number(m.valor)), 0);
      if (saldoMovs !== 0) return saldoMovs;
    }

    return saldo;
  };

  const saldoCajaGeneralReal = calcularSaldoRealCuenta('110505');
  const saldoBancosReal = calcularSaldoRealCuenta('111005');

  // Cálculos reales de Caja Menor (110510): integra apertura contable, traslados, ingresos rápidos, egresos directos y vales pendientes
  const fondoConfigurado = Boolean(fondoCajaMenor && fondoCajaMenor.montoFijo > 0 && fondoCajaMenor.responsableNombre);
  const valesPendientes = gastosCajaMenor.filter(g => g.estado === 'PENDIENTE_REEMBOLSO');
  const totalGastadoPendiente = valesPendientes.reduce((acc, g) => acc + g.valor, 0);
  const saldoContable110510 = calcularSaldoRealCuenta('110510');
  const tieneAperturaContableCajaMenor = (asientos || []).some(a =>
    (a.lineas || []).some(l => l.cuentaCodigo === '110510' && Number(l.debito) > 0 && a.id.startsWith('asiento-cajamenor-apert-'))
  );
  const baseCajaMenorSinAperturaContable = !tieneAperturaContableCajaMenor && fondoConfigurado
    ? (fondoCajaMenor?.montoFijo || 0)
    : 0;
  const saldoDisponibleCajaMenor = Math.max(
    0,
    saldoContable110510 + baseCajaMenorSinAperturaContable - totalGastadoPendiente
  );
  const porcentajeConsumo = fondoConfigurado
    ? Math.min(100, (totalGastadoPendiente / fondoCajaMenor.montoFijo) * 100)
    : 0;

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
    setTipoModal(tipo);
    setCuentaModalInicial(cuenta);
    setEsGastoAdminModal(esGastoAdmin);
    setModalAbierto(true);
  };

  // Consolidado en tiempo real de Gastos Administrativos (Clase 51/52) pagados desde Caja General, Bancos o Caja Menor
  const gastosAdminMovs: ItemGastoAdministrativo[] = movimientosTesoreria
    .filter(
      (m) =>
        m.tipo === 'COMPROBANTE_EGRESO' &&
        (m.cuentaContrapartida?.startsWith('51') || m.cuentaContrapartida?.startsWith('52'))
    )
    .map((m) => ({
      comprobante: m.consecutivoTipo || `CE-${m.numero}`,
      fecha: m.fecha,
      origenCuenta: m.cuentaBancariaOCaja || '110505',
      origenLabel:
        m.cuentaBancariaOCaja === '110505'
          ? 'Caja General (110505)'
          : m.cuentaBancariaOCaja === '111005'
          ? 'Bancos (111005)'
          : 'Caja Menor (110510)',
      cuentaPuc: m.cuentaContrapartida || '519595',
      beneficiario: m.terceroNombre,
      tarjetaProfesional: m.tarjetaProfesional,
      concepto: m.concepto,
      valor: m.valor,
      valorRetefuente: m.valorRetefuente,
    }));

  const gastosAdminCajaMenor: ItemGastoAdministrativo[] = gastosCajaMenor
    .filter((g) => g.cuentaGastoPuc?.startsWith('51') || g.cuentaGastoPuc?.startsWith('52'))
    .map((g) => ({
      comprobante: `VCM-${g.numeroVale}`,
      fecha: g.fecha,
      origenCuenta: '110510',
      origenLabel: 'Caja Menor (110510)',
      cuentaPuc: g.cuentaGastoPuc || '519530',
      beneficiario: g.proveedor,
      tarjetaProfesional: g.tarjetaProfesional,
      concepto: g.concepto,
      valor: g.valor,
    }));

  const gastosAdministrativos: ItemGastoAdministrativo[] = [...gastosAdminMovs, ...gastosAdminCajaMenor].sort(
    (a, b) => (b.fecha || '').localeCompare(a.fecha || '')
  );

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
      const doc = await generarPdfPlanillaCajaMenor(empresa, fondoCajaMenor, gastosCajaMenor);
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
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer${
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
            onClick={() => setTabActivo('menudeo')}
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer${
 tabActivo === 'menudeo'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <Zap className={`w-3.5 h-3.5${tabActivo === 'menudeo' ? 'text-emerald-200' : 'text-[#0F5132]'}`} aria-hidden="true" />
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
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer${
 tabActivo === 'gastos_admin'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900 hover:bg-white'
 }`}
          >
            <FileText className={`w-3.5 h-3.5${tabActivo === 'gastos_admin' ? 'text-rose-200' : 'text-rose-600'}`} aria-hidden="true" />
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
            className={`px-3 py-1.5 rounded-[3px] font-bold transition flex items-center gap-1.5 cursor-pointer${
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
              {fondoConfigurado
                ? `Fondo: $${fondoCajaMenor.montoFijo.toLocaleString('es-CO')} (${fondoCajaMenor.responsableNombre})`
                : saldoDisponibleCajaMenor > 0
                  ? 'Saldo operativo activo (Ingresos % / Traslados)'
                  : 'Fondo rotatorio sin aperturar'}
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
                        <td className={`py-3 px-3.5 text-right font-mono font-bold whitespace-nowrap${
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
                        className={`px-1.5 py-0.2 rounded text-[9.5px] font-bold font-mono border${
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
          {!fondoConfigurado && (
            <div className="p-4 rounded-[5px] bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide">
                    Fondo de Caja Menor Sin Aperturar
                  </h4>
                  <p className="text-[11px] text-amber-900 mt-0.5">
                    Configura el monto fijo y el custodio responsable antes de registrar vales de gasto en efectivo.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalConfigFondoAbierto(true)}
                className="px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px] text-xs flex items-center gap-1.5 shrink-0"
              >
                <Settings className="w-3.5 h-3.5 text-emerald-400" />
                <span>Aperturar Fondo Ahora</span>
              </button>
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
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Fondo Fijo Asignado</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                ${fondoConfigurado ? fondoCajaMenor.montoFijo.toLocaleString('es-CO') : '0.00'}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Monto autorizado</span>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Gastado en Vales</span>
              <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                ${totalGastadoPendiente.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-amber-700 font-semibold mt-0.5 inline-flex items-center gap-1">
                {valesPendientes.length} vales por reintegrar
              </span>
            </div>
            <div className="bg-white p-4">
              <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Disponible Efectivo</span>
              <div className={`text-xl font-bold font-mono tabular-nums mt-1${saldoDisponibleCajaMenor < 50000 ? 'text-rose-700' : 'text-[#0F5132]'}`}>
                ${saldoDisponibleCajaMenor.toLocaleString('es-CO')}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5 block">Incluye POS en 110510</span>
            </div>
            <div className="bg-white p-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 uppercase font-bold text-[10px] tracking-wider">Consumo</span>
                <span className="font-mono tabular-nums font-bold text-slate-900 text-xs">{porcentajeConsumo.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-[#EFECE6] rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full${porcentajeConsumo > 80 ? 'bg-rose-500' : porcentajeConsumo > 50 ? 'bg-amber-500' : 'bg-[#0F5132]'}`}
                  style={{ width: `${porcentajeConsumo}%` }}
                />
              </div>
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
                        <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold${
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
        </div>
      )}

      {/* MODAL 1: CLASIFICADOR INTELIGENTE DE ENTRADAS / EGRESOS */}
      <CashMovementModal
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        tipoInicial={tipoModal}
        cuentaInicial={cuentaModalInicial}
        esGastoAdminInicial={esGastoAdminModal}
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
