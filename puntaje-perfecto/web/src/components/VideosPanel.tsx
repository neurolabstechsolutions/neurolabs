import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Play,
  Plus,
  Search,
  Shield,
  Trash2,
  Video,
} from 'lucide-react';
import { api, extractYoutubeId } from '../lib/api';
import { SUBJECTS, getSubjectMeta } from '../lib/subjects';
import { User, VideoItem } from '../types';

interface WeekRule {
  modulo: string;
  semana: string;
  acceso: 'todos' | 'restringido';
  estudiantes_permitidos_json: string;
}

interface VideosPanelProps {
  currentUser: User;
  students: User[];
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const VideosPanel: React.FC<VideosPanelProps> = ({ currentUser, students, onToast }) => {
  const canEdit = currentUser.rol === 'admin' || currentUser.rol === 'tutor';
  const isAdmin = currentUser.rol === 'admin';

  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [weekAccess, setWeekAccess] = useState<WeekRule[]>([]);
  const [filterMod, setFilterMod] = useState<string>('ALL');
  const [filterWeek, setFilterWeek] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [trackingRows, setTrackingRows] = useState<
    Array<{
      nombre_completo: string;
      email: string;
      colegio?: string;
      cantidad_vistas: number;
      tiempo_navegacion: number;
      completado: number;
      ultima_vista: string;
    }>
  >([]);

  // Crear / Editar videoclase
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [titulo, setTitulo] = useState('');
  const [modulo, setModulo] = useState('matematicas');
  const [semana, setSemana] = useState('Semana 1');
  const [tipoVideo, setTipoVideo] = useState<'youtube' | 'vimeo' | 'directo'>('youtube');
  const [urlArchivo, setUrlArchivo] = useState('');
  const [duracion, setDuracion] = useState(30);
  const [orden, setOrden] = useState(1);
  const [acceso, setAcceso] = useState<'todos' | 'restringido'>('todos');
  const [allowedIds, setAllowedIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);

  // Control de acceso por semana (Admin)
  const [showWeekModal, setShowWeekModal] = useState(false);
  const [wkMod, setWkMod] = useState('matematicas');
  const [wkSem, setWkSem] = useState('Semana 1');
  const [wkAcceso, setWkAcceso] = useState<'todos' | 'restringido'>('todos');
  const [wkAllowedIds, setWkAllowedIds] = useState<number[]>([]);

  const loadVideos = async () => {
    try {
      const res = await api<{ videos: VideoItem[]; weekAccess?: WeekRule[] }>('/videos');
      setVideos(res.videos || []);
      setWeekAccess(res.weekAccess || []);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando videoteca', 'err');
    }
  };

  useEffect(() => {
    void loadVideos();
  }, []);

  // Seguimiento de tiempo visto cada 15s mientras el reproductor está abierto
  useEffect(() => {
    if (!selectedVideo) return;
    api(`/videos/${selectedVideo.id}/view`, { method: 'POST' }).catch(() => {});
    const timer = window.setInterval(() => {
      api(`/videos/${selectedVideo.id}/ping`, {
        method: 'POST',
        body: JSON.stringify({ segundos: 15 }),
      }).catch(() => {});
    }, 15000);
    return () => window.clearInterval(timer);
  }, [selectedVideo?.id]);

  const openTracking = async (v: VideoItem) => {
    try {
      const res = await api<{ views: typeof trackingRows }>(`/videos/${v.id}/tracking`);
      setTrackingRows(res.views || []);
    } catch {
      setTrackingRows([]);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitulo('');
    setModulo('matematicas');
    setSemana('Semana 1');
    setTipoVideo('youtube');
    setUrlArchivo('');
    setDuracion(30);
    setOrden(videos.length + 1);
    setAcceso('todos');
    setAllowedIds([]);
  };

  const openCreate = () => {
    resetForm();
    setShowWeekModal(false);
    setShowForm(true);
  };

  const openEdit = (v: VideoItem) => {
    setEditingId(v.id);
    setTitulo(v.titulo);
    setModulo(v.modulo);
    setSemana(v.semana);
    setTipoVideo(v.tipo_video);
    setUrlArchivo(v.url_archivo);
    setDuracion(v.duracion_estimada || 30);
    setOrden(v.orden || 1);
    setAcceso(v.acceso);
    try {
      setAllowedIds(JSON.parse(v.estudiantes_permitidos_json || '[]') as number[]);
    } catch {
      setAllowedIds([]);
    }
    setShowWeekModal(false);
    setShowForm(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        titulo,
        modulo,
        semana,
        tipo_video: tipoVideo,
        url_archivo: urlArchivo,
        duracion_estimada: duracion,
        orden,
        acceso,
        estudiantes_permitidos: acceso === 'restringido' ? allowedIds : [],
      };
      if (editingId) {
        await api(`/videos/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('Videoclase actualizada.');
      } else {
        await api('/videos', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('Videoclase publicada.');
      }
      setShowForm(false);
      resetForm();
      await loadVideos();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando video', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEstado = async (v: VideoItem) => {
    const next = v.estado === 'activo' ? 'inactivo' : 'activo';
    try {
      await api(`/videos/${v.id}`, {
        method: 'PUT',
        body: JSON.stringify({ estado: next }),
      });
      await loadVideos();
      onToast(next === 'activo' ? 'Clase visible para estudiantes.' : 'Clase ocultada temporalmente.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cambiando visibilidad', 'err');
    }
  };

  const handleMarkComplete = async (v: VideoItem) => {
    try {
      await api(`/videos/${v.id}/ping`, {
        method: 'POST',
        body: JSON.stringify({ segundos: 0, completado: true }),
      });
      setSelectedVideo((prev) => (prev && prev.id === v.id ? { ...prev, completado: 1 } : prev));
      await loadVideos();
      onToast('Videoclase marcada como completada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo actualizar progreso', 'err');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Eliminar esta videoclase y su registro de visualizaciones?')) return;
    try {
      await api(`/videos/${id}`, { method: 'DELETE' });
      if (selectedVideo?.id === id) setSelectedVideo(null);
      await loadVideos();
      onToast('Video eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error eliminando video', 'err');
    }
  };

  const handleSaveWeekAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/videos/week-access', {
        method: 'PUT',
        body: JSON.stringify({
          modulo: wkMod,
          semana: wkSem,
          acceso: wkAcceso,
          estudiantes_permitidos: wkAcceso === 'restringido' ? wkAllowedIds : [],
        }),
      });
      setShowWeekModal(false);
      await loadVideos();
      onToast(`Acceso actualizado para ${wkSem}.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando acceso semanal', 'err');
    }
  };

  // Semanas disponibles según filtro de materia
  const availableWeeks = useMemo(() => {
    const base = filterMod === 'ALL' ? videos : videos.filter((v) => v.modulo === filterMod);
    return Array.from(new Set(base.map((v) => v.semana).filter(Boolean)));
  }, [videos, filterMod]);

  // Filtrado por materia, semana y búsqueda
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      if (filterMod !== 'ALL' && v.modulo !== filterMod) return false;
      if (filterWeek !== 'ALL' && v.semana !== filterWeek) return false;
      if (q && !v.titulo.toLowerCase().includes(q) && !v.semana.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [videos, filterMod, filterWeek, search]);

  // Agrupar por Semana (estructura ordenada de la PHP original sin tarjetas rígidas)
  const groupedByWeek = useMemo(() => {
    const map = new Map<string, VideoItem[]>();
    for (const v of filtered) {
      const key = v.semana || 'General';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(v);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const completedCount = useMemo(() => videos.filter((v) => Boolean(v.completado)).length, [videos]);
  const progressPct = videos.length > 0 ? Math.round((completedCount / videos.length) * 100) : 0;

  const renderPlayer = (v: VideoItem) => {
    if (v.tipo_video === 'youtube') {
      const ytId = extractYoutubeId(v.url_archivo);
      if (ytId) {
        return (
          <iframe
            title={v.titulo}
            src={`https://www.youtube.com/embed/${ytId}`}
            className="w-full aspect-video rounded-xl"
            allowFullScreen
          />
        );
      }
    }
    if (v.tipo_video === 'vimeo') {
      const match = v.url_archivo.match(/vimeo\.com\/(\d+)/);
      if (match?.[1]) {
        return (
          <iframe
            title={v.titulo}
            src={`https://player.vimeo.com/video/${match[1]}`}
            className="w-full aspect-video rounded-xl"
            allowFullScreen
          />
        );
      }
    }
    return <video controls src={v.url_archivo} className="w-full aspect-video rounded-xl bg-black" />;
  };

  const getVideoThumb = (v: VideoItem): string | null => {
    if (v.tipo_video === 'youtube') {
      const ytId = extractYoutubeId(v.url_archivo);
      if (ytId) return `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`;
    }
    return null;
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Cabecera limpia y progreso general */}
      <div className="pb-4 border-b border-[#DCE7F5] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <h2 className="text-lg font-bold text-[#0A2540]">Videoteca por Semanas</h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
            <span>
              <strong className="text-[#0F3D7A] tabular-nums">{videos.length}</strong> clases disponibles
            </span>
            <span>·</span>
            <span>
              <strong className="text-[#0F3D7A] tabular-nums">{completedCount}</strong> completadas ({progressPct}%)
            </span>
          </div>
          {videos.length > 0 && (
            <div className="w-56 max-w-full h-1.5 rounded-full bg-[#DCE7F5] overflow-hidden mt-1">
              <div className="h-full bg-[#0F3D7A] transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          )}
        </div>

        {canEdit && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setShowWeekModal((x) => !x);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#CFE0F5] bg-white text-[#0F3D7A] text-xs font-semibold hover:bg-[#EAF2FC] inline-flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" /> Acceso por semana
              </button>
            )}
            <button
              type="button"
              onClick={showForm ? () => setShowForm(false) : openCreate}
              className="px-3.5 py-2 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Nueva videoclase
            </button>
          </div>
        )}
      </div>

      {/* Filtros: Materia + Semana + Buscador (sin caja contenedora pesada) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFilterMod('ALL');
              setFilterWeek('ALL');
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              filterMod === 'ALL' ? 'bg-[#0F3D7A] text-white' : 'bg-white/80 text-[#334155] hover:bg-white'
            }`}
          >
            Todas ({videos.length})
          </button>
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setFilterMod(s.id);
                setFilterWeek('ALL');
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                filterMod === s.id ? 'text-white' : 'bg-white/80 text-[#334155] hover:bg-white'
              }`}
              style={filterMod === s.id ? { backgroundColor: s.accent } : undefined}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar clase o tema..."
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#CFE0F5] bg-white text-xs text-[#0F172A] focus:border-[#0F3D7A] focus:outline-none"
            />
          </div>

          <select
            value={filterWeek}
            onChange={(e) => setFilterWeek(e.target.value)}
            aria-label="Filtrar por semana"
            className="px-3 py-2 rounded-lg border border-[#CFE0F5] bg-white text-xs text-[#0F172A]"
          >
            <option value="ALL">Todas las semanas ({availableWeeks.length})</option>
            {availableWeeks.map((wk) => (
              <option key={wk} value={wk}>
                {wk}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Formulario Crear / Editar videoclase */}
      {canEdit && showForm && (
        <form onSubmit={handleSaveVideo} className="bg-white/95 border border-[#CFE0F5] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#0A2540]">
              {editingId ? 'Editar videoclase' : 'Publicar clase grabada'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-[#475569] hover:text-[#0F3D7A]">
              Cerrar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título de la clase *"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select value={modulo} onChange={(e) => setModulo(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs">
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={semana}
              onChange={(e) => setSemana(e.target.value)}
              placeholder="Semana (ej: Semana 1)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={tipoVideo}
              onChange={(e) => setTipoVideo(e.target.value as 'youtube' | 'vimeo' | 'directo')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            >
              <option value="youtube">YouTube (Recomendado)</option>
              <option value="vimeo">Vimeo</option>
              <option value="directo">Archivo MP4 directo (/materiales/... o URL)</option>
            </select>
            <input
              type="text"
              required
              value={urlArchivo}
              onChange={(e) => setUrlArchivo(e.target.value)}
              placeholder="URL del video *"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:col-span-2"
            />
            <input
              type="number"
              min={1}
              value={duracion}
              onChange={(e) => setDuracion(Number(e.target.value))}
              placeholder="Duración (min)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <input
              type="number"
              min={0}
              value={orden}
              onChange={(e) => setOrden(Number(e.target.value))}
              placeholder="Orden de aparición"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={acceso}
              onChange={(e) => setAcceso(e.target.value as 'todos' | 'restringido')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            >
              <option value="todos">Acceso: Todos los estudiantes activos</option>
              <option value="restringido">Acceso restringido por lista</option>
            </select>
          </div>

          {acceso === 'restringido' && students.length > 0 && (
            <div className="border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {students.map((st) => (
                <label key={st.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={allowedIds.includes(st.id)}
                    onChange={(e) =>
                      setAllowedIds((prev) => (e.target.checked ? [...prev, st.id] : prev.filter((x) => x !== st.id)))
                    }
                  />
                  <span>{st.nombre_completo}</span>
                </label>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-3 py-1.5 rounded-lg border text-xs">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="px-4 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold">
              {saving ? 'Guardando…' : editingId ? 'Actualizar clase' : 'Publicar videoclase'}
            </button>
          </div>
        </form>
      )}

      {/* Control de Acceso por Semana (Admin) */}
      {isAdmin && showWeekModal && (
        <form onSubmit={handleSaveWeekAccess} className="bg-white/95 border border-[#CFE0F5] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#0A2540]">Control de acceso por semana</h3>
            <button type="button" onClick={() => setShowWeekModal(false)} className="text-xs text-[#475569]">
              Cerrar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={wkMod} onChange={(e) => setWkMod(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs">
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={wkSem}
              onChange={(e) => setWkSem(e.target.value)}
              placeholder="Semana exacta (ej: Semana 1)"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select
              value={wkAcceso}
              onChange={(e) => setWkAcceso(e.target.value as 'todos' | 'restringido')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            >
              <option value="todos">Abierta a todos</option>
              <option value="restringido">Restringida por estudiante</option>
            </select>
          </div>

          {wkAcceso === 'restringido' && students.length > 0 && (
            <div className="border border-slate-200 rounded-lg p-3 max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {students.map((st) => (
                <label key={st.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={wkAllowedIds.includes(st.id)}
                    onChange={(e) =>
                      setWkAllowedIds((prev) => (e.target.checked ? [...prev, st.id] : prev.filter((x) => x !== st.id)))
                    }
                  />
                  <span>{st.nombre_completo}</span>
                </label>
              ))}
            </div>
          )}

          {weekAccess.length > 0 && (
            <div className="text-xs text-[#475569] flex flex-wrap gap-2">
              <span className="font-semibold text-[#0F3D7A]">Reglas vigentes:</span>
              {weekAccess.map((r, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-[#EAF2FC] text-[#0F3D7A]">
                  {getSubjectMeta(r.modulo).label} · {r.semana}: {r.acceso === 'restringido' ? 'Restringido' : 'Todos'}
                </span>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold">
              Guardar regla semanal
            </button>
          </div>
        </form>
      )}

      {/* Reproductor Activo + Seguimiento */}
      {selectedVideo && (
        <div className="pb-6 border-b border-[#DCE7F5] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-semibold text-[#1558B0]">
                {getSubjectMeta(selectedVideo.modulo).label} · {selectedVideo.semana}
              </span>
              <h3 className="text-lg font-bold text-[#0A2540] break-words">{selectedVideo.titulo}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!selectedVideo.completado && (
                <button
                  type="button"
                  onClick={() => handleMarkComplete(selectedVideo)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Marcar completada
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="px-3 py-1.5 rounded-lg border border-[#CFE0F5] bg-white text-xs font-semibold text-[#0F3D7A]"
              >
                Cerrar reproductor
              </button>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden shadow-[0_14px_30px_-14px_rgba(15,61,122,0.28)] bg-black">
            {renderPlayer(selectedVideo)}
          </div>

          {canEdit && (
            <div className="pt-2 space-y-2">
              <h4 className="text-xs font-bold text-[#0F3D7A]">Seguimiento de estudiantes ({trackingRows.length})</h4>
              {trackingRows.length === 0 ? (
                <p className="text-xs text-[#64748B]">Ningún estudiante ha reproducido esta clase todavía.</p>
              ) : (
                <div className="bg-white/95 border border-[#DCE7F5] rounded-xl overflow-hidden">
                  <div className="pp-table-wrap pp-table-stack">
                    <table className="text-left text-xs">
                      <thead className="bg-[#F4F8FD] border-b border-[#DCE7F5] text-[#475569] text-[11px]">
                        <tr>
                          <th className="py-2.5 px-4">Estudiante</th>
                          <th className="py-2.5 px-4">Vistas</th>
                          <th className="py-2.5 px-4">Tiempo</th>
                          <th className="py-2.5 px-4">Estado</th>
                          <th className="py-2.5 px-4">Última vista</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6EEF9]">
                        {trackingRows.map((tr, i) => (
                          <tr key={i}>
                            <th className="py-2.5 px-4 font-semibold text-[#0F172A]">{tr.nombre_completo}</th>
                            <td data-label="Vistas" className="py-2.5 px-4 tabular-nums">{tr.cantidad_vistas}</td>
                            <td data-label="Tiempo" className="py-2.5 px-4 tabular-nums">{Math.round(tr.tiempo_navegacion / 60)} min</td>
                            <td data-label="Estado" className="py-2.5 px-4">
                              <span className={tr.completado ? 'text-emerald-700 font-semibold' : 'text-[#475569]'}>
                                {tr.completado ? 'Completado' : 'En curso'}
                              </span>
                            </td>
                            <td data-label="Última vista" className="py-2.5 px-4 text-[#64748B]">{tr.ultima_vista}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Listado organizado por semanas — estructura de tarjeta sin cajas rígidas visibles */}
      {groupedByWeek.length === 0 ? (
        <div className="py-10 text-center text-sm text-[#475569]">
          No hay videoclases para los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-7">
          {groupedByWeek.map(([weekLabel, items]) => {
            const restrictedRule = weekAccess.find(
              (r) => r.semana === weekLabel && r.acceso === 'restringido' && (filterMod === 'ALL' || r.modulo === filterMod)
            );
            return (
              <section key={weekLabel} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DCE7F5]">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-[#0F3D7A]">{weekLabel}</h3>
                    <span className="text-xs text-[#64748B]">({items.length} {items.length === 1 ? 'clase' : 'clases'})</span>
                  </div>
                  {restrictedRule && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                      <Lock className="w-3 h-3" /> Semana restringida
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[#DCE7F5]/75">
                  {items.map((v) => {
                    const meta = getSubjectMeta(v.modulo);
                    const thumb = getVideoThumb(v);
                    const isPlaying = selectedVideo?.id === v.id;
                    return (
                      <article
                        key={v.id}
                        className={`py-3.5 px-2 sm:px-3 rounded-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isPlaying ? 'bg-white/95 shadow-[0_8px_22px_-14px_rgba(15,61,122,0.25)]' : 'hover:bg-white/70'
                        }`}
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          {/* Miniatura / icono visual tipo tarjeta integrada */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVideo(v);
                              if (canEdit) void openTracking(v);
                            }}
                            aria-label={`Reproducir ${v.titulo}`}
                            className="relative w-24 sm:w-28 aspect-video rounded-lg overflow-hidden bg-[#EAF2FC] text-[#0F3D7A] flex items-center justify-center shrink-0 group"
                          >
                            {thumb ? (
                              <img src={thumb} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Video className="w-6 h-6 text-[#1558B0]" aria-hidden="true" />
                            )}
                            <span className="absolute inset-0 bg-[#0F3D7A]/20 group-hover:bg-[#0F3D7A]/35 transition flex items-center justify-center">
                              <span className="w-8 h-8 rounded-full bg-white/95 text-[#0F3D7A] flex items-center justify-center shadow">
                                <Play className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                              </span>
                            </span>
                          </button>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="px-2 py-0.5 rounded text-[11px] font-semibold"
                                style={{ backgroundColor: meta.softBg, color: meta.accent }}
                              >
                                {meta.label}
                              </span>
                              {v.duracion_estimada > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                                  <Clock className="w-3 h-3" aria-hidden="true" /> {v.duracion_estimada} min
                                </span>
                              )}
                              {v.acceso === 'restringido' && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium">
                                  <Lock className="w-3 h-3" /> Selectivo
                                </span>
                              )}
                              {v.estado === 'inactivo' && (
                                <span className="text-[11px] text-rose-700 font-semibold">Oculta</span>
                              )}
                              {v.completado ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Completado
                                </span>
                              ) : null}
                            </div>

                            <h4 className="font-semibold text-sm sm:text-[0.9375rem] text-[#0F172A] break-words">
                              {v.titulo}
                            </h4>
                            <div className="text-[11px] text-[#64748B]">
                              {v.tutor_nombre ? `Docente: ${v.tutor_nombre}` : 'Clase del programa Saber 11°'}
                              {v.cantidad_vistas ? ` · Vista ${v.cantidad_vistas} ${v.cantidad_vistas === 1 ? 'vez' : 'veces'}` : ''}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedVideo(v);
                              if (canEdit) void openTracking(v);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                          >
                            <Play className="w-3.5 h-3.5" /> Ver clase
                          </button>

                          {canEdit && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedVideo(v);
                                  void openTracking(v);
                                }}
                                className="p-1.5 rounded-lg border border-[#DCE7F5] bg-white text-[#475569] hover:text-[#0F3D7A]"
                                title="Ver seguimiento"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(v)}
                                className="p-1.5 rounded-lg border border-[#DCE7F5] bg-white text-[#475569] hover:text-[#0F3D7A]"
                                title="Editar videoclase"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleEstado(v)}
                                className="p-1.5 rounded-lg border border-[#DCE7F5] bg-white text-[#475569] hover:text-[#0F3D7A]"
                                title={v.estado === 'activo' ? 'Ocultar a estudiantes' : 'Mostrar a estudiantes'}
                              >
                                {v.estado === 'activo' ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5 text-emerald-700" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(v.id)}
                                className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
