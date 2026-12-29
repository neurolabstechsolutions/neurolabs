import React, { useState, useEffect } from 'react';
import { X, Check, Building2, User } from 'lucide-react';
import { Tercero, TipoDocumentoIdentidad } from '../../types';
import { calcularDigitoVerificacion } from '../../services/dian/dvCalculator';

interface ContactModalProps {
  tercero?: Tercero | null;
  isOpen: boolean;
  onClose: () => void;
  onGuardar: (tercero: Tercero) => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  tercero,
  isOpen,
  onClose,
  onGuardar,
}) => {
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoIdentidad>('31'); // NIT
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [dv, setDv] = useState('');
  const [tipoPersona, setTipoPersona] = useState<'1' | '2'>('1'); // 1: Jurídica, 2: Natural
  const [razonSocial, setRazonSocial] = useState('');
  const [esCliente, setEsCliente] = useState(true);
  const [esProveedor, setEsProveedor] = useState(false);
  const [direccion, setDireccion] = useState('');
  const [ciudad, setCiudad] = useState('');
  const [codigoDaneMunicipio, setCodigoDaneMunicipio] = useState('47745');
  const [departamento, setDepartamento] = useState('Magdalena');
  const [codigoDaneDepartamento, setCodigoDaneDepartamento] = useState('47');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [emailFacturacion, setEmailFacturacion] = useState('');
  const [responsabilidadFiscal, setResponsabilidadFiscal] = useState('R-99-PN');
  const [regimen, setRegimen] = useState('48');

  useEffect(() => {
    if (tercero) {
      setTipoDocumento(tercero.tipoDocumento);
      setNumeroDocumento(tercero.numeroDocumento);
      setDv(tercero.dv);
      setTipoPersona(tercero.tipoPersona);
      setRazonSocial(tercero.razonSocial);
      setEsCliente(tercero.esCliente);
      setEsProveedor(tercero.esProveedor);
      setDireccion(tercero.direccion);
      setCiudad(tercero.ciudad);
      setCodigoDaneMunicipio(tercero.codigoDaneMunicipio);
      setDepartamento(tercero.departamento);
      setCodigoDaneDepartamento(tercero.codigoDaneDepartamento);
      setTelefono(tercero.telefono);
      setEmail(tercero.email);
      setEmailFacturacion(tercero.emailFacturacion);
      setResponsabilidadFiscal(tercero.responsabilidadFiscal);
      setRegimen(tercero.regimen);
    } else {
      setTipoDocumento('31');
      setNumeroDocumento('');
      setDv('');
      setTipoPersona('1');
      setRazonSocial('');
      setEsCliente(true);
      setEsProveedor(false);
      setDireccion('');
      setCiudad('Sitionuevo');
      setCodigoDaneMunicipio('47745');
      setDepartamento('Magdalena');
      setCodigoDaneDepartamento('47');
      setTelefono('');
      setEmail('');
      setEmailFacturacion('');
      setResponsabilidadFiscal('R-99-PN');
      setRegimen('48');
    }
  }, [tercero, isOpen]);

  const handleCambioNumeroDoc = (val: string) => {
    setNumeroDocumento(val);
    if (tipoDocumento === '31' && val.length >= 5) {
      const dvCalc = calcularDigitoVerificacion(val);
      setDv(dvCalc);
    } else {
      setDv('');
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!razonSocial || !numeroDocumento) {
      alert('Por favor complete los campos obligatorios');
      return;
    }

    onGuardar({
      id: tercero?.id || `tercero-${Date.now()}`,
      tipoDocumento,
      numeroDocumento,
      dv: tipoDocumento === '31' ? (dv || calcularDigitoVerificacion(numeroDocumento)) : '',
      tipoPersona,
      razonSocial,
      esCliente,
      esProveedor,
      direccion,
      ciudad: ciudad || 'Sitionuevo',
      codigoDaneMunicipio: codigoDaneMunicipio || '47745',
      departamento: departamento || 'Magdalena',
      codigoDaneDepartamento: codigoDaneDepartamento || '47',
      telefono,
      email,
      emailFacturacion: emailFacturacion || email,
      responsabilidadFiscal,
      regimen,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-[#E6E3DC] rounded-[5px] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        <div className="p-4 border-b border-[#E6E3DC] flex items-center justify-between bg-[#FAF9F6]">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-800" />
            {tercero ? 'Editar Tercero' : 'Registrar Nuevo Tercero (Cliente / Proveedor)'}
          </h3>
          <button onClick={onClose} className="p-1 rounded-[4px] text-slate-400 hover:text-slate-900 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="flex gap-4 p-3 bg-[#FAF9F6] rounded-[5px] border border-[#E6E3DC]">
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={esCliente}
                onChange={(e) => setEsCliente(e.target.checked)}
                className="rounded border-[#D3CEC3] text-slate-900 focus:ring-0"
              />
              <span className="font-bold">Es Cliente</span>
            </label>
            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={esProveedor}
                onChange={(e) => setEsProveedor(e.target.checked)}
                className="rounded border-[#D3CEC3] text-slate-900 focus:ring-0"
              />
              <span className="font-bold">Es Proveedor</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipo de Documento *</label>
              <select
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              >
                <option value="31">31 - NIT</option>
                <option value="13">13 - Cédula de Ciudadanía</option>
                <option value="22">22 - Cédula de Extranjería</option>
                <option value="41">41 - Pasaporte</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Número de Documento *</label>
              <input
                type="text"
                value={numeroDocumento}
                onChange={(e) => handleCambioNumeroDoc(e.target.value)}
                placeholder="Ej: 900123456"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-mono font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Dígito Verif. (DV)</span>
                <span className="text-[10px] text-slate-500 font-normal">Auto DIAN</span>
              </label>
              <input
                type="text"
                value={dv}
                onChange={(e) => setDv(e.target.value)}
                placeholder="0-9"
                className="w-full px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D3CEC3] rounded-[4px] text-center font-bold text-slate-900 font-mono"
                maxLength={1}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Razón Social / Nombre Completo *</label>
              <input
                type="text"
                value={razonSocial}
                onChange={(e) => setRazonSocial(e.target.value)}
                placeholder="Ej: DISTRIBUIDORA DEL CARIBE S.A.S."
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900 font-semibold"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Tipo Persona DIAN</label>
              <select
                value={tipoPersona}
                onChange={(e) => setTipoPersona(e.target.value as any)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              >
                <option value="1">1 - Persona Jurídica</option>
                <option value="2">2 - Persona Natural</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Dirección</label>
              <input
                type="text"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej: Calle 10 # 5-20"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Municipio (DANE)</label>
              <input
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                placeholder="Sitionuevo"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Teléfono / Celular</label>
              <input
                type="text"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="3001234567"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Email Facturación Electrónica DIAN *</label>
              <input
                type="email"
                value={emailFacturacion}
                onChange={(e) => setEmailFacturacion(e.target.value)}
                placeholder="facturas@cliente.com"
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Responsabilidad Fiscal DIAN</label>
              <select
                value={responsabilidadFiscal}
                onChange={(e) => setResponsabilidadFiscal(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              >
                <option value="R-99-PN">R-99-PN - No responsable de IVA</option>
                <option value="O-13">O-13 - Gran Contribuyente</option>
                <option value="O-15">O-15 - Autorretenedor</option>
                <option value="O-23">O-23 - Agente de retención IVA</option>
                <option value="O-47">O-47 - Régimen Simple de Tributación</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Régimen de IVA</label>
              <select
                value={regimen}
                onChange={(e) => setRegimen(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-slate-900"
              >
                <option value="48">48 - Responsable de IVA</option>
                <option value="49">49 - No responsable de IVA</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E6E3DC]">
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
              Guardar Tercero
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
