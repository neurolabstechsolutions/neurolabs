import React, { useState } from 'react';
import { 
  Users2, 
  PlusCircle, 
  Calculator, 
  FileCode, 
  CheckCircle2, 
  Briefcase, 
  CreditCard,
  X,
  UserCheck,
  ShieldCheck,
  Download,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Empleado } from '../../types';
import { generarPdfDesprendibleNomina } from '../../services/pdf/payrollSlipPdf';

export const PayrollView: React.FC = () => {
  const { state, guardarEmpleado, eliminarEmpleado, liquidarNominaEmpleado } = useAppStore();
  const [subtab, setSubtab] = useState<'liquidaciones' | 'empleados'>('empleados');
  const [modalEmpleado, setModalEmpleado] = useState(false);
  const [modalLiquidar, setModalLiquidar] = useState(false);
  const [empleadoEditandoId, setEmpleadoEditandoId] = useState<string | null>(null);

  // Formulario colaborador (CEO / Desarrolladores / Aliados)
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [cargo, setCargo] = useState('');
  const [salarioBaseMensual, setSalarioBaseMensual] = useState<number>(0);
  const [tipoContrato, setTipoContrato] = useState<string>('HONORARIOS');
  const [aplicaAuxilioTransporte, setAplicaAuxilioTransporte] = useState(false);
  const [banco, setBanco] = useState('Bancolombia');
  const [cuentaBancaria, setCuentaBancaria] = useState('');

  // Formulario liquidar nómina / tarifa por proyecto
  const [empleadoSeleccionadoId, setEmpleadoSeleccionadoId] = useState('');
  const [modalidadPago, setModalidadPago] = useState<'PROYECTO' | 'NOMINA_FIJA'>('PROYECTO');
  const [nombreProyecto, setNombreProyecto] = useState('');
  const [tarifaProyecto, setTarifaProyecto] = useState<number>(0);
  const [periodoMes, setPeriodoMes] = useState(new Date().getMonth() + 1);
  const [periodoAnio, setPeriodoAnio] = useState(new Date().getFullYear());
  const [diasTrabajados, setDiasTrabajados] = useState(30);
  const [horasExtrasDiurnas, setHorasExtrasDiurnas] = useState(0);
  const [horasExtrasNocturnas, setHorasExtrasNocturnas] = useState(0);
  const [horasExtrasFestivas, setHorasExtrasFestivas] = useState(0);
  const [recargosNocturnos, setRecargosNocturnos] = useState(0);
  const [bonificaciones, setBonificaciones] = useState(0);

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const handleAbrirNuevoEmpleado = () => {
    setEmpleadoEditandoId(null);
    setNumeroDocumento('');
    setNombres('');
    setApellidos('');
    setCargo('');
    setSalarioBaseMensual(0);
    setTipoContrato('HONORARIOS');
    setAplicaAuxilioTransporte(false);
    setBanco('Bancolombia');
    setCuentaBancaria('');
    setModalEmpleado(true);
  };

  const handleEditarEmpleado = (emp: Empleado) => {
    setEmpleadoEditandoId(emp.id);
    setNumeroDocumento(emp.numeroDocumento);
    setNombres(emp.nombres);
    setApellidos(emp.apellidos);
    setCargo(emp.cargo);
    setSalarioBaseMensual(emp.salarioBaseMensual || 0);
    setTipoContrato(emp.tipoContrato || 'HONORARIOS');
    setAplicaAuxilioTransporte(Boolean(emp.aplicaAuxilioTransporte));
    setBanco(emp.banco || 'Bancolombia');
    setCuentaBancaria(emp.cuentaBancaria || '');
    setModalEmpleado(true);
  };

  const handleEliminarEmpleado = (emp: Empleado) => {
    if (emp.id === 'emp-ceo') {
      alert('El CEO y Representante Legal principal de NeuroLabs no puede ser eliminado.');
      return;
    }
    if (confirm(`¿Estás seguro de eliminar a ${emp.nombres} ${emp.apellidos} del directorio de talento humano?`)) {
      eliminarEmpleado(emp.id);
    }
  };

  const handleGuardarEmpleado = (e: React.FormEvent) => {
    e.preventDefault();
    if (!numeroDocumento || !nombres || !apellidos || !cargo) {
      alert('Por favor completa todos los campos obligatorios (*).');
      return;
    }

    const colaboradorData: Empleado = {
      id: empleadoEditandoId || `emp-${Date.now()}`,
      tipoDocumento: '13',
      numeroDocumento,
      nombres,
      apellidos,
      cargo,
      salarioBaseMensual: Number(salarioBaseMensual) || 0,
      aplicaAuxilioTransporte,
      claseRiesgoArl: 'I',
      tipoContrato: tipoContrato as any,
      cuentaBancaria,
      banco,
      fechaIngreso: new Date().toISOString().split('T')[0],
      telefono: '3000000000',
      email: `${nombres.toLowerCase().replace(/\s/g, '')}@neurolabs.co`,
    };

    guardarEmpleado(colaboradorData);
    setModalEmpleado(false);
  };

  const handleAbrirLiquidar = (empId?: string) => {
    setEmpleadoSeleccionadoId(empId || state.empleados[0]?.id || '');
    setModalidadPago('PROYECTO');
    setNombreProyecto('');
    setTarifaProyecto(0);
    setDiasTrabajados(30);
    setModalLiquidar(true);
  };

  const handleLiquidarNomina = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empleadoSeleccionadoId) {
      alert('Por favor selecciona un colaborador.');
      return;
    }

    if (modalidadPago === 'PROYECTO' && (!tarifaProyecto || Number(tarifaProyecto) <= 0)) {
      alert('Por favor ingresa la tarifa acordada para el proyecto.');
      return;
    }

    liquidarNominaEmpleado({
      empleadoId: empleadoSeleccionadoId,
      periodoMes,
      periodoAnio,
      diasTrabajados,
      modalidadPago,
      tarifaProyecto: Number(tarifaProyecto),
      nombreProyecto: nombreProyecto.trim() || undefined,
      horasExtrasDiurnas,
      horasExtrasNocturnas,
      horasExtrasFestivas,
      recargosNocturnos,
      bonificaciones,
    });

    setModalLiquidar(false);
    setEmpleadoSeleccionadoId('');
    setNombreProyecto('');
    setTarifaProyecto(0);
  };

  const handleDescargarXmlNomina = (nom: any) => {
    // Generar XML en caliente o descargarlo
    const blob = new Blob([
      `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Nómina Electrónica DIAN ${nom.empleadoNombre} CUNE: ${nom.cune} -->\n<NominaIndividual>\n  <CUNE>${nom.cune}</CUNE>\n  <Empleado>${nom.empleadoNombre}</Empleado>\n  <Devengado>${nom.totalDevengado}</Devengado>\n  <Deducciones>${nom.totalDeducciones}</Deducciones>\n  <NetoPagar>${nom.netoPagar}</NetoPagar>\n</NominaIndividual>`
    ], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Nomina-${nom.periodoAnio}-${nom.periodoMes}-${nom.empleadoDocumento}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDescargarPdfNomina = async (nom: any) => {
    try {
      const doc = await generarPdfDesprendibleNomina(state.empresa, nom);
      doc.save(`Desprendible-Nomina-${nom.periodoAnio}-${nom.periodoMes}-${nom.empleadoDocumento}.pdf`);
    } catch (e) {
      console.error('Error generando desprendible PDF de nómina:', e);
      alert('Error al generar PDF del desprendible');
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado Principal */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users2 className="w-5 h-5 text-slate-900" />
            Talento Humano & Tarifas por Proyecto
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Gestión del CEO y colaboradores de NeuroLabs. Sistema dinámico con tarifas editables por proyecto y liquidaciones electrónicas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleAbrirNuevoEmpleado}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition"
          >
            <PlusCircle className="w-4 h-4 text-slate-700" />
            <span>Nuevo Colaborador</span>
          </button>
          <button
            onClick={() => handleAbrirLiquidar()}
            className="flex items-center gap-2 px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white text-xs font-bold rounded-lg shadow-sm transition"
          >
            <Calculator className="w-4 h-4" />
            <span>Liquidar Pago o Tarifa</span>
          </button>
        </div>
      </div>

      {/* Banner Informativo de Modalidad NeuroLabs */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-700 leading-relaxed">
          <strong className="text-slate-900 font-bold block mb-0.5">
            Estructura Organizacional NeuroLabs: Tarifas por Proyecto
          </strong>
          En esta etapa, NeuroLabs no maneja empleados directos con nómina mensual fija obligatoria; el equipo y el CEO operan mediante <strong>tarifas según proyecto, honorarios y cuentas de cobro</strong>. Todos los datos son editables en cualquier momento y se guardan directamente en el sistema y la base de datos.
        </div>
      </div>

      {/* Pestañas de Navegación */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setSubtab('empleados')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
            subtab === 'empleados'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Directorio de Colaboradores & CEO ({state.empleados.length})</span>
        </button>
        <button
          onClick={() => setSubtab('liquidaciones')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
            subtab === 'liquidaciones'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>Historial de Pagos & Liquidaciones ({state.nominas.length})</span>
        </button>
      </div>

      {/* Contenido: 1. Directorio de Colaboradores */}
      {subtab === 'empleados' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h4 className="font-bold text-slate-800 text-xs">Equipo de Trabajo & Tarifas Asignables</h4>
            <span className="text-[11px] text-slate-500 font-medium">Haz clic en <strong>Editar</strong> para ajustar tarifas o datos bancarios</span>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">C.C. / Documento</th>
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Cargo en NeuroLabs</th>
                <th className="py-3 px-4">Modalidad</th>
                <th className="py-3 px-4 text-right">Tarifa / Salario Base</th>
                <th className="py-3 px-4">Banco & Cuenta</th>
                <th className="py-3 px-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.empleados.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50 transition">
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{emp.numeroDocumento}</td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <div className="flex items-center gap-1.5">
                      <span>{emp.nombres} {emp.apellidos}</span>
                      {emp.id === 'emp-ceo' && (
                        <span className="px-1.5 py-0.2 rounded text-[9.5px] font-bold bg-slate-900 text-white">
                          CEO
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">{emp.email}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-medium">{emp.cargo}</td>
                  <td className="py-3 px-4 text-slate-600">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10.5px] font-semibold">
                      {emp.tipoContrato === 'HONORARIOS' ? 'Tarifa por Proyecto' : (emp.tipoContrato || 'Tarifa por Proyecto')}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                    {emp.salarioBaseMensual > 0 
                      ? `$ ${emp.salarioBaseMensual.toLocaleString('es-CO')}` 
                      : <span className="text-slate-400 font-normal">Según Proyecto ($0)</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                    {emp.cuentaBancaria ? `${emp.banco}: ${emp.cuentaBancaria}` : <span className="text-slate-400 italic">Por registrar</span>}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => handleEditarEmpleado(emp)}
                        title="Editar colaborador y tarifa"
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-[11px] font-bold transition flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3 text-slate-600" />
                        <span>Editar</span>
                      </button>
                      <button
                        onClick={() => handleAbrirLiquidar(emp.id)}
                        title="Liquidar pago por proyecto"
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded text-[11px] font-bold transition"
                      >
                        Liquidar
                      </button>
                      {emp.id !== 'emp-ceo' && (
                        <button
                          onClick={() => handleEliminarEmpleado(emp)}
                          title="Eliminar colaborador"
                          className="p-1 hover:bg-rose-50 text-rose-600 rounded transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Contenido: 2. Liquidaciones & Pagos */}
      {subtab === 'liquidaciones' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                <th className="py-3 px-4">Período / Fecha</th>
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Concepto / Proyecto</th>
                <th className="py-3 px-4 text-right">Tarifa / Devengado</th>
                <th className="py-3 px-4 text-right">Deducciones</th>
                <th className="py-3 px-4 text-right">Neto a Transferir</th>
                <th className="py-3 px-4 text-center">Estado DIAN</th>
                <th className="py-3 px-4 text-center">Comprobante</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.nominas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-400">
                    <Calculator className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                    <p className="font-bold text-slate-700 text-sm">No hay liquidaciones registradas en el período</p>
                    <p className="text-[11px] text-slate-500 mt-1 max-w-md mx-auto">
                      NeuroLabs opera bajo tarifas según proyecto. Haz clic en <strong>"Liquidar Pago o Tarifa"</strong> para registrar el primer pago de honorarios o proyecto para el CEO.
                    </p>
                  </td>
                </tr>
              ) : (
                state.nominas.map((nom) => (
                  <tr key={nom.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {meses[nom.periodoMes - 1]} / {nom.periodoAnio}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <div>{nom.empleadoNombre}</div>
                      <div className="text-[10px] text-slate-400 font-mono">C.C. {nom.empleadoDocumento}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{nom.cargo}</td>
                    <td className="py-3 px-4 text-right font-mono text-slate-700">
                      $ {nom.totalDevengado.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-slate-500">
                      {nom.totalDeducciones > 0 ? `- $ ${nom.totalDeducciones.toLocaleString('es-CO')}` : '$ 0.00'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 text-sm">
                      $ {nom.netoPagar.toLocaleString('es-CO')}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        ACEPTADA DIAN
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleDescargarPdfNomina(nom)}
                          title="Descargar Comprobante / Desprendible (PDF)"
                          className="p-1.5 hover:bg-slate-100 text-slate-700 rounded transition"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDescargarXmlNomina(nom)}
                          title="Descargar XML DIAN"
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
      )}

      {/* Modal Crear / Editar Colaborador */}
      {modalEmpleado && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 px-6 border-b border-slate-200 bg-slate-50">
              <h4 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <Briefcase className="w-4 h-4 text-slate-900" />
                <span>{empleadoEditandoId ? 'Editar Colaborador / Tarifa' : 'Registrar Nuevo Colaborador'}</span>
              </h4>
              <button onClick={() => setModalEmpleado(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarEmpleado} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Cédula de Ciudadanía *</label>
                <input
                  type="text"
                  value={numeroDocumento}
                  onChange={(e) => setNumeroDocumento(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nombres *</label>
                  <input
                    type="text"
                    value={nombres}
                    onChange={(e) => setNombres(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Apellidos *</label>
                  <input
                    type="text"
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Cargo en NeuroLabs *</label>
                <input
                  type="text"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  placeholder="Ej: CEO & Representante Legal / Desarrollador Backend"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Modalidad de Vinculación</label>
                <select
                  value={tipoContrato}
                  onChange={(e) => setTipoContrato(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold"
                >
                  <option value="HONORARIOS">Tarifa por Proyecto / Honorarios (Sin nómina fija)</option>
                  <option value="PRESTACION_SERVICIOS">Prestación de Servicios (Cuenta de Cobro)</option>
                  <option value="INDEFINIDO">Contrato Laboral Directo (Para nómina tradicional a futuro)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="font-bold text-slate-700">Tarifa Base Asignada ($ COP)</label>
                  <span className="text-[10px] text-slate-400">Puede iniciar en $0 según proyecto</span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={salarioBaseMensual}
                  onChange={(e) => setSalarioBaseMensual(Number(e.target.value))}
                  placeholder="0 (Se liquida según proyecto)"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Banco de Depósito</label>
                  <input
                    type="text"
                    value={banco}
                    onChange={(e) => setBanco(e.target.value)}
                    placeholder="Bancolombia"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nº Cuenta Bancaria</label>
                  <input
                    type="text"
                    value={cuentaBancaria}
                    onChange={(e) => setCuentaBancaria(e.target.value)}
                    placeholder="Ej: 10800023412"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalEmpleado(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm transition"
                >
                  {empleadoEditandoId ? 'Guardar Cambios' : 'Registrar Colaborador'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Liquidar Tarifa por Proyecto o Nómina */}
      {modalLiquidar && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 px-6 border-b border-slate-200 bg-slate-50">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-slate-900" />
                  <span>Liquidación de Pagos & Tarifas de Proyecto</span>
                </h4>
                <p className="text-[11px] text-slate-500">Emisión de cuenta de cobro y liquidación electrónica DIAN</p>
              </div>
              <button onClick={() => setModalLiquidar(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLiquidarNomina} className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
              {/* Selector de Modalidad */}
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalidadPago('PROYECTO')}
                  className={`py-2 px-3 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                    modalidadPago === 'PROYECTO'
                      ? 'bg-[#0F5132] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tarifa por Proyecto (Innovador)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalidadPago('NOMINA_FIJA')}
                  className={`py-2 px-3 rounded-lg font-bold transition flex items-center justify-center gap-1.5 ${
                    modalidadPago === 'NOMINA_FIJA'
                      ? 'bg-[#0F5132] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                  <span>Nómina Laboral Fija</span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Colaborador a Liquidar *
                </label>
                <select
                  value={empleadoSeleccionadoId}
                  onChange={(e) => setEmpleadoSeleccionadoId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold focus:outline-none focus:border-slate-800"
                  required
                >
                  <option value="">-- Selecciona colaborador --</option>
                  {state.empleados.map(e => (
                    <option key={e.id} value={e.id}>
                      {e.nombres} {e.apellidos} - {e.cargo}
                    </option>
                  ))}
                </select>
              </div>

              {/* Si es por Proyecto */}
              {modalidadPago === 'PROYECTO' ? (
                <div className="space-y-3 p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Nombre del Proyecto / Hito *</label>
                    <input
                      type="text"
                      value={nombreProyecto}
                      onChange={(e) => setNombreProyecto(e.target.value)}
                      placeholder="Ej: Desarrollo Módulo Contable / Consultoría Cloud"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Tarifa Acordada a Pagar ($ COP) *</label>
                    <input
                      type="number"
                      min={1}
                      value={tarifaProyecto || ''}
                      onChange={(e) => setTarifaProyecto(Number(e.target.value))}
                      placeholder="Monto en COP de la tarifa"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold text-base"
                      required
                    />
                  </div>

                  <div className="p-3 bg-white rounded-lg border border-emerald-200 flex justify-between items-center font-mono">
                    <span className="font-sans font-bold text-slate-700">Neto a Transferir:</span>
                    <span className="text-lg font-bold text-emerald-700">${Number(tarifaProyecto || 0).toLocaleString('es-CO')} COP</span>
                  </div>
                </div>
              ) : (
                /* Nómina tradicional con novedades */
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Mes *</label>
                      <select
                        value={periodoMes}
                        onChange={(e) => setPeriodoMes(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-bold"
                      >
                        {meses.map((m, idx) => (
                          <option key={idx + 1} value={idx + 1}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Año *</label>
                      <input
                        type="number"
                        value={periodoAnio}
                        onChange={(e) => setPeriodoAnio(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Días Laborados *</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={diasTrabajados}
                      onChange={(e) => setDiasTrabajados(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 font-mono font-bold"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalLiquidar(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white font-bold rounded-lg shadow-sm transition"
                >
                  Confirmar Liquidación & Transmitir CUNE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
