import React, { useEffect, useState } from 'react';
import { BookOpen, Edit3, ExternalLink, FileText, Plus, Trash2 } from 'lucide-react';
import { api, fileToDataUrl } from '../lib/api';
import { SUBJECTS, getSubjectMeta } from '../lib/subjects';
import { DomainItem, ResourceItem, User } from '../types';

interface SubjectsPanelProps {
  currentUser: User;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const SubjectsPanel: React.FC<SubjectsPanelProps> = ({ currentUser, onToast }) => {
  const canEdit = currentUser.rol === 'admin' || currentUser.rol === 'tutor';
  const [activeMod, setActiveMod] = useState('matematicas');
  const [activeDom, setActiveDom] = useState<number>(1);
  const [domains, setDomains] = useState<DomainItem[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit domain form
  const [editingDom, setEditingDom] = useState(false);
  const [domTitle, setDomTitle] = useState('');
  const [domDesc, setDomDesc] = useState('');
  const [domTags, setDomTags] = useState('');

  // Add resource
  const [showAddRes, setShowAddRes] = useState(false);
  const [resTitle, setResTitle] = useState('');
  const [resTipo, setResTipo] = useState<'enlace' | 'archivo'>('enlace');
  const [resUrl, setResUrl] = useState('');
  const [resUnidad, setResUnidad] = useState('Guía Oficial');

  const loadData = async (mod: string) => {
    setLoading(true);
    try {
      const [dRes, rRes] = await Promise.all([
        api<{ domains: DomainItem[] }>(`/domains?modulo=${encodeURIComponent(mod)}`),
        api<{ resources: ResourceItem[] }>(`/resources?modulo=${encodeURIComponent(mod)}`),
      ]);
      setDomains(dRes.domains);
      setResources(rRes.resources);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando áreas', 'err');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(activeMod);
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
          descargable: true,
        }),
      });
      setResTitle('');
      setResUrl('');
      setShowAddRes(false);
      await loadData(activeMod);
      onToast('Material publicado en este dominio.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error publicando recurso', 'err');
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

  return (
    <div className="space-y-5">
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
                ? 'text-white border-transparent'
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
            }`}
            style={activeMod === s.id ? { backgroundColor: s.accent } : undefined}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
            5 Dominios de {meta.label}
          </div>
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
                  active ? 'bg-white border-slate-900 shadow-xs' : 'bg-white/70 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-semibold" style={{ color: meta.accent }}>
                    Dominio 0{num}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {resources.filter((r) => r.dominio_num === num).length} guías
                  </span>
                </div>
                <div className="font-bold text-sm text-slate-900 mt-1">{d?.titulo || `Dominio ${num}`}</div>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{d?.descripcion || ''}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span
                  className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold mb-2"
                  style={{ backgroundColor: meta.softBg, color: meta.accent }}
                >
                  {meta.label} · Dominio {activeDom}
                </span>
                <h2 className="text-xl font-bold text-slate-900">{selectedDom?.titulo || `Dominio ${activeDom}`}</h2>
                <p className="text-sm text-slate-600 mt-1">{selectedDom?.descripcion}</p>
                {selectedDom?.tags && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {selectedDom.tags.split(',').map((t) => (
                      <span key={t} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {t.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={openEditDomain}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddRes((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Subir material
                  </button>
                </div>
              )}
            </div>

            {editingDom && (
              <form onSubmit={saveDomain} className="mt-4 pt-4 border-t border-slate-200 space-y-3">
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
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                    Guardar dominio
                  </button>
                </div>
              </form>
            )}

            {showAddRes && (
              <form onSubmit={createResource} className="mt-4 pt-4 border-t border-slate-200 space-y-3 bg-slate-50 p-4 rounded-xl">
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
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddRes(false)} className="px-3 py-1.5 rounded-lg border bg-white text-xs">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold">
                    Publicar
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
              Materiales de estudio y predicciones
            </h3>
            {loading ? (
              <p className="text-xs text-slate-500">Cargando recursos...</p>
            ) : domResources.length === 0 ? (
              <p className="text-xs text-slate-500">Aún no hay materiales cargados en este dominio.</p>
            ) : (
              <div className="space-y-2.5">
                {domResources.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 hover:border-slate-300"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-xs sm:text-sm text-slate-900 break-words">{r.titulo}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.unidad} · {r.tipo === 'enlace' ? 'Enlace' : 'Documento descargable'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={r.url_recurso}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={r.descargable ? true : undefined}
                        className="flex-1 sm:flex-initial justify-center px-3 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1"
                      >
                        <span>Abrir / Descargar</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => deleteResource(r.id)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          title="Eliminar recurso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
