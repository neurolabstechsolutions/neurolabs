import React, { useState } from 'react';
import { 
  FileCheck2, 
  PlusCircle, 
  Search, 
  FileCode, 
  CheckCircle2, 
  UserCheck,
  X,
  ShieldCheck,
  Download
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { generarPdfDocumentoSoporte } from '../../services/pdf/supportDocPdf';

export const SupportDocView: React.FC = () => {
  const { state, emitirDocumentoSoporte } = useAppStore();
  const [modalAbierto, setModalAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  // Formulario
  const [proveedorId, setProveedorId] = useState('');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [descripcionServicio, setDescripcionServicio] = useState('');
  const [cuentaGastoPuc, setCuentaGastoPuc] = useState('513530');
  const [valorBruto, setValorBruto] = useState(0);
  const [porcentajeReteFuente, setPorcentajeReteFuente] = useState(10);

  const valorReteFuente = Math.round(valorBruto * (porcentajeReteFuente / 100));
  const valorNetoPagar = valorBruto - valorReteFuente;

  // Personas naturales en terceros
  const personasNaturales = state.terceros.filter(t => t.tipoPersona === '2');

  const docsFiltrados = state.documentosSoporte.filter(d =>
    d.numeroCompleto.toLowerCase().includes(busqueda.toLowerCase()) ||
    d.proveedor.razonSocial.toLowerCase().includes(busqueda.toLowerCase()) ||
    d.descripcionServicio.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prov = personasNaturales.find(p => p.id === proveedorId);
    if (!prov) {
      alert('Por favor selecciona una persona natural no obligada a facturar.');
      return;
    }

    emitirDocumentoSoporte({
      fecha,
      proveedorId: prov.id,
      proveedor: prov,
      descripcionServicio,
      cuentaGastoPuc,
      valorBruto,
      porcentajeReteFuente,
      valorReteFuente,
      valorNetoPagar,
    });

    setModalAbierto(false);
    setDescripcionServicio('');
    setValorBruto(0);
  };

  const handleDescargarXml = (doc: any) => {
    if (!doc.xmlUbl) return;
    const blob = new Blob([doc.xmlUbl], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.numeroCompleto}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDescargarPdf = async (docSoporte: any) => {
    try {
      const pdf = await generarPdfDocumentoSoporte(state.empresa, docSoporte);
      pdf.save(`Documento_Soporte_${docSoporte.numeroCompleto}.pdf`);
    } catch (err) {
      console.error('Error generando PDF de Documento Soporte:', err);
      alert('Error generando PDF del Documento Soporte.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-slate-900" />
            Documento Soporte Electrónico (No Obligados a Facturar)
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Soporte oficial de costos y deducciones por compras o servicios prestados por personas naturales sin factura electrónica.
          </p>
        </div>

        <button
          onClick={() => setModalAbierto(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Nuevo Documento Soporte</span>
        </button>
      </div>

      {/* Buscador */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar documento soporte por número, contratista o servicio..."
          className="w-full text-xs text-slate-900 focus:outline-none placeholder-slate-400"
        />
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <th className="py-3 px-4">Documento</th>
              <th className="py-3 px-4">Fecha</th>
              <th className="py-3 px-4">Contratista / Beneficiario</th>
              <th className="py-3 px-4">Descripción del Servicio</th>
              <th className="py-3 px-4 text-right">Valor Bruto</th>
              <th className="py-3 px-4 text-right">ReteFuente</th>
              <th className="py-3 px-4 text-right">Neto a Pagar</th>
              <th className="py-3 px-4 text-center">Estado DIAN</th>
              <th className="py-3 px-4 text-center">XML</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docsFiltrados.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <FileCheck2 className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                  No hay documentos soporte emitidos.
                </td>
              </tr>
            ) : (
              docsFiltrados.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{doc.numeroCompleto}</td>
                  <td className="py-3 px-4 text-slate-600">{doc.fecha}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <div>{doc.proveedor.razonSocial}</div>
                    <div className="text-[10px] text-slate-400 font-mono">C.C. {doc.proveedor.numeroDocumento}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate" title={doc.descripcionServicio}>
                    {doc.descripcionServicio}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-slate-600">
                    $ {doc.valorBruto.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-rose-600">
                    - $ {doc.valorReteFuente.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    $ {doc.valorNetoPagar.toLocaleString('es-CO')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3 h-3" />
                      ACEPTADO DIAN
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleDescargarPdf(doc)}
                        title="Descargar Representación Gráfica (PDF)"
                        className="p-1.5 hover:bg-slate-100 text-slate-700 rounded transition"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDescargarXml(doc)}
                        title="Descargar XML UBL 2.1"
                        className="p-1.5 hover:bg-slate-100 text-slate-700 rounded transition"
                      >
                        <FileCode className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Nuevo Documento Soporte */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-slate-900" />
                <span>Emitir Documento Soporte Electrónico</span>
              </h4>
              <button onClick={() => setModalAbierto(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Persona Natural (No obligada a facturar) *
                </label>
                <select
                  value={proveedorId}
                  onChange={(e) => setProveedorId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-medium"
                  required
                >
                  <option value="">Selecciona contratista / profesional...</option>
                  {personasNaturales.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.razonSocial} (C.C. {p.numeroDocumento})
                    </option>
                  ))}
                </select>
                {personasNaturales.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No tienes terceros registrados como Persona Natural. Créalos en Terceros.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fecha de Operación *</label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Descripción del Servicio Prestado *</label>
                <textarea
                  rows={2}
                  value={descripcionServicio}
                  onChange={(e) => setDescripcionServicio(e.target.value)}
                  placeholder="Ej: Servicios de diseño UI/UX para la plataforma NeuroLabs..."
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cuenta PUC de Gasto</label>
                  <select
                    value={cuentaGastoPuc}
                    onChange={(e) => setCuentaGastoPuc(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  >
                    <option value="513530">513530 - Honorarios Profesionales</option>
                    <option value="513525">513525 - Servicios Técnicos</option>
                    <option value="5195">5195 - Diversos</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tarifa Retención en Fuente</label>
                  <select
                    value={porcentajeReteFuente}
                    onChange={(e) => setPorcentajeReteFuente(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  >
                    <option value="10">10% (Honorarios no declarantes)</option>
                    <option value="11">11% (Honorarios declarantes)</option>
                    <option value="4">4% (Servicios generales)</option>
                    <option value="0">0% (Sin retención)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Valor Bruto Pactado *</label>
                <input
                  type="number"
                  value={valorBruto || ''}
                  onChange={(e) => setValorBruto(Number(e.target.value))}
                  placeholder="0"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold"
                  required
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Retención Practicada ({porcentajeReteFuente}%):</span>
                  <span>- $ {valorReteFuente.toLocaleString('es-CO')}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-300 text-sm">
                  <span>Neto a Pagar al Contratista:</span>
                  <span>$ {valorNetoPagar.toLocaleString('es-CO')}</span>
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
                  Generar Documento Soporte
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
