import React, { useState } from 'react';
import { 
  Package, 
  Layers, 
  Plus, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  TrendingUp, 
  Laptop, 
  HardDrive, 
  Calculator,
  X,
  Building2,
  FileCheck2
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { ActivoFijo, MovimientoKardex } from '../../types';

export const AssetsAndKardexView: React.FC = () => {
  const { state, registrarMovimientoKardex, guardarActivoFijo, depreciarActivosFijosMensual } = useAppStore();
  const [tabActiva, setTabActiva] = useState<'KARDEX' | 'ACTIVOS'>('KARDEX');

  // Modal Kardex
  const [modalKardexAbierto, setModalKardexAbierto] = useState(false);
  const [kardexProductoId, setKardexProductoId] = useState('');
  const [kardexTipo, setKardexTipo] = useState<'ENTRADA_COMPRA' | 'SALIDA_VENTA' | 'AJUSTE'>('ENTRADA_COMPRA');
  const [kardexCantidad, setKardexCantidad] = useState<number>(1);
  const [kardexCostoUnit, setKardexCostoUnit] = useState<number>(100000);
  const [kardexDocRef, setKardexDocRef] = useState('');

  // Modal Activo
  const [modalActivoAbierto, setModalActivoAbierto] = useState(false);
  const [codigoActivo, setCodigoActivo] = useState('');
  const [nombreActivo, setNombreActivo] = useState('');
  const [categoriaActivo, setCategoriaActivo] = useState<ActivoFijo['categoria']>('EQUIPO_COMPUTO');
  const [costoHistorico, setCostoHistorico] = useState<number>(2000000);
  const [vidaUtilMeses, setVidaUtilMeses] = useState<number>(60); // 5 años para computadores

  // Modal Depreciación Mensual
  const [mesDeprec, setMesDeprec] = useState<number>(2);
  const [anioDeprec, setAnioDeprec] = useState<number>(2026);
  const [depreciando, setDepreciando] = useState(false);

  // Totales
  const valorTotalInventario = state.productos.reduce((acc, p) => acc + (p.stockActual * p.precioCosto), 0);
  const valorTotalActivos = state.activosFijos.reduce((acc, a) => acc + a.costoHistorico, 0);
  const depreciacionTotalAcum = state.activosFijos.reduce((acc, a) => acc + a.depreciacionAcumulada, 0);
  const saldoLibrosActivos = state.activosFijos.reduce((acc, a) => acc + a.saldoEnLibros, 0);

  const handleGuardarKardex = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = state.productos.find(p => p.id === kardexProductoId);
    if (!prod) return;

    registrarMovimientoKardex({
      productoId: prod.id,
      productoNombre: prod.nombre,
      fecha: new Date().toISOString().split('T')[0],
      documentoReferencia: kardexDocRef || `AJU-${Date.now().toString().slice(-4)}`,
      tipo: kardexTipo,
      cantidad: kardexCantidad,
      costoUnitario: kardexCostoUnit,
      costoTotal: kardexCantidad * kardexCostoUnit,
    });

    setModalKardexAbierto(false);
  };

  const handleGuardarActivo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreActivo || costoHistorico <= 0) return;

    guardarActivoFijo({
      id: `act-${Date.now()}`,
      codigo: codigoActivo || `ACT-${Date.now().toString().slice(-4)}`,
      nombre: nombreActivo,
      categoria: categoriaActivo,
      fechaCompra: new Date().toISOString().split('T')[0],
      costoHistorico,
      vidaUtilMeses,
      mesesDepreciados: 0,
      depreciacionAcumulada: 0,
      saldoEnLibros: costoHistorico,
      estado: 'ACTIVO',
    });

    setModalActivoAbierto(false);
    setNombreActivo('');
    setCodigoActivo('');
  };

  const handleCausarDepreciacion = () => {
    const confirmar = confirm(
      `¿Confirmas causar la depreciación mensual en línea recta para el periodo ${mesDeprec}/${anioDeprec}?\n\n` +
      `Se generará un asiento contable debitando la cuenta 516035 (Gasto Depreciación) y acreditando la cuenta 159220 (Depreciación Acumulada).`
    );
    if (!confirmar) return;

    setDepreciando(true);
    try {
      const asiento = depreciarActivosFijosMensual(mesDeprec, anioDeprec);
      if (asiento) {
        alert(`¡Depreciación causada con éxito! Asiento #${asiento.numero} por un valor de $${asiento.totalDebito.toLocaleString('es-CO')}`);
      } else {
        alert('No hay activos disponibles para depreciar en este periodo.');
      }
    } catch (err) {
      console.error(err);
      alert('Error causando depreciación.');
    } finally {
      setDepreciando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector de Pestañas */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTabActiva('KARDEX')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              tabActiva === 'KARDEX'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Package className="w-4 h-4" />
            Kardex Promedio Ponderado ({state.kardex.length} movs)
          </button>

          <button
            onClick={() => setTabActiva('ACTIVOS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              tabActiva === 'ACTIVOS'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Laptop className="w-4 h-4" />
            Activos Fijos & Depreciación ({state.activosFijos.length} activos)
          </button>
        </div>

        <div>
          {tabActiva === 'KARDEX' && (
            <button
              onClick={() => {
                if (state.productos.length > 0) {
                  setKardexProductoId(state.productos[0].id);
                  setKardexCostoUnit(state.productos[0].precioCosto);
                }
                setModalKardexAbierto(true);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Nuevo Movimiento Kardex
            </button>
          )}

          {tabActiva === 'ACTIVOS' && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCausarDepreciacion}
                disabled={depreciando}
                className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
              >
                <Calculator className="w-4 h-4 text-slate-600" />
                Causar Depreciación Mensual
              </button>

              <button
                onClick={() => setModalActivoAbierto(true)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Registrar Activo Fijo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PESTAÑA 1: KARDEX PONDERADO */}
      {tabActiva === 'KARDEX' && (
        <div className="space-y-6">
          {/* Tarjeta Resumen Valoración de Inventario */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Valoración Total del Inventario (Cuenta 1435)</p>
              <h3 className="text-2xl font-black text-slate-900 mt-0.5 font-mono">
                ${valorTotalInventario.toLocaleString('es-CO')}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Método de valuación: Promedio Ponderado móvil conforme a NIIF / Estándar DIAN</p>
            </div>

            <div className="flex items-center gap-3 font-mono text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <span className="text-slate-400 text-[10px] block font-sans uppercase">Items Físicos</span>
                <span className="text-sm font-bold text-slate-900">
                  {state.productos.filter(p => !p.esServicio).length} Referencias
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <span className="text-slate-400 text-[10px] block font-sans uppercase">Unidades Totales</span>
                <span className="text-sm font-bold text-slate-900">
                  {state.productos.filter(p => !p.esServicio).reduce((acc, p) => acc + p.stockActual, 0)} Und
                </span>
              </div>
            </div>
          </div>

          {/* Tabla de Movimientos Kardex */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Libro de Entradas, Salidas y Saldo Ponderado
              </h4>
              <span className="text-xs font-mono text-slate-500">{state.kardex.length} Registros</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200 font-mono">
                  <tr>
                    <th className="py-3 px-4 font-sans">Fecha</th>
                    <th className="py-3 px-4 font-sans">Producto</th>
                    <th className="py-3 px-4">Doc Referencia</th>
                    <th className="py-3 px-4 text-center">Tipo Movimiento</th>
                    <th className="py-3 px-4 text-right">Cantidad</th>
                    <th className="py-3 px-4 text-right">Costo Unit</th>
                    <th className="py-3 px-4 text-right">Saldo Cant</th>
                    <th className="py-3 px-4 text-right">Saldo Costo Total</th>
                    <th className="py-3 px-4 text-right">Costo Promedio (CPP)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {state.kardex.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans">
                        No hay movimientos registrados en el Kardex.
                      </td>
                    </tr>
                  ) : (
                    state.kardex.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 text-slate-500">{k.fecha}</td>
                        <td className="py-3 px-4 font-sans font-bold text-slate-900">{k.productoNombre}</td>
                        <td className="py-3 px-4 text-slate-700">{k.documentoReferencia}</td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-sans ${
                            k.tipo === 'ENTRADA_COMPRA' ? 'bg-emerald-50 text-emerald-700' :
                            k.tipo === 'SALIDA_VENTA' ? 'bg-rose-50 text-rose-700' :
                            'bg-blue-50 text-blue-700'
                          }`}>
                            {k.tipo === 'ENTRADA_COMPRA' ? 'Entrada Compra' :
                             k.tipo === 'SALIDA_VENTA' ? 'Salida Venta' : 'Ajuste'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">{k.cantidad}</td>
                        <td className="py-3 px-4 text-right text-slate-700">${k.costoUnitario.toLocaleString('es-CO')}</td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">{k.saldoCantidad}</td>
                        <td className="py-3 px-4 text-right text-slate-900">${k.saldoCostoTotal.toLocaleString('es-CO')}</td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700">
                          ${k.costoPromedioPonderado.toLocaleString('es-CO')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: ACTIVOS FIJOS & DEPRECIACIÓN */}
      {tabActiva === 'ACTIVOS' && (
        <div className="space-y-6">
          {/* Métricas de Propiedad, Planta y Equipo */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Costo Histórico de Activos</p>
              <p className="text-xl font-black text-slate-900 mt-1 font-mono">${valorTotalActivos.toLocaleString('es-CO')}</p>
              <p className="text-[11px] text-slate-500 mt-1">Cuenta PUC 1528 (Equipos Cómputo)</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Depreciación Acumulada</p>
              <p className="text-xl font-black text-rose-700 mt-1 font-mono">${depreciacionTotalAcum.toLocaleString('es-CO')}</p>
              <p className="text-[11px] text-slate-500 mt-1">Cuenta PUC 159220 (Contra-activo)</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saldo Neto en Libros</p>
              <p className="text-xl font-black text-emerald-700 mt-1 font-mono">${saldoLibrosActivos.toLocaleString('es-CO')}</p>
              <p className="text-[11px] text-slate-500 mt-1">Valor patrimonial real residual</p>
            </div>
          </div>

          {/* Tabla de Activos Fijos */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Catálogo de Activos Fijos de NeuroLabs Tech Solutions
              </h4>
              <span className="text-xs font-mono text-slate-500">{state.activosFijos.length} Activos</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200 font-mono">
                  <tr>
                    <th className="py-3 px-4">Código</th>
                    <th className="py-3 px-4 font-sans">Nombre del Activo</th>
                    <th className="py-3 px-4 font-sans">Fecha Compra</th>
                    <th className="py-3 px-4 text-right">Costo Histórico</th>
                    <th className="py-3 px-4 text-center font-sans">Vida Útil</th>
                    <th className="py-3 px-4 text-center font-sans">Meses Deprec.</th>
                    <th className="py-3 px-4 text-right">Deprec. Acumulada</th>
                    <th className="py-3 px-4 text-right">Saldo en Libros</th>
                    <th className="py-3 px-4 text-center font-sans">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {state.activosFijos.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 font-sans">
                        No hay activos fijos registrados.
                      </td>
                    </tr>
                  ) : (
                    state.activosFijos.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">{a.codigo}</td>
                        <td className="py-3 px-4 font-sans font-bold text-slate-900">{a.nombre}</td>
                        <td className="py-3 px-4 text-slate-500">{a.fechaCompra}</td>
                        <td className="py-3 px-4 text-right text-slate-900">${a.costoHistorico.toLocaleString('es-CO')}</td>
                        <td className="py-3 px-4 text-center">{a.vidaUtilMeses} m (5a)</td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800">{a.mesesDepreciados} / {a.vidaUtilMeses}</td>
                        <td className="py-3 px-4 text-right text-rose-700">${a.depreciacionAcumulada.toLocaleString('es-CO')}</td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700">${a.saldoEnLibros.toLocaleString('es-CO')}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold font-sans bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {a.estado === 'ACTIVO' ? 'En Uso' : a.estado}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar Movimiento Kardex */}
      {modalKardexAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">Nuevo Movimiento de Kardex</h3>
              </div>
              <button onClick={() => setModalKardexAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarKardex} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Producto de Inventario *
                </label>
                <select
                  value={kardexProductoId}
                  onChange={(e) => {
                    setKardexProductoId(e.target.value);
                    const prod = state.productos.find(p => p.id === e.target.value);
                    if (prod) setKardexCostoUnit(prod.precioCosto);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800"
                >
                  {state.productos.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} - {p.nombre} (Stock: {p.stockActual})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Tipo de Movimiento *
                  </label>
                  <select
                    value={kardexTipo}
                    onChange={(e) => setKardexTipo(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800"
                  >
                    <option value="ENTRADA_COMPRA">Entrada por Compra</option>
                    <option value="SALIDA_VENTA">Salida por Venta</option>
                    <option value="AJUSTE">Ajuste de Inventario</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Documento Referencia
                  </label>
                  <input
                    type="text"
                    value={kardexDocRef}
                    onChange={(e) => setKardexDocRef(e.target.value)}
                    placeholder="Ej: COMP-9812 o AJU-01"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Cantidad (Unidades) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={kardexCantidad}
                    onChange={(e) => setKardexCantidad(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Costo Unitario ($ COP) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={kardexCostoUnit}
                    onChange={(e) => setKardexCostoUnit(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalKardexAbierto(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-sm"
                >
                  Registrar en Kardex
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Registrar Activo Fijo */}
      {modalActivoAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Laptop className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">Registrar Nuevo Activo Fijo</h3>
              </div>
              <button onClick={() => setModalActivoAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarActivo} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Nombre o Descripción del Activo *
                </label>
                <input
                  type="text"
                  value={nombreActivo}
                  onChange={(e) => setNombreActivo(e.target.value)}
                  placeholder="Ej: Servidor de Pruebas Dell PowerEdge"
                  required
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Código Placa / Serial
                  </label>
                  <input
                    type="text"
                    value={codigoActivo}
                    onChange={(e) => setCodigoActivo(e.target.value)}
                    placeholder="ACT-HW-003"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Categoría
                  </label>
                  <select
                    value={categoriaActivo}
                    onChange={(e) => setCategoriaActivo(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800"
                  >
                    <option value="EQUIPO_COMPUTO">Equipo de Computación (1528)</option>
                    <option value="MUEBLES_ENSERES">Muebles y Enseres (1524)</option>
                    <option value="VEHICULOS">Vehículos (1540)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Costo de Adquisición ($ COP) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={costoHistorico}
                    onChange={(e) => setCostoHistorico(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Vida Útil (Meses) *
                  </label>
                  <input
                    type="number"
                    min="12"
                    value={vidaUtilMeses}
                    onChange={(e) => setVidaUtilMeses(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400">60 meses = 5 años</span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalActivoAbierto(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-sm"
                >
                  Guardar Activo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
