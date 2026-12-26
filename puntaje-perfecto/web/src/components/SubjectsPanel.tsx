import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { api, fileToDataUrl } from '../lib/api';
import { SUBJECTS, getSubjectMeta } from '../lib/subjects';
import { DomainItem, ResourceItem, User } from '../types';

interface SubjectsPanelProps {
  currentUser: User;
  students?: User[];
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function resolveProtectedEmbedUrl(rawUrl: string): { kind: 'pdf' | 'image' | 'iframe' | 'external_office'; src: string } {
  const lower = rawUrl.toLowerCase();
  if (lower.startsWith('data:image/') || /\.(png|jpe?g|gif|webp)(\?|$)/.test(lower)) {
    return { kind: 'image', src: rawUrl };
  }
  if (lower.startsWith('data:application/pdf') || /\.pdf(\?|$)/.test(lower)) {
    const clean = rawUrl.includes('#') ? rawUrl : `${rawUrl}#toolbar=0&navpanes=0&scrollbar=1`;
    return { kind: 'pdf', src: clean };
  }
  if (/\.docx?(\?|$)/.test(lower)) {
    const abs = rawUrl.startsWith('http') ? rawUrl : `${window.location.origin}${rawUrl}`;
    return {
      kind: 'external_office',
      src: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(abs)}`,
    };
  }
  if (lower.includes('drive.google.com/file/d/')) {
    const m = rawUrl.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
    if (m?.[1]) {
      return { kind: 'iframe', src: `https://drive.google.com/file/d/${m[1]}/preview` };
    }
  }
  return { kind: 'iframe', src: rawUrl };
}

