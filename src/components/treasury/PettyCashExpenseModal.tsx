import React, { useState } from 'react';
import { X, Receipt, Upload, Paperclip, CheckCircle2, Trash2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { GastoCajaMenor } from '../../types';
import { calcularResumenCajaMenor } from '../../services/accounting/treasuryBalances';

interface PettyCashExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PettyCashExpenseModal: React.FC<PettyCashExpenseModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { state, registrarGastoCajaMenor } = useAppStore();
  const { gastosCajaMenor = [], terceros = [], asientos = [], fondoCajaMenor } = state;

  const resumenCajaMenor = calcularResumenCajaMenor({
    asientos,
    gastosCajaMenor,
    fondoCajaMenor,
  });

  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [terceroId, setTerceroId] = useState<string>('');
  const [proveedor, setProveedor] = useState('');
  const [proveedorDocumento, setProveedorDocumento] = useState('');
  const [esNoObligadoFacturar, setEsNoObligadoFacturar] = useState<boolean>(true);
  const [concepto, setConcepto] = useState('');
  const [cuentaGastoPuc, setCuentaGastoPuc] = useState('511030');
  const [tarjetaProfesional, setTarjetaProfesional] = useState('');
  const [valor, setValor] = useState<number>(0);
  const [soporteUrl, setSoporteUrl] = useState<string>('');
  const [soporteNombre, setSoporteNombre] = useState<string>('');

  if (!isOpen) return null;

  const siguienteNumeroVale = (gastosCajaMenor?.length || 0) + 1;

  const handleSeleccionTercero = (id: string) => {
    setTerceroId(id);
    const t = terceros.find(x => x.id === id);
    if (t) {
      setProveedor(t.razonSocial);
      setProveedorDocumento(t.numeroDocumento);
      setEsNoObligadoFacturar(t.tipoPersona === '2' || t.regimen === '49');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        alert('El archivo no debe superar los 15MB.');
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
    if (!proveedor.trim() || !concepto.trim() || valor <= 0) {
      alert('Ingresa el proveedor, concepto y un valor mayor a cero.');
      return;
    }

    if (
      Number(valor) > resumenCajaMenor.saldoDisponibleCajaMenor &&
      !window.confirm(
        `El vale ($${Number(valor).toLocaleString('es-CO')}) supera el saldo real disponible en Caja Menor ($${resumenCajaMenor.saldoDisponibleCajaMenor.toLocaleString('es-CO')}). ¿Deseas registrarlo de todos modos?`
      )
    ) {
      return;
    }

    const nuevoGasto: GastoCajaMenor = {
      id: `gasto-cm-${Date.now()}`,
      numeroVale: siguienteNumeroVale,
      fecha,
      terceroId: terceroId || undefined,
      proveedor: proveedor.trim(),
      proveedorDocumento: proveedorDocumento.trim() || undefined,
      esNoObligadoFacturar,
      concepto: tarjetaProfesional.trim()
        ? `${concepto.trim()} (T.P. ${tarjetaProfesional.trim()})`
        : concepto.trim(),
      cuentaGastoPuc,
      valor: Number(valor),
      soporteUrl: soporteUrl || undefined,
      soporteNombre: soporteNombre || undefined,
      tarjetaProfesional: tarjetaProfesional.trim() || undefined,
      estado: 'PENDIENTE_REEMBOLSO',
    };

    registrarGastoCajaMenor(nuevoGasto);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-xs text-slate-900">
        <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-slate-800" />
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Registrar Gasto de Caja Menor (Vale #{siguienteNumeroVale})
              </h3>
              <p className="text-[10px] text-slate-500">Cuenta 110510 • Con alerta automática para Documento Soporte DIAN</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-[4px] text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Fecha del Gasto *</label>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Categoría / Cuenta PUC *</label>
              <select
                value={cuentaGastoPuc}
                onChange={(e) => setCuentaGastoPuc(e.target.value)}
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs font-mono"
              >
                <option value="511030">511030 - Honorarios Contador (Firma y Tarjeta Profesional)</option>
                <option value="511025">511025 - Asesoría Jurídica / Honorarios Legales</option>
                <option value="514005">514005 - Notaría, Autenticaciones y Certificados</option>
                <option value="514010">514010 - Registro Mercantil / Cámara de Comercio</option>
                <option value="514015">514015 - Trámites, Licencias y Permisos</option>
                <option value="5145">5145 - Mantenimiento y Reparaciones de Equipos</option>
                <option value="519530">519530 - Útiles, Papelería y Fotocopias</option>
                <option value="513540">513540 - Transportes, Fletes y Taxis</option>
                <option value="513535">513535 - Teléfono, Internet y Telecomunicaciones</option>
                <option value="513550">513550 - Servicios Cloud / Hosting / Energía</option>
                <option value="5120">5120 - Arrendamientos</option>
                <option value="513555">513555 - Aseo y Cafetería</option>
                <option value="513525">513525 - Servicios Técnicos Especializados</option>
                <option value="519595">519595 - Gastos Menores Diversos</option>
              </select>
            </div>
          </div>

          {cuentaGastoPuc.startsWith('5110') && (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-[5px]">
              <label className="block font-bold text-amber-950 mb-1">
                Tarjeta Profesional (T.P.) del Contador / Profesional
              </label>
              <input
                type="text"
                value={tarjetaProfesional}
                onChange={(e) => setTarjetaProfesional(e.target.value)}
                placeholder="Ej: T.P. 129840-T (Se incluye en planilla y Documento Soporte)"
                className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-[4px] text-slate-900 font-mono text-xs"
              />
            </div>
          )}

          {terceros.length > 0 && (
            <div>
              <label className="block font-bold text-slate-700 mb-1">Seleccionar de Terceros (Opcional)</label>
              <select
                value={terceroId}
                onChange={(e) => handleSeleccionTercero(e.target.value)}
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
              >
                <option value="">-- Ingresar beneficiario manualmente --</option>
                {terceros.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.razonSocial} (Doc: {t.numeroDocumento})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Proveedor / Beneficiario *</label>
              <input
                type="text"
                value={proveedor}
                onChange={(e) => setProveedor(e.target.value)}
                placeholder="Ej: Taxi Urbano, Papelería..."
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Cédula / NIT del Beneficiario</label>
              <input
                type="text"
                value={proveedorDocumento}
                onChange={(e) => setProveedorDocumento(e.target.value)}
                placeholder="Necesario para Doc. Soporte DIAN"
                className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
              />
            </div>
          </div>

          {/* Clasificación Tributaria del Proveedor */}
          <div className={`p-3 rounded-[5px] border space-y-2 ${esNoObligadoFacturar ? 'bg-amber-50 border-amber-200' : 'bg-[#FAF9F6] border-[#E6E3DC]'}`}>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={esNoObligadoFacturar}
                onChange={(e) => setEsNoObligadoFacturar(e.target.checked)}
                className="mt-0.5 rounded border-[#D3CEC3]"
              />
              <div>
                <span className="font-bold text-slate-900">
                  ¿Este proveedor NO emite Factura Electrónica? (Persona Natural / No Obligado)
                </span>
                {esNoObligadoFacturar && (
                  <p className="text-[10.5px] text-amber-900 mt-0.5 flex items-start gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
                    <span>
                      Para hacer deducible este gasto ante la DIAN, podrás emitir el <strong>Documento Soporte Electrónico</strong> con 1 clic desde la tabla de vales.
                    </span>
                  </p>
                )}
              </div>
            </label>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Concepto / Justificación del Gasto *</label>
            <input
              type="text"
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder="Ej: Transporte radicación documentos, compra tintas o café oficina..."
              className="w-full px-2.5 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 text-xs"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block font-bold text-slate-700">Monto Pagado ($ COP) *</label>
              <span className="text-[10.5px] font-mono font-bold text-slate-700 bg-[#FAF9F6] px-2 py-0.5 rounded border border-[#E6E3DC]">
                Disponible Caja Menor: ${resumenCajaMenor.saldoDisponibleCajaMenor.toLocaleString('es-CO')}
              </span>
            </div>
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

          {/* Subida de Foto / Tirilla / Recibo */}
          <div className="p-3.5 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 text-[11px] flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5 text-slate-700" />
                Foto del Recibo o Tirilla de Pago:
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
                    <div className="text-[10px] text-emerald-700">Comprobante físico digitalizado</div>
                  </div>
                </div>
                {soporteUrl.startsWith('data:image') && (
                  <img src={soporteUrl} alt="Recibo" className="w-10 h-10 object-cover rounded border border-[#E6E3DC]" />
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-[#D3CEC3] rounded-[4px] hover:border-slate-900 cursor-pointer bg-white transition group">
                <Upload className="w-5 h-5 text-slate-400 group-hover:text-slate-900 transition mb-1" />
                <span className="text-[11px] font-bold text-slate-700">Subir Foto de Tirilla o Recibo</span>
                <span className="text-[10px] text-slate-400">JPG, PNG, PDF</span>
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
              className="px-5 py-2 rounded-[4px] font-bold text-white transition bg-[#0F5132] hover:bg-[#0B3D26]"
            >
              Guardar Vale de Caja Menor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
