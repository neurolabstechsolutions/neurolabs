import React, { useState } from 'react';
import { X, CheckCircle2, AlertCircle, PlusCircle, UserPlus, DollarSign, FileCheck, Building2 } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Accionista, TipoMovimientoAccionario } from '../../types';

interface Props {
  abierto: boolean;
  onCerrar: () => void;
}

export const ShareholderMovementModal: React.FC<Props> = ({ abierto, onCerrar }) => {
  const { state, registrarMovimientoAccionario } = useAppStore();
  const accionistas = state.accionistas || [];

  const [tipo, setTipo] = useState<TipoMovimientoAccionario>('SUSCRIPCION_NUEVA');
  const [esNuevoSocio, setEsNuevoSocio] = useState(false);
  const [socioSeleccionadoId, setSocioSeleccionadoId] = useState<string>(accionistas[0]?.id || '');
  
  // Datos para nuevo socio
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoTipoDoc, setNuevoTipoDoc] = useState('13');
  const [nuevoNumDoc, setNuevoNumDoc] = useState('');
  const [nuevoDomicilio, setNuevoDomicilio] = useState('');
  const [nuevoCargo, setNuevoCargo] = useState('Accionista Inversionista');

  // Datos financieros del movimiento
  const [cantidadAcciones, setCantidadAcciones] = useState<number>(1000);
  const [valorNominal, setValorNominal] = useState<number>(1000);
  const [valorPagado, setValorPagado] = useState<number>(1000000);
  const [cuentaDestino, setCuentaDestino] = useState<'111005' | '110505'>('111005');
  const [referenciaActa, setReferenciaActa] = useState(`Acta Asamblea Extraordinaria No. ${new Date().getFullYear()}-01`);
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [observaciones, setObservaciones] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!abierto) return null;

  const socioActual = accionistas.find(a => a.id === socioSeleccionadoId);
  const valorTotalMovimiento = cantidadAcciones * valorNominal;
  const saldoPendiente = Math.max(0, valorTotalMovimiento - valorPagado);

  const handleTipoChange = (nuevoTipo: TipoMovimientoAccionario) => {
    setTipo(nuevoTipo);
    if (nuevoTipo === 'NUEVO_ACCIONISTA') {
      setEsNuevoSocio(true);
    } else {
      setEsNuevoSocio(false);
    }
  };

  const handleCantidadChange = (num: number) => {
    const cant = Math.max(1, num);
    setCantidadAcciones(cant);
    setValorPagado(cant * valorNominal);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (esNuevoSocio) {
      if (!nuevoNombre.trim() || !nuevoNumDoc.trim()) {
        setError('Por favor ingresa el nombre completo y número de documento del nuevo socio.');
        return;
      }
    } else if (!socioActual) {
      setError('Por favor selecciona el accionista correspondiente.');
      return;
    }

    if (cantidadAcciones <= 0) {
      setError('La cantidad de acciones debe ser mayor a cero.');
      return;
    }

    if (valorPagado < 0 || valorPagado > valorTotalMovimiento) {
      setError('El valor pagado no puede ser negativo ni superior al valor total de las acciones suscritas.');
      return;
    }

    try {
      setGuardando(true);

      const targetId = esNuevoSocio ? `acc-${Date.now()}` : socioActual!.id;
      const targetNombre = esNuevoSocio ? nuevoNombre.trim() : socioActual!.nombreCompleto;
      const accionesAntes = esNuevoSocio ? 0 : socioActual!.acciones;
      const accionesDespues = accionesAntes + cantidadAcciones;

      const descripcionMovimiento = esNuevoSocio
        ? `Ingreso de nuevo socio: ${targetNombre} (${cantidadAcciones.toLocaleString('es-CO')} acciones ordinarias a $${valorNominal.toLocaleString('es-CO')} c/u). ${referenciaActa}`
        : `Aumento de capital / suscripción adicional: ${targetNombre} (+${cantidadAcciones.toLocaleString('es-CO')} acciones). ${referenciaActa}`;

      registrarMovimientoAccionario({
        fecha,
        tipo: esNuevoSocio ? 'NUEVO_ACCIONISTA' : tipo,
        accionistaId: targetId,
        accionistaNombre: targetNombre,
        accionesAntes,
        accionesDelta: cantidadAcciones,
        accionesDespues,
        valorNominalAccion: valorNominal,
        valorTotalMovimiento,
        valorPagadoEnEsteMov: valorPagado,
        saldoPendienteDespues: saldoPendiente,
        descripcion: descripcionMovimiento,
        registradoPor: state.empresa?.razonSocial || 'Asamblea General',
        observaciones: observaciones.trim() || undefined,
      });

      onCerrar();
    } catch (err: any) {
      console.error('Error registrando movimiento accionario:', err);
      setError(err?.message || 'Ocurrió un error al registrar la operación societaria.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
        {/* Cabecera */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white">
                Operación Societaria • Aumento de Capital & Acciones
              </h3>
              <p className="text-slate-300 text-xs">
                {state.empresa?.razonSocial} • Ley 1258 de 2008 (S.A.S.)
              </p>
            </div>
          </div>
          <button
            onClick={onCerrar}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs text-slate-800">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Selector de Tipo de Operación */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 block">Tipo de Operación Societaria</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTipoChange('SUSCRIPCION_NUEVA')}
                className={`p-3 rounded-xl border text-left font-semibold transition ${
                  tipo === 'SUSCRIPCION_NUEVA'
                    ? 'border-slate-900 bg-slate-50 text-slate-900 shadow-xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="font-extrabold text-xs">Socio Actual Compra Más Acciones</div>
                <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                  Aumento de participación de socio ya existente en estatutos
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTipoChange('NUEVO_ACCIONISTA')}
                className={`p-3 rounded-xl border text-left font-semibold transition ${
                  tipo === 'NUEVO_ACCIONISTA'
                    ? 'border-slate-900 bg-slate-50 text-slate-900 shadow-xs'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <div className="font-extrabold text-xs flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                  Nuevo Socio Inversionista
                </div>
                <div className="text-[11px] text-slate-500 font-normal mt-0.5">
                  Incorporar un nuevo accionista mediante emisión de acciones
                </div>
              </button>
            </div>
          </div>

          {/* Selección o Datos del Accionista */}
          {!esNuevoSocio ? (
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 block">Seleccionar Accionista Actual</label>
              <select
                value={socioSeleccionadoId}
                onChange={e => setSocioSeleccionadoId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {accionistas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.nombreCompleto} — Actual: {a.acciones.toLocaleString('es-CO')} acciones ({a.porcentajeParticipacion.toFixed(2)}%)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-slate-700" />
                <span>Ficha del Nuevo Accionista</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Nombre Completo o Razón Social</label>
                  <input
                    type="text"
                    required
                    value={nuevoNombre}
                    onChange={e => setNuevoNombre(e.target.value)}
                    placeholder="Ej: Inversiones Caribe S.A.S. o Juan Pérez"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Número de Identificación (NIT/CC)</label>
                  <input
                    type="text"
                    required
                    value={nuevoNumDoc}
                    onChange={e => setNuevoNumDoc(e.target.value)}
                    placeholder="Ej: 1.082.900.123 o 901.888.777-1"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Domicilio / Ciudad</label>
                  <input
                    type="text"
                    value={nuevoDomicilio}
                    onChange={e => setNuevoDomicilio(e.target.value)}
                    placeholder="Ej: Barranquilla (Atlántico) o Sitionuevo"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Rol o Calidad Societaria</label>
                  <input
                    type="text"
                    value={nuevoCargo}
                    onChange={e => setNuevoCargo(e.target.value)}
                    placeholder="Ej: Accionista Inversionista"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Cantidades y Valores */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700">Cantidad de Acciones</label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={cantidadAcciones}
                onChange={e => handleCantidadChange(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 text-sm"
              />
              <span className="text-[10px] text-slate-400">Acciones ordinarias a emitir</span>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Valor Nominal Unitario</label>
              <input
                type="number"
                min="100"
                step="100"
                required
                value={valorNominal}
                onChange={e => {
                  const vn = parseInt(e.target.value) || 1000;
                  setValorNominal(vn);
                  setValorPagado(cantidadAcciones * vn);
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 text-sm"
              />
              <span className="text-[10px] text-slate-400">Normalmente $1.000 COP</span>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Monto Total Inversión</label>
              <div className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono font-extrabold text-slate-900 text-sm flex items-center justify-between">
                <span>${valorTotalMovimiento.toLocaleString('es-CO')}</span>
                <span className="text-[10px] text-slate-500 font-sans">COP</span>
              </div>
              <span className="text-[10px] text-slate-400">Acciones × Valor Nominal</span>
            </div>
          </div>

          {/* Modalidad de Pago y Cuentas Contables */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Monto Pagado en Efectivo / Banco</label>
                <input
                  type="number"
                  min="0"
                  max={valorTotalMovimiento}
                  step="1000"
                  required
                  value={valorPagado}
                  onChange={e => setValorPagado(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-mono font-bold text-emerald-700 text-sm"
                />
                <span className="text-[10px] text-slate-500">
                  {saldoPendiente === 0 
                    ? '✓ 100% Pagado a Paz y Salvo' 
                    : `Saldo por cobrar diferido: $${saldoPendiente.toLocaleString('es-CO')}`}
                </span>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Cuenta de Entrada de Fondos</label>
                <select
                  value={cuentaDestino}
                  onChange={e => setCuentaDestino(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-900"
                >
                  <option value="111005">111005 • Bancos Nacionales (Transferencia)</option>
                  <option value="110505">110505 • Caja General (Efectivo)</option>
                </select>
                <span className="text-[10px] text-slate-400">Cuenta PUC receptora del aporte</span>
              </div>
            </div>

            {/* Resumen del Asiento Automático */}
            <div className="p-3 bg-white border border-slate-200 rounded-lg font-mono text-[11px] space-y-1">
              <div className="font-bold text-slate-700 font-sans text-xs flex items-center gap-1.5">
                <FileCheck className="w-3.5 h-3.5 text-slate-700" />
                <span>Asiento Contable Automático a Generar:</span>
              </div>
              <div className="text-slate-600 flex justify-between">
                <span>Db {cuentaDestino} (Fondos ingresados en {cuentaDestino === '111005' ? 'Bancos' : 'Caja'})</span>
                <span className="font-bold text-slate-900">${valorPagado.toLocaleString('es-CO')}</span>
              </div>
              {saldoPendiente > 0 && (
                <div className="text-amber-700 flex justify-between">
                  <span>Db 130505 (Accionistas - Saldo por cobrar suscrito)</span>
                  <span className="font-bold">${saldoPendiente.toLocaleString('es-CO')}</span>
                </div>
              )}
              <div className="text-slate-600 flex justify-between border-t border-slate-100 pt-1">
                <span>Cr 310505 (Capital Autorizado, Suscrito y Pagado)</span>
                <span className="font-bold text-slate-900">${valorTotalMovimiento.toLocaleString('es-CO')}</span>
              </div>
            </div>
          </div>

          {/* Acta y Soporte Legal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-bold text-slate-700">Acta / Documento de Soporte</label>
              <input
                type="text"
                required
                value={referenciaActa}
                onChange={e => setReferenciaActa(e.target.value)}
                placeholder="Ej: Acta Asamblea No. 002"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700">Fecha del Acuerdo / Pago</label>
              <input
                type="date"
                required
                value={fecha}
                onChange={e => setFecha(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900 font-bold"
              />
            </div>
          </div>

          {/* Botones de Acción */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-xl font-bold transition shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{guardando ? 'Registrando...' : 'Formalizar Aumento y Asiento'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