export const SubjectsPanel: React.FC<SubjectsPanelProps> = ({ currentUser, students = [], onToast }) => {
  const canEdit = currentUser.rol === 'admin' || currentUser.rol === 'tutor';
  const [activeMod, setActiveMod] = useState('matematicas');
  const [activeDom, setActiveDom] = useState<number>(1);
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Editar dominio
  const [editingDom, setEditingDom] = useState(false);
  const [domTitle, setDomTitle] = useState('');
  const [domDesc, setDomDesc] = useState('');
  const [domTags, setDomTags] = useState('');

  // Publicar recurso (con protección de descarga y visibilidad)
  const [showAddRes, setShowAddRes] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resTipo, setResTipo] = useState<'enlace' | 'archivo'>('enlace');
  const [resUrl, setResUrl] = useState('');
  const [resUnidad, setResUnidad] = useState('Guía Oficial');
  const [resDescargable, setResDescargable] = useState(false);
  const [resOcultoTodos, setResOcultoTodos] = useState(false);

  // Modal de visibilidad por estudiante
  const [visTarget, setVisTarget] = useState<ResourceItem | null>(null);
  const [visOcultoTodos, setVisOcultoTodos] = useState(false);
  const [visHiddenIds, setVisHiddenIds] = useState<number[]>([]);
  const [savingVis, setSavingVis] = useState(false);

  // Lector protegido dentro del aula (<dialog> nativo)
  const [previewResource, setPreviewResource] = useState<ResourceItem | null>(null);
  const previewDialogRef = useRef<HTMLDialogElement | null>(null);

  const loadData = async (mod: string) => {
    setLoading(true);
    try {
      const [dRes, rRes] = await Promise.all([
        api<{ domains: DomainItem[] }>(`/domains?modulo=${encodeURIComponent(mod)}`),
        api<{ resources: ResourceItem[] }>(`/resources?modulo=${encodeURIComponent(mod)}`),
      ]);
      setDomains(dRes.domains || []);
      setResources(rRes.resources || []);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando áreas', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData(activeMod);
  }, [activeMod]);

  const meta = getSubjectMeta(activeMod);
  const selectedDom = domains.find((d) => d.numero_dominio === activeDom) || domains[0];
  const domResources = resources.filter((r) => r.dominio_num === activeDom || r.dominio_num === 0);

  const openEditDomain = () => {
    if (!selectedDom) return;
    setDomTitle(selectedDom.titulo);
    setDomDesc(selectedDom.descripcion);
    setDomTags(selectedDom.tags);
    setEditingDom(true);
  };

  const saveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/domains/${activeMod}/${activeDom}`, {
        method: 'PUT',
        body: JSON.stringify({ titulo: domTitle, descripcion: domDesc, tags: domTags }),
      });
      setEditingDom(false);
      await loadData(activeMod);
      onToast('Dominio actualizado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando dominio', 'err');
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 1200000) {
      onToast('Archivo mayor a 1.2 MB. Para PDFs pesados usa enlace directo (Drive/URL).', 'err');
      return;
    }
    const url = await fileToDataUrl(f);
    setResUrl(url);
    if (!resTitle) setResTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const createResource = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/resources', {
        method: 'POST',
        body: JSON.stringify({
          titulo: resTitle,
          tipo: resTipo,
          url_recurso: resUrl,
          modulo_id: activeMod,
          dominio_num: activeDom,
          unidad: resUnidad,
          descargable: resDescargable,
          oculto_todos: resOcultoTodos,
        }),
      });
      setResTitle('');
      setResUrl('');
      setResDescargable(false);
      setResOcultoTodos(false);
      setShowAddRes(false);
      await loadData(activeMod);
      onToast(resDescargable ? 'Material descargable publicado.' : 'Material protegido publicado (solo lectura).');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error publicando recurso', 'err');
    }
  };

  const toggleDownloadProtection = async (r: ResourceItem) => {
    const nextDescargable = !Boolean(r.descargable);
    try {
      await api(`/resources/${r.id}`, {
        method: 'PUT',
        body: JSON.stringify({ descargable: nextDescargable }),
      });
      await loadData(activeMod);
      onToast(
        nextDescargable
          ? `"${r.titulo}" ahora permite descarga.`
          : `"${r.titulo}" protegido: solo lectura dentro del aula.`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error actualizando protección', 'err');
    }
  };

  const openVisibilityModal = async (r: ResourceItem) => {
    setVisTarget(r);
    try {
      const res = await api<{ oculto_todos: boolean; estudiantes_ocultos: number[] }>(`/resources/${r.id}/visibility`);
      setVisOcultoTodos(Boolean(res.oculto_todos));
      setVisHiddenIds(res.estudiantes_ocultos || []);
    } catch {
      setVisOcultoTodos(Boolean(r.oculto_todos));
      setVisHiddenIds([]);
    }
  };

  const saveVisibility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visTarget) return;
    setSavingVis(true);
    try {
      await api(`/resources/${visTarget.id}/visibility`, {
        method: 'PUT',
        body: JSON.stringify({
          oculto_todos: visOcultoTodos,
          estudiantes_ocultos: visOcultoTodos ? [] : visHiddenIds,
        }),
      });
      setVisTarget(null);
      await loadData(activeMod);
      onToast('Permisos de visibilidad actualizados.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando visibilidad', 'err');
    } finally {
      setSavingVis(false);
    }
  };

  const deleteResource = async (id: number) => {
    if (!window.confirm('¿Eliminar este material académico?')) return;
    try {
      await api(`/resources/${id}`, { method: 'DELETE' });
      await loadData(activeMod);
      onToast('Material eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error eliminando material', 'err');
    }
  };

  const openProtectedViewer = (r: ResourceItem) => {
    setPreviewResource(r);
    previewDialogRef.current?.showModal();
  };

  const closeProtectedViewer = () => {
    previewDialogRef.current?.close();
    setPreviewResource(null);
  };

  const viewerSpec = previewResource ? resolveProtectedEmbedUrl(previewResource.url_recurso) : null;

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.filter((s) => s.id !== 'general').map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setActiveMod(s.id);
              setActiveDom(1);
              setEditingDom(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
              activeMod === s.id
                ? 'text-white border-transparent shadow-sm'
                : 'bg-white border-[#DCE7F5] text-[#334155] hover:border-[#0F3D7A]'
            }`}
            style={activeMod === s.id ? { backgroundColor: s.accent } : undefined}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs font-bold text-[#0F3D7A] px-1">5 Dominios de {meta.label}</div>
          {[1, 2, 3, 4, 5].map((num) => {
            const d = domains.find((x) => x.numero_dominio === num);
            const active = activeDom === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => {
                  setActiveDom(num);
                  setEditingDom(false);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition ${
                  active
                    ? 'bg-white border-[#0F3D7A] shadow-[0_6px_18px_-12px_rgba(15,61,122,0.28)]'
                    : 'bg-white/75 border-[#DCE7F5] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: meta.accent }}>
                    Dominio 0{num}
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    {resources.filter((r) => r.dominio_num === num).length} guías
                  </span>
                </div>
                <div className="font-bold text-sm text-[#0F172A] mt-1">{d?.titulo || `Dominio ${num}`}</div>
                <p className="text-xs text-[#475569] line-clamp-2 mt-0.5">{d?.descripcion || ''}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white/95 border border-[#DCE7F5] rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold mb-2"
                  style={{ backgroundColor: meta.softBg, color: meta.accent }}
                >
                  {meta.label} · Dominio {activeDom}
                </span>
                <h2 className="text-xl font-bold text-[#0A2540]">{selectedDom?.titulo || `Dominio ${activeDom}`}</h2>
                <p className="text-sm text-[#475569] mt-1">{selectedDom?.descripcion}</p>
                {selectedDom?.tags && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {selectedDom.tags.split(',').map((t) => (
                      <span key={t} className="text-[11px] px-2 py-0.5 rounded bg-[#F4F8FD] text-[#334155]">
                        {t.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openEditDomain}
                    className="px-3 py-1.5 rounded-lg border border-[#CFE0F5] text-xs font-semibold text-[#0F3D7A] hover:bg-[#F4F8FD] inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddRes((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Subir material
                  </button>
                </div>
              )}
            </div>

            {editingDom && (
              <form onSubmit={saveDomain} className="mt-4 pt-4 border-t border-[#E6EEF9] space-y-3">
                <input
                  type="text"
                  required
                  value={domTitle}
                  onChange={(e) => setDomTitle(e.target.value)}
                  placeholder="Título del dominio"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  value={domDesc}
                  onChange={(e) => setDomDesc(e.target.value)}
                  placeholder="Descripción breve"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  value={domTags}
                  onChange={(e) => setDomTags(e.target.value)}
                  placeholder="Temas separados por coma"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingDom(false)} className="px-3 py-1.5 rounded-lg border text-xs">
                    Cancelar
                  </button>
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold">
                    Guardar dominio
                  </button>
                </div>
              </form>
            )}

            {showAddRes && (
              <form onSubmit={createResource} className="mt-4 pt-4 border-t border-[#E6EEF9] space-y-3 bg-[#F4F8FD] p-4 rounded-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Título de la guía o enlace *"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <input
                    type="text"
                    value={resUnidad}
                    onChange={(e) => setResUnidad(e.target.value)}
                    placeholder="Unidad / Carpeta"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  />
                  <select
                    value={resTipo}
                    onChange={(e) => setResTipo(e.target.value as 'enlace' | 'archivo')}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="enlace">Enlace externo (Drive / PDF / Web)</option>
                    <option value="archivo">Subir archivo ligero (PDF / Imagen ≤ 1.2 MB)</option>
                  </select>
                  {resTipo === 'enlace' ? (
                    <input
                      type="url"
                      required
                      value={resUrl}
                      onChange={(e) => setResUrl(e.target.value)}
                      placeholder="https://..."
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                    />
                  ) : (
                    <input type="file" onChange={handleFileSelect} className="w-full max-w-full min-w-0 text-xs" accept=".pdf,image/*" />
                  )}
                </div>

                {/* Controles de Derechos de Autor y Visibilidad */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white border border-[#CFE0F5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!resDescargable}
                      onChange={(e) => setResDescargable(!e.target.checked)}
                      className="mt-0.5"
                    />
                    <span className="text-xs">
                      <strong className="text-[#0F3D7A] block">Proteger material (Solo lectura)</strong>
                      <span className="text-[#475569]">El estudiante solo lo lee dentro del aula, sin botón de descarga.</span>
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white border border-[#CFE0F5] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resOcultoTodos}
                      onChange={(e) => setResOcultoTodos(e.target.checked)}
                      className="mt-0.5"
                    />
                    <span className="text-xs">
                      <strong className="text-[#0F3D7A] block">Mantener oculto por ahora</strong>
                      <span className="text-[#475569]">Solo visible para Dirección y Docentes hasta que decidas mostrarlo.</span>
                    </span>
                  </label>
                </div>

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddRes(false)} className="px-3 py-1.5 rounded-lg border bg-white text-xs">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold">
                    Publicar material
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Lista limpia de materiales con control de protección y visibilidad */}
          <div className="bg-white/95 border border-[#DCE7F5] rounded-xl p-5">
            <h3 className="font-bold text-sm text-[#0A2540] mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#0F3D7A]" />
              Materiales de estudio y predicciones
            </h3>
            {loading ? (
              <p className="text-xs text-[#475569]">Cargando recursos...</p>
            ) : domResources.length === 0 ? (
              <p className="text-xs text-[#475569]">Aún no hay materiales visibles en este dominio.</p>
            ) : (
              <div className="divide-y divide-[#E6EEF9]">
                {domResources.map((r) => {
                  const isDownloadable = Boolean(r.descargable);
                  const isHiddenAll = Boolean(r.oculto_todos);
                  const hiddenCount = Number(r.ocultos_count || 0);
                  return (
                    <div
                      key={r.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                        <div className="w-9 h-9 rounded-lg bg-[#EAF2FC] text-[#0F3D7A] flex items-center justify-center shrink-0">
                          {isDownloadable ? <FileText className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="font-semibold text-xs sm:text-sm text-[#0F172A] break-words">{r.titulo}</div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569]">
                            <span>{r.unidad}</span>
                            <span>·</span>
                            {isDownloadable ? (
                              <span className="text-emerald-700 font-semibold">Descarga permitida</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[#0F3D7A] font-semibold">
                                <ShieldCheck className="w-3 h-3" /> Protegido · Solo lectura
                              </span>
                            )}
                            {canEdit && isHiddenAll && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">
                                Oculto a estudiantes
                              </span>
                            )}
                            {canEdit && !isHiddenAll && hiddenCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                                Oculto a {hiddenCount} est.
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openProtectedViewer(r)}
                          className="px-3 py-1.5 rounded-lg border border-[#CFE0F5] bg-white text-[#0F3D7A] text-xs font-semibold hover:bg-[#EAF2FC] inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isDownloadable ? 'Ver' : 'Leer en aula'}</span>
                        </button>

                        {(isDownloadable || canEdit) && (
                          <a
                            href={r.url_recurso}
                            target="_blank"
                            rel="noopener noreferrer"
                            download={isDownloadable ? true : undefined}
                            className="px-3 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isDownloadable ? 'Descargar' : 'Original (Admin)'}</span>
                          </a>
                        )}

                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => toggleDownloadProtection(r)}
                              className={`p-1.5 rounded-lg border text-xs ${
                                isDownloadable
                                  ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                  : 'border-[#CFE0F5] text-[#0F3D7A] bg-[#EAF2FC]'
                              }`}
                              title={
                                isDownloadable
                                  ? 'Proteger material (quitar descarga a estudiantes)'
                                  : 'Permitir descarga a estudiantes'
                              }
                            >
                              {isDownloadable ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => openVisibilityModal(r)}
                              className={`p-1.5 rounded-lg border text-xs ${
                                isHiddenAll || hiddenCount > 0
                                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                                  : 'border-[#DCE7F5] text-[#475569] hover:bg-[#F4F8FD]'
                              }`}
                              title="Controlar quién puede ver este material"
                            >
                              {isHiddenAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteResource(r.id)}
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                              title="Eliminar recurso"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Visibilidad por Estudiante (Dirección / Docentes) */}
      {visTarget && canEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={saveVisibility}
            className="bg-white rounded-2xl border border-[#CFE0F5] shadow-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-base text-[#0A2540]">Visibilidad del material</h3>
                <p className="text-xs text-[#475569] mt-0.5">{visTarget.titulo}</p>
              </div>
              <button type="button" onClick={() => setVisTarget(null)} className="p-1 text-[#475569]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F4F8FD] border border-[#CFE0F5] cursor-pointer">
              <input
                type="checkbox"
                checked={visOcultoTodos}
                onChange={(e) => setVisOcultoTodos(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-xs">
                <strong className="text-[#0F3D7A] block">Ocultar para todos los estudiantes</strong>
                <span className="text-[#475569]">Ningún estudiante verá este archivo hasta que desmarques esta opción.</span>
              </span>
            </label>

            {!visOcultoTodos && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#0F172A]">
                  Ocultar solo a estudiantes específicos (marca a quienes NO deben verlo):
                </div>
                {students.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No hay estudiantes matriculados aún.</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto border border-[#DCE7F5] rounded-xl p-3 space-y-1.5 text-xs">
                    {students.map((st) => (
                      <label key={st.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visHiddenIds.includes(st.id)}
                          onChange={(e) =>
                            setVisHiddenIds((prev) =>
                              e.target.checked ? [...prev, st.id] : prev.filter((x) => x !== st.id)
                            )
                          }
                        />
                        <span>{st.nombre_completo}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setVisTarget(null)} className="px-4 py-2 rounded-lg border text-xs font-semibold">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingVis}
                className="px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold"
              >
                {savingVis ? 'Guardando…' : 'Guardar visibilidad'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Visor Protegido de Solo Lectura en el Aula (<dialog> modal) */}
      <dialog
        ref={previewDialogRef}
        className="pp-modal"
        style={{ maxInlineSize: 'min(64rem, calc(100dvw - 1.5rem))' }}
        aria-labelledby="viewer-title"
        onClose={() => setPreviewResource(null)}
      >
        {previewResource && viewerSpec && (
          <div
            className="bg-white border border-[#CFE0F5] rounded-2xl shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden select-none"
            onContextMenu={(e) => {
              if (!previewResource.descargable && !canEdit) e.preventDefault();
            }}
          >
            <div className="px-4 sm:px-5 py-3 border-b border-[#DCE7F5] bg-[#F4F8FD] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {!previewResource.descargable && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F3D7A] text-white text-[11px] font-semibold">
                      <Lock className="w-3 h-3" /> Protegido · Propiedad Puntaje Perfecto
                    </span>
                  )}
                </div>
                <h2 id="viewer-title" className="font-bold text-sm sm:text-base text-[#0A2540] mt-1">
                  {previewResource.titulo}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeProtectedViewer}
                className="px-3 py-1.5 rounded-lg border border-[#CFE0F5] bg-white text-xs font-semibold text-[#0F3D7A] inline-flex items-center gap-1"
              >
                <X className="w-4 h-4" /> Cerrar
              </button>
            </div>

            <div className="relative flex-1 bg-slate-100 min-h-[60dvh] overflow-auto">
              {/* Marca de agua institucional discreta sobre material protegido */}
              {!previewResource.descargable && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center opacity-[0.07] rotate-[-18deg] text-center p-6"
                >
                  <div className="font-bold text-xl sm:text-3xl text-[#0F3D7A]">
                    Puntaje Perfecto · {currentUser.nombre_completo}
                  </div>
                </div>
              )}

              {viewerSpec.kind === 'image' ? (
                <div className="p-4 flex items-center justify-center">
                  <img
                    src={viewerSpec.src}
                    alt={previewResource.titulo}
                    draggable={false}
                    className="max-w-full max-h-[75dvh] object-contain rounded-lg shadow"
                  />
                </div>
              ) : (
                <iframe
                  title={previewResource.titulo}
                  src={viewerSpec.src}
                  className="w-full h-[72dvh] border-0"
                />
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
};
