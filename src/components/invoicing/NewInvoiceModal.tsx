import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Send,
  Loader2,
  FileText
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { FacturaDetalle, Factura } from '../../types';

interface NewInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFacturaCreada: (factura: Factura) => void;
}

export const NewInvoiceModal: React.FC<NewInvoiceModalProps> = ({
  isOpen,
  onClose,
  onFacturaCreada,
}) => {
  const { state, emitirFactura } = useAppStore();
  const { terceros, productos, dianConfig } = state;

  const clientes = terceros.filter(t => t.esCliente);

  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState(clientes[0]?.id || '');
  const [formaPago, setFormaPago] = useState<'1' | '2'>('1'); // 1: Contado, 2: Crédito
  const [medioPago, setMedioPago] = useState<'10' | '48' | '49' | '42' | '1'>('10');
  const [plazoDias, setPlazoDias] = useState<number>(30);
  const [observaciones, setObservaciones] = useState<string>('');
  
  // Líneas de detalle
  const [detalles, setDetalles] = useState<FacturaDetalle[]>([
    {
      id: 'lin-1',
      productoId: productos[0]?.id || '',
      codigo: productos[0]?.codigo || '',
      descripcion: productos[0]?.nombre || '',
      unidadMedida: '94',
      cantidad: 1,
      precioUnitario: productos[0]?.precioVenta || 0,
      descuentoPorcentaje: 0,
      descuentoValor: 0,
      subtotal: productos[0]?.precioVenta || 0,
      tarifaIva: productos[0]?.tarifaIva || 19,
      valorIva: (productos[0]?.precioVenta || 0) * ((productos[0]?.tarifaIva || 19) / 100),
      total: (productos[0]?.precioVenta || 0) * (1 + (productos[0]?.tarifaIva || 19) / 100),
    }
  ]);

  // Retenciones opcionales
  const [aplicarReteFuente, setAplicarReteFuente] = useState(false);
  const [porcentajeReteFuente, setPorcentajeReteFuente] = useState(3.5);
  const [aplicarReteIca, setAplicarReteIca] = useState(false);
  const [porcentajeReteIca, setPorcentajeReteIca] = useState(0.0054);

  // Estado de emisión
  const [enviando, setEnviando] = useState(false);
  const [pasoEmision, setPasoEmision] = useState<string>('');

  if (!isOpen) return null;

  // Recálculo de totales
  const subtotal = detalles.reduce((acc, d) => acc + d.subtotal, 0);
  const totalDescuentos = detalles.reduce((acc, d) => acc + d.descuentoValor, 0);
  const totalIva = detalles.reduce((acc, d) => acc + d.valorIva, 0);
  
  const reteFuenteValor = aplicarReteFuente ? (subtotal * (porcentajeReteFuente / 100)) : 0;
  const reteIcaValor = aplicarReteIca ? (subtotal * porcentajeReteIca) : 0;
  
  const totalPagar = subtotal + totalIva - reteFuenteValor - reteIcaValor;

  const handleSeleccionarProducto = (index: number, productoId: string) => {
    const prod = productos.find(p => p.id === productoId);
    if (!prod) return;

    const nuevasLineas = [...detalles];
    const cant = nuevasLineas[index].cantidad || 1;
    const precio = prod.precioVenta;
    const descPorc = nuevasLineas[index].descuentoPorcentaje || 0;
    const descVal = (precio * cant) * (descPorc / 100);
    const sub = (precio * cant) - descVal;
    const ivaVal = sub * (prod.tarifaIva / 100);

    nuevasLineas[index] = {
      ...nuevasLineas[index],
      productoId: prod.id,
      codigo: prod.codigo,
      descripcion: prod.nombre,
      unidadMedida: prod.unidadMedida || '94',
      precioUnitario: precio,
      descuentoPorcentaje: descPorc,
      descuentoValor: descVal,
      subtotal: sub,
      tarifaIva: prod.tarifaIva,
      valorIva: ivaVal,
      total: sub + ivaVal,
    };
    setDetalles(nuevasLineas);
  };

  const handleCambiarCantidad = (index: number, cantidad: number) => {
    const cant = Math.max(1, cantidad);
    const nuevasLineas = [...detalles];
    const l = nuevasLineas[index];
    const descVal = (l.precioUnitario * cant) * (l.descuentoPorcentaje / 100);
    const sub = (l.precioUnitario * cant) - descVal;
    const ivaVal = sub * (l.tarifaIva / 100);

    nuevasLineas[index] = {
      ...l,
      cantidad: cant,
      descuentoValor: descVal,
      subtotal: sub,
      valorIva: ivaVal,
      total: sub + ivaVal,
    };
    setDetalles(nuevasLineas);
  };

  const handleCambiarPrecio = (index: number, precio: number) => {
    const nuevasLineas = [...detalles];
    const l = nuevasLineas[index];
    const descVal = (precio * l.cantidad) * (l.descuentoPorcentaje / 100);
    const sub = (precio * l.cantidad) - descVal;
    const ivaVal = sub * (l.tarifaIva / 100);

    nuevasLineas[index] = {
      ...l,
      precioUnitario: precio,
      descuentoValor: descVal,
      subtotal: sub,
      valorIva: ivaVal,
      total: sub + ivaVal,
    };
    setDetalles(nuevasLineas);
  };

  const agregarLinea = () => {
    const primerProd = productos[0];
    const newLine: FacturaDetalle = {
      id: `lin-${Date.now()}`,
      productoId: primerProd?.id || '',
      codigo: primerProd?.codigo || '',
      descripcion: primerProd?.nombre || '',
      unidadMedida: '94',
      cantidad: 1,
      precioUnitario: primerProd?.precioVenta || 0,
      descuentoPorcentaje: 0,
      descuentoValor: 0,
      subtotal: primerProd?.precioVenta || 0,
      tarifaIva: primerProd?.tarifaIva || 19,
      valorIva: (primerProd?.precioVenta || 0) * ((primerProd?.tarifaIva || 19) / 100),
      total: (primerProd?.precioVenta || 0) * (1 + (primerProd?.tarifaIva || 19) / 100),
    };
    setDetalles([...detalles, newLine]);
  };

  const eliminarLinea = (index: number) => {
    if (detalles.length === 1) return;
    setDetalles(detalles.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cliente = clientes.find(c => c.id === clienteSeleccionadoId);
    if (!cliente) {
      alert('Por favor selecciona un cliente');
      return;
    }

    try {
      setEnviando(true);
      setPasoEmision('Calculando CUFE y Firma Digital...');
      await new Promise(r => setTimeout(r, 400));

      setPasoEmision('Construyendo XML UBL 2.1 Anexo Técnico 1.9...');
      await new Promise(r => setTimeout(r, 400));

      setPasoEmision(dianConfig.usarSimuladorDian ? 'Validando Reglas de Negocio Sandbox DIAN...' : 'Transmitiendo al WebService SOAP de la DIAN...');

      const ahora = new Date();
      const fecha = ahora.toISOString().split('T')[0];
      const hora = ahora.toTimeString().split(' ')[0];

      const vencimiento = new Date();
      if (formaPago === '2') {
        vencimiento.setDate(vencimiento.getDate() + plazoDias);
      }
      const fechaVencimiento = vencimiento.toISOString().split('T')[0];

      const factura = await emitirFactura({
        tipoDocumento: '01',
        prefijo: dianConfig.prefijo,
        fecha,
        hora,
        fechaVencimiento,
        medioPago,
        formaPago,
        plazoDias: formaPago === '2' ? plazoDias : 0,
        clienteId: cliente.id,
        cliente,
        detalles,
        subtotal,
        descuentos: totalDescuentos,
        baseGravableIva: subtotal,
        totalIva,
        reteFuentePorcentaje: aplicarReteFuente ? porcentajeReteFuente : 0,
        reteFuenteValor,
        reteIcaPorcentaje: aplicarReteIca ? porcentajeReteIca : 0,
        reteIcaValor,
        reteIvaValor: 0,
        totalPagar,
        observaciones,
        estadoCobro: formaPago === '1' ? 'PAGADA' : 'PENDIENTE',
      });

      setPasoEmision('Factura Emitida y Contabilizada');
      await new Promise(r => setTimeout(r, 400));

      setEnviando(false);
      onFacturaCreada(factura);
      onClose();
    } catch (err: any) {
      setEnviando(false);
      alert(`Error al emitir factura: ${err.message}`);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        {/* Cabecera */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              Nueva Factura Electrónica de Venta
            </h3>
            <p className="text-xs text-slate-500">
              Resolución DIAN: <span className="text-slate-900 font-mono font-bold">{dianConfig.prefijo}-{dianConfig.consecutivoActual}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Fila 1: Cliente y Condiciones de Pago */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Cliente / Adquiriente *
              </label>
              <select
                value={clienteSeleccionadoId}
                onChange={(e) => setClienteSeleccionadoId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                required
              >
                {clientes.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.razonSocial} (NIT: {c.numeroDocumento}-{c.dv})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Forma de Pago
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormaPago('1')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                    formaPago === '1'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Contado
                </button>
                <button
                  type="button"
                  onClick={() => setFormaPago('2')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold border transition ${
                    formaPago === '2'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  Crédito
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Medio de Pago DIAN
              </label>
              <select
                value={medioPago}
                onChange={(e) => setMedioPago(e.target.value as any)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              >
                <option value="10">10 - Efectivo</option>
                <option value="42">42 - Transferencia Bancaria</option>
                <option value="48">48 - Tarjeta Crédito</option>
                <option value="49">49 - Tarjeta Débito</option>
              </select>
            </div>
          </div>

          {/* Fila 2: Tabla de Ítems */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Ítems de la Factura
              </h4>
              <button
                type="button"
                onClick={agregarLinea}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded-lg text-xs font-bold flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Ítem</span>
              </button>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 text-[10px] font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Producto / Servicio</th>
                    <th className="py-2.5 px-3 w-20">Cant.</th>
                    <th className="py-2.5 px-3 w-28 text-right">Vr. Unitario</th>
                    <th className="py-2.5 px-3 w-20 text-center">IVA %</th>
                    <th className="py-2.5 px-3 w-28 text-right">Subtotal</th>
                    <th className="py-2.5 px-3 w-10 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detalles.map((d, idx) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="p-2">
                        <select
                          value={d.productoId}
                          onChange={(e) => handleSeleccionarProducto(idx, e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-900"
                        >
                          {productos.map(p => (
                            <option key={p.id} value={p.id}>
                              {p.codigo} - {p.nombre} (${p.precioVenta.toLocaleString('es-CO')})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="1"
                          value={d.cantidad}
                          onChange={(e) => handleCambiarCantidad(idx, Number(e.target.value))}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-900 text-center font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          value={d.precioUnitario}
                          onChange={(e) => handleCambiarPrecio(idx, Number(e.target.value))}
                          className="w-full px-2 py-1.5 bg-white border border-slate-300 rounded text-xs text-slate-900 text-right font-mono"
                        />
                      </td>
                      <td className="p-2 text-center text-slate-700 font-mono">
                        {d.tarifaIva}%
                      </td>
                      <td className="p-2 text-right font-mono text-slate-900 font-bold">
                        ${d.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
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
              </table>
            </div>
          </div>

          {/* Fila 3: Retenciones y Totales */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h5 className="text-xs font-bold text-slate-800 uppercase">Retenciones Fiscales</h5>
              
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aplicarReteFuente}
                    onChange={(e) => setAplicarReteFuente(e.target.checked)}
                    className="rounded bg-white border-slate-300 text-slate-900 focus:ring-0"
                  />
                  <span>Retención en la Fuente ({porcentajeReteFuente}%)</span>
                </label>
                <span className="font-mono text-slate-700 font-bold">
                  -${reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aplicarReteIca}
                    onChange={(e) => setAplicarReteIca(e.target.checked)}
                    className="rounded bg-white border-slate-300 text-slate-900 focus:ring-0"
                  />
                  <span>ReteICA (5.4 x mil)</span>
                </label>
                <span className="font-mono text-slate-700 font-bold">
                  -${reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="pt-2">
                <label className="block text-xs text-slate-600 mb-1">Observaciones:</label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Detalles adicionales para la factura..."
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            {/* Resumen de Liquidación */}
            <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Subtotal:</span>
                  <span className="font-mono font-medium text-white">
                    ${subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>IVA Total:</span>
                  <span className="font-mono font-medium text-white">
                    +${totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {reteFuenteValor > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>Retención en la Fuente:</span>
                    <span className="font-mono text-white">-${reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {reteIcaValor > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>ReteICA:</span>
                    <span className="font-mono text-white">-${reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-sm font-bold text-white uppercase tracking-wider">Total a Pagar:</span>
                <span className="text-xl font-bold font-mono text-white">
                  ${totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Estado de Transmisión */}
          {enviando && (
            <div className="p-3 rounded-xl bg-slate-100 border border-slate-300 flex items-center gap-3 text-xs text-slate-900 animate-pulse">
              <Loader2 className="w-4 h-4 animate-spin text-slate-900" />
              <span className="font-bold">{pasoEmision}</span>
            </div>
          )}

          {/* Botones de Acción */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={enviando}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={enviando}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-sm flex items-center gap-2 transition"
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Procesando DIAN...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-white" />
                  <span>Emitir & Transmitir a la DIAN</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
