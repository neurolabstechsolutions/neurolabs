import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Search, ShieldAlert, Trash2, UserCheck, UserX } from 'lucide-react';
import { api, fileToDataUrl } from '../lib/api';
import { Role, User } from '../types';

interface UsersPanelProps {
  currentUser: User;
  users: User[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const UsersPanel: React.FC<UsersPanelProps> = ({ currentUser, users, onRefresh, onToast }) => {
  const isAdmin = currentUser.rol === 'admin';
  const [roleTab, setRoleTab] = useState<'estudiante' | 'tutor' | 'admin'>('estudiante');
  const [search, setSearch] = useState('');

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [nombre, setNombre] = useState('');
  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [colegio, setColegio] = useState('');
  const [grado, setGrado] = useState('11°');
  const [especialidad, setEspecialidad] = useState('Matemáticas');
  const [fotoUrl, setFotoUrl] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit modal
  const [editing, setEditing] = useState<User | null>(null);
  const [editPass, setEditPass] = useState('');

  // Season reset
  const [resetText, setResetText] = useState('');
  const [showReset, setShowReset] = useState(false);

  const visibleUsers = useMemo(() => {
    const base = isAdmin ? users.filter((u) => u.rol === roleTab) : users.filter((u) => u.rol === 'estudiante');
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (u) =>
        u.nombre_completo.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.documento || '').toLowerCase().includes(q) ||
        (u.colegio || '').toLowerCase().includes(q)
    );
  }, [users, isAdmin, roleTab, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const targetRol: Role = isAdmin ? roleTab : 'estudiante';
      await api('/users', {
        method: 'POST',
        body: JSON.stringify({
          nombre_completo: nombre,
          documento,
          email,
          telefono,
          colegio,
          grado,
          especialidad: targetRol === 'tutor' ? especialidad : '',
          foto_url: targetRol === 'tutor' ? fotoUrl : '',
          password,
          rol: targetRol,
        }),
      });
      setNombre('');
      setDocumento('');
      setEmail('');
      setTelefono('');
      setColegio('');
      setFotoUrl('');
      setPassword('');
      setShowCreate(false);
      await onRefresh();
      onToast(`${targetRol === 'estudiante' ? 'Estudiante matriculado' : 'Usuario creado'} correctamente.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error creando usuario', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api(`/users/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          ...editing,
          nueva_password: editPass.trim() || undefined,
        }),
      });
      setEditing(null);
      setEditPass('');
      await onRefresh();
      onToast('Datos actualizados.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error actualizando', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEstado = async (u: User) => {
    const next = u.estado === 'activo' ? 'inactivo' : 'activo';
    try {
      await api(`/users/${u.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: next }),
      });
      await onRefresh();
      onToast(`${u.nombre_completo} marcado como ${next}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cambiando estado', 'err');
    }
  };

  const handleDeleteUser = async (u: User) => {
    if (!window.confirm(`¿Eliminar definitivamente a ${u.nombre_completo} y su historial?`)) return;
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' });
      await onRefresh();
      onToast('Usuario eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error eliminando', 'err');
    }
  };

  const handleResetSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ deleted: number }>('/users/reset-season', {
        method: 'POST',
        body: JSON.stringify({ confirmacion: resetText }),
      });
      setResetText('');
      setShowReset(false);
      await onRefresh();
      onToast(`Temporada reiniciada: ${res.deleted} estudiantes eliminados.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Confirmación incorrecta', 'err');
    }
  };

  const exportCsv = () => {
    const headers = ['ID', 'Nombre', 'Documento', 'Correo', 'Teléfono', 'Colegio', 'Grado', 'Rol', 'Estado'];
    const rows = visibleUsers.map((u) =>
      [u.id, u.nombre_completo, u.documento, u.email, u.telefono, u.colegio, u.grado, u.rol, u.estado]
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `puntaje-perfecto-${roleTab}s-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setRoleTab('estudiante')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  roleTab === 'estudiante' ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Estudiantes ({users.filter((u) => u.rol === 'estudiante').length})
              </button>
              <button
                type="button"
                onClick={() => setRoleTab('tutor')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  roleTab === 'tutor' ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tutores ({users.filter((u) => u.rol === 'tutor').length})
              </button>
              <button
                type="button"
                onClick={() => setRoleTab('admin')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  roleTab === 'admin' ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Dirección ({users.filter((u) => u.rol === 'admin').length})
              </button>
            </>
          )}
          {!isAdmin && <span className="text-sm font-bold text-slate-800">Estudiantes matriculados ({visibleUsers.length})</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nombre, documento, colegio..."
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs w-full sm:w-60"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="px-3.5 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {roleTab === 'estudiante' ? 'Matricular estudiante' : roleTab === 'tutor' ? 'Registrar tutor' : 'Agregar directivo'}
            </button>
          )}
        </div>
      </div>

      {isAdmin && showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900">
              {roleTab === 'estudiante'
                ? 'Matricular estudiante — Nueva temporada'
                : roleTab === 'tutor'
                  ? 'Registrar docente / tutor'
                  : 'Registrar directivo'}
            </h3>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-slate-500 hover:text-slate-800">
              Cerrar
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Nombre completo *"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="text"
              placeholder="Documento (TI / CC)"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="email"
              required
              placeholder="Correo electrónico *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="tel"
              placeholder="Teléfono / WhatsApp"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            {roleTab === 'estudiante' ? (
              <>
                <input
                  type="text"
                  placeholder="Colegio / Institución"
                  value={colegio}
                  onChange={(e) => setColegio(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  placeholder="Grado (ej: 11°)"
                  value={grado}
                  onChange={(e) => setGrado(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
              </>
            ) : (
              <input
                type="text"
                placeholder="Especialidad / Área"
                value={especialidad}
                onChange={(e) => setEspecialidad(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            )}
            <input
              type="text"
              required
              minLength={6}
              placeholder="Contraseña inicial (mín. 6) *"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            {roleTab === 'tutor' && (
              <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-3 pt-1">
                <label className="text-xs font-medium text-slate-600">Foto del docente (opcional, ≤ 200 KB):</label>
                <input
                  type="file"
                  accept="image/*"
                  className="w-full sm:w-auto max-w-full text-xs"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (f.size > 210000) {
                      onToast('Usa una foto menor a 200 KB.', 'err');
                      return;
                    }
                    setFotoUrl(await fileToDataUrl(f));
                  }}
                />
                {fotoUrl && (
                  <img src={fotoUrl} alt="Vista previa" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800"
            >
              {saving ? 'Guardando...' : 'Guardar registro'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="pp-table-wrap pp-table-stack" tabIndex={0} role="region" aria-label="Listado de usuarios">
          <table className="text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Nombre</th>
                <th className="py-3 px-4">Documento / Correo</th>
                <th className="py-3 px-4">{roleTab === 'tutor' ? 'Especialidad' : 'Colegio / Grado'}</th>
                <th className="py-3 px-4">Estado</th>
                {isAdmin && <th className="py-3 px-4 text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No hay registros en esta vista todavía.
                  </td>
                </tr>
              )}
              {visibleUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <th className="py-3 px-4 font-semibold text-slate-900">{u.nombre_completo}</th>
                  <td data-label="Contacto" className="py-3 px-4">
                    <div className="text-slate-700 font-medium">{u.email}</div>
                    <div className="text-[11px] text-slate-500">
                      {u.documento ? `Doc: ${u.documento}` : 'Sin doc'} {u.telefono ? `· ${u.telefono}` : ''}
                    </div>
                  </td>
                  <td data-label="Detalle" className="py-3 px-4 text-slate-600">
                    {u.rol === 'tutor' || u.rol === 'admin'
                      ? u.especialidad || 'General'
                      : `${u.colegio || 'Sin colegio'} · ${u.grado || '11°'}`}
                  </td>
                  <td data-label="Estado" className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        u.estado === 'activo' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.estado === 'activo' ? 'Activo' : 'Suspendido'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td data-label="Acciones" className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing({ ...u });
                          setEditPass('');
                        }}
                        className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700"
                        title="Editar datos y clave"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      {u.id !== currentUser.id && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleEstado(u)}
                            className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-slate-700"
                            title={u.estado === 'activo' ? 'Suspender acceso' : 'Reactivar acceso'}
                          >
                            {u.estado === 'activo' ? <UserX className="w-3.5 h-3.5 text-amber-600" /> : <UserCheck className="w-3.5 h-3.5 text-emerald-600" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="p-1.5 rounded-md border border-red-200 hover:bg-red-50 text-red-600"
                            title="Eliminar usuario"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isAdmin && roleTab === 'estudiante' && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Cambio de temporada:</strong> si vas a iniciar una cohorte nueva en blanco, puedes vaciar todos los estudiantes anteriores.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowReset((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              Reiniciar temporada
            </button>
          </div>
          {showReset && (
            <form onSubmit={handleResetSeason} className="mt-3 pt-3 border-t border-amber-200 flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                required
                value={resetText}
                onChange={(e) => setResetText(e.target.value)}
                placeholder="Escribe ELIMINAR TODOS para confirmar"
                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs w-full sm:w-64"
              />
              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 shrink-0">
                Confirmar limpieza
              </button>
            </form>
          )}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Editar usuario</h3>
              <button type="button" onClick={() => setEditing(null)} className="text-xs text-slate-500">
                Cerrar
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={editing.nombre_completo}
                onChange={(e) => setEditing({ ...editing, nombre_completo: e.target.value })}
                placeholder="Nombre completo"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                value={editing.documento}
                onChange={(e) => setEditing({ ...editing, documento: e.target.value })}
                placeholder="Documento"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="email"
                required
                value={editing.email}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                placeholder="Correo"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="tel"
                value={editing.telefono}
                onChange={(e) => setEditing({ ...editing, telefono: e.target.value })}
                placeholder="Teléfono"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                value={editing.colegio}
                onChange={(e) => setEditing({ ...editing, colegio: e.target.value })}
                placeholder="Colegio"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="text"
                value={editing.grado}
                onChange={(e) => setEditing({ ...editing, grado: e.target.value })}
                placeholder="Grado"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <select
                value={editing.estado}
                onChange={(e) => setEditing({ ...editing, estado: e.target.value as 'activo' | 'inactivo' })}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              >
                <option value="activo">Estado: Activo</option>
                <option value="inactivo">Estado: Suspendido</option>
              </select>
              <input
                type="text"
                value={editPass}
                onChange={(e) => setEditPass(e.target.value)}
                placeholder="Nueva contraseña (opcional)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              {editing.rol === 'tutor' && (
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                  <label className="text-xs font-medium text-slate-600">Foto docente (≤ 200 KB):</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full sm:w-auto max-w-full text-xs"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > 210000) {
                        onToast('Usa una foto menor a 200 KB.', 'err');
                        return;
                      }
                      const url = await fileToDataUrl(f);
                      setEditing({ ...editing, foto_url: url });
                    }}
                  />
                  {editing.foto_url && (
                    <img src={editing.foto_url} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold">
                Guardar cambios
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
