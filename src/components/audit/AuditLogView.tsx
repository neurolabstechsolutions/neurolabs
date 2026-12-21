import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Users, 
  History, 
  Search, 
  Plus, 
  Lock, 
  UserCheck, 
  UserX, 
  CheckCircle2, 
  AlertCircle,
  X,
  FileText,
  KeyRound
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { RolUsuario, Usuario } from '../../types';

export const AuditLogView: React.FC = () => {
  const { state, guardarUsuario, eliminarUsuario } = useAppStore();
  const [tabActiva, setTabActiva] = useState<'AUDITORIA' | 'USUARIOS'>('AUDITORIA');
  const [busqueda, setBusqueda] = useState('');
  const [filtroModulo, setFiltroModulo] = useState<string>('TODOS');

  // Modal Usuario
  const [modalUsuarioAbierto, setModalUsuarioAbierto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<Usuario | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<RolUsuario>('AUXILIAR');

  const modulosDisponibles = ['TODOS', 'SISTEMA', 'FACTURACIÓN', 'NÓMINA', 'RADIAN', 'CONTABILIDAD', 'TESORERÍA', 'INVENTARIOS', 'USUARIOS'];

  const logsFiltrados = state.auditoriaLogs.filter(log => {
    const coincideTexto = 
      log.detalle.toLowerCase().includes(busqueda.toLowerCase()) ||
      log.usuarioNombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      log.modulo.toLowerCase().includes(busqueda.toLowerCase());

    const coincideModulo = filtroModulo === 'TODOS' || log.modulo === filtroModulo;
    return coincideTexto && coincideModulo;
  });

  const abrirCrearUsuario = () => {
    setUsuarioEditando(null);
    setUsername('');
    setPassword('finanzas123');
    setNombreCompleto('');
    setEmail('');
    setRol('AUXILIAR');
    setModalUsuarioAbierto(true);
  };

  const abrirEditarUsuario = (u: Usuario) => {
    setUsuarioEditando(u);
    setUsername(u.username);
    setPassword(u.password || '');
    setNombreCompleto(u.nombreCompleto);
    setEmail(u.email);
    setRol(u.rol);
    setModalUsuarioAbierto(true);
  };

  const handleGuardarUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !nombreCompleto) return;

    guardarUsuario({
      id: usuarioEditando ? usuarioEditando.id : `usr-${Date.now()}`,
      username,
      password: password || 'finanzas123',
      nombreCompleto,
      email: email || `${username}@neurolabs.co`,
      rol,
      activo: usuarioEditando ? usuarioEditando.activo : true,
      ultimoIngreso: usuarioEditando?.ultimoIngreso || 'Nunca',
    });

    setModalUsuarioAbierto(false);
  };

  return (
    <div className="space-y-6">
      {/* Selector de Pestañas */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTabActiva('AUDITORIA')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              tabActiva === 'AUDITORIA'
                ? 'bg-[#0F5132] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            Bitácora de Auditoría Inalterable ({state.auditoriaLogs.length})
          </button>

          <button
            onClick={() => setTabActiva('USUARIOS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              tabActiva === 'USUARIOS'
                ? 'bg-[#0F5132] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            Usuarios & Roles de Acceso ({state.usuarios.length})
          </button>
        </div>

        {tabActiva === 'USUARIOS' && (
          <button
            onClick={abrirCrearUsuario}
            className="px-4 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Crear Nuevo Usuario
          </button>
        )}
      </div>

      {/* PESTAÑA 1: BITÁCORA DE AUDITORÍA */}
      {tabActiva === 'AUDITORIA' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar en la bitácora..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:border-slate-800"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              <span className="text-xs font-bold text-slate-500 mr-1 shrink-0">Módulo:</span>
              {modulosDisponibles.map(m => (
                <button
                  key={m}
                  onClick={() => setFiltroModulo(m)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition shrink-0 ${
                    filtroModulo === m
                      ? 'bg-[#0F5132] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Fecha y Hora</th>
                    <th className="py-3 px-4">Usuario</th>
                    <th className="py-3 px-4">Rol</th>
                    <th className="py-3 px-4">Módulo</th>
                    <th className="py-3 px-4 text-center">Acción</th>
                    <th className="py-3 px-4">Detalle de la Operación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        No hay registros que coincidan con la búsqueda.
                      </td>
                    </tr>
                  ) : (
                    logsFiltrados.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap text-[11px]">
                          {log.timestamp}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {log.usuarioNombre}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {log.usuarioRol}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {log.modulo}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold font-mono bg-slate-100 text-slate-800 border border-slate-200">
                            {log.accion}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-800 font-medium">
                          {log.detalle}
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

      {/* PESTAÑA 2: USUARIOS Y ROLES */}
      {tabActiva === 'USUARIOS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {state.usuarios.map((usr) => (
              <div key={usr.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold flex items-center justify-center text-sm">
                      {usr.nombreCompleto.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-xs">{usr.nombreCompleto}</h4>
                      <p className="text-[11px] text-slate-400 font-mono">@{usr.username}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    usr.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                  }`}>
                    {usr.activo ? 'Activo' : 'Inactivo'}
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Rol Asignado:</span>
                    <span className="font-bold text-slate-900 font-mono">{usr.rol}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Email:</span>
                    <span className="text-slate-800 truncate max-w-[140px]">{usr.email}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Último Acceso:</span>
                    <span className="text-slate-600 font-mono text-[10px]">{usr.ultimoIngreso || 'N/A'}</span>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    onClick={() => abrirEditarUsuario(usr)}
                    className="px-3 py-1 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-semibold text-slate-700 transition"
                  >
                    Editar
                  </button>
                  {usr.rol !== 'ADMIN' && (
                    <button
                      onClick={() => {
                        if (confirm(`¿Eliminar usuario ${usr.nombreCompleto}?`)) {
                          eliminarUsuario(usr.id);
                        }
                      }}
                      className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Matriz de Permisos por Rol */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
              Matriz Oficial de Permisos según Perfil
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Módulo / Capacidad</th>
                    <th className="py-2.5 px-3 text-center">ADMIN</th>
                    <th className="py-2.5 px-3 text-center">CONTADOR</th>
                    <th className="py-2.5 px-3 text-center">AUXILIAR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  <tr>
                    <td className="py-2 px-3 font-sans font-medium text-slate-800">Facturación & Notas DIAN</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-slate-600">Crear / Emitir</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans font-medium text-slate-800">Cierre Anual & Formularios 300 / 350</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-slate-400">Sin acceso</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans font-medium text-slate-800">Conciliación Bancaria & Tesorería</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-slate-600">Recibos Caja</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-sans font-medium text-slate-800">Configuración DIAN & Firma Digital</td>
                    <td className="py-2 px-3 text-center text-emerald-600 font-bold">Total</td>
                    <td className="py-2 px-3 text-center text-slate-400">Solo Lectura</td>
                    <td className="py-2 px-3 text-center text-slate-400">Sin acceso</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Crear / Editar Usuario */}
      {modalUsuarioAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-slate-800" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  {usuarioEditando ? 'Editar Usuario del Sistema' : 'Crear Nuevo Usuario'}
                </h3>
              </div>
              <button onClick={() => setModalUsuarioAbierto(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarUsuario} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  required
                  placeholder="Ej: Laura Restrepo C.P."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Nombre de Usuario (Login) *
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
                  required
                  placeholder="Ej: lrestrepo"
                  autoComplete="username"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Contraseña de Acceso *
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••••••"
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Correo Electrónico Corporativo
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@neurolabs.co"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Rol de Acceso al ERP *
                </label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as RolUsuario)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:border-slate-800 font-bold"
                >
                  <option value="ADMIN">ADMIN - Control Total & Configuración</option>
                  <option value="CONTADOR">CONTADOR - Estados Financieros, Cierre & Declaraciones</option>
                  <option value="AUXILIAR">AUXILIAR - Facturación, Recibos de Caja & Compras</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalUsuarioAbierto(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg text-xs font-bold transition shadow-sm"
                >
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
