import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Send,
  Loader2,
  Building2,
  ShieldCheck,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Factura, FacturaDetalle } from '../../types';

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
  const { terceros, productos, dianConfig, empresa } = state;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const clientes = terceros.filter((t) => t.esCliente);

  const [clienteSeleccionadoId, setClienteSeleccionadoId] = useState(clientes[0]?.id || '');
  const [formaPago, setFormaPago] = useState<'1' | '2'>('1');
  const [medioPago, setMedioPago] = useState<'10' | '48' | '49' | '42' | '1'>('42');
  const [plazoDias, setPlazoDias] = useState<number>(30);
  const [observaciones, setObservaciones] = useState<string>('');

  const crearLineaInicial = (): FacturaDetalle => {
    const p = productos[0];
    const precio = p?.precioVenta || 0;
    const iva = p?.tarifaIva ?? 19;
    return {
      id: `lin-${Date.now()}`,
      productoId: p?.id || '',
      codigo: p?.codigo || '',
      descripcion: p?.nombre || '',
      unidadMedida: p?.unidadMedida || '94',
      cantidad: 1,
      precioUnitario: precio,
      descuentoPorcentaje: 0,
      descuentoValor: 0,
      subtotal: precio,
      tarifaIva: iva,
      valorIva: precio * (iva / 100),
      total: precio * (1 + iva / 100),
    };
  };

  const [detalles, setDetalles] = useState<FacturaDetalle[]>(() => [crearLineaInicial()]);

  const [aplicarReteFuente, setAplicarReteFuente] = useState(false);
  const [porcentajeReteFuente, setPorcentajeReteFuente] = useState(4);
  const [aplicarReteIca, setAplicarReteIca] = useState(false);
  const [porcentajeReteIca, setPorcentajeReteIca] = useState(0.0054);

  const [enviando, setEnviando] = useState(false);
  const [pasoEmision, setPasoEmision] = useState<string>('');
  const [erroresForm, setErroresForm] = useState<Array<{ fieldId: string; message: string }>>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setErroresForm([]);
      if (!clienteSeleccionadoId && clientes[0]?.id) {
        setClienteSeleccionadoId(clientes[0].id);
      }
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const clienteActual = clientes.find((c) => c.id === clienteSeleccionadoId);

  const recalcularLinea = (
    linea: FacturaDetalle,
    patch: Partial<FacturaDetalle>
  ): FacturaDetalle => {
    const next = { ...linea, ...patch };
    const cant = Math.max(1, Number(next.cantidad) || 1);
    const precio = Math.max(0, Number(next.precioUnitario) || 0);
    const descPct = Math.max(0, Math.min(100, Number(next.descuentoPorcentaje) || 0));
    const ivaPct = Math.max(0, Number(next.tarifaIva) || 0);

    const bruto = precio * cant;
    const descVal = bruto * (descPct / 100);
    const sub = bruto - descVal;
    const ivaVal = sub * (ivaPct / 100);

    return {
      ...next,
      cantidad: cant,
      precioUnitario: precio,
      descuentoPorcentaje: descPct,
      descuentoValor: descVal,
      subtotal: sub,
      tarifaIva: ivaPct,
      valorIva: ivaVal,
      total: sub + ivaVal,
    };
  };

  const handleSeleccionarProducto = (index: number, productoId: string) => {
    const prod = productos.find((p) => p.id === productoId);
    if (!prod) return;
    setDetalles((prev) =>
      prev.map((lin, i) =>
        i === index
          ? recalcularLinea(lin, {
              productoId: prod.id,
              codigo: prod.codigo,
              descripcion: prod.nombre,
              unidadMedida: prod.unidadMedida || '94',
              precioUnitario: prod.precioVenta,
              tarifaIva: prod.tarifaIva,
            })
          : lin
      )
    );
  };

  const actualizarCampoLinea = (index: number, patch: Partial<FacturaDetalle>) => {
    setDetalles((prev) =>
      prev.map((lin, i) => (i === index ? recalcularLinea(lin, patch) : lin))
    );
  };

  const agregarLinea = () => {
    setDetalles((prev) => [...prev, crearLineaInicial()]);
  };

  const eliminarLinea = (index: number) => {
    if (detalles.length === 1) return;
    setDetalles((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = detalles.reduce((acc, d) => acc + d.subtotal, 0);
  const totalDescuentos = detalles.reduce((acc, d) => acc + d.descuentoValor, 0);
  const totalIva = detalles.reduce((acc, d) => acc + d.valorIva, 0);
  const reteFuenteValor = aplicarReteFuente ? subtotal * (porcentajeReteFuente / 100) : 0;
  const reteIcaValor = aplicarReteIca ? subtotal * porcentajeReteIca : 0;
  const totalPagar = subtotal + totalIva - reteFuenteValor - reteIcaValor;

  const fechaHoy = new Date().toISOString().split('T')[0];
  const fechaVencPreview = (() => {
    const d = new Date();
    if (formaPago === '2') d.setDate(d.getDate() + (Number(plazoDias) || 30));
    return d.toISOString().split('T')[0];
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Array<{ fieldId: string; message: string }> = [];
    if (!clienteActual) {
      errs.push({
        fieldId: 'inv-cliente-select',
        message: 'Selecciona un cliente adquiriente válido (regístralo primero en Clientes y Proveedores si no aparece).',
      });
    }
    if (detalles.some((d) => !d.descripcion.trim() || d.precioUnitario <= 0 || d.cantidad <= 0)) {
      errs.push({
        fieldId: 'inv-items-grid',
        message: 'Verifica que todos los ítems tengan producto/descripción, cantidad y valor unitario mayor a $0.',
      });
    }
    if (totalPagar <= 0) {
      errs.push({
        fieldId: 'inv-items-grid',
        message: 'El total neto de la factura debe ser mayor a $0.',
      });
    }

    if (errs.length > 0) {
      setErroresForm(errs);
      setTimeout(() => errorBoxRef.current?.focus(), 0);
      return;
    }

    setErroresForm([]);
    try {
      setEnviando(true);
      setPasoEmision('Calculando CUFE SHA-384 y firma electrónica...');
      await new Promise((r) => setTimeout(r, 300));

      setPasoEmision('Construyendo XML UBL 2.1 Anexo Técnico 1.9...');
      await new Promise((r) => setTimeout(r, 300));

      setPasoEmision(
        dianConfig.usarSimuladorDian
          ? 'Validando reglas de negocio en entorno de pruebas...'
          : 'Transmitiendo al WebService SOAP de la DIAN...'
      );

      const ahora = new Date();
      const fecha = ahora.toISOString().split('T')[0];
      const hora = ahora.toTimeString().split(' ')[0];

      const factura = await emitirFactura({
        tipoDocumento: '01',
        prefijo: dianConfig.prefijo,
        fecha,
        hora,
        fechaVencimiento: fechaVencPreview,
        medioPago,
        formaPago,
        plazoDias: formaPago === '2' ? Math.max(1, Number(plazoDias) || 30) : 0,
        clienteId: clienteActual!.id,
        cliente: clienteActual!,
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
        estadoCobro: formaPago === '1' ? 'PAGADA' : 'PENDIENTE',
        observaciones,
      });

      onFacturaCreada(factura);
      onClose();
    } catch (err: any) {
      setErroresForm([
        {
          fieldId: 'inv-cliente-select',
          message: err?.message || 'Error al emitir la factura electrónica.',
        },
      ]);
      setTimeout(() => errorBoxRef.current?.focus(), 0);
    } finally {
      setEnviando(false);
      setPasoEmision('');
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="new-invoice-dialog-title"
      {...({ closedby: enviando ? 'none' : 'closerequest' } as any)}
      onCancel={(e) => {
        if (enviando) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      className="w-[1080px] max-w-[96vw] max-h-[92vh] rounded-[6px] bg-white border border-[#D3CEC3] shadow-2xl overflow-hidden text-slate-900 flex flex-col"
    >
      {/* Barra Superior Dos Tonos (Arquitectura Ramp/Retool) */}
      <header className="px-5 py-3.5 border-b border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 id="new-invoice-dialog-title" className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
              Emisión de Factura Electrónica DIAN
            </h1>
            <span className="px-2 py-0.5 rounded-[4px] bg-white border border-[#E6E3DC] font-mono text-[10.5px] font-bold text-[#0F5132]">
              {dianConfig.prefijo}-{dianConfig.consecutivoActual}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {empresa.razonSocial} · Resolución {dianConfig.resolucionNumero} ·{' '}
            <span className="font-semibold text-slate-700">
              {dianConfig.usarSimuladorDian
                ? 'Entorno de Pruebas'
                : dianConfig.ambiente === '1'
                  ? 'Producción Directa DIAN'
                  : 'Habilitación DIAN'}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => !enviando && onClose()}
          disabled={enviando}
          aria-label="Cerrar ventana de emisión"
          className="p-1.5 rounded-[4px] text-slate-500 hover:text-slate-900 hover:bg-[#EFECE6] transition cursor-pointer disabled:opacity-40"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Cuerpo Split-Screen: Izquierda Editor (62%) | Derecha Liquidación Viva (38%) */}
      <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Columna Izquierda: Captura Limpia */}
        <div className="flex-1 lg:w-[62%] overflow-y-auto divide-y divide-[#EFECE6]">
          {erroresForm.length > 0 && (
            <div
              ref={errorBoxRef}
              role="alert"
              tabIndex={-1}
              aria-labelledby="inv-error-summary-title"
              className="m-4 p-3.5 rounded-[5px] bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 focus:outline-none"
            >
              <div id="inv-error-summary-title" className="font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                <span>Revisa antes de emitir la factura:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {erroresForm.map((err, i) => (
                  <li key={i}>
                    <a
                      href={`#${err.fieldId}`}
                      onClick={(ev) => {
                        ev.preventDefault();
                        document.getElementById(err.fieldId)?.focus();
                      }}
                      className="underline font-semibold hover:text-rose-950"
                    >
                      {err.message}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Bloque 1: Adquiriente y Condiciones */}
          <section className="p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                01 · Adquiriente y Condiciones de Pago
              </span>
              <span className="text-[10.5px] font-mono text-slate-500">
                Emisión: <strong className="text-slate-800">{fechaHoy}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="inv-cliente-select" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Cliente / Adquiriente *
                </label>
                <select
                  id="inv-cliente-select"
                  autoFocus
                  value={clienteSeleccionadoId}
                  onChange={(e) => setClienteSeleccionadoId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 focus:outline-none focus:border-[#0F5132]"
                  required
                >
                  {clientes.length === 0 ? (
                    <option value="">-- No hay clientes creados en Terceros --</option>
                  ) : (
                    clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.razonSocial} (NIT {c.numeroDocumento}{c.dv ? `-${c.dv}` : ''})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="inv-medio-pago" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Medio de Pago DIAN
                </label>
                <select
                  id="inv-medio-pago"
                  value={medioPago}
                  onChange={(e) => setMedioPago(e.target.value as any)}
                  className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 focus:outline-none focus:border-[#0F5132]"
                >
                  <option value="42">42 · Transferencia Bancaria / ACH</option>
                  <option value="10">10 · Efectivo</option>
                  <option value="48">48 · Tarjeta de Crédito</option>
                  <option value="49">49 · Tarjeta Débito</option>
                </select>
              </div>
            </div>

            {clienteActual && (
              <div className="px-3 py-2 bg-[#FAF9F6] border border-[#E6E3DC] rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <div className="flex items-center gap-2 min-w-0">
                  <Building2 className="w-3.5 h-3.5 text-[#0F5132] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-slate-800 truncate">{clienteActual.razonSocial}</span>
                  <span className="font-mono text-slate-500">
                    · {clienteActual.emailFacturacion || clienteActual.email}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  {clienteActual.ciudad} · Reg. {clienteActual.regimen}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <span className="block text-[11px] font-bold text-slate-700 mb-1">Forma de Pago</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFormaPago('1')}
                    className={`py-1.5 px-3 rounded-[4px] text-xs font-bold border transition cursor-pointer ${
                      formaPago === '1'
                        ? 'bg-[#0F5132] text-white border-[#0F5132]'
                        : 'bg-white text-slate-700 border-[#D3CEC3] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    Contado
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormaPago('2')}
                    className={`py-1.5 px-3 rounded-[4px] text-xs font-bold border transition cursor-pointer ${
                      formaPago === '2'
                        ? 'bg-[#0F5132] text-white border-[#0F5132]'
                        : 'bg-white text-slate-700 border-[#D3CEC3] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    Crédito
                  </button>
                </div>
              </div>

              {formaPago === '2' && (
                <div>
                  <label htmlFor="inv-plazo-dias" className="block text-[11px] font-bold text-slate-700 mb-1">
                    Plazo Crédito (Días)
                  </label>
                  <input
                    id="inv-plazo-dias"
                    type="number"
                    min={1}
                    max={365}
                    value={plazoDias}
                    onChange={(e) => setPlazoDias(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono font-bold text-slate-900"
                  />
                </div>
              )}

              <div className="text-[11px] font-mono text-slate-600 py-1.5">
                Vencimiento: <strong className="text-slate-900">{fechaVencPreview}</strong>
              </div>
            </div>
          </section>

          {/* Bloque 2: Grilla de Ítems */}
          <section id="inv-items-grid" tabIndex={-1} className="p-4 sm:p-5 space-y-2.5 focus:outline-none">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                02 · Líneas de Productos o Servicios ({detalles.length})
              </span>
              <button
                type="button"
                onClick={agregarLinea}
                className="px-2.5 py-1 bg-[#FAF9F6] hover:bg-[#EFECE6] text-slate-900 border border-[#D3CEC3] rounded-[4px] text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                <span>Agregar Línea</span>
              </button>
            </div>

            <div className="border border-[#E6E3DC] rounded-[5px] overflow-x-auto bg-white">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#FAF9F6] text-slate-600 text-[10px] font-bold uppercase border-b border-[#E6E3DC]">
                  <tr>
                    <th className="py-2 px-2.5">Producto / Servicio</th>
                    <th className="py-2 px-2 w-16 text-center">Cant.</th>
                    <th className="py-2 px-2 w-28 text-right">Vr. Unitario</th>
                    <th className="py-2 px-2 w-16 text-center">Desc %</th>
                    <th className="py-2 px-2 w-14 text-center">IVA</th>
                    <th className="py-2 px-2.5 w-28 text-right">Subtotal</th>
                    <th className="py-2 px-2 w-9 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {detalles.map((d, idx) => (
                    <tr key={d.id} className="hover:bg-[#FAF9F6]">
                      <td className="p-2 min-w-[180px]">
                        <select
                          aria-label={`Producto línea ${idx + 1}`}
                          value={d.productoId}
                          onChange={(e) => handleSeleccionarProducto(idx, e.target.value)}
                          className="w-full px-2 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900"
                        >
                          {productos.length === 0 ? (
                            <option value="">-- Sin productos registrados --</option>
                          ) : (
                            productos.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.codigo} · {p.nombre} (${p.precioVenta.toLocaleString('es-CO')})
                              </option>
                            ))
                          )}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          aria-label={`Cantidad línea ${idx + 1}`}
                          type="number"
                          min={1}
                          value={d.cantidad}
                          onChange={(e) => actualizarCampoLinea(idx, { cantidad: Number(e.target.value) })}
                          className="w-full px-1.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 text-center font-mono"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          aria-label={`Precio unitario línea ${idx + 1}`}
                          type="number"
                          min={0}
                          value={d.precioUnitario}
                          onChange={(e) => actualizarCampoLinea(idx, { precioUnitario: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 text-right font-mono tabular-nums"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          aria-label={`Descuento % línea ${idx + 1}`}
                          type="number"
                          min={0}
                          max={100}
                          value={d.descuentoPorcentaje}
                          onChange={(e) => actualizarCampoLinea(idx, { descuentoPorcentaje: Number(e.target.value) })}
                          className="w-full px-1.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 text-center font-mono"
                        />
                      </td>
                      <td className="p-2 text-center text-slate-700 font-mono font-bold whitespace-nowrap">
                        {d.tarifaIva}%
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-900 font-bold whitespace-nowrap tabular-nums">
                        ${d.subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => eliminarLinea(idx)}
                          disabled={detalles.length === 1}
                          aria-label={`Eliminar línea ${idx + 1}`}
                          className="p-1 text-slate-400 hover:text-rose-600 transition disabled:opacity-30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Bloque 3: Retenciones y Observaciones */}
          <section className="p-4 sm:p-5 space-y-3">
            <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
              03 · Retenciones Practicadas y Notas de Factura
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC] space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                    <input
                      type="checkbox"
                      checked={aplicarReteFuente}
                      onChange={(e) => setAplicarReteFuente(e.target.checked)}
                      className="rounded border-[#D3CEC3]"
                    />
                    <span>Aplicar ReteFuente</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-rose-700 tabular-nums">
                    -${reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 0 })}
                  </span>
                </label>
                {aplicarReteFuente && (
                  <select
                    aria-label="Tarifa ReteFuente"
                    value={porcentajeReteFuente}
                    onChange={(e) => setPorcentajeReteFuente(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono"
                  >
                    <option value={2.5}>2.5% · Compras Declarantes</option>
                    <option value={3.5}>3.5% · Compras / Otros</option>
                    <option value={4}>4.0% · Servicios Software / TIC</option>
                    <option value={6}>6.0% · Servicios No Declarante</option>
                    <option value={10}>10% · Honorarios / Consultoría</option>
                    <option value={11}>11% · Honorarios Persona Jurídica</option>
                  </select>
                )}
              </div>

              <div className="p-3 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC] space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="flex items-center gap-2 font-bold text-slate-800 text-xs">
                    <input
                      type="checkbox"
                      checked={aplicarReteIca}
                      onChange={(e) => setAplicarReteIca(e.target.checked)}
                      className="rounded border-[#D3CEC3]"
                    />
                    <span>Aplicar ReteICA</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-rose-700 tabular-nums">
                    -${reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 0 })}
                  </span>
                </label>
                {aplicarReteIca && (
                  <select
                    aria-label="Tarifa ReteICA"
                    value={porcentajeReteIca}
                    onChange={(e) => setPorcentajeReteIca(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-xs font-mono"
                  >
                    <option value={0.0054}>5.4 × 1000 · Servicios / TIC</option>
                    <option value={0.0069}>6.9 × 1000 · Consultoría / Profesional</option>
                    <option value={0.00966}>9.66 × 1000 · Tarifa General</option>
                  </select>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="inv-observaciones" className="block text-[11px] font-bold text-slate-700 mb-1">
                Observaciones / Referencia Contrato u Orden
              </label>
              <textarea
                id="inv-observaciones"
                rows={2}
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ej: Pago vía transferencia Bancolombia / Contrato No. 001-2027..."
                className="w-full px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F5132]"
              />
            </div>
          </section>
        </div>

        {/* Columna Derecha: Ledger Vivo de Liquidación (Papel Cálido Ramp/Stripe sin caja negra pesada) */}
        <aside className="lg:w-[38%] bg-[#FAF9F6] border-t lg:border-t-0 lg:border-l border-[#E6E3DC] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-y-auto">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#E6E3DC] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0F5132]">
                  Liquidación en Vivo
                </span>
                <h2 className="text-sm font-extrabold text-slate-900 mt-0.5">
                  Factura {dianConfig.prefijo}-{dianConfig.consecutivoActual}
                </h2>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#0F5132]" aria-hidden="true" />
            </div>

            {/* Desglose Ledger en papel blanco hairline */}
            <div className="bg-white border border-[#E6E3DC] rounded-[5px] divide-y divide-[#EFECE6]">
              <div className="p-3.5 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Gravable ({detalles.length} ítem{detalles.length > 1 ? 's' : ''})</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    ${subtotal.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {totalDescuentos > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>(-) Descuentos Comerciales</span>
                    <span className="font-mono font-semibold text-amber-800 tabular-nums">
                      -${totalDescuentos.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>(+) IVA Generado</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    +${totalIva.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                  </span>
                </div>
                {reteFuenteValor > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>(-) ReteFuente ({porcentajeReteFuente}%)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      -${reteFuenteValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
                {reteIcaValor > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>(-) ReteICA ({(porcentajeReteIca * 100).toFixed(2)}%)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      -${reteIcaValor.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3.5 bg-[#ECFDF5] flex items-baseline justify-between gap-2">
                <div>
                  <span className="block text-[10px] font-mono font-bold uppercase tracking-wider text-[#0F5132]">
                    Total Neto Factura
                  </span>
                  <span className="text-[10.5px] text-slate-600">
                    {formaPago === '1' ? 'Pago de Contado' : `Crédito a ${plazoDias} días`}
                  </span>
                </div>
                <span className="text-xl font-extrabold font-mono text-[#0F5132] tabular-nums">
                  ${totalPagar.toLocaleString('es-CO', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Vista Previa de Partida Doble */}
            <div className="bg-white border border-[#E6E3DC] rounded-[5px] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                <BookOpen className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Asiento Automático PUC</span>
              </div>
              <div className="space-y-1 text-[11px] font-mono text-slate-700">
                <div className="flex justify-between">
                  <span>Db 130505 · Clientes / Cartera</span>
                  <span className="font-bold text-slate-900 tabular-nums">${totalPagar.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cr 4175xx · Ingresos Operacionales</span>
                  <span className="tabular-nums">${subtotal.toLocaleString('es-CO')}</span>
                </div>
                {totalIva > 0 && (
                  <div className="flex justify-between">
                    <span>Cr 240805 · IVA Generado</span>
                    <span className="tabular-nums">${totalIva.toLocaleString('es-CO')}</span>
                  </div>
                )}
              </div>
            </div>

            {enviando && (
              <div className="p-3 rounded-[4px] bg-white border border-[#0F5132] flex items-center gap-2.5 text-xs text-[#0F5132]">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span className="font-bold">{pasoEmision}</span>
              </div>
            )}
          </div>

          {/* Botones de Acción */}
          <div className="pt-3 border-t border-[#E6E3DC] flex flex-col gap-2">
            <button
              type="submit"
              disabled={enviando}
              className="w-full py-2.5 px-4 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Procesando Factura...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Emitir y Generar Factura Oficial</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={enviando}
              className="w-full py-2 px-4 bg-white hover:bg-[#EFECE6] text-slate-700 border border-[#D3CEC3] rounded-[4px] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
        </aside>
      </form>
    </dialog>
  );
};
