import React, { useState } from 'react';
import { X, Plus, Trash2, CheckCircle2, AlertTriangle, Layers } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { AsientoContable, AsientoLinea } from '../../types';

interface NewEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGuardado: (asiento: AsientoContable) => void;
}

export const NewEntryModal: React.FC<NewEntryModalProps> = ({
  isOpen,
  onClose,
  onGuardado,
}) => {
  const { state, registrarAsiento } = useAppStore();
  const { puc, asientos } = state;

  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [tipoComprobante, setTipoComprobante] = useState<'ING' | 'EGR' | 'FAC' | 'COM' | 'AJU'>('AJU');
  const [concepto, setConcepto] = useState('');

  const cuentasMovimiento = puc.filter(c => c.permiteMovimiento);

  const [lineas, setLineas] = useState<AsientoLinea[]>([
    {
      id: 'l-1',
      cuentaCodigo: cuentasMovimiento[0]?.codigo || '110505',
      cuentaNombre: cuentasMovimiento[0]?.nombre || 'Caja General',
      detalle: '',
      debito: 0,
      credito: 0,
    },
    {
      id: 'l-2',
      cuentaCodigo: cuentasMovimiento[1]?.codigo || '111005',
      cuentaNombre: cuentasMovimiento[1]?.nombre || 'Bancos',
      detalle: '',
      debito: 0,
      credito: 0,
    }
  ]);

  if (!isOpen) return null;

  const totalDebito = lineas.reduce((acc, l) => acc + (Number(l.debito) || 0), 0);
  const totalCredito = lineas.reduce((acc, l) => acc + (Number(l.credito) || 0), 0);
  const diferencia = Math.abs(totalDebito - totalCredito);
  const estaBalanceado = totalDebito > 0 && diferencia < 0.01;

  const handleSeleccionarCuenta = (index: number, codigo: string) => {
    const cuenta = puc.find(c => c.codigo === codigo);
    if (!cuenta) return;

    const nuevas = [...lineas];
    nuevas[index] = {
      ...nuevas[index],
      cuentaCodigo: cuenta.codigo,
      cuentaNombre: cuenta.nombre,
    };
    setLineas(nuevas);
  };

  const handleCambiarMonto = (index: number, campo: 'debito' | 'credito', valor: number) => {
    const val = Math.max(0, valor);
    const nuevas = [...lineas];
    nuevas[index] = {
      ...nuevas[index],
      [campo]: val,
      [campo === 'debito' ? 'credito' : 'debito']: 0,
    };
    setLineas(nuevas);
  };

  const agregarLinea = () => {
    const cuenta = cuentasMovimiento[0];
    setLineas([
      ...lineas,
      {
        id: `lin-${Date.now()}`,
        cuentaCodigo: cuenta?.codigo || '',
        cuentaNombre: cuenta?.nombre || '',
        detalle: concepto,
        debito: 0,
        credito: 0,
      }
    ]);
  };

  const eliminarLinea = (index: number) => {
    if (lineas.length <= 2) return;
    setLineas(lineas.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!concepto.trim()) {
      alert('Ingresa el concepto del comprobante contable.');
      return;
    }
    if (!estaBalanceado) {
      alert(`El asiento contable no cumple con el principio de partida doble. Diferencia: $${diferencia.toFixed(2)}`);
      return;
    }

    const nuevoAsiento: AsientoContable = {
      id: `asiento-${Date.now()}`,
      numero: asientos.length + 1,
      fecha,
      tipoComprobante,
      concepto,
      origenTipo: 'MANUAL',
      lineas,
      totalDebito,
      totalCredito,
      balanceado: true,
    };

    registrarAsiento(nuevoAsiento);
    onGuardado(nuevoAsiento);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-xs text-slate-900">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-slate-800" />
            Nuevo Comprobante / Asiento Contable Manual
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-900 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha de Registro *</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipo de Comprobante</label>
              <select
                value={tipoComprobante}
                onChange={(e) => setTipoComprobante(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                <option value="AJU">Ajuste Contable / Diario</option>
                <option value="ING">Comprobante de Ingreso</option>
                <option value="EGR">Comprobante de Egreso</option>
                <option value="FAC">Factura / Venta</option>
                <option value="COM">Compra / Adquisición</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Concepto General *</label>
              <input
                type="text"
                value={concepto}
                onChange={(e) => setConcepto(e.target.value)}
                placeholder="Ej: Registro apertura de cuentas..."
                className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Líneas de Asiento (Cuentas Débito y Crédito)
              </span>
              <button
                type="button"
                onClick={agregarLinea}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-lg font-bold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Línea</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-slate-700 text-[10px] font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Cuenta PUC</th>
                    <th className="py-2 px-3">Detalle / Tercero</th>
                    <th className="py-2 px-3 w-32 text-right">Débito ($)</th>
                    <th className="py-2 px-3 w-32 text-right">Crédito ($)</th>
                    <th className="py-2 px-3 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lineas.map((l, idx) => (
                    <tr key={l.id}>
                      <td className="p-2">
                        <select
                          value={l.cuentaCodigo}
                          onChange={(e) => handleSeleccionarCuenta(idx, e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        >
                          {cuentasMovimiento.map(c => (
                            <option key={c.codigo} value={c.codigo}>
                              {c.codigo} - {c.nombre}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={l.detalle}
                          onChange={(e) => {
                            const n = [...lineas];
                            n[idx].detalle = e.target.value;
                            setLineas(n);
                          }}
                          placeholder="Glosa o detalle..."
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={l.debito || ''}
                          onChange={(e) => handleCambiarMonto(idx, 'debito', Number(e.target.value))}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-right font-mono text-slate-900 font-bold"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={l.credito || ''}
                          onChange={(e) => handleCambiarMonto(idx, 'credito', Number(e.target.value))}
                          placeholder="0.00"
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-right font-mono text-slate-900 font-bold"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => eliminarLinea(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                  <tr>
                    <td colSpan={2} className="py-2.5 px-3 text-right text-slate-700">SUMAS IGUALES:</td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                      ${totalDebito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                      ${totalCredito.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
            {estaBalanceado ? (
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <CheckCircle2 className="w-4 h-4 text-slate-900" />
                <span>Asiento Balanceado Correctamente (Débitos = Créditos)</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-700 font-bold">
                <AlertTriangle className="w-4 h-4" />
                <span>Asiento Desbalanceado (Diferencia: ${diferencia.toLocaleString('es-CO', { minimumFractionDigits: 2 })})</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!estaBalanceado}
              className={`px-5 py-2 rounded-lg font-bold shadow-sm transition ${
                estaBalanceado
                  ? 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Guardar Asiento Contable
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
