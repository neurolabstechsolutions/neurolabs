import React, { useState, useEffect } from 'react';
import { X, Settings, ShieldCheck, CheckCircle2, DollarSign, UserCheck, CreditCard } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { FondoCajaMenor } from '../../types';
import { calcularSaldoCuentaAsientos } from '../../services/accounting/treasuryBalances';

interface PettyCashConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PettyCashConfigModal: React.FC<PettyCashConfigModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, actualizarFondoCajaMenor, devolverExcedenteCajaMenor } = useAppStore();
  const { fondoCajaMenor, puc, asientos = [], gastosCajaMenor = [] } = state;

  const saldoContable110510 = calcularSaldoCuentaAsientos(asientos, '110510');
  const totalValesPendientes = gastosCajaMenor
    .filter(g => g.estado === 'PENDIENTE_REEMBOLSO')
    .reduce((acc, g) => acc + (Number(g.valor) || 0), 0);
  const saldoDisponibleReal = Math.max(0, saldoContable110510 - totalValesPendientes);
  const saldoCajaGeneral = calcularSaldoCuentaAsientos(asientos, '110505');
  const saldoBancos = calcularSaldoCuentaAsientos(asientos, '111005');

  const [montoFijo, setMontoFijo] = useState<number>(fondoCajaMenor?.montoFijo || 0);
  const [responsableNombre, setResponsableNombre] = useState<string>(fondoCajaMenor?.responsableNombre || '');
  const [responsableDocumento, setResponsableDocumento] = useState<string>(fondoCajaMenor?.responsableDocumento || '');
  const [cuentaPuc, setCuentaPuc] = useState<string>(fondoCajaMenor?.cuentaPuc || '110510');
  const [generarAperturaContable, setGenerarAperturaContable] = useState<boolean>(false);
  const [generarDevolucionExcedente, setGenerarDevolucionExcedente] = useState<boolean>(false);
  const [cuentaBancoOrigen, setCuentaBancoOrigen] = useState<string>('111005');
  const [cuentaDestinoDevolucion, setCuentaDestinoDevolucion] = useState<'110505' | '111005'>('110505');

  useEffect(() => {
    if (!isOpen) return;
    if (fondoCajaMenor) {
      setMontoFijo(fondoCajaMenor.montoFijo || 0);
      setResponsableNombre(fondoCajaMenor.responsableNombre || '');
      setResponsableDocumento(fondoCajaMenor.responsableDocumento || '');
      setCuentaPuc(fondoCajaMenor.cuentaPuc || '110510');
    }
    const esAperturaInicial = !(fondoCajaMenor && fondoCajaMenor.montoFijo > 0);
    setGenerarAperturaContable(esAperturaInicial && saldoContable110510 <= 0);
    setGenerarDevolucionExcedente(false);
  }, [fondoCajaMenor, isOpen, saldoContable110510]);

  if (!isOpen) return null;

  const montoFaltanteFondeo = Math.max(0, (Number(montoFijo) || 0) - saldoContable110510);
  const montoExcedente = Math.max(0, saldoContable110510 - (Number(montoFijo) || 0));
  const saldoOrigenSeleccionado = cuentaBancoOrigen === '110505' ? saldoCajaGeneral : saldoBancos;
  const fondeoSuperaOrigen = generarAperturaContable && montoFaltanteFondeo > saldoOrigenSeleccionado;
  const cuentasBancos = puc.filter(c => c.codigo.startsWith('1110') && c.permiteMovimiento);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (montoFijo <= 0) {
      alert('Por favor ingresa un monto fijo mayor a $0 COP.');
      return;
    }
    if (!responsableNombre.trim()) {
      alert('Por favor indica el nombre completo de la persona custodio/responsable.');
      return;
    }
    if (
      fondeoSuperaOrigen &&
      !window.confirm(
        `El traslado a Caja Menor ($${montoFaltanteFondeo.toLocaleString('es-CO')}) supera el saldo real disponible en ${cuentaBancoOrigen} ($${saldoOrigenSeleccionado.toLocaleString('es-CO')}) y la dejará en negativo. ¿Deseas continuar de todos modos?`
      )
    ) {
      return;
    }

    const nuevoFondo: FondoCajaMenor = {
      montoFijo,
      responsableNombre: responsableNombre.trim(),
      responsableDocumento: responsableDocumento.trim(),
      cuentaPuc: cuentaPuc || '110510',
      activo: true,
      fechaApertura: fondoCajaMenor?.fechaApertura || new Date().toISOString().slice(0, 10),
    };

    actualizarFondoCajaMenor(nuevoFondo, generarAperturaContable, cuentaBancoOrigen);
    if (generarDevolucionExcedente && montoExcedente > 0) {
      devolverExcedenteCajaMenor(
        cuentaDestinoDevolucion,
        montoExcedente,
        `Ajuste de Caja Menor al monto asignado ($${montoFijo.toLocaleString('es-CO')})`
      );
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-[5px] shadow-2xl border border-[#E6E3DC] w-full max-w-lg overflow-hidden flex flex-col">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-white/10 rounded-[4px]">
              <Settings className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                {fondoCajaMenor?.montoFijo ? 'Modificar Parámetros de Caja Menor' : 'Apertura & Configuración de Caja Menor'}
              </h2>
              <p className="text-xs text-slate-300">
                Parámetros contables oficiales y asignación de custodio
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition p-1 rounded-[4px] hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-[5px] p-3 text-xs text-amber-900 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" />
            <div>
              <strong>Políticas de Control Interno Contable:</strong> La caja menor debe tener un monto fijo autorizado y un único custodio legalmente responsable con acta de entrega de fondos.
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Monto Fijo del Fondo Rotatorio ($ COP) *
              </label>
              {saldoContable110510 > 0 && montoFijo !== saldoContable110510 && (
                <button
                  type="button"
                  onClick={() => {
                    setMontoFijo(saldoContable110510);
                    setGenerarAperturaContable(false);
                    setGenerarDevolucionExcedente(false);
                  }}
                  className="text-[10.5px] font-bold text-[#0F5132] hover:underline cursor-pointer"
                >
                  Igualar al saldo en libros (${saldoContable110510.toLocaleString('es-CO')})
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 font-bold">$</span>
              <input
                type="number"
                min="10000"
                step="10000"
                required
                value={montoFijo || ''}
                onChange={(e) => setMontoFijo(Number(e.target.value))}
                placeholder="Ej: 500000"
                className="w-full pl-8 pr-3 py-2 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {montoFijo > 0 && `Equivale a: $${montoFijo.toLocaleString('es-CO')} COP`}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Custodio / Responsable *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={responsableNombre}
                  onChange={(e) => setResponsableNombre(e.target.value)}
                  placeholder="Nombre y Apellidos"
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Cédula / Identificación
              </label>
              <input
                type="text"
                value={responsableDocumento}
                onChange={(e) => setResponsableDocumento(e.target.value)}
                placeholder="C.C. No."
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Cuenta PUC de Caja Menor
            </label>
            <input
              type="text"
              value={cuentaPuc}
              onChange={(e) => setCuentaPuc(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-xs font-mono text-slate-700"
              readOnly
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              110510 - Cajas Menores (Naturaleza Débito)
            </span>
          </div>

          {/* Opción de Apertura / Cuadre Contable Automático */}
          <div className="border border-[#E6E3DC] rounded-[5px] p-3 bg-[#FAF9F6] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px] font-mono text-slate-700 bg-white px-2.5 py-1.5 rounded border border-[#E6E3DC]">
              <div className="flex items-center justify-between gap-2">
                <span>En libros (110510):</span>
                <strong>${saldoContable110510.toLocaleString('es-CO')}</strong>
              </div>
              <div className="flex items-center justify-between gap-2 sm:border-l sm:border-[#EFECE6] sm:pl-2">
                <span>Disponible real (-vales):</span>
                <strong className="text-[#0F5132]">${saldoDisponibleReal.toLocaleString('es-CO')}</strong>
              </div>
            </div>

            {montoFaltanteFondeo > 0 && (
              <>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={generarAperturaContable}
                    onChange={(e) => setGenerarAperturaContable(e.target.checked)}
                    className="mt-1 rounded text-slate-900 focus:ring-slate-900"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900">
                      ¿Transferir contablemente el fondeo desde Bancos / Caja General?
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Debita la cuenta 110510 y descuenta únicamente el faltante (${montoFaltanteFondeo.toLocaleString('es-CO')}) de la cuenta origen sin duplicar saldo existente.
                    </p>
                  </div>
                </label>

                {generarAperturaContable && (
                  <div className="pl-6 pt-1">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Cuenta Origen del Desembolso (${montoFaltanteFondeo.toLocaleString('es-CO')} a trasladar):
                    </label>
                    <select
                      value={cuentaBancoOrigen}
                      onChange={(e) => setCuentaBancoOrigen(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                    >
                      <option value="111005">111005 • Bancos Nacionales (Disp: ${saldoBancos.toLocaleString('es-CO')})</option>
                      <option value="110505">110505 • Caja General (Disp: ${saldoCajaGeneral.toLocaleString('es-CO')})</option>
                      {cuentasBancos
                        .filter(b => b.codigo !== '111005')
                        .map(b => (
                          <option key={b.codigo} value={b.codigo}>
                            {b.codigo} • {b.nombre}
                          </option>
                        ))}
                    </select>
                    {fondeoSuperaOrigen && (
                      <p className="text-[11px] text-rose-700 font-semibold mt-1">
                        Saldo insuficiente en {cuentaBancoOrigen} (${saldoOrigenSeleccionado.toLocaleString('es-CO')}): trasladar ${montoFaltanteFondeo.toLocaleString('es-CO')} dejaría esa cuenta en negativo.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}

            {montoExcedente > 0 && (
              <>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={generarDevolucionExcedente}
                    onChange={(e) => setGenerarDevolucionExcedente(e.target.checked)}
                    className="mt-1 rounded text-slate-900 focus:ring-slate-900"
                  />
                  <div>
                    <span className="text-xs font-bold text-amber-900">
                      ¿Devolver excedente (${montoExcedente.toLocaleString('es-CO')}) a Caja General / Bancos?
                    </span>
                    <p className="text-[11px] text-slate-600">
                      En libros 110510 hay ${saldoContable110510.toLocaleString('es-CO')} y asignaste ${montoFijo.toLocaleString('es-CO')}. Marca esta opción para reintegrar los ${montoExcedente.toLocaleString('es-CO')} sobrantes.
                    </p>
                  </div>
                </label>

                {generarDevolucionExcedente && (
                  <div className="pl-6 pt-1">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Cuenta Destino del Reintegro:
                    </label>
                    <select
                      value={cuentaDestinoDevolucion}
                      onChange={(e) => setCuentaDestinoDevolucion(e.target.value as '110505' | '111005')}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                    >
                      <option value="110505">110505 • Caja General (Actual: ${saldoCajaGeneral.toLocaleString('es-CO')})</option>
                      <option value="111005">111005 • Bancos Nacionales (Actual: ${saldoBancos.toLocaleString('es-CO')})</option>
                    </select>
                  </div>
                )}
              </>
            )}

            {montoFaltanteFondeo === 0 && montoExcedente === 0 && (
              <p className="text-[11px] text-emerald-800 font-semibold">
                El monto asignado coincide exactamente con el saldo contable en libros (110510).
              </p>
            )}
          </div>

          {/* Botones de acción */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E6E3DC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#D3CEC3] text-slate-700 font-bold rounded-[4px] hover:bg-[#EFECE6] transition text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-slate-900 text-white font-bold rounded-[4px] hover:bg-slate-800 transition text-xs flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Guardar Configuración</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
