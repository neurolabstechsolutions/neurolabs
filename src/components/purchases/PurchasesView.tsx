import React, { useState } from 'react';
import { 
  ShoppingBag, 
  PlusCircle, 
  Search, 
  CheckCircle2, 
  Clock, 
  CreditCard, 
  DollarSign,
  X,
  Calendar,
  Building,
  Tag
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { FacturaCompra } from '../../types';
import {
  calcularResumenCajaMenor,
  calcularSaldoCuentaAsientos,
} from '../../services/accounting/treasuryBalances';

export const PurchasesView: React.FC = () => {
  const { state, registrarCompra, pagarCompra } = useAppStore();
  const { asientos = [], gastosCajaMenor = [], fondoCajaMenor } = state;
  const [modalNuevaCompra, setModalNuevaCompra] = useState(false);
  const [modalPago, setModalPago] = useState<FacturaCompra | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const saldoBancosReal = calcularSaldoCuentaAsientos(asientos, '111005');
  const saldoCajaGeneralReal = calcularSaldoCuentaAsientos(asientos, '110505');
  const saldoCajaMenorReal = calcularResumenCajaMenor({
    asientos,
    gastosCajaMenor,
    fondoCajaMenor,
  }).saldoDisponibleCajaMenor;

  const getDisponibleOrigen = (codigo: string) => {
    if (codigo === '110510') return saldoCajaMenorReal;
    if (codigo === '110505') return saldoCajaGeneralReal;
    return saldoBancosReal;
  };

  // Formulario de nueva compra
  const [proveedorId, setProveedorId] = useState('');
  const [numeroFactura, setNumeroFactura] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [fechaVencimiento, setFechaVencimiento] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [concepto, setConcepto] = useState('');
  const [cuentaGastoPuc, setCuentaGastoPuc] = useState('513550');
  const [subtotal, setSubtotal] = useState(0);
  const [ivaPorcentaje, setIvaPorcentaje] = useState(19);
  const [reteFuentePorcentaje, setReteFuentePorcentaje] = useState(4);
  const [reteIcaPorcentaje, setReteIcaPorcentaje] = useState(0.0054);
  const [pagarInmediato, setPagarInmediato] = useState(false);
  const [cuentaPagoInmediato, setCuentaPagoInmediato] = useState('110505');

  // Formulario de pago
  const [valorPago, setValorPago] = useState(0);
  const [cuentaOrigenPago, setCuentaOrigenPago] = useState('111005');

  // Cálculos automáticos de la nueva compra
  const ivaValor = Math.round(subtotal * (ivaPorcentaje / 100));
  const reteFuenteValor = Math.round(subtotal * (reteFuentePorcentaje / 100));
  const reteIcaValor = Math.round(subtotal * reteIcaPorcentaje);
  const totalPagar = subtotal + ivaValor - reteFuenteValor - reteIcaValor;

  // Proveedores disponibles en terceros
  const proveedores = state.terceros.filter(t => t.esProveedor);

  // Métricas
  const totalFacturadoCompras = state.compras.reduce((acc, c) => acc + c.totalPagar, 0);
  const totalCuentasPorPagar = state.compras.reduce((acc, c) => acc + c.saldoPendiente, 0);
  const totalPagado = totalFacturadoCompras - totalCuentasPorPagar;

  const comprasFiltradas = state.compras.filter(c => 
    c.numeroFacturaProveedor.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.proveedor.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
    c.concepto.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleSubmitCompra = (e: React.FormEvent) => {
    e.preventDefault();
    const prov = proveedores.find(p => p.id === proveedorId);
    if (!prov) {
      alert('Por favor selecciona un proveedor.');
      return;
    }

    if (pagarInmediato) {
      const disponible = getDisponibleOrigen(cuentaPagoInmediato);
      if (
        totalPagar > disponible &&
        !window.confirm(
          `El total a pagar ($${totalPagar.toLocaleString('es-CO')}) supera el saldo disponible en ${cuentaPagoInmediato} ($${disponible.toLocaleString('es-CO')}). ¿Deseas registrar el pago de todos modos?`
        )
      ) {
        return;
      }
    }

    const compraCreada = registrarCompra({
      numeroFacturaProveedor: numeroFactura,
      fecha,
      fechaVencimiento,
      proveedorId: prov.id,
      proveedor: prov,
      concepto,
      cuentaGastoPuc,
      subtotal,
      ivaPorcentaje,
      ivaValor,
      reteFuentePorcentaje,
      reteFuenteValor,
      reteIcaPorcentaje,
      reteIcaValor,
      totalPagar,
    });

    if (pagarInmediato && totalPagar > 0) {
      pagarCompra(
        compraCreada.id,
        totalPagar,
        cuentaPagoInmediato,
        `Pago de contado factura #${numeroFactura} (${prov.razonSocial})`
      );
    }

    setModalNuevaCompra(false);
    setNumeroFactura('');
    setConcepto('');
    setSubtotal(0);
    setPagarInmediato(false);
  };

  const handleConfirmarPago = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalPago) return;

    if (valorPago <= 0 || valorPago > modalPago.saldoPendiente) {
      alert('El valor a abonar debe ser mayor a 0 y menor o igual al saldo pendiente.');
      return;
    }

    const disponible = getDisponibleOrigen(cuentaOrigenPago);
    if (
      valorPago > disponible &&
      !window.confirm(
        `El pago ($${valorPago.toLocaleString('es-CO')}) supera el disponible real en ${cuentaOrigenPago} ($${disponible.toLocaleString('es-CO')}). ¿Deseas continuar?`
      )
    ) {
      return;
    }

    pagarCompra(
      modalPago.id, 
      valorPago, 
      cuentaOrigenPago, 
      `Abono factura proveedor #${modalPago.numeroFacturaProveedor} (${modalPago.proveedor.razonSocial})`
    );
    setModalPago(null);
  };

  return (
    <div className="space-y-3.5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white px-4 py-3.5 rounded-[5px] border border-[#E6E3DC]">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#0F5132]" aria-hidden="true" />
            <span>Compras, Gastos &amp; Cuentas por Pagar (CxP)</span>
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Control de facturas de proveedores, causación automática de costos/gastos con retenciones y amortización de pagos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalNuevaCompra(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-[4px] transition cursor-pointer shrink-0"
        >
          <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Registrar Compra</span>
        </button>
      </div>

      {/* Matriz Continua de Resumen Financiero */}
      <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-1 sm:grid-cols-3 gap-px">
        <div className="bg-white p-4">
          <p className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Total Compras Causadas</p>
          <p className="text-xl font-bold font-mono text-slate-900 mt-1">
            $ {totalFacturadoCompras.toLocaleString('es-CO')}
          </p>
        </div>
        <div className="bg-white p-4">
          <p className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-wider">Cuentas por Pagar (Saldo)</p>
          <p className="text-xl font-bold font-mono text-rose-700 mt-1">
            $ {totalCuentasPorPagar.toLocaleString('es-CO')}
          </p>
        </div>
        <div className="bg-white p-4">
          <p className="text-[10px] font-mono font-bold text-[#0F5132] uppercase tracking-wider">Total Pagado a Proveedores</p>
          <p className="text-xl font-bold font-mono text-[#0F5132] mt-1">
            $ {totalPagado.toLocaleString('es-CO')}
          </p>
        </div>
      </div>

      {/* Buscador */}
      <div className="bg-white px-3.5 py-2 rounded-[5px] border border-[#E6E3DC] flex items-center gap-2.5">
        <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          aria-label="Buscar compras por factura, proveedor o concepto"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar compra por factura, proveedor o concepto..."
          className="w-full text-xs text-slate-900 focus:outline-none placeholder-slate-400"
        />
      </div>

      {/* Tabla de Compras */}
      <div 
        tabIndex={0}
        role="region"
        aria-label="Directorio de facturas de compras y cuentas por pagar"
        className="table-scroll-affordance overflow-x-auto rounded-[5px] border border-[#E6E3DC] bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
      >
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 bg-[#FAF9F6] text-slate-600 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
            <tr>
              <th className="py-3 px-3.5 whitespace-nowrap" style={{ textWrap: 'balance' }}>Factura Proveedor</th>
              <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Proveedor</th>
              <th className="py-3 px-3.5 whitespace-nowrap" style={{ textWrap: 'balance' }}>Fecha / Vencimiento</th>
              <th className="py-3 px-3.5" style={{ textWrap: 'balance' }}>Concepto del Gasto</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Subtotal</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Total Factura</th>
              <th className="py-3 px-3.5 text-right whitespace-nowrap" style={{ textWrap: 'balance' }}>Saldo Pendiente</th>
              <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>Estado</th>
              <th className="py-3 px-3.5 text-center whitespace-nowrap" style={{ textWrap: 'balance' }}>Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE6]">
            {comprasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                  No hay facturas de compra registradas.
                </td>
              </tr>
            ) : (
              comprasFiltradas.map((comp) => (
                <tr key={comp.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="py-3 px-3.5 font-mono font-bold text-slate-900 whitespace-nowrap">{comp.numeroFacturaProveedor}</td>
                  <td className="py-3 px-3.5 font-bold text-slate-900">{comp.proveedor.razonSocial}</td>
                  <td className="py-3 px-3.5 text-slate-500 whitespace-nowrap font-mono">
                    <div className="font-semibold text-slate-800">{comp.fecha}</div>
                    <div className="text-[10px] text-slate-400">Vence: {comp.fechaVencimiento}</div>
                  </td>
                  <td className="py-3 px-3.5 text-slate-600 max-w-[200px] truncate" title={comp.concepto}>
                    {comp.concepto}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono text-slate-600 whitespace-nowrap">
                    $ {comp.subtotal.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                    $ {comp.totalPagar.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3.5 text-right font-mono font-bold text-rose-700 whitespace-nowrap">
                    $ {comp.saldoPendiente.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    <span className={`badge-clean inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[4px] text-[10px] font-bold ${
 comp.estadoPago === 'PAGADA'
 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
 : comp.estadoPago === 'PARCIAL'
 ? 'bg-amber-50 text-amber-800 border border-amber-200'
 : 'bg-rose-50 text-rose-800 border border-rose-200'
 }`}>
                      {comp.estadoPago}
                    </span>
                  </td>
                  <td className="py-3 px-3.5 text-center whitespace-nowrap">
                    {comp.saldoPendiente > 0 ? (
                      <button
                        onClick={() => {
                          setModalPago(comp);
                          setValorPago(comp.saldoPendiente);
                        }}
                        className="px-3 py-1 bg-[#0F5132] hover:bg-[#0B3D26] active:scale-95 text-white text-[11px] font-bold rounded-[4px] transition-transform cursor-pointer"
                      >
                        Pagar
                      </button>
                    ) : (
                      <span className="text-slate-400 text-[11px] font-medium">Pagado</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Registrar Compra */}
      {modalNuevaCompra && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[5px] border border-[#E6E3DC] max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-[#E6E3DC]">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-slate-900" />
                <span>Registrar Factura de Compra / Gasto</span>
              </h4>
              <button onClick={() => setModalNuevaCompra(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCompra} className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Proveedor *</label>
                  <select
                    value={proveedorId}
                    onChange={(e) => setProveedorId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
                    required
                  >
                    <option value="">Selecciona proveedor...</option>
                    {proveedores.map(p => (
                      <option key={p.id} value={p.id}>{p.razonSocial} (NIT: {p.numeroDocumento})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nº Factura del Proveedor *</label>
                  <input
                    type="text"
                    value={numeroFactura}
                    onChange={(e) => setNumeroFactura(e.target.value)}
                    placeholder="Ej: FAC-9821"
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fecha Emisión *</label>
                  <input
                    type="date"
                    value={fecha}
                    onChange={(e) => setFecha(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fecha Vencimiento *</label>
                  <input
                    type="date"
                    value={fechaVencimiento}
                    onChange={(e) => setFechaVencimiento(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Concepto / Detalle del Gasto *</label>
                <input
                  type="text"
                  value={concepto}
                  onChange={(e) => setConcepto(e.target.value)}
                  placeholder="Ej: Licenciamiento de software para servidores, mantenimiento, etc."
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cuenta PUC de Gasto *</label>
                  <select
                    value={cuentaGastoPuc}
                    onChange={(e) => setCuentaGastoPuc(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
                  >
                    <option value="513550">513550 - Servidores Cloud, Hosting e Infraestructura</option>
                    <option value="513525">513525 - Servicios Técnicos Especializados</option>
                    <option value="513530">513530 - Honorarios Profesionales</option>
                    <option value="5120">5120 - Arrendamientos de Oficinas / Equipos</option>
                    <option value="5195">5195 - Diversos (Suscripciones, Papelería)</option>
                    <option value="6135">6135 - Costo de Venta de Hardware / Equipos</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subtotal (Antes de IVA) *</label>
                  <input
                    type="number"
                    value={subtotal || ''}
                    onChange={(e) => setSubtotal(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-bold"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              {/* Impuestos y Retenciones */}
              <div className="p-4 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-3">
                <span className="font-bold text-slate-900 text-xs">Desglose Tributario (Impuestos y Retenciones)</span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">Tarifa IVA</label>
                    <select
                      value={ivaPorcentaje}
                      onChange={(e) => setIvaPorcentaje(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded text-slate-900"
                    >
                      <option value="0">0% (Excluido)</option>
                      <option value="5">5% (Reducido)</option>
                      <option value="19">19% (General)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">ReteFuente</label>
                    <select
                      value={reteFuentePorcentaje}
                      onChange={(e) => setReteFuentePorcentaje(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded text-slate-900"
                    >
                      <option value="0">0%</option>
                      <option value="2.5">2.5% (Compras)</option>
                      <option value="3.5">3.5% (Compras no declarantes)</option>
                      <option value="4">4% (Servicios)</option>
                      <option value="11">11% (Honorarios)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-600 mb-1">ReteICA</label>
                    <select
                      value={reteIcaPorcentaje}
                      onChange={(e) => setReteIcaPorcentaje(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded text-slate-900"
                    >
                      <option value="0">0%</option>
                      <option value="0.0054">5.4 x 1000</option>
                      <option value="0.00966">9.66 x 1000</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6E3DC] text-xs space-y-1 font-mono">
                  <div className="flex justify-between text-slate-600">
                    <span>IVA Descontable ({ivaPorcentaje}%):</span>
                    <span>+ $ {ivaValor.toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ReteFuente Practicada ({reteFuentePorcentaje}%):</span>
                    <span>- $ {reteFuenteValor.toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>ReteICA Practicado:</span>
                    <span>- $ {reteIcaValor.toLocaleString('es-CO')}</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 text-sm pt-1 border-t border-[#D3CEC3]">
                    <span>Total a Pagar (Causación Proveedores):</span>
                    <span>$ {totalPagar.toLocaleString('es-CO')}</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[5px] space-y-2.5">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pagarInmediato}
                    onChange={(e) => setPagarInmediato(e.target.checked)}
                    className="mt-0.5 rounded border-[#D3CEC3]"
                  />
                  <div>
                    <span className="font-bold text-slate-900">
                      Descontar y pagar de contado ahora desde Tesorería
                    </span>
                    <p className="text-[10.5px] text-slate-500">
                      Si la empresa ya pagó este servicio/compra, marca esta opción para restarlo de una vez del saldo disponible.
                    </p>
                  </div>
                </label>

                {pagarInmediato && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Cuenta de Salida (Disponible real: $ {getDisponibleOrigen(cuentaPagoInmediato).toLocaleString('es-CO')})
                    </label>
                    <select
                      value={cuentaPagoInmediato}
                      onChange={(e) => setCuentaPagoInmediato(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono text-xs"
                    >
                      <option value="110505">110505 - Caja General (Disp: $ {saldoCajaGeneralReal.toLocaleString('es-CO')})</option>
                      <option value="111005">111005 - Bancos Nacionales (Disp: $ {saldoBancosReal.toLocaleString('es-CO')})</option>
                      <option value="110510">110510 - Caja Menor (Disp: $ {saldoCajaMenorReal.toLocaleString('es-CO')})</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E6E3DC]">
                <button
                  type="button"
                  onClick={() => setModalNuevaCompra(false)}
                  className="px-4 py-2 bg-[#FAF9F6] hover:bg-slate-200 text-slate-700 font-bold rounded-[4px] transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px] transition"
                >
                  {pagarInmediato ? 'Causar y Pagar Compra' : 'Causar Factura de Compra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Abonar / Pagar Factura */}
      {modalPago && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[5px] border border-[#E6E3DC] max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[#E6E3DC]">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Pagar Factura Proveedor #{modalPago.numeroFacturaProveedor}</span>
              </h4>
              <button onClick={() => setModalPago(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmarPago} className="p-5 space-y-4 text-xs">
              <div>
                <p className="text-slate-500 font-medium">Proveedor:</p>
                <p className="font-bold text-slate-900 text-sm">{modalPago.proveedor.razonSocial}</p>
                <p className="text-slate-500 text-[11px] mt-0.5">Saldo pendiente: $ {modalPago.saldoPendiente.toLocaleString('es-CO')}</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Monto a Desembolsar *</label>
                <input
                  type="number"
                  value={valorPago || ''}
                  onChange={(e) => setValorPago(Number(e.target.value))}
                  max={modalPago.saldoPendiente}
                  min={1}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-bold"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block font-semibold text-slate-700">Cuenta de Salida (Tesorería) *</label>
                  <span className="text-[10.5px] font-mono font-bold text-slate-700">
                    Disp: $ {getDisponibleOrigen(cuentaOrigenPago).toLocaleString('es-CO')}
                  </span>
                </div>
                <select
                  value={cuentaOrigenPago}
                  onChange={(e) => setCuentaOrigenPago(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-medium"
                >
                  <option value="111005">111005 - Bancos Nacionales (Disp: $ {saldoBancosReal.toLocaleString('es-CO')})</option>
                  <option value="110505">110505 - Caja General (Disp: $ {saldoCajaGeneralReal.toLocaleString('es-CO')})</option>
                  <option value="110510">110510 - Caja Menor (Disp: $ {saldoCajaMenorReal.toLocaleString('es-CO')})</option>
                </select>
              </div>

              <div className="p-3 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[4px] text-slate-600 text-[11px]">
                Se emitirá automáticamente un <strong>Comprobante de Egreso</strong> en tesorería y el débito contable correspondiente a la cuenta de Proveedores (220505).
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#E6E3DC]">
                <button
                  type="button"
                  onClick={() => setModalPago(null)}
                  className="px-4 py-2 bg-[#FAF9F6] hover:bg-slate-200 text-slate-700 font-bold rounded-[4px] transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-[4px] transition"
                >
                  Confirmar Egreso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
