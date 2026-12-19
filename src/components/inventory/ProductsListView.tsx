import React, { useState } from 'react';
import { Package, Plus, Search, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Producto } from '../../types';
import { ProductModal } from './ProductModal';

export const ProductsListView: React.FC = () => {
  const { state, guardarProducto, eliminarProducto } = useAppStore();
  const { productos } = state;

  const [busqueda, setBusqueda] = useState('');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);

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
      {/* Barra de Búsqueda y Botón */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Buscar producto por código, nombre o descripción..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900"
          />
        </div>

        <button
          onClick={abrirNuevo}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-2 transition"
        >
          <Plus className="w-4 h-4 text-white" />
          <span>Nuevo Producto / Servicio</span>
        </button>
      </div>

      {/* Tabla de Productos en Fondo Blanco */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-bold border-b border-slate-200">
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
            <tbody className="divide-y divide-slate-100">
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
                    <tr key={p.id} className="hover:bg-slate-50 transition">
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
                            ? 'bg-slate-100 text-slate-700 border border-slate-200'
                            : 'bg-slate-900 text-white'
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
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition"
                          title="Editar"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleEliminar(p.id, p.nombre)}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-rose-600 transition"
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
