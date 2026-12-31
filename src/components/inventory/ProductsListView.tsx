import React, { useState } from 'react';
import { Package, Plus, Search, Edit2, Trash2, AlertTriangle, Download } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Producto } from '../../types';
import { ProductModal } from './ProductModal';
import { generarPdfReporteProductos } from '../../services/pdf/catalogReportsPdf';

export const ProductsListView: React.FC = () => {
  const { state, guardarProducto, eliminarProducto } = useAppStore();
  const { productos, empresa } = state;

  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  const totalServicios = productos.filter(p => p.esServicio).length;
  const totalFisicos = productos.filter(p => !p.esServicio).length;
  const valorStockVenta = productos
    .filter(p => !p.esServicio)
    .reduce((acc, p) => acc + (Number(p.precioVenta) || 0) * (Number(p.stockActual) || 0), 0);

  const handleDescargarReporteProductos = async () => {
    try {
      setDescargandoPdf(true);
      const doc = await generarPdfReporteProductos(empresa, productos);
      doc.save(`Reporte_Productos_Servicios_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando reporte PDF de productos:', err);
      alert('No se pudo generar el reporte PDF de productos y servicios.');
    } finally {
      setDescargandoPdf(false);
    }
  };

  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.codigo.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.descripcion.toLowerCase().includes(busqueda.toLowerCase())
  );

  const abrirNuevo = () => {
    setProductoEditando(null);
    setModalAbierto(true);
  };

  const abrirEditar = (p: Producto) => {
    setProductoEditando(p);
    setModalAbierto(true);
  };

  const handleEliminar = (id: string, nombre: string) => {
    if (confirm(`¿Eliminar ${nombre}?`)) {
      eliminarProducto(id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Franja Resumen de Portafolio */}
      <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Catálogo Total</span>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{productos.length} ítems</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-[#0F5132] uppercase tracking-wider">Servicios / Software</span>
          <div className="text-lg font-bold font-mono text-[#0F5132] mt-0.5">{totalServicios}</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Productos Físicos</span>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{totalFisicos}</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-slate-700 uppercase tracking-wider">Valor Stock (P. Venta)</span>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">${valorStockVenta.toLocaleString('es-CO')}</div>
        </div>
      </div>

      {/* Barra de Búsqueda y Botones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar producto por código, nombre o descripción..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDescargarReporteProductos}
            disabled={descargandoPdf}
            className="px-3.5 py-2 bg-white hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F5132]" />
            <span>{descargandoPdf ? 'Generando...' : 'Reporte PDF Productos'}</span>
          </button>
          <button
            type="button"
            onClick={abrirNuevo}
            className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Nuevo Producto / Servicio</span>
          </button>
        </div>
      </div>

      {/* Tabla de Productos en Fondo Blanco */}
      <div className="rounded-[5px] border border-[#E6E3DC] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF9F6] text-slate-700 uppercase text-[10px] font-bold border-b border-[#E6E3DC]">
              <tr>
                <th className="py-3 px-3">Código</th>
                <th className="py-3 px-3">Nombre & Descripción</th>
                <th className="py-3 px-3 text-center">Tipo</th>
                <th className="py-3 px-3 text-right">Precio Venta</th>
                <th className="py-3 px-3 text-right">Costo</th>
                <th className="py-3 px-3 text-center">IVA</th>
                <th className="py-3 px-3 text-center">Stock</th>
                <th className="py-3 px-3 text-center">Cuenta PUC</th>
                <th className="py-3 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE6]">
              {productosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-slate-400">
                    No hay productos o servicios registrados.
                  </td>
                </tr>
              ) : (
                productosFiltrados.map((p) => {
                  const stockCritico = !p.esServicio && p.stockActual <= p.stockMinimo;

                  return (
                    <tr key={p.id} className="hover:bg-[#FAF9F6] transition">
                      <td className="py-3 px-3 font-mono font-bold text-slate-900">
                        {p.codigo}
                      </td>
                      <td className="py-3 px-3 max-w-[280px]">
                        <div className="font-bold text-slate-900">{p.nombre}</div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{p.descripcion}</div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
 p.esServicio
 ? 'bg-[#FAF9F6] text-slate-700 border border-[#E6E3DC]'
 : 'bg-[#0F5132] text-white'
 }`}>
                          {p.esServicio ? 'Servicio / Soft' : 'Físico'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        ${p.precioVenta.toLocaleString('es-CO', { minimumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        ${p.precioCosto.toLocaleString('es-CO', { minimumFractionDigits: 0 })}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-700 font-bold">
                        {p.tarifaIva}%
                      </td>
                      <td className="py-3 px-3 text-center">
                        {p.esServicio ? (
                          <span className="text-slate-400">Ilimitado</span>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <span className={`font-mono font-bold ${stockCritico ? 'text-amber-700' : 'text-slate-800'}`}>
                              {p.stockActual}
                            </span>
                            {stockCritico && (
                              <span title="Stock Mínimo alcanzado">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-slate-500">
                        {p.cuentaContableIngreso}
                      </td>
                      <td className="py-3 px-3 text-right space-x-1">
                        <button
                          onClick={() => abrirEditar(p)}
                          className="p-1.5 rounded hover:bg-[#EFECE6] text-slate-500 hover:text-slate-900 transition"
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEliminar(p.id, p.nombre)}
                          className="p-1.5 rounded hover:bg-[#EFECE6] text-slate-500 hover:text-rose-600 transition"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      <ProductModal
        producto={productoEditando}
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onGuardar={guardarProducto}
      />
    </div>
  );
};
