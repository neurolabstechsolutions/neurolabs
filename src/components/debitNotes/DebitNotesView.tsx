import React, { useState } from 'react';
import { 
  ArrowUpRight, 
  Plus, 
  Search, 
  FileCode, 
  CheckCircle2, 
  Copy, 
  Check, 
  Eye, 
  X,
  Building2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { MotivoNotaDebitoDian, NotaDebito } from '../../types';

export const DebitNotesView: React.FC = () => {
  const { state, emitirNotaDebito } = useAppStore();
  const [modalNuevoAbierto, setModalNuevoAbierto] = useState(false);
  const [notaDetalle, setNotaDetalle] = useState<NotaDebito | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [cudeCopiado, setCudeCopiado] = useState(false);

  // Form State
  const [facturaId, setFacturaId] = useState('');
  const [motivoCodigo, setMotivoCodigo] = useState<MotivoNotaDebitoDian>('1');
  const [conceptoCobro, setConceptoCobro] = useState('Intereses de mora por pago extemporáneo');
  const [subtotal, setSubtotal] = useState<number>(50000);
  const [tarifaIva, setTarifaIva] = useState<number>(0);
  const [cargando, setCargando] = useState(false);

  const motivosMap: Record<MotivoNotaDebitoDian, string> = {
    '1': 'Intereses de mora',
    '2': 'Gastos por cobrar',
    '3': 'Cambio del valor o ajuste de precio',
    '4': 'Otros conceptos no especificados',
  };

  const totalIva = Math.round(subtotal * (tarifaIva / 100));
  const total = subtotal + totalIva;

  const notasFiltradas = state.notasDebito.filter(nd => 
    nd.numeroCompleto.toLowerCase().includes(busqueda.toLowerCase()) ||
    nd.cliente.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
    nd.facturaNumero.toLowerCase().includes(busqueda.toLowerCase())
  );

  const totalNotasValor = state.notasDebito.reduce((acc, n) => acc + n.total, 0);

  const handleEmitir = async (e: React.FormEvent) => {
    e.preventDefault();
    const fac = state.facturas.find(f => f.id === facturaId);
    if (!fac) {
      alert('Por favor selecciona una factura válida.');
      return;
    }

    setCargando(true);
    try {
      const ahora = new Date();
      const fecha = ahora.toISOString().split('T')[0];
      const hora = ahora.toTimeString().split(' ')[0] + '-05:00';

      const nueva = await emitirNotaDebito({
        facturaId: fac.id,
        facturaNumero: fac.numeroCompleto,
        facturaCufe: fac.cufe || '',
        cliente: fac.cliente,
        motivoCodigo,
        motivoDescripcion: motivosMap[motivoCodigo],
        conceptoCobro,
        subtotal,
        tarifaIva,
        totalIva,
        total,
        fecha,
        hora,
      });

      setModalNuevoAbierto(false);
      setNotaDetalle(nueva);
    } catch (err) {
      console.error(err);
      alert('Error emitiendo Nota Débito');
    } finally {
      setCargando(false);
    }
  };

  const copiarCude = (cude: string) => {
    navigator.clipboard.writeText(cude);
    setCudeCopiado(true);
    setTimeout(() => setCudeCopiado(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas de Resumen Ejecutivo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Notas Débito Emitidas</p>
              <p className="text-2xl font-black text-slate-900 mt-1">{state.notasDebito.length}</p>
            </div>
            <div className="w-10 h-10 rounded-[5px] bg-[#FAF9F6] flex items-center justify-center text-slate-700">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Cargos e intereses adicionales formalizados</p>
        </div>

        <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Facturado en ND</p>
              <p className="text-2xl font-black text-slate-900 mt-1 font-mono">${totalNotasValor.toLocaleString('es-CO')}</p>
            </div>
            <div className="w-10 h-10 rounded-[5px] bg-[#FAF9F6] flex items-center justify-center text-slate-700">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Acrecentamiento legal de cuentas por cobrar</p>
        </div>

        <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Estado DIAN</p>
              <p className="text-2xl font-black text-emerald-700 mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" /> 100% OK
              </p>
            </div>
            <div className="w-10 h-10 rounded-[5px] bg-emerald-50 flex items-center justify-center text-emerald-700">
              <Check className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">Validación UBL 2.1 con CUDE SHA-384</p>
        </div>
      </div>

      {/* Barra de Filtros y Acciones */}
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por número, cliente o factura..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[#E6E3DC] rounded-[4px] text-xs focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800"
          />
        </div>

        <button
          onClick={() => setModalNuevoAbierto(true)}
          className="w-full sm:w-auto px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold transition flex items-center justify-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Emitir Nota Débito Electrónica
        </button>
      </div>

      {/* Tabla de Notas Débito */}
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-[#FAF9F6] text-[11px] font-bold text-slate-600 uppercase border-b border-[#E6E3DC]">
              <tr>
                <th className="py-3 px-4">Número ND</th>
                <th className="py-3 px-4">Fecha / Hora</th>
                <th className="py-3 px-4">Factura Afectada</th>
                <th className="py-3 px-4">Cliente / Adquiriente</th>
                <th className="py-3 px-4">Motivo DIAN</th>
                <th className="py-3 px-4 text-right">Total ND</th>
                <th className="py-3 px-4 text-center">Estado DIAN</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {notasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No se han emitido Notas Débito electrónicas en este periodo.
                  </td>
                </tr>
              ) : (
                notasFiltradas.map((nd) => (
                  <tr key={nd.id} className="hover:bg-[#FAF9F6] transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{nd.numeroCompleto}</td>
                    <td className="py-3 px-4 text-slate-500">{nd.fecha}</td>
                    <td className="py-3 px-4 font-mono text-slate-700">{nd.facturaNumero}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{nd.cliente.razonSocial}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={nd.motivoDescripcion}>
                      {nd.motivoDescripcion}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      ${nd.total.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {nd.estadoDian}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => setNotaDetalle(nd)}
                        className="px-2.5 py-1 bg-white border border-[#E6E3DC] hover:bg-[#FAF9F6] rounded text-slate-700 font-medium inline-flex items-center gap-1 text-[11px] transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        Detalle & XML
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Emitir Nota Débito */}
      {modalNuevoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">Emitir Nota Débito Electrónica (UBL 2.1)</h3>
              </div>
              <button onClick={() => setModalNuevoAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEmitir} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  1. Factura Electrónica a Afectar *
                </label>
                <select
                  value={facturaId}
                  onChange={(e) => setFacturaId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-[#E6E3DC] rounded-[4px] text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                >
                  <option value="">-- Selecciona Factura Electrónica Emitida --</option>
                  {state.facturas.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.numeroCompleto} - {f.cliente.razonSocial} (Total: ${f.totalPagar.toLocaleString('es-CO')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  2. Motivo DIAN de la Nota Débito *
                </label>
                <select
                  value={motivoCodigo}
                  onChange={(e) => setMotivoCodigo(e.target.value as MotivoNotaDebitoDian)}
                  className="w-full px-3 py-2 border border-[#E6E3DC] rounded-[4px] text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                >
                  <option value="1">1 - Intereses de mora</option>
                  <option value="2">2 - Gastos por cobrar</option>
                  <option value="3">3 - Cambio del valor o ajuste de precio</option>
                  <option value="4">4 - Otros conceptos no especificados</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  3. Concepto Detallado del Cargo *
                </label>
                <input
                  type="text"
                  value={conceptoCobro}
                  onChange={(e) => setConceptoCobro(e.target.value)}
                  required
                  placeholder="Ej: Intereses moratorios periodo febrero según cláusula contractual..."
                  className="w-full px-3 py-2 border border-[#E6E3DC] rounded-[4px] text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Subtotal a Cobrar ($) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={subtotal}
                    onChange={(e) => setSubtotal(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-[#E6E3DC] rounded-[4px] text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Tarifa de IVA (%)
                  </label>
                  <select
                    value={tarifaIva}
                    onChange={(e) => setTarifaIva(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-[#E6E3DC] rounded-[4px] text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                  >
                    <option value="0">0% - Exento / No aplica (Intereses)</option>
                    <option value="19">19% - General de Servicios</option>
                  </select>
                </div>
              </div>

              {/* Liquidación Total */}
              <div className="bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] p-3.5 space-y-1.5 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Cargo:</span>
                  <span>${subtotal.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>IVA ({tarifaIva}%):</span>
                  <span>${totalIva.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-[#E6E3DC] text-sm">
                  <span>Total Nota Débito:</span>
                  <span>${total.toLocaleString('es-CO')}</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-500 bg-blue-50 border border-blue-200 rounded-[4px] p-2.5 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Al emitir esta Nota Débito, el sistema firmará digitalmente el XML UBL 2.1, generará el CUDE SHA-384 y causará automáticamente el asiento contable (Débito a Clientes 130505 vs Crédito a Ingresos 421005).
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-[#EFECE6]">
                <button
                  type="button"
                  onClick={() => setModalNuevoAbierto(false)}
                  className="px-4 py-2 border border-[#E6E3DC] rounded-[4px] text-slate-600 hover:bg-[#FAF9F6] text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cargando}
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50"
                >
                  {cargando ? 'Firmando y Transmitiendo...' : 'Firmar y Transmitir a la DIAN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Detalle de Nota Débito */}
      {notaDetalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Nota Débito Electrónica {notaDetalle.numeroCompleto}
                </h3>
              </div>
              <button onClick={() => setNotaDetalle(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
              <div className="grid grid-cols-2 gap-4 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] p-4">
                <div>
                  <p className="text-slate-400 font-semibold text-[10px] uppercase">Cliente Adquiriente</p>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{notaDetalle.cliente.razonSocial}</p>
                  <p className="text-slate-500 font-mono text-[11px]">NIT: {notaDetalle.cliente.numeroDocumento}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-semibold text-[10px] uppercase">Factura Referenciada</p>
                  <p className="font-mono font-bold text-slate-900 text-sm mt-0.5">{notaDetalle.facturaNumero}</p>
                  <p className="text-slate-500 text-[11px]">{notaDetalle.fecha} • {notaDetalle.hora}</p>
                </div>
              </div>

              <div>
                <p className="text-slate-500 font-semibold text-[11px] uppercase mb-1">Concepto Liquidado:</p>
                <p className="p-3 bg-white border border-[#E6E3DC] rounded-[4px] text-slate-800 font-medium">
                  {notaDetalle.conceptoCobro}
                </p>
              </div>

              {/* CUDE DIAN */}
              {notaDetalle.cude && (
                <div className="p-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px]">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-slate-600 uppercase">CUDE DIAN (SHA-384):</span>
                    <button
                      onClick={() => copiarCude(notaDetalle.cude!)}
                      className="text-[11px] font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1"
                    >
                      {cudeCopiado ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {cudeCopiado ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                  <p className="font-mono text-[10px] text-slate-600 break-all bg-white p-2 border border-[#E6E3DC] rounded">
                    {notaDetalle.cude}
                  </p>
                </div>
              )}

              {/* XML UBL */}
              {notaDetalle.xmlUbl && (
                <div>
                  <p className="text-[10px] font-bold text-slate-600 uppercase mb-1">Estructura XML UBL 2.1 Oficial:</p>
                  <pre className="font-mono text-[10px] text-slate-700 bg-slate-900 text-slate-100 p-3 rounded-[5px] max-h-48 overflow-y-auto overflow-x-auto">
                    {notaDetalle.xmlUbl}
                  </pre>
                </div>
              )}

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setNotaDetalle(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-[4px] font-bold text-xs hover:bg-slate-800 transition"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
