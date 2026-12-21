import React, { useState } from 'react';
import { Building2, Save, CheckCircle2, Landmark } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Empresa, PublicSectorState } from '../../types';

export const CompanySettingsView: React.FC = () => {
  const { state, actualizarEmpresa, activarPerfilPublicoAlcaldia } = useAppStore();
  const [form, setForm] = useState<Empresa>({ ...state.empresa });
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [codigoCHIP, setCodigoCHIP] = useState(state.publicSector?.codigoEntidadCHIP || '214774500');
  const [categoriaMun, setCategoriaMun] = useState<PublicSectorState['categoriaMunicipio']>(
    state.publicSector?.categoriaMunicipio || '6'
  );
  const esPublico = state.empresa.perfilNormativo === 'PUBLICO_ALCALDIA';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    actualizarEmpresa(form);
    setGuardadoExitoso(true);
    setTimeout(() => setGuardadoExitoso(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-5 text-xs text-slate-900">
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-slate-800" />
          Datos Fiscales y Comerciales de la Empresa Emisora
        </h3>
        <p className="text-slate-500 text-[11px] mt-0.5">
          Configuración legal conforme a los registros ante la DIAN y Cámara de Comercio
        </p>
      </div>

      <form onSubmit={handleSubmit} className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Razón Social *</label>
            <input
              type="text"
              value={form.razonSocial}
              onChange={(e) => setForm({ ...form, razonSocial: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sigla Comercial</label>
            <input
              type="text"
              value={form.sigla}
              onChange={(e) => setForm({ ...form, sigla: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 mb-1">NIT *</label>
            <input
              type="text"
              value={form.nit}
              onChange={(e) => setForm({ ...form, nit: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-medium"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Dígito Verificación (DV)</label>
            <input
              type="text"
              value={form.dv}
              onChange={(e) => setForm({ ...form, dv: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-center font-bold font-mono text-slate-900"
              maxLength={1}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Domicilio Principal *</label>
            <input
              type="text"
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Municipio / Ciudad *</label>
            <input
              type="text"
              value={form.ciudad}
              onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Código DANE Municipio</label>
            <input
              type="text"
              value={form.codigoDaneMunicipio}
              onChange={(e) => setForm({ ...form, codigoDaneMunicipio: e.target.value })}
              placeholder="47745"
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Departamento</label>
            <input
              type="text"
              value={form.departamento}
              onChange={(e) => setForm({ ...form, departamento: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Código DANE Departamento</label>
            <input
              type="text"
              value={form.codigoDaneDepartamento}
              onChange={(e) => setForm({ ...form, codigoDaneDepartamento: e.target.value })}
              placeholder="47"
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Email Facturación DIAN *</label>
            <input
              type="email"
              value={form.emailFacturacion}
              onChange={(e) => setForm({ ...form, emailFacturacion: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              required
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Teléfono</label>
            <input
              type="text"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Régimen Tributario</label>
            <input
              type="text"
              value={form.regimen}
              onChange={(e) => setForm({ ...form, regimen: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Responsabilidad Fiscal</label>
            <input
              type="text"
              value={form.responsabilidadFiscal}
              onChange={(e) => setForm({ ...form, responsabilidadFiscal: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          {guardadoExitoso ? (
            <span className="flex items-center gap-1.5 text-slate-900 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Cambios guardados correctamente</span>
            </span>
          ) : <span />}

          <button
            type="submit"
            className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm flex items-center gap-2 transition"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Configuración</span>
          </button>
        </div>
      </form>

      {/* Selector de Edición Normativa: Empresa Privada vs Alcaldía / Sector Público */}
      <div className="p-5 rounded-xl bg-slate-50/90 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#0F5132] text-white flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-slate-900">
                Perfil Normativo Contable (Privado NIIF PyMES vs Sector Público Alcaldías)
              </h4>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Activa el modo <strong>Alcaldía / Entidad Territorial</strong> para habilitar Presupuesto CCPET, Cadena CDP → RP → Obligación → OP, Contabilidad Pública NICSP Res. 533, PAC, Predial/ICA/Asobancaria, Contratación SECOP II, CHIP/FUT/SIA y Ventanilla PQRSD.
              </p>
            </div>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold font-mono shrink-0 ${
            esPublico ? 'bg-emerald-100 text-[#0F5132]' : 'bg-slate-200 text-slate-700'
          }`}>
            {esPublico ? 'SECTOR PÚBLICO ACTIVO' : 'PRIVADO NIIF PyMES'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Código Entidad CHIP / CGN</label>
            <input
              type="text"
              value={codigoCHIP}
              onChange={(e) => setCodigoCHIP(e.target.value)}
              placeholder="214774500"
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-mono"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Categoría Ley 617 / Municipio</label>
            <select
              value={categoriaMun}
              onChange={(e) => setCategoriaMun(e.target.value as any)}
              className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
            >
              <option value="ESPECIAL">Categoría Especial</option>
              <option value="1">Categoría 1</option>
              <option value="2">Categoría 2</option>
              <option value="3">Categoría 3</option>
              <option value="4">Categoría 4</option>
              <option value="5">Categoría 5</option>
              <option value="6">Categoría 6</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => activarPerfilPublicoAlcaldia(true, codigoCHIP, categoriaMun)}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              esPublico
                ? 'bg-[#0F5132] text-white'
                : 'bg-white border border-[#0F5132] text-[#0F5132] hover:bg-emerald-50'
            }`}
          >
            {esPublico ? 'Actualizar Parámetros Sector Público (CCPET + CGN)' : 'Activar Edición Alcaldía / Sector Público'}
          </button>

          {esPublico && (
            <button
              type="button"
              onClick={() => activarPerfilPublicoAlcaldia(false)}
              className="px-4 py-2 rounded-lg text-xs font-bold border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              Cambiar a Empresa Privada (NIIF PyMES)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
