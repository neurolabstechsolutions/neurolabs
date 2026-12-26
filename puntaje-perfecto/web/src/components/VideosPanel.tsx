import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, Lock, Play, Plus, Trash2 } from 'lucide-react';
import { api, extractYoutubeId } from '../lib/api';
import { SUBJECTS, getSubjectMeta } from '../lib/subjects';
import { User, VideoItem } from '../types';

interface VideosPanelProps {
  currentUser: User;
  students: User[];
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const VideosPanel: React.FC<VideosPanelProps> = ({ currentUser, students, onToast }) => {
  const canEdit = currentUser.rol === 'admin' || currentUser.rol === 'tutor';
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [filterMod, setFilterMod] = useState<string>('ALL');
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [trackingRows, setTrackingRows] = useState<Array<{ nombre_completo: string; email: string; cantidad_vistas: number; tiempo_navegacion: number; completado: number; ultima_vista: string }>>([]);

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [modulo, setModulo] = useState('matematicas');
  const [semana, setSemana] = useState('Semana 1');
  const [tipoVideo, setTipoVideo] = useState<'youtube' | 'vimeo' | 'directo'>('youtube');
  const [urlArchivo, setUrlArchivo] = useState('');
  const [duracion, setDuracion] = useState(30);
  const [acceso, setAcceso] = useState<'todos' | 'restringido'>('todos');
  const [allowedIds, setAllowedIds] = useState<number[]>([]);

  const loadVideos = async () => {
    try {
      const res = await api<{ videos: VideoItem[] }>('/videos');
      setVideos(res.videos);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando videoteca', 'err');
    }
  };

  useEffect(() => {
    loadVideos();
  }, []);

  // Watch progress ping while a video is open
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
      setTrackingRows(res.views);
    } catch {
      setTrackingRows([]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/videos', {
        method: 'POST',
        body: JSON.stringify({
          titulo,
          modulo,
          semana,
          tipo_video: tipoVideo,
          url_archivo: urlArchivo,
          duracion_estimada: duracion,
          acceso,
          estudiantes_permitidos: acceso === 'restringido' ? allowedIds : [],
        }),
      });
      setTitulo('');
      setUrlArchivo('');
      setShowCreate(false);
      await loadVideos();
      onToast('Videoclase publicada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error publicando video', 'err');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Eliminar esta videoclase?')) return;
    try {
      await api(`/videos/${id}`, { method: 'DELETE' });
      if (selectedVideo?.id === id) setSelectedVideo(null);
      await loadVideos();
      onToast('Video eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error eliminando video', 'err');
    }
  };

  const filtered = filterMod === 'ALL' ? videos : videos.filter((v) => v.modulo === filterMod);

  const renderPlayer = (v: VideoItem) => {
    if (v.tipo_video === 'youtube') {
      const ytId = extractYoutubeId(v.url_archivo);
      if (ytId) {
        return (
          <iframe
            title={v.titulo}
            src={`https://www.youtube.com/embed/${ytId}`}
            className="w-full aspect-video rounded-xl border border-slate-200"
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
            className="w-full aspect-video rounded-xl border border-slate-200"
            allowFullScreen
          />
        );
      }
    }
    return <video controls src={v.url_archivo} className="w-full aspect-video rounded-xl bg-black" />;
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterMod('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              filterMod === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Todas ({videos.length})
          </button>
          {SUBJECTS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setFilterMod(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                filterMod === s.id ? 'text-white' : 'bg-slate-100 text-slate-700'
              }`}
              style={filterMod === s.id ? { backgroundColor: s.accent } : undefined}
            >
              {s.label}
            </button>
          ))}
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Nueva videoclase
          </button>
        )}
      </div>

      {canEdit && showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-blue-200 rounded-xl p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-900">Publicar clase grabada</h3>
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
                <option key={s.id} value={s.id}>{s.label}</option>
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
            <button type="button" onClick={() => setShowCreate(false)} className="px-3 py-1.5 rounded-lg border text-xs">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold">
              Guardar videoclase
            </button>
          </div>
        </form>
      )}

      {selectedVideo && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#1D4ED8]">{selectedVideo.semana}</span>
              <h2 className="text-lg font-bold text-slate-900">{selectedVideo.titulo}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVideo(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold"
            >
              Cerrar reproductor
            </button>
          </div>
          {renderPlayer(selectedVideo)}

          {canEdit && trackingRows.length > 0 && (
            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Seguimiento de visualizaciones</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {trackingRows.map((tr, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-semibold text-slate-900">{tr.nombre_completo}</div>
                    <div className="text-slate-500">
                      {tr.cantidad_vistas} vistas · {Math.round(tr.tiempo_navegacion / 60)} min ·{' '}
                      {tr.completado ? 'Completado' : 'En curso'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="max-w-5xl bg-white border border-[#DCE7F5] rounded-xl divide-y divide-[#E6EEF9] overflow-hidden">
        {filtered.length === 0 && (
          <div className="p-6 text-center text-xs text-[#475569]">No hay videoclases publicadas en esta área todavía.</div>
        )}
        {filtered.map((v) => {
          const meta = getSubjectMeta(v.modulo);
          return (
            <article key={v.id} className="px-4 sm:px-5 py-3.5 hover:bg-[#F8FBFF] transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2 py-0.5 rounded text-[11px] font-semibold"
                    style={{ backgroundColor: meta.softBg, color: meta.accent }}
                  >
                    {meta.label}
                  </span>
                  <span className="text-[11px] text-[#64748B]">{v.semana}</span>
                  {v.duracion_estimada > 0 && <span className="text-[11px] text-[#64748B]">· {v.duracion_estimada} min</span>}
                  {v.acceso === 'restringido' && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium">
                      <Lock className="w-3 h-3" /> Selectivo
                    </span>
                  )}
                  {v.completado ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Completado
                    </span>
                  ) : null}
                </div>
                <h3 className="font-semibold text-sm text-[#0F172A] break-words">{v.titulo}</h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedVideo(v);
                    if (canEdit) openTracking(v);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Reproducir
                </button>
                {canEdit && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVideo(v);
                        openTracking(v);
                      }}
                      className="p-1.5 rounded-lg border border-[#DCE7F5] text-[#475569] hover:bg-[#EAF2FC]"
                      title="Ver seguimiento"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(v.id)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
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
    </div>
  );
};
