import React, { useState, useEffect } from 'react';
import {
  X,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Upload,
  Paperclip,
  CheckCircle2,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  ArrowLeftRight,
  Laptop
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { MovimientoTesoreria } from '../../types';
import {
  calcularResumenCajaMenor,
  calcularSaldoCuentaAsientos,
} from '../../services/accounting/treasuryBalances';

interface CashMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  tipoInicial?: 'RECIBO_CAJA' | 'COMPROBANTE_EGRESO';
  cuentaInicial?: string;
  esGastoAdminInicial?: boolean;
  movimientoEditar?: MovimientoTesoreria | null;
}

type MotivoIngresoType =
  | 'VENTA'
  | 'COMPROMISO_SOCIO'
  | 'APORTE_ESPECIE'
  | 'PRESTAMO_SOCIO'
  | 'PRESTAMO'
  | 'TRASLADO_CAJA'
  | 'ANTICIPO'
  | 'RENDIMIENTO'
  | 'OTRO';

export const CashMovementModal: React.FC<CashMovementModalProps> = ({
  isOpen,
  onClose,
  tipoInicial = 'RECIBO_CAJA',
  cuentaInicial = '110510',
  esGastoAdminInicial = false,
  movimientoEditar = null,
}) => {
  const { state, registrarMovimientoTesoreria, actualizarMovimientoTesoreria } = useAppStore();
  const {
    terceros,
    accionistas = [],
    facturas,
    compras,
    movimientosTesoreria,
    asientos = [],
    gastosCajaMenor = [],
    fondoCajaMenor,
    ventasRapidas = []
  } = state;

  const [tipo, setTipo] = useState<'RECIBO_CAJA' | 'COMPROBANTE_EGRESO'>(tipoInicial);
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  // Titular / Tercero / Socio (permite seleccionar tercero, accionista o ingresar manual si catálogo está vacío)
  const [terceroSeleccion, setTerceroSeleccion] = useState<string>('');
  const [titularManual, setTitularManual] = useState<string>('');
  const [documentoBeneficiario, setDocumentoBeneficiario] = useState<string>('');
  const [tarjetaProfesional, setTarjetaProfesional] = useState<string>('');
  const [porcentajeRetefuente, setPorcentajeRetefuente] = useState<number>(0);

  const [cuentaBancariaOCaja, setCuentaBancariaOCaja] = useState('111005');
  const [cuentaOrigenTraslado, setCuentaOrigenTraslado] = useState('111005');
  const [formaPago, setFormaPago] = useState('Transferencia');
  const [valor, setValor] = useState<number>(0);
  const [concepto, setConcepto] = useState('');
  const [facturaAfectadaId, setFacturaAfectadaId] = useState<string>('');
  const [compraAfectadaId, setCompraAfectadaId] = useState<string>('');

  // Clasificador Inteligente DIAN vs Interno
  const [motivoIngreso, setMotivoIngreso] = useState<MotivoIngresoType>('COMPROMISO_SOCIO');
  const [cuentaContrapartida, setCuentaContrapartida] = useState('310505');
  const [cuentaContrapartidaEgreso, setCuentaContrapartidaEgreso] = useState('511030');
  const [esAporteEspecie, setEsAporteEspecie] = useState(false);
  const [descripcionActivoEspecie, setDescripcionActivoEspecie] = useState('');
  const [cuentaActivoPuc, setCuentaActivoPuc] = useState('152405');

  const [soporteUrl, setSoporteUrl] = useState<string>('');
  const [soporteNombre, setSoporteNombre] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;

    if (movimientoEditar) {
      setTipo(movimientoEditar.tipo);
      setFecha(movimientoEditar.fecha || new Date().toISOString().split('T')[0]);
      setValor(Number(movimientoEditar.valor) || 0);
      setConcepto(movimientoEditar.concepto || '');
      setFormaPago(movimientoEditar.formaPago || 'Efectivo');
      setSoporteUrl(movimientoEditar.soporteUrl || '');
      setSoporteNombre(movimientoEditar.soporteNombre || '');
      setDocumentoBeneficiario(movimientoEditar.documentoBeneficiario || '');
      setTarjetaProfesional(movimientoEditar.tarjetaProfesional || '');
      setPorcentajeRetefuente(movimientoEditar.porcentajeRetefuente || 0);

      const matchAcc = accionistas.find(
        a =>
          a.id === movimientoEditar.terceroId ||
          movimientoEditar.terceroNombre?.toLowerCase().includes(a.nombreCompleto.toLowerCase())
      );
      const matchTer = terceros.find(
        t =>
          t.id === movimientoEditar.terceroId ||
          t.razonSocial.toLowerCase() === (movimientoEditar.terceroNombre || '').toLowerCase()
      );
      if (matchAcc) {
        setTerceroSeleccion(`acc:${matchAcc.id}`);
        setTitularManual('');
      } else if (matchTer) {
        setTerceroSeleccion(`ter:${matchTer.id}`);
        setTitularManual('');
      } else {
        setTerceroSeleccion('');
        setTitularManual(movimientoEditar.terceroNombre || '');
      }

      if (movimientoEditar.tipo === 'RECIBO_CAJA') {
        const motivoInferido: MotivoIngresoType =
          movimientoEditar.motivoIngreso ||
          (movimientoEditar.esAporteEspecie
            ? 'APORTE_ESPECIE'
            : movimientoEditar.cuentaContrapartida?.startsWith('31')
              ? 'COMPROMISO_SOCIO'
              : movimientoEditar.cuentaContrapartida?.startsWith('2355')
                ? 'PRESTAMO_SOCIO'
                : movimientoEditar.cuentaContrapartida?.startsWith('2105')
                  ? 'PRESTAMO'
                  : movimientoEditar.cuentaContrapartida?.startsWith('2805')
                    ? 'ANTICIPO'
                    : movimientoEditar.cuentaContrapartida?.startsWith('4210')
                      ? 'RENDIMIENTO'
                      : movimientoEditar.facturaAfectadaId
                        ? 'VENTA'
                        : 'OTRO');

        setMotivoIngreso(motivoInferido);
        setEsAporteEspecie(motivoInferido === 'APORTE_ESPECIE');
        if (motivoInferido === 'APORTE_ESPECIE') {
          setCuentaActivoPuc(movimientoEditar.cuentaBancariaOCaja || '152405');
          setDescripcionActivoEspecie(movimientoEditar.descripcionActivoEspecie || '');
        } else {
          setCuentaBancariaOCaja(movimientoEditar.cuentaBancariaOCaja || '110505');
        }
        if (motivoInferido === 'TRASLADO_CAJA') {
          setCuentaOrigenTraslado(movimientoEditar.cuentaContrapartida || '110505');
        } else {
          setCuentaContrapartida(movimientoEditar.cuentaContrapartida || '310505');
        }
        setFacturaAfectadaId(movimientoEditar.facturaAfectadaId || '');
      } else {
        setCuentaBancariaOCaja(movimientoEditar.cuentaBancariaOCaja || '110505');
        setCuentaContrapartidaEgreso(movimientoEditar.cuentaContrapartida || '519595');
        setCompraAfectadaId(movimientoEditar.compraAfectadaId || '');
      }
      return;
    }

    setTipo(tipoInicial);
    setFecha(new Date().toISOString().split('T')[0]);
    setValor(0);
    setSoporteUrl('');
    setSoporteNombre('');
    setDocumentoBeneficiario('');
    setTarjetaProfesional('');
    setPorcentajeRetefuente(0);
    setEsAporteEspecie(false);
    setDescripcionActivoEspecie('');
    setFacturaAfectadaId('');
    setCompraAfectadaId('');
    setTitularManual('');
    if (tipoInicial === 'RECIBO_CAJA') {
      setMotivoIngreso('COMPROMISO_SOCIO');
      setCuentaContrapartida('310505');
      setCuentaBancariaOCaja(cuentaInicial || '111005');
      setFormaPago(cuentaInicial === '110505' || cuentaInicial === '110510' ? 'Efectivo' : 'Transferencia');
      setConcepto('Aporte de socio en dinero (Acta Interna)');
      if (accionistas.length > 0) {
        setTerceroSeleccion(`acc:${accionistas[0].id}`);
      } else {
        setTerceroSeleccion('');
      }
    } else {
      const cuentaDefault = cuentaInicial || '110510';
      setCuentaBancariaOCaja(cuentaDefault);
      setFormaPago(cuentaDefault === '110505' || cuentaDefault === '110510' ? 'Efectivo' : 'Transferencia');
      setCuentaContrapartidaEgreso(esGastoAdminInicial ? '511030' : '519595');
      setConcepto(
        esGastoAdminInicial
          ? `Gasto administrativo pagado desde ${cuentaDefault === '110510' ? 'Caja Menor' : cuentaDefault === '110505' ? 'Caja General' : 'Bancos'}`
          : ''
      );
      setTerceroSeleccion('');
    }
  }, [tipoInicial, cuentaInicial, esGastoAdminInicial, isOpen, movimientoEditar]);

  if (!isOpen) return null;

  const calcularDisponibleCuenta = (codigo: string) => {
    if (codigo === '110510') {
      return calcularResumenCajaMenor({
        asientos,
        gastosCajaMenor,
        fondoCajaMenor,
      }).saldoDisponibleCajaMenor;
    }
    return calcularSaldoCuentaAsientos(asientos, codigo);
  };
  const cuentaOrigenEfectiva =
    tipo === 'RECIBO_CAJA' && motivoIngreso === 'TRASLADO_CAJA'
      ? cuentaOrigenTraslado
      : cuentaBancariaOCaja;
  const saldoDisponibleOrigen = calcularDisponibleCuenta(cuentaOrigenEfectiva);
  const valorRetefuenteCalc = tipo === 'COMPROBANTE_EGRESO' && porcentajeRetefuente > 0
    ? Math.round((Number(valor) || 0) * (porcentajeRetefuente / 100))
    : 0;
  const valorNetoPagadoCalc = Math.max(0, (Number(valor) || 0) - valorRetefuenteCalc);

  const facturasPendientes = facturas.filter(f => f.saldoPendiente > 0);
  const comprasPendientes = compras.filter(c => c.saldoPendiente > 0);

  const esOperacionalDian = tipo === 'RECIBO_CAJA' && motivoIngreso === 'VENTA';
  const esTrasladoInterno = tipo === 'RECIBO_CAJA' && motivoIngreso === 'TRASLADO_CAJA';
  const esAporteSocios = tipo === 'RECIBO_CAJA' && (motivoIngreso === 'COMPROMISO_SOCIO' || motivoIngreso === 'APORTE_ESPECIE');

  const handleMotivoChange = (nuevoMotivo: MotivoIngresoType) => {
    setMotivoIngreso(nuevoMotivo);
    setEsAporteEspecie(nuevoMotivo === 'APORTE_ESPECIE');

    if (nuevoMotivo === 'VENTA') {
      setCuentaContrapartida('130505');
      setCuentaBancariaOCaja('111005');
      setConcepto('Recaudo de factura electrónica DIAN / cartera');
    } else if (nuevoMotivo === 'COMPROMISO_SOCIO') {
      setCuentaContrapartida('310505');
      setCuentaBancariaOCaja('111005');
      setConcepto('Aporte de socio en dinero (Acta Interna)');
    } else if (nuevoMotivo === 'APORTE_ESPECIE') {
      setCuentaContrapartida('310505');
      setCuentaBancariaOCaja(cuentaActivoPuc);
      setFormaPago('Aporte en Especie');
      setConcepto('Aporte de socio en especie (Propiedad, Planta y Equipo)');
    } else if (nuevoMotivo === 'PRESTAMO_SOCIO') {
      setCuentaContrapartida('235505');
      setCuentaBancariaOCaja('111005');
      setConcepto('Préstamo recibido de socio / accionista (No operacional)');
    } else if (nuevoMotivo === 'PRESTAMO') {
      setCuentaContrapartida('210505');
      setCuentaBancariaOCaja('111005');
      setConcepto('Préstamo financiero bancario recibido');
    } else if (nuevoMotivo === 'TRASLADO_CAJA') {
      setCuentaBancariaOCaja('110510');
      setCuentaOrigenTraslado('110505');
      setCuentaContrapartida('110505');
      setConcepto('Traslado interno / reposición hacia Caja Menor');
    } else if (nuevoMotivo === 'ANTICIPO') {
      setCuentaContrapartida('280505');
      setConcepto('Anticipo recibido de cliente');
    } else if (nuevoMotivo === 'RENDIMIENTO') {
      setCuentaContrapartida('421005');
      setConcepto('Rendimientos financieros / Intereses ganados');
    } else if (nuevoMotivo === 'OTRO') {
      setCuentaContrapartida('429505');
      setConcepto('Otros ingresos diversos no operacionales');
    }
  };

  const resolverTitular = (): { id: string; nombre: string } => {
    if (terceroSeleccion.startsWith('acc:')) {
      const id = terceroSeleccion.replace('acc:', '');
      const a = accionistas.find(x => x.id === id);
      if (a) return { id: a.id, nombre: `${a.nombreCompleto} (Socio)` };
    }
    if (terceroSeleccion.startsWith('ter:')) {
      const id = terceroSeleccion.replace('ter:', '');
      const t = terceros.find(x => x.id === id);
      if (t) return { id: t.id, nombre: t.razonSocial };
    }
    if (titularManual.trim()) {
      return { id: 'tercero-manual', nombre: titularManual.trim() };
    }
    if (esTrasladoInterno) {
      return { id: 'tercero-interno', nombre: 'NEUROLABS TECH SOLUTIONS S.A.S. (Traslado Interno)' };
    }
    return { id: '', nombre: '' };
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        alert('El archivo no debe exceder 15MB.');
        return;
      }
      setSoporteNombre(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setSoporteUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const titular = resolverTitular();

    if (!titular.nombre || valor <= 0) {
      alert('Ingresa un valor válido y selecciona o escribe el titular / socio / tercero.');
      return;
    }

    if (esOperacionalDian && !facturaAfectadaId) {
      alert('Regla de Negocio DIAN (Opción A): Toda entrada por Venta de Servicios o Productos debe vincularse a una Factura Electrónica DIAN existente. Si aún no la emites, créala primero en "Facturas Electrónicas" o usa el modo "Ventas Rápidas / Menudeo".');
      return;
    }

    if (motivoIngreso === 'APORTE_ESPECIE' && !descripcionActivoEspecie.trim()) {
      alert('Describe el equipo o bien físico aportado en especie (ej. Impresora Epson L3250, Portátil, etc.).');
      return;
    }

    const cuentaFinalEntrada = motivoIngreso === 'APORTE_ESPECIE' ? cuentaActivoPuc : cuentaBancariaOCaja;
    const cuentaFinalContra = motivoIngreso === 'TRASLADO_CAJA'
      ? cuentaOrigenTraslado
      : (tipo === 'RECIBO_CAJA' ? cuentaContrapartida : cuentaContrapartidaEgreso);

    if (motivoIngreso === 'TRASLADO_CAJA' && cuentaFinalEntrada === cuentaFinalContra) {
      alert('La cuenta de origen y la cuenta de destino del traslado no pueden ser iguales.');
      return;
    }

    const montoDesembolso = tipo === 'COMPROBANTE_EGRESO' ? valorNetoPagadoCalc : Number(valor);
    const disponibleConEdicion =
      saldoDisponibleOrigen +
      (movimientoEditar &&
      ((movimientoEditar.tipo === 'COMPROBANTE_EGRESO' &&
        movimientoEditar.cuentaBancariaOCaja === cuentaOrigenEfectiva) ||
        (movimientoEditar.motivoIngreso === 'TRASLADO_CAJA' &&
          movimientoEditar.cuentaContrapartida === cuentaOrigenEfectiva))
        ? Number(movimientoEditar.valorNetoPagado ?? movimientoEditar.valor) || 0
        : 0);
    if (
      (tipo === 'COMPROBANTE_EGRESO' || esTrasladoInterno) &&
      montoDesembolso > disponibleConEdicion &&
      !window.confirm(
        `El monto a retirar ($${montoDesembolso.toLocaleString('es-CO')}) supera el disponible real en ${cuentaOrigenEfectiva} ($${disponibleConEdicion.toLocaleString('es-CO')}). ¿Deseas registrarlo de todos modos?`
      )
    ) {
      return;
    }

    const datosMov: MovimientoTesoreria = {
      id: movimientoEditar ? movimientoEditar.id : `mov-${Date.now()}`,
      tipo,
      clasificacionDian: esOperacionalDian
        ? 'OPERACIONAL_DIAN'
        : esTrasladoInterno
          ? 'TRASLADO_INTERNO'
          : 'NO_OPERACIONAL_INTERNO',
      numero: movimientoEditar ? movimientoEditar.numero : movimientosTesoreria.length + 1,
      fecha,
      terceroId: titular.id,
      terceroNombre: titular.nombre,
      cuentaBancariaOCaja: cuentaFinalEntrada,
      cuentaContrapartida: cuentaFinalContra,
      motivoIngreso: tipo === 'RECIBO_CAJA' ? motivoIngreso : undefined,
      formaPago: motivoIngreso === 'APORTE_ESPECIE' ? 'Aporte en Especie' : formaPago,
      valor: Number(valor),
      concepto: concepto || (tipo === 'RECIBO_CAJA' ? 'Ingreso a tesorería' : 'Pago / Comprobante de egreso'),
      facturaAfectadaId: (tipo === 'RECIBO_CAJA' && motivoIngreso === 'VENTA') ? (facturaAfectadaId || undefined) : undefined,
      compraAfectadaId: (tipo === 'COMPROBANTE_EGRESO') ? (compraAfectadaId || undefined) : undefined,
      soporteUrl: soporteUrl || undefined,
      soporteNombre: soporteNombre || undefined,
      esCajaMenor: cuentaFinalEntrada === '110510' || cuentaFinalContra === '110510',
      esAporteEspecie: motivoIngreso === 'APORTE_ESPECIE',
      descripcionActivoEspecie: motivoIngreso === 'APORTE_ESPECIE' ? descripcionActivoEspecie.trim() : undefined,
      tarjetaProfesional: tipo === 'COMPROBANTE_EGRESO' && tarjetaProfesional.trim() ? tarjetaProfesional.trim() : undefined,
      documentoBeneficiario: documentoBeneficiario.trim() || undefined,
      porcentajeRetefuente: tipo === 'COMPROBANTE_EGRESO' && porcentajeRetefuente > 0 ? porcentajeRetefuente : undefined,
      valorRetefuente: tipo === 'COMPROBANTE_EGRESO' && valorRetefuenteCalc > 0 ? valorRetefuenteCalc : undefined,
      valorNetoPagado: tipo === 'COMPROBANTE_EGRESO' ? valorNetoPagadoCalc : undefined,
      asientoId: movimientoEditar?.asientoId,
      activoFijoId: movimientoEditar?.activoFijoId,
    };

    if (movimientoEditar) {
      actualizarMovimientoTesoreria(datosMov);
    } else {
      registrarMovimientoTesoreria(datosMov);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-xs text-slate-900">
        <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-slate-800" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {movimientoEditar
                  ? `Editar Movimiento (${movimientoEditar.consecutivoTipo || `#${movimientoEditar.numero}`})`
                  : tipo === 'RECIBO_CAJA'
                    ? 'Clasificador Inteligente de Entradas (DIAN vs. Interno)'
                    : 'Nuevo Comprobante de Egreso (Pago / Salida)'}
              </h3>
              <p className="text-[10.5px] text-slate-500">
                Diferencia automáticamente ingresos operacionales DIAN, actas internas de socios y traslados de caja
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Selector de Tipo: Entrada vs Egreso */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#FAF9F6] rounded-[5px] border border-[#E6E3DC]">
            <button
              type="button"
              onClick={() => {
                setTipo('RECIBO_CAJA');
                handleMotivoChange('COMPROMISO_SOCIO');
              }}
              className={`py-2 rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition ${
 tipo === 'RECIBO_CAJA'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900'
 }`}
            >
              <ArrowDownRight className="w-4 h-4 text-emerald-400" />
              <span>Entrada de Dinero o Bien</span>
            </button>
            <button
              type="button"
              onClick={() => setTipo('COMPROBANTE_EGRESO')}
              className={`py-2 rounded-[4px] font-bold flex items-center justify-center gap-1.5 transition ${
 tipo === 'COMPROBANTE_EGRESO'
 ? 'bg-[#0F5132] text-white'
 : 'text-slate-600 hover:text-slate-900'
 }`}
            >
              <ArrowUpRight className="w-4 h-4 text-rose-400" />
              <span>Comprobante Egreso (Pago)</span>
            </button>
          </div>

          {/* Clasificador Inteligente de Entradas (Reglas A, B, C) */}
          {tipo === 'RECIBO_CAJA' && (
            <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  1. ¿Cuál es el origen de esta entrada?
                </label>
                <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold border ${
 esOperacionalDian
 ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
 : esTrasladoInterno
 ? 'bg-blue-50 text-blue-800 border-blue-200'
 : 'bg-amber-50 text-amber-800 border-amber-200'
 }`}>
                  {esOperacionalDian
                    ? 'OPCIÓN A: Operacional (Exige Factura DIAN)'
                    : esTrasladoInterno
                      ? 'OPCIÓN C: Traslado Interno (No va a DIAN)'
                      : 'OPCIÓN B: No Operacional (No va a DIAN • Acta Interna)'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleMotivoChange('VENTA')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'VENTA'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">A. Venta / Factura DIAN</div>
                  <div className="text-[10px] text-emerald-700 font-semibold">Operacional • Clientes (1305)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMotivoChange('COMPROMISO_SOCIO')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'COMPROMISO_SOCIO'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">B1. Aporte Socio (Dinero)</div>
                  <div className="text-[10px] text-amber-700 font-semibold">No DIAN • Acta (3105 / 3115)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMotivoChange('APORTE_ESPECIE')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'APORTE_ESPECIE'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">B2. Aporte en Especie</div>
                  <div className="text-[10px] text-amber-700 font-semibold">Equipos / Activos (15xx)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMotivoChange('PRESTAMO_SOCIO')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'PRESTAMO_SOCIO'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">B3. Préstamo de Socio</div>
                  <div className="text-[10px] text-slate-600 font-semibold">No DIAN • Pasivo (235505)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMotivoChange('PRESTAMO')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'PRESTAMO'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">B4. Préstamo Bancario</div>
                  <div className="text-[10px] text-slate-600 font-semibold">No DIAN • Pasivo (210505)</div>
                </button>

                <button
                  type="button"
                  onClick={() => handleMotivoChange('TRASLADO_CAJA')}
                  className={`p-2.5 rounded-[4px] border text-left transition ${
 motivoIngreso === 'TRASLADO_CAJA'
 ? 'border-slate-900 bg-white ring-1 ring-slate-900'
 : 'border-[#E6E3DC] bg-white/60 text-slate-600 hover:bg-white'
 }`}
                >
                  <div className="font-bold text-slate-900">C. Traslado / Caja Menor</div>
                  <div className="text-[10px] text-blue-700 font-semibold">Neutro • Mov. Interno (TR)</div>
                </button>
              </div>

              {/* Regla Automática Visual */}
              <div className={`p-2.5 rounded-[4px] border text-[11px] flex items-start gap-2 ${
 esOperacionalDian
 ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
 : esTrasladoInterno
 ? 'bg-blue-50 border-blue-200 text-blue-900'
 : 'bg-amber-50 border-amber-200 text-amber-900'
 }`}>
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  {esOperacionalDian && (
                    <span>
                      <strong>Regla Opción A (DIAN):</strong> Se marca como Ingreso Operacional y exige vinculación a una Factura Electrónica DIAN emitida. El recaudo puede entrar a Bancos, Caja General o Caja Menor.
                    </span>
                  )}
                  {esAporteSocios && (
                    <span>
                      <strong>Regla Opción B (Interno • No DIAN):</strong> No se reporta como venta ante la DIAN. Genera automáticamente un <strong>Acta Interna de Aporte (ACT)</strong> con numeración consecutiva independiente y PDF descargable con firmas.
                    </span>
                  )}
                  {(motivoIngreso === 'PRESTAMO_SOCIO' || motivoIngreso === 'PRESTAMO') && (
                    <span>
                      <strong>Regla Opción B (Pasivo • No DIAN):</strong> Los préstamos recibidos ingresan al disponible como deuda financiera o deuda con socios (235505 / 210505), sin afectar ingresos ni enviarse a la DIAN.
                    </span>
                  )}
                  {esTrasladoInterno && (
                    <span>
                      <strong>Regla Opción C (Traslado Interno • No DIAN):</strong> Mueve dinero entre tus cuentas internas (Bancos ↔ Caja General ↔ Caja Menor) sin registrarse como ingreso gravado.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Selector específico para Aporte de Socios: ¿310505 (SAS) o 311505? */}
          {esAporteSocios && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px]">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cuenta Patrimonial PUC</label>
                <select
                  value={cuentaContrapartida}
                  onChange={(e) => setCuentaContrapartida(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
                >
                  <option value="310505">310505 - Capital Suscrito y Pagado (S.A.S.)</option>
                  <option value="311505">311505 - Aportes Sociales (Cuotas / Partes)</option>
                </select>
              </div>
              {motivoIngreso === 'APORTE_ESPECIE' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Laptop className="w-3.5 h-3.5 text-slate-700" />
                    Cuenta Activo Fijo PUC (Clase 15) *
                  </label>
                  <select
                    value={cuentaActivoPuc}
                    onChange={(e) => setCuentaActivoPuc(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] font-mono text-xs"
                  >
                    <option value="152405">152405 - Equipo de Oficina / Impresoras</option>
                    <option value="152805">152805 - Equipo de Cómputo y Comunicación</option>
                  </select>
                </div>
              )}
            </div>
          )}

          {motivoIngreso === 'APORTE_ESPECIE' && (
            <div>
              <label className="block font-bold text-slate-700 mb-1">Descripción del Bien / Equipo Aportado en Especie *</label>
              <input
                type="text"
                value={descripcionActivoEspecie}
                onChange={(e) => setDescripcionActivoEspecie(e.target.value)}
                placeholder="Ej: Impresora Multifuncional Epson L3250 Serial X123 (se registra en Activos Fijos)"
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
                required
              />
            </div>
          )}

          {/* Fecha y Cuentas (Destino / Origen en Traslados) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha de Operación *</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
                required
              />
            </div>

            {motivoIngreso !== 'APORTE_ESPECIE' && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {tipo === 'RECIBO_CAJA'
                    ? (esTrasladoInterno ? 'Cuenta Destino (A dónde entra) *' : 'Recibir dinero en *')
                    : 'Pagar Desde *'}
                </label>
                <select
                  value={cuentaBancariaOCaja}
                  onChange={(e) => setCuentaBancariaOCaja(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs font-mono"
                >
                  <option value="111005">111005 - Bancos Nacionales</option>
                  <option value="110505">110505 - Caja General (Efectivo)</option>
                  <option value="110510">110510 - Caja Menor (Fondo Rotatorio)</option>
                </select>
              </div>
            )}
          </div>

          {esTrasladoInterno && (
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-[5px] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-blue-950 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Cuenta de Origen (De dónde sale el dinero) *
                </label>
                <span className="text-[10.5px] font-mono font-bold text-blue-950 bg-white px-2 py-0.5 rounded border border-blue-200">
                  Disponible origen: ${saldoDisponibleOrigen.toLocaleString('es-CO')}
                </span>
              </div>
              <select
                value={cuentaOrigenTraslado}
                onChange={(e) => setCuentaOrigenTraslado(e.target.value)}
                className="w-full px-2.5 py-2 bg-white border border-blue-300 rounded-[4px] text-slate-900 text-xs font-mono"
              >
                <option value="110505">110505 - Caja General (Disp: ${calcularDisponibleCuenta('110505').toLocaleString('es-CO')})</option>
                <option value="111005">111005 - Bancos Nacionales (Disp: ${calcularDisponibleCuenta('111005').toLocaleString('es-CO')})</option>
                <option value="110510">110510 - Caja Menor (Disp: ${calcularDisponibleCuenta('110510').toLocaleString('es-CO')})</option>
              </select>
            </div>
          )}

          {/* Titular / Socio / Tercero (con soporte para Socios + Terceros + Manual) */}
          {!esTrasladoInterno && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Socio / Cliente / Tercero *</label>
                <select
                  value={terceroSeleccion}
                  onChange={(e) => setTerceroSeleccion(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
                >
                  <option value="">-- Escribir nombre manualmente --</option>
                  {accionistas.length > 0 && (
                    <optgroup label="Accionistas / Socios de NeuroLabs">
                      {accionistas.map(a => (
                        <option key={a.id} value={`acc:${a.id}`}>
                          {a.nombreCompleto} (C.C. {a.numeroDocumento})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {terceros.length > 0 && (
                    <optgroup label="Directorio de Terceros (Clientes / Proveedores)">
                      {terceros.map(t => (
                        <option key={t.id} value={`ter:${t.id}`}>
                          {t.razonSocial} ({t.numeroDocumento})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>
              {!terceroSeleccion && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombre del Titular / Aportante *</label>
                  <input
                    type="text"
                    value={titularManual}
                    onChange={(e) => setTitularManual(e.target.value)}
                    placeholder="Ej: Jesús Cantillo / Jafet Navarro / Banco..."
                    className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
                    required={!terceroSeleccion}
                  />
                </div>
              )}
            </div>
          )}

          {/* Opción A: Vinculación OBLIGATORIA a Factura Electrónica DIAN */}
          {esOperacionalDian && (
            <div className="p-3 rounded-[5px] border border-[#E6E3DC] bg-white space-y-2">
              <label className="block font-bold text-slate-800">
                Factura Electrónica DIAN Vinculada *
              </label>
              {facturasPendientes.length > 0 ? (
                <select
                  value={facturaAfectadaId}
                  onChange={(e) => {
                    setFacturaAfectadaId(e.target.value);
                    const f = facturas.find(x => x.id === e.target.value);
                    if (f) {
                      setValor(f.saldoPendiente);
                      if (f.clienteId) setTerceroSeleccion(`ter:${f.clienteId}`);
                    }
                  }}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs font-mono"
                  required
                >
                  <option value="">-- Selecciona Factura Electrónica DIAN pendiente --</option>
                  {facturasPendientes.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.numeroCompleto} • {f.cliente.razonSocial} • Saldo: ${f.saldoPendiente.toLocaleString('es-CO')}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-[4px] text-amber-900 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    No hay Facturas Electrónicas DIAN pendientes de cobro. Emite primero la factura en <strong>Facturas Electrónicas</strong> (o registra ventas pequeñas en la pestaña <strong>Ventas Rápidas / Menudeo</strong>).
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Imputación Contable para Comprobante de Egreso / Gasto Administrativo */}
          {tipo === 'COMPROBANTE_EGRESO' && (
            <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  Rubro de Gasto Administrativo / Egreso (PUC) *
                </label>
                <span className="text-[10.5px] font-mono font-bold text-slate-700 bg-white px-2 py-0.5 rounded border border-[#E6E3DC]">
                  Disponible en {cuentaBancariaOCaja}: ${saldoDisponibleOrigen.toLocaleString('es-CO')}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { cod: '511030', label: 'Honorarios Contador (Firma/T.P.)' },
                  { cod: '511025', label: 'Honorarios Jurídicos' },
                  { cod: '514005', label: 'Notaría / Autenticaciones' },
                  { cod: '514010', label: 'Cámara Comercio / Trámites' },
                  { cod: '519530', label: 'Papelería / Útiles' },
                  { cod: '513550', label: 'Servicios / Internet / Luz' },
                  { cod: '5145', label: 'Mantenimiento Equipos' },
                  { cod: '5120', label: 'Arrendamiento' },
                  { cod: '513540', label: 'Transporte / Mensajería' },
                  { cod: '513555', label: 'Cafetería / Aseo' },
                  { cod: '519595', label: 'Otros Gastos Adm.' },
                ].map(item => (
                  <button
                    key={item.cod}
                    type="button"
                    onClick={() => {
                      setCuentaContrapartidaEgreso(item.cod);
                      setConcepto(
                        item.cod === '511030'
                          ? 'Honorarios Contador Público (Firma y Tarjeta Profesional)'
                          : `Gasto Adm. - ${item.label}`
                      );
                    }}
                    className={`px-2 py-1 rounded text-[10.5px] font-semibold border transition ${
 cuentaContrapartidaEgreso === item.cod
 ? 'bg-[#0F5132] text-white border-[#0F5132]'
 : 'bg-white text-slate-700 border-[#E6E3DC] hover:bg-[#EFECE6]'
 }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div>
                <select
                  value={cuentaContrapartidaEgreso}
                  onChange={(e) => setCuentaContrapartidaEgreso(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs font-mono"
                >
                  <option value="511030">511030 - Honorarios Contador Público (Firma y Tarjeta Profesional)</option>
                  <option value="511025">511025 - Honorarios Asesoría Jurídica / Legal</option>
                  <option value="511010">511010 - Revisoría Fiscal</option>
                  <option value="511095">511095 - Otros Honorarios Profesionales</option>
                  <option value="514005">514005 - Notariales, Autenticaciones y Certificados</option>
                  <option value="514010">514010 - Registro Mercantil / Cámara de Comercio</option>
                  <option value="514015">514015 - Trámites, Licencias y Permisos</option>
                  <option value="5145">5145 - Mantenimiento y Reparaciones de Equipos</option>
                  <option value="519530">519530 - Útiles, Papelería y Fotocopias (Gasto Adm.)</option>
                  <option value="513535">513535 - Teléfono, Internet y Telecomunicaciones</option>
                  <option value="513530">513530 - Energía Eléctrica y Servicios Públicos</option>
                  <option value="513550">513550 - Servicios Cloud, Hosting e Infraestructura</option>
                  <option value="513525">513525 - Servicios Técnicos Especializados</option>
                  <option value="5120">5120 - Arrendamientos de Oficina (Gasto Adm.)</option>
                  <option value="513540">513540 - Transportes, Fletes y Mensajería (Gasto Adm.)</option>
                  <option value="513555">513555 - Aseo y Cafetería (Gasto Adm.)</option>
                  <option value="519595">519595 - Gastos Menores / Varios Administrativos (Gasto Adm.)</option>
                  <option value="220505">220505 - Proveedores Nacionales (Abono / Cancelación)</option>
                  <option value="235505">235505 - Devolución Préstamo a Socios</option>
                </select>
              </div>

              {/* Bloque especializado para Firma de Contador / Honorarios (T.P.) y Retención en la Fuente */}
              <div className="p-3 bg-white border border-[#E6E3DC] rounded-[4px] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 text-[10.5px]">
                      Cédula / NIT Beneficiario
                    </label>
                    <input
                      type="text"
                      value={documentoBeneficiario}
                      onChange={(e) => setDocumentoBeneficiario(e.target.value)}
                      placeholder="Ej: 1082845678"
                      className="w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded text-xs font-mono text-slate-900"
                    />
                  </div>
                  {cuentaContrapartidaEgreso.startsWith('5110') && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1 text-[10.5px]">
                        Tarjeta Profesional (T.P.) *
                      </label>
                      <input
                        type="text"
                        value={tarjetaProfesional}
                        onChange={(e) => setTarjetaProfesional(e.target.value)}
                        placeholder="Ej: T.P. 129840-T"
                        className="w-full px-2.5 py-1.5 bg-amber-50/70 border border-amber-300 rounded text-xs font-mono font-bold text-slate-900"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 text-[10.5px]">
                      Retefuente DIAN (%)
                    </label>
                    <select
                      value={porcentajeRetefuente}
                      onChange={(e) => setPorcentajeRetefuente(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded text-xs font-mono text-slate-900"
                    >
                      <option value={0}>0% (Sin retención / Pago directo)</option>
                      <option value={4}>4% (Servicios Declarante)</option>
                      <option value={6}>6% (Servicios No Declarante)</option>
                      <option value={10}>10% (Honorarios Declarante)</option>
                      <option value={11}>11% (Honorarios No Declarante)</option>
                      <option value={2.5}>2.5% (Compras)</option>
                    </select>
                  </div>
                </div>
                {valorRetefuenteCalc > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#EFECE6] text-[10.5px] font-mono">
                    <span className="text-slate-600">
                      Gasto Bruto: <strong className="text-slate-900">${(valor || 0).toLocaleString('es-CO')}</strong>
                    </span>
                    <span className="text-amber-800">
                      Retefuente ({porcentajeRetefuente}%): <strong>-${valorRetefuenteCalc.toLocaleString('es-CO')}</strong>
                    </span>
                    <span className="text-emerald-800 font-bold">
                      Neto que sale de Caja/Banco: ${valorNetoPagadoCalc.toLocaleString('es-CO')}
                    </span>
                  </div>
                )}
              </div>

              {comprasPendientes.length > 0 && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Abonar a Factura de Compra (Opcional)</label>
                  <select
                    value={compraAfectadaId}
                    onChange={(e) => {
                      setCompraAfectadaId(e.target.value);
                      const c = compras.find(x => x.id === e.target.value);
                      if (c) setValor(c.saldoPendiente);
                    }}
                    className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
                  >
                    <option value="">-- Pago directo de gasto administrativo --</option>
                    {comprasPendientes.map(c => (
                      <option key={c.id} value={c.id}>
                        Compra {c.numeroFacturaProveedor} - Saldo: ${c.saldoPendiente.toLocaleString('es-CO')}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Valor y Forma de Pago */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {motivoIngreso === 'APORTE_ESPECIE' ? 'Avalúo Comercial del Bien ($ COP) *' : 'Valor de la Transacción ($ COP) *'}
              </label>
              <input
                type="number"
                value={valor || ''}
                onChange={(e) => setValor(Number(e.target.value))}
                placeholder="0.00"
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-sm font-bold"
                required
                min="1"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Método / Medio</label>
              <select
                value={motivoIngreso === 'APORTE_ESPECIE' ? 'Aporte en Especie' : formaPago}
                onChange={(e) => setFormaPago(e.target.value)}
                disabled={motivoIngreso === 'APORTE_ESPECIE'}
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs disabled:bg-[#FAF9F6]"
              >
                <option value="Transferencia">Transferencia Bancaria / PSE</option>
                <option value="Efectivo">Efectivo Físico</option>
                <option value="Cheque">Cheque Bancario</option>
                <option value="Tarjeta">Tarjeta Débito / Crédito</option>
                <option value="Aporte en Especie">Entrega Física en Especie (Activo)</option>
              </select>
            </div>
          </div>

          {/* Concepto */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Concepto / Detalle del Comprobante</label>
            <input
              type="text"
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Aporte de capital de socio, traslado a caja menor..."
              className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
            />
          </div>

          {/* Carga de Soporte PDF / Imagen */}
          <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-[11px] flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-slate-700" />
                Soporte Digital (Voucher, Acta firmada, Factura de equipo o Recibo PDF/Foto):
              </label>
              {soporteUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setSoporteUrl('');
                    setSoporteNombre('');
                  }}
                  className="text-[10px] text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Quitar
                </button>
              )}
            </div>

            {soporteUrl ? (
              <div className="p-2.5 bg-white border border-emerald-200 rounded-[4px] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <div>
                    <div className="font-bold text-slate-900 truncate max-w-xs">{soporteNombre}</div>
                    <div className="text-[10px] text-emerald-700">Archivo adjunto listo para respaldo contable</div>
                  </div>
                </div>
                {soporteUrl.startsWith('data:image') && (
                  <img src={soporteUrl} alt="Soporte" className="w-10 h-10 object-cover rounded border border-[#E6E3DC]" />
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-3.5 border-2 border-dashed border-[#D3CEC3] rounded-[4px] hover:border-slate-900 cursor-pointer bg-white transition group">
                <Upload className="w-5 h-5 text-slate-400 group-hover:text-slate-900 transition mb-1" />
                <span className="text-[11px] font-bold text-slate-700">Adjuntar Soporte (JPG, PNG, PDF)</span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E6E3DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#FAF9F6] hover:bg-slate-200 text-slate-700 rounded-[4px] font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={esOperacionalDian && facturasPendientes.length === 0}
              className="px-5 py-2 rounded-[4px] font-bold text-white transition bg-[#0F5132] hover:bg-[#0B3D26] disabled:opacity-40"
            >
              {movimientoEditar
                ? 'Guardar Cambios (Actualizar Movimiento y Asiento)'
                : esAporteSocios
                  ? 'Registrar & Generar Acta Interna'
                  : esTrasladoInterno
                    ? 'Registrar Traslado Interno'
                    : tipo === 'RECIBO_CAJA'
                      ? 'Registrar Recibo de Caja'
                      : 'Registrar Comprobante de Egreso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
