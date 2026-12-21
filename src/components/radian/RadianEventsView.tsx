import React, { useState } from 'react';
import { 
  FileCheck, 
  Send, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  AlertCircle, 
  Search, 
  FileCode, 
  X,
  UserCheck,
  Building,
  ArrowRight
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { TipoEventoRadian } from '../../types';

export const RadianEventsView: React.FC = () => {
  const { state, registrarEventoRadian } = useAppStore();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [facturaSeleccionadaId, setFacturaSeleccionadaId] = useState('');
  const [tipoEvento, setTipoEvento] = useState<TipoEventoRadian>('030');
  const [responsableNombre, setResponsableNombre] = useState('Jafet Navarro');
  const [responsableCargo, setResponsableCargo] = useState('Director General / Representante Legal');
  const [cargando, setCargando] = useState(false);
  const [eventoXmlVer, setEventoXmlVer] = useState<any | null>(null);

  const eventosPorCompra = (compraId: string) => {
    return state.eventosRadian.filter(e => e.facturaCompraId === compraId);
  };

  const tieneEvento = (compraId: string, tipo: TipoEventoRadian) => {
    return state.eventosRadian.some(e => e.facturaCompraId === compraId && e.tipoEvento === tipo);
  };

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facturaSeleccionadaId) {
      alert('Por favor selecciona una factura de compra.');
      return;
    }

    setCargando(true);
    try {
      const evento = await registrarEventoRadian({
        facturaCompraId: facturaSeleccionadaId,
        tipoEvento,
        responsableNombre,
        responsableCargo,
      });

      setModalAbierto(false);
      setEventoXmlVer(evento);
    } catch (err) {
      console.error(err);
      alert('Error registrando evento en RADIAN');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner Informativo Normativo DIAN */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-bold border border-blue-400/30 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Resolución DIAN 000085 de 2022 • RADIAN
            </div>
            <h2 className="text-lg font-black tracking-tight">
              Registro de Factura como Título Valor & Costos Deducibles
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              En Colombia, para que una factura electrónica de compra a crédito sea válida como <span className="text-white font-bold">costo o deducción en Renta e IVA descontable</span>, la empresa adquiriente está obligada por ley a transmitir a la DIAN los eventos de Acuse, Recibo de bienes y Aceptación.
            </p>
          </div>

          <button
            onClick={() => setModalAbierto(true)}
            className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 shadow-sm"
          >
            <Send className="w-4 h-4 text-slate-900" />
            Emitir Evento RADIAN
          </button>
        </div>

        {/* Pasos Visuales del Ciclo RADIAN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-800">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 font-mono text-xs font-bold flex items-center justify-center shrink-0 border border-slate-700">
              030
            </span>
            <div>
              <p className="text-xs font-bold text-white">1. Acuse de Recibo</p>
              <p className="text-[10px] text-slate-400">Notifica la recepción del XML de la factura</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 font-mono text-xs font-bold flex items-center justify-center shrink-0 border border-slate-700">
              032
            </span>
            <div>
              <p className="text-xs font-bold text-white">2. Recibo del Bien o Servicio</p>
              <p className="text-[10px] text-slate-400">Confirma entrega material de bienes o software</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
            <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-200 font-mono text-xs font-bold flex items-center justify-center shrink-0 border border-slate-700">
              033
            </span>
            <div>
              <p className="text-xs font-bold text-white">3. Aceptación Expresa</p>
              <p className="text-[10px] text-slate-400">Constituye título valor y blindaje tributario total</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de Facturas de Compra y Estado RADIAN */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Control de Facturas de Proveedores (Compras)
            </h3>
            <p className="text-[11px] text-slate-500">Estado de deducibilidad fiscal y transmisión de eventos DIAN</p>
          </div>
          <span className="text-xs font-bold text-slate-700 font-mono">
            {state.compras.length} Facturas Registradas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Factura Compra</th>
                <th className="py-3 px-4">Proveedor / Emisor</th>
                <th className="py-3 px-4">Fecha</th>
                <th className="py-3 px-4 text-right">Valor Total</th>
                <th className="py-3 px-4 text-center">Eventos Transmitidos (030 / 032 / 033)</th>
                <th className="py-3 px-4 text-center">Blindaje Fiscal</th>
                <th className="py-3 px-4 text-center">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.compras.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No se registran compras en el sistema.
                  </td>
                </tr>
              ) : (
                state.compras.map((compra) => {
                  const tiene030 = tieneEvento(compra.id, '030');
                  const tiene032 = tieneEvento(compra.id, '032');
                  const tiene033 = tieneEvento(compra.id, '033');
                  const completado = tiene030 && tiene032 && tiene033;

                  return (
                    <tr key={compra.id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {compra.numeroFacturaProveedor}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{compra.proveedor.razonSocial}</p>
                        <p className="text-[10px] text-slate-400 font-mono">NIT: {compra.proveedor.numeroDocumento}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-500">{compra.fecha}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        ${compra.totalPagar.toLocaleString('es-CO')}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5 font-mono text-[10px]">
                          <span className={`px-2 py-0.5 rounded font-bold border ${
                            tiene030 
                              ? 'bg-[#0F5132] text-white border-[#0F5132]' 
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            030 {tiene030 && '✓'}
                          </span>
                          <span className="text-slate-300">→</span>
                          <span className={`px-2 py-0.5 rounded font-bold border ${
                            tiene032 
                              ? 'bg-[#0F5132] text-white border-[#0F5132]' 
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            032 {tiene032 && '✓'}
                          </span>
                          <span className="text-slate-300">→</span>
                          <span className={`px-2 py-0.5 rounded font-bold border ${
                            tiene033 
                              ? 'bg-[#0F5132] text-white border-[#0F5132]' 
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            033 {tiene033 && '✓'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {completado ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            100% Deducible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Incompleto
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => {
                            setFacturaSeleccionadaId(compra.id);
                            // Sugerir el siguiente evento faltante
                            if (!tiene030) setTipoEvento('030');
                            else if (!tiene032) setTipoEvento('032');
                            else setTipoEvento('033');
                            setModalAbierto(true);
                          }}
                          className="px-2.5 py-1 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded text-[11px] font-bold transition shadow-xs"
                        >
                          Transmitir Evento
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historial de Eventos RADIAN Transmitidos */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck className="w-4 h-4 text-slate-800" />
            <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Bitácora de Eventos RADIAN DIAN
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {state.eventosRadian.length} Eventos Transmitidos
          </span>
        </div>

        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
          {state.eventosRadian.length === 0 ? (
            <p className="py-6 text-center text-slate-400 text-xs">
              No se han registrado eventos RADIAN todavía.
            </p>
          ) : (
            state.eventosRadian.map((ev) => (
              <div key={ev.id} className="p-3.5 hover:bg-slate-50 flex items-center justify-between text-xs transition">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded text-[10px]">
                      EV-{ev.tipoEvento}
                    </span>
                    <span className="font-bold text-slate-800">{ev.nombreEvento}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Factura #{ev.facturaNumero} • Proveedor: {ev.proveedorNombre} ({ev.proveedorNit})
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    Responsable: {ev.responsableNombre} ({ev.responsableCargo}) • {ev.fecha} {ev.hora}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                    DIAN Aceptado
                  </span>
                  <button
                    onClick={() => setEventoXmlVer(ev)}
                    className="p-1.5 border border-slate-200 hover:bg-slate-100 rounded text-slate-600 transition"
                    title="Ver XML ApplicationResponse"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal: Transmitir Evento RADIAN */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">Transmitir Evento RADIAN a la DIAN</h3>
              </div>
              <button onClick={() => setModalAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegistrar} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  1. Factura Electrónica de Proveedor *
                </label>
                <select
                  value={facturaSeleccionadaId}
                  onChange={(e) => setFacturaSeleccionadaId(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                >
                  <option value="">-- Selecciona Factura de Compra --</option>
                  {state.compras.map(c => (
                    <option key={c.id} value={c.id}>
                      #{c.numeroFacturaProveedor} - {c.proveedor.razonSocial} (Total: ${c.totalPagar.toLocaleString('es-CO')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  2. Tipo de Evento RADIAN a Registrar *
                </label>
                <select
                  value={tipoEvento}
                  onChange={(e) => setTipoEvento(e.target.value as TipoEventoRadian)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                >
                  <option value="030">030 - Acuse de recibo de Factura Electrónica de Venta</option>
                  <option value="032">032 - Recibo del bien y/o prestación del servicio</option>
                  <option value="033">033 - Aceptación expresa de la factura como título valor</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Funcionario Responsable *
                  </label>
                  <input
                    type="text"
                    value={responsableNombre}
                    onChange={(e) => setResponsableNombre(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Cargo en NeuroLabs *
                  </label>
                  <input
                    type="text"
                    value={responsableCargo}
                    onChange={(e) => setResponsableCargo(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-[11px] text-blue-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Al pulsar Transmitir, se construirá el mensaje XML <code className="font-mono bg-blue-100 px-1 rounded">&lt;ApplicationResponse&gt;</code>, se firmará con el certificado digital de NeuroLabs Tech Solutions y se registrará ante los servicios de la DIAN.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cargando}
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {cargando ? 'Firmando y Registrando...' : 'Registrar en RADIAN DIAN'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ver XML ApplicationResponse */}
      {eventoXmlVer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  ApplicationResponse UBL 2.1 (Evento {eventoXmlVer.tipoEvento})
                </h3>
              </div>
              <button onClick={() => setEventoXmlVer(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <p className="font-bold text-slate-900">{eventoXmlVer.nombreEvento}</p>
                <p className="text-slate-500 font-mono text-[11px]">
                  Factura #{eventoXmlVer.facturaNumero} • Proveedor: {eventoXmlVer.proveedorNombre}
                </p>
                <p className="text-[10px] text-slate-400 font-mono">CUDE: {eventoXmlVer.cude}</p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-600 uppercase mb-1">Estructura XML Oficial Transmitida:</p>
                <pre className="font-mono text-[10px] text-slate-100 bg-slate-900 p-3 rounded-xl max-h-56 overflow-y-auto overflow-x-auto">
                  {eventoXmlVer.xmlUbl}
                </pre>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setEventoXmlVer(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg font-bold text-xs hover:bg-slate-800 transition"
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
