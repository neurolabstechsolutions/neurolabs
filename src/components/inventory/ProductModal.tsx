import React, { useState, useEffect } from 'react';
import { X, Package } from 'lucide-react';
import { Producto } from '../../types';

interface ProductModalProps {
  producto?: Producto | null;
  isOpen: boolean;
  onClose: () => void;
  onGuardar: (producto: Producto) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  producto,
  isOpen,
  onClose,
  onGuardar,
}) => {
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('94');
  const [precioVenta, setPrecioVenta] = useState<number>(0);
  const [precioCosto, setPrecioCosto] = useState<number>(0);
  const [stockActual, setStockActual] = useState<number>(10);
  const [stockMinimo, setStockMinimo] = useState<number>(2);
  const [tarifaIva, setTarifaIva] = useState<number>(19);
  const [porcentajeReteFuente, setPorcentajeReteFuente] = useState<number>(3.5);
  const [porcentajeReteIca, setPorcentajeReteIca] = useState<number>(0.0054);
  const [cuentaContableIngreso, setCuentaContableIngreso] = useState('4175');
  const [cuentaContableInventario, setCuentaContableInventario] = useState('1435');
  const [cuentaContableCosto, setCuentaContableCosto] = useState('6135');
  const [esServicio, setEsServicio] = useState(false);

  useEffect(() => {
    if (producto) {
      setCodigo(producto.codigo);
      setNombre(producto.nombre);
      setDescripcion(producto.descripcion);
      setUnidadMedida(producto.unidadMedida);
      setPrecioVenta(producto.precioVenta);
      setPrecioCosto(producto.precioCosto);
      setStockActual(producto.stockActual);
      setStockMinimo(producto.stockMinimo);
      setTarifaIva(producto.tarifaIva);
      setPorcentajeReteFuente(producto.porcentajeReteFuente);
      setPorcentajeReteIca(producto.porcentajeReteIca);
      setCuentaContableIngreso(producto.cuentaContableIngreso);
      setCuentaContableInventario(producto.cuentaContableInventario);
      setCuentaContableCosto(producto.cuentaContableCosto);
      setEsServicio(producto.esServicio);
    } else {
      setCodigo(`NL-${Math.floor(100 + Math.random() * 900)}`);
      setNombre('');
      setDescripcion('');
      setUnidadMedida('94');
      setPrecioVenta(0);
      setPrecioCosto(0);
      setStockActual(10);
      setStockMinimo(2);
      setTarifaIva(19);
      setPorcentajeReteFuente(3.5);
      setPorcentajeReteIca(0.0054);
      setCuentaContableIngreso('4175');
      setCuentaContableInventario('1435');
      setCuentaContableCosto('6135');
      setEsServicio(false);
    }
  }, [producto, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre || !codigo) {
      alert('Complete los campos obligatorios');
      return;
    }

    onGuardar({
      id: producto?.id || `prod-${Date.now()}`,
      codigo,
      nombre,
      descripcion,
      unidadMedida,
      precioVenta: Number(precioVenta),
      precioCosto: Number(precioCosto),
      stockActual: esServicio ? 9999 : Number(stockActual),
      stockMinimo: Number(stockMinimo),
      tarifaIva: Number(tarifaIva),
      porcentajeReteFuente: Number(porcentajeReteFuente),
      porcentajeReteIca: Number(porcentajeReteIca),
      cuentaContableIngreso,
      cuentaContableInventario,
      cuentaContableCosto,
      esServicio,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-slate-800" />
            {producto ? 'Editar Producto / Servicio' : 'Nuevo Producto / Servicio'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-[4px] text-slate-400 hover:text-slate-900 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="flex gap-4 p-3 bg-[#FAF9F6] rounded-[5px] border border-[#E6E3DC]">
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="tipoItem"
                checked={!esServicio}
                onChange={() => setEsServicio(false)}
                className="text-slate-900 focus:ring-0"
              />
              <span className="font-bold">Producto Físico (Inventariable)</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="radio"
                name="tipoItem"
                checked={esServicio}
                onChange={() => setEsServicio(true)}
                className="text-slate-900 focus:ring-0"
              />
              <span className="font-bold">Servicio / Licencia Software</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Código / SKU *</label>
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-medium"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Nombre Comercial *</label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Licencia ERP NeuroLabs"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-semibold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Descripción</label>
            <textarea
              rows={2}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Detalle para la factura electrónica..."
              className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 p-3 bg-[#FAF9F6] rounded-[5px] border border-[#E6E3DC]">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Precio de Venta ($ COP) *</label>
              <input
                type="number"
                value={precioVenta}
                onChange={(e) => setPrecioVenta(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-bold"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Precio de Costo ($ COP)</label>
              <input
                type="number"
                value={precioCosto}
                onChange={(e) => setPrecioCosto(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tarifa de IVA DIAN</label>
              <select
                value={tarifaIva}
                onChange={(e) => setTarifaIva(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-medium"
              >
                <option value={19}>19% (General)</option>
                <option value={5}>5% (Reducido)</option>
                <option value={0}>0% (Exento / Excluido)</option>
              </select>
            </div>
          </div>

          {!esServicio && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Stock Actual</label>
                <input
                  type="number"
                  value={stockActual}
                  onChange={(e) => setStockActual(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Alerta Stock Mínimo</label>
                <input
                  type="number"
                  value={stockMinimo}
                  onChange={(e) => setStockMinimo(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-bold text-amber-700"
                />
              </div>
            </div>
          )}

          <div className="p-3 bg-[#FAF9F6] rounded-[5px] border border-[#E6E3DC] space-y-2">
            <h5 className="font-bold text-slate-700 uppercase text-[10px]">Cuentas Contables PUC Colombia</h5>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">Cuenta Ingreso (Venta)</label>
                <input
                  type="text"
                  value={cuentaContableIngreso}
                  onChange={(e) => setCuentaContableIngreso(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#D3CEC3] rounded text-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Cuenta Inventario / Activo</label>
                <input
                  type="text"
                  value={cuentaContableInventario}
                  onChange={(e) => setCuentaContableInventario(e.target.value)}
                  className="w-full px-2 py-1 bg-white border border-[#D3CEC3] rounded text-slate-900 font-mono"
                />
              </div>
            </div>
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
              className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] font-bold transition"
            >
              Guardar Ítem
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
