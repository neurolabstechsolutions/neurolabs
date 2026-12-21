import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  PlusCircle, 
  Search, 
  ArrowRight, 
  CheckCircle2, 
  Send, 
  Clock, 
  X,
  Plus,
  Trash2,
  FileCheck,
  Download
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Cotizacion, FacturaDetalle } from '../../types';
import { generarPdfCotizacion } from '../../services/pdf/quotePdf';

export const QuotesView: React.FC = () => {
  const { state, guardarCotizacion, convertirCotizacionAFactura } = useAppStore();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [cargandoConversion, setCargandoConversion] = useState(false);

  // Formulario nueva cotización
  const [clienteId, setClienteId] = useState('');
  const [diasVigencia, setDiasVigencia] = useState(15);
  const [condiciones, setCondiciones] = useState('Validez de la oferta: 15 días calendario. Forma de pago: 50% anticipo, 50% contra entrega.');
  const [detalles, setDetalles] = useState<FacturaDetalle[]>([]);

  // Selección de producto en línea
  const [productoSelId, setProductoSelId] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [descuentoPorc, setDescuentoPorc] = useState(0);

  const clientes = state.terceros.filter(t => t.esCliente);

  const handleAgregarLinea = () => {
    const prod = state.productos.find(p => p.id === productoSelId);
    if (!prod) return;

    const precioUnitario = prod.precioVenta;
    const subtotalBruto = precioUnitario * cantidad;
    const descuentoValor = Math.round(subtotalBruto * (descuentoPorc / 100));
    const subtotalNeto = subtotalBruto - descuentoValor;
    const valorIva = Math.round(subtotalNeto * (prod.tarifaIva / 100));
    const total = subtotalNeto + valorIva;

    const nuevaLinea: FacturaDetalle = {
      id: `cot-det-${Date.now()}`,
      productoId: prod.id,
      codigo: prod.codigo,
      descripcion: prod.nombre,
      unidadMedida: prod.unidadMedida,
      cantidad,
      precioUnitario,
      descuentoPorcentaje: descuentoPorc,
      descuentoValor,
      subtotal: subtotalNeto,
      tarifaIva: prod.tarifaIva,
      valorIva,
      total,
    };

    setDetalles([...detalles, nuevaLinea]);
    setProductoSelId('');
    setCantidad(1);
    setDescuentoPorc(0);
  };

  const handleEliminarLinea = (id: string) => {
    setDetalles(detalles.filter(d => d.id !== id));
  };

  const subtotalTotal = detalles.reduce((acc, d) => acc + d.subtotal, 0);
  const totalIva = detalles.reduce((acc, d) => acc + d.valorIva, 0);
  const totalCotizacion = subtotalTotal + totalIva;

  const handleSubmitCotizacion = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clientes.find(c => c.id === clienteId);
    if (!cli) {
      alert('Por favor selecciona un cliente.');
      return;
    }
    if (detalles.length === 0) {
      alert('Debes agregar al menos un producto o servicio a la cotización.');
      return;
    }

    const fechaHoy = new Date().toISOString().split('T')[0];
    const fechaVence = new Date(Date.now() + diasVigencia * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const numCot = (state.cotizaciones.length || 0) + 1;

    const cot: Cotizacion = {
      id: `cot-${Date.now()}`,
      prefijo: 'COT',
      numero: numCot,
      numeroCompleto: `COT-${numCot}`,
      fecha: fechaHoy,
      fechaVencimiento: fechaVence,
      clienteId: cli.id,
      cliente: cli,
      detalles,
      subtotal: subtotalTotal,
      totalIva,
      total: totalCotizacion,
      condicionesComerciales: condiciones,
      estado: 'ENVIADA',
    };

    guardarCotizacion(cot);
    setModalAbierto(false);
    setDetalles([]);
    setClienteId('');
  };

  const handleConvertirFactura = async (cotId: string) => {
    if (!confirm('¿Deseas convertir esta cotización en Factura Electrónica DIAN oficial con firma digital y CUFE?')) {
      return;
    }

    setCargandoConversion(true);
    try {
      await convertirCotizacionAFactura(cotId);
      alert('¡Factura Electrónica generada, firmada y transmitida exitosamente!');
    } catch (err: any) {
      alert(`Error al convertir cotización: ${err.message}`);
    } finally {
      setCargandoConversion(false);
    }
  };

  const handleDescargarPdf = async (cot: Cotizacion) => {
    try {
      const doc = await generarPdfCotizacion(state.empresa, cot);
      doc.save(`Propuesta-${cot.numeroCompleto}-${cot.cliente.razonSocial.slice(0, 15)}.pdf`);
    } catch (e) {
      console.error('Error al generar PDF de la cotización:', e);
      alert('Error al generar PDF de la cotización');
    }
  };

  const cotizacionesFiltradas = state.cotizaciones.filter(c =>
    c.numeroCompleto.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.cliente.razonSocial.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-slate-900" />
            Cotizaciones & Propuestas Comerciales
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Elaboración de ofertas comerciales ejecutivas con catálogo de productos y conversión directa a Factura Electrónica en 1 clic.
          </p>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Nueva Cotización Comercial</span>
        </button>
      </div>

      {/* Buscador */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cotización por número o cliente..."
          className="w-full text-xs text-slate-900 focus:outline-none placeholder-slate-400"
        />
      </div>

      {/* Tabla de Cotizaciones */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">Cotización</th>
              <th className="py-3 px-4">Fecha / Vigencia</th>
              <th className="py-3 px-4">Cliente / Prospecto</th>
              <th className="py-3 px-4">Ítems Cotizados</th>
              <th className="py-3 px-4 text-right">Subtotal</th>
              <th className="py-3 px-4 text-right">Total Ofertado</th>
              <th className="py-3 px-4 text-center">Estado</th>
              <th className="py-3 px-4 text-center">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cotizacionesFiltradas.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                  No hay cotizaciones registradas. Crea una nueva para comenzar a presentar propuestas a tus clientes.
                </td>
              </tr>
            ) : (
              cotizacionesFiltradas.map((cot) => (
                <tr key={cot.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{cot.numeroCompleto}</td>
                  <td className="py-3 px-4 text-slate-500">
                    <div>{cot.fecha}</div>
                    <div className="text-[10px] text-slate-400">Vence: {cot.fechaVencimiento}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">{cot.cliente.razonSocial}</td>
                  <td className="py-3 px-4 text-slate-600">
                    {cot.detalles.length} ítem(s): {cot.detalles.map(d => d.descripcion).join(', ').slice(0, 45)}...
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600">
                    $ {cot.subtotal.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    $ {cot.total.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      cot.estado === 'FACTURADA'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {cot.estado === 'FACTURADA' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          FACTURADA DIAN
                        </>
                      ) : (
                        cot.estado
                      )}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleDescargarPdf(cot)}
                        title="Descargar Propuesta Comercial en PDF"
                        className="p-1 hover:bg-slate-100 text-slate-700 rounded transition"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      {cot.estado !== 'FACTURADA' ? (
                        <button
                          onClick={() => handleConvertirFactura(cot.id)}
                          disabled={cargandoConversion}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-[11px] font-bold rounded shadow-sm transition disabled:opacity-50"
                        >
                          <span>Facturar</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-emerald-700 font-semibold text-[11px]">✓ Emitida</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Nueva Cotización */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-slate-900" />
                <span>Nueva Cotización Comercial</span>
              </h4>
              <button onClick={() => setModalAbierto(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCotizacion} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cliente / Prospecto *</label>
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium"
                    required
                  >
                    <option value="">Selecciona cliente...</option>
                    {clientes.map(c => (
                      <option key={c.id} value={c.id}>{c.razonSocial} (NIT: {c.numeroDocumento})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Días de Validez *</label>
                  <input
                    type="number"
                    value={diasVigencia}
                    onChange={(e) => setDiasVigencia(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                    required
                  />
                </div>
              </div>

              {/* Agregar Ítems */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <span className="font-bold text-slate-900 text-xs">Agregar Bien o Servicio del Catálogo</span>
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-6">
                    <label className="block font-medium text-slate-600 mb-1">Producto / Servicio</label>
                    <select
                      value={productoSelId}
                      onChange={(e) => setProductoSelId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-slate-900"
                    >
                      <option value="">Selecciona producto...</option>
                      {state.productos.map(p => (
                        <option key={p.id} value={p.id}>{p.nombre} (${p.precioVenta.toLocaleString('es-CO')})</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block font-medium text-slate-600 mb-1">Cant.</label>
                    <input
                      type="number"
                      min={1}
                      value={cantidad}
                      onChange={(e) => setCantidad(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-slate-900 font-mono"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block font-medium text-slate-600 mb-1">% Desc.</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={descuentoPorc}
                      onChange={(e) => setDescuentoPorc(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-slate-900 font-mono"
                    />
                  </div>
                  <div className="col-span-2">
                    <button
                      type="button"
                      onClick={handleAgregarLinea}
                      className="w-full py-1.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded flex items-center justify-center gap-1 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </div>

                {/* Tabla de ítems en la cotización */}
                {detalles.length > 0 && (
                  <div className="border border-slate-200 rounded-lg overflow-hidden bg-white mt-2">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">Descripción</th>
                          <th className="py-2 px-2 text-center">Cant</th>
                          <th className="py-2 px-2 text-right">V. Unit</th>
                          <th className="py-2 px-2 text-right">Subtotal</th>
                          <th className="py-2 px-2 text-center">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detalles.map((d) => (
                          <tr key={d.id}>
                            <td className="py-2 px-3 font-medium text-slate-900">{d.descripcion}</td>
                            <td className="py-2 px-2 text-center font-mono">{d.cantidad}</td>
                            <td className="py-2 px-2 text-right font-mono">$ {d.precioUnitario.toLocaleString('es-CO')}</td>
                            <td className="py-2 px-2 text-right font-mono font-bold">$ {d.total.toLocaleString('es-CO')}</td>
                            <td className="py-2 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleEliminarLinea(d.id)}
                                className="text-rose-600 hover:text-rose-800"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Términos y Condiciones Comerciales</label>
                <textarea
                  rows={2}
                  value={condiciones}
                  onChange={(e) => setCondiciones(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>$ {subtotalTotal.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>IVA Estimado:</span>
                  <span>+ $ {totalIva.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-300 text-sm">
                  <span>Total Propuesta:</span>
                  <span>$ {totalCotizacion.toLocaleString('es-CO')}</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm transition"
                >
                  Guardar Cotización
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
