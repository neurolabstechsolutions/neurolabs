import React, { useState } from 'react';
import { Users, Plus, Search, Edit2, Trash2, Mail, Phone, MapPin, Building2, User, Download } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Tercero } from '../../types';
import { ContactModal } from './ContactModal';
import { generarPdfReporteClientes } from '../../services/pdf/catalogReportsPdf';

export const ContactsListView: React.FC = () => {
  const { state, guardarTercero, eliminarTercero } = useAppStore();
  const { terceros, facturas = [], empresa } = state;

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'CLIENTES' | 'PROVEEDORES'>('TODOS');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [terceroEditando, setTerceroEditando] = useState<Tercero | null>(null);
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  const totalClientes = terceros.filter(t => t.esCliente).length;
  const totalProveedores = terceros.filter(t => t.esProveedor).length;
  const carteraClientes = facturas.reduce((acc, f) => acc + (Number(f.saldoPendiente) || 0), 0);

  const handleDescargarReporteClientes = async () => {
    try {
      setDescargandoPdf(true);
      const doc = await generarPdfReporteClientes(empresa, terceros, facturas);
      doc.save(`Reporte_Clientes_Cartera_${empresa.sigla}_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('Error generando reporte PDF de clientes:', err);
      alert('No se pudo generar el reporte PDF de clientes.');
    } finally {
      setDescargandoPdf(false);
    }
  };

  const tercerosFiltrados = terceros.filter(t => {
    const coincideTexto =
      t.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
      t.numeroDocumento.includes(busqueda) ||
      (t.emailFacturacion && t.emailFacturacion.toLowerCase().includes(busqueda.toLowerCase())) ||
      (t.ciudad && t.ciudad.toLowerCase().includes(busqueda.toLowerCase()));

    const coincideTipo =
      filtroTipo === 'TODOS' ||
      (filtroTipo === 'CLIENTES' && t.esCliente) ||
      (filtroTipo === 'PROVEEDORES' && t.esProveedor);

    return coincideTexto && coincideTipo;
  });

  const abrirNuevo = () => {
    setTerceroEditando(null);
    setModalAbierto(true);
  };

  const abrirEditar = (t: Tercero) => {
    setTerceroEditando(t);
    setModalAbierto(true);
  };

  const handleEliminar = (id: string, nombre: string) => {
    if (confirm(`¿Estás seguro de eliminar a ${nombre}?`)) {
      eliminarTercero(id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Franja Resumen de Clientes y Proveedores */}
      <div className="bg-[#E6E3DC] border border-[#E6E3DC] rounded-[5px] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Total Terceros</span>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{terceros.length}</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-[#0F5132] uppercase tracking-wider">Clientes Empresa</span>
          <div className="text-lg font-bold font-mono text-[#0F5132] mt-0.5">{totalClientes}</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Proveedores</span>
          <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">{totalProveedores}</div>
        </div>
        <div className="bg-white p-3.5">
          <span className="text-[10px] font-mono font-bold text-amber-800 uppercase tracking-wider">Cartera por Cobrar</span>
          <div className="text-lg font-bold font-mono text-amber-800 mt-0.5">${carteraClientes.toLocaleString('es-CO')}</div>
        </div>
      </div>

      {/* Barra de Acciones */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar tercero por nombre, NIT, email o ciudad..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900"
            />
          </div>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value as any)}
            className="px-3 py-2 bg-white border border-[#D3CEC3] rounded-[4px] text-xs text-slate-700 focus:outline-none focus:border-slate-900"
          >
            <option value="TODOS">Todos ({terceros.length})</option>
            <option value="CLIENTES">Clientes ({totalClientes})</option>
            <option value="PROVEEDORES">Proveedores ({totalProveedores})</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDescargarReporteClientes}
            disabled={descargandoPdf}
            className="px-3.5 py-2 bg-white hover:bg-[#EFECE6] text-slate-800 border border-[#D3CEC3] rounded-[4px] text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0F5132]" />
            <span>{descargandoPdf ? 'Generando...' : 'Reporte PDF Clientes'}</span>
          </button>
          <button
            type="button"
            onClick={abrirNuevo}
            className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-[4px] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Registrar Cliente / Tercero</span>
          </button>
        </div>
      </div>

      {/* Grid de Tarjetas de Terceros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tercerosFiltrados.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-400 text-xs">
            No se encontraron terceros registrados con los filtros aplicados.
          </div>
        ) : (
          tercerosFiltrados.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-[5px] bg-white border border-[#E6E3DC] hover:border-[#D3CEC3] flex flex-col justify-between transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-[4px] bg-[#FAF9F6] text-slate-700 flex items-center justify-center font-bold text-xs">
                      {t.tipoPersona === '1' ? <Building2 className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 line-clamp-1">{t.razonSocial}</h4>
                      <p className="text-[11px] font-mono text-slate-700 font-bold">
                        NIT: {t.numeroDocumento}{t.dv ? `-${t.dv}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-1">
                    {t.esCliente && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]">
                        Cliente
                      </span>
                    )}
                    {t.esProveedor && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FAF9F6] text-slate-800 border border-[#E6E3DC]">
                        Prov
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[#EFECE6] space-y-1.5 text-[11px] text-slate-600">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{t.emailFacturacion || t.email || 'Sin correo registrado'}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{t.telefono || 'Sin teléfono'}</span>
                  </div>
                  <div className="flex items-center gap-2 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{t.direccion || 'Sin dirección'}, {t.ciudad}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#EFECE6] flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-500 font-mono">
                  Resp: {t.responsabilidadFiscal}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => abrirEditar(t)}
                    className="p-1.5 rounded hover:bg-[#EFECE6] text-slate-500 hover:text-slate-900 transition"
                    title="Editar"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleEliminar(t.id, t.razonSocial)}
                    className="p-1.5 rounded hover:bg-[#EFECE6] text-slate-500 hover:text-rose-600 transition"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <ContactModal
        tercero={terceroEditando}
        isOpen={modalAbierto}
        onClose={() => setModalAbierto(false)}
        onGuardar={guardarTercero}
      />
    </div>
  );
};
