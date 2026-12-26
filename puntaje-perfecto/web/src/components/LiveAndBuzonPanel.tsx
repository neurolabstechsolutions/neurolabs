import React, { useEffect, useState } from 'react';
import { Calendar, MessageSquare, Radio, Send, StopCircle, Users } from 'lucide-react';
import { api, extractYoutubeId } from '../lib/api';
import { SUBJECTS } from '../lib/subjects';
import { BuzonItem, ChatMsg, LiveClassItem, User } from '../types';

interface LiveAndBuzonPanelProps {
  mode: 'live' | 'buzon';
  currentUser: User;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const LiveAndBuzonPanel: React.FC<LiveAndBuzonPanelProps> = ({ mode, currentUser, onToast }) => {
  const canBroadcast = currentUser.rol === 'admin' || currentUser.rol === 'tutor';

  // Live state
  const [activeClass, setActiveClass] = useState<LiveClassItem | null>(null);
  const [history, setHistory] = useState<LiveClassItem[]>([]);
  const [conectados, setConectados] = useState(0);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reactions, setReactions] = useState<Array<{ emoji: string; total: number }>>([]);
  const [chatInput, setChatInput] = useState('');

  // Broadcast form
  const [titulo, setTitulo] = useState('');
  const [materia, setMateria] = useState('Matemáticas');
  const [tipoStream, setTipoStream] = useState<'youtube' | 'jitsi' | 'meet' | 'zoom'>('youtube');
  const [linkStream, setLinkStream] = useState('');
  const [descripcion, setDescripcion] = useState('');

  // Buzón state
  const [tutors, setTutors] = useState<User[]>([]);
  const [buzonList, setBuzonList] = useState<BuzonItem[]>([]);
  const [tutorId, setTutorId] = useState<number>(0);
  const [asunto, setAsunto] = useState('');
  const [preguntaMsg, setPreguntaMsg] = useState('');
  const [replyText, setReplyText] = useState<Record<number, string>>({});

  const loadLive = async () => {
    try {
      const res = await api<{
        activeClass: LiveClassItem | null;
        conectados: number;
        messages: ChatMsg[];
        reactions: Array<{ emoji: string; total: number }>;
        history: LiveClassItem[];
      }>('/live/state');
      setActiveClass(res.activeClass);
      setConectados(res.conectados);
      setMessages(res.messages);
      setReactions(res.reactions);
      setHistory(res.history);
    } catch {
      // silent polling error
    }
  };

  const loadBuzon = async () => {
    try {
      const [bRes, tRes] = await Promise.all([
        api<{ messages: BuzonItem[] }>('/buzon'),
        api<{ users: User[] }>('/users?rol=tutores_activos'),
      ]);
      setBuzonList(bRes.messages);
      setTutors(tRes.users);
      if (!tutorId && tRes.users.length > 0) setTutorId(tRes.users[0].id);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando buzón', 'err');
    }
  };

  useEffect(() => {
    if (mode === 'live') {
      loadLive();
      const iv = window.setInterval(loadLive, 4000);
      return () => window.clearInterval(iv);
    }
    loadBuzon();
  }, [mode]);

  useEffect(() => {
    if (mode !== 'live' || !activeClass) return;
    api('/live/ping', { method: 'POST', body: JSON.stringify({ clase_id: activeClass.id }) }).catch(() => {});
    const iv = window.setInterval(() => {
      api('/live/ping', { method: 'POST', body: JSON.stringify({ clase_id: activeClass.id }) }).catch(() => {});
    }, 15000);
    return () => window.clearInterval(iv);
  }, [mode, activeClass?.id]);

  const startLive = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/live/start', {
        method: 'POST',
        body: JSON.stringify({ titulo, materia, tipo_stream: tipoStream, link_stream: linkStream, descripcion }),
      });
      setTitulo('');
      setLinkStream('');
      setDescripcion('');
      await loadLive();
      onToast('Clase en vivo iniciada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error iniciando clase', 'err');
    }
  };

  const stopLive = async () => {
    await api('/live/stop', { method: 'POST' });
    await loadLive();
    onToast('Transmisión finalizada.');
  };

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClass || !chatInput.trim()) return;
    try {
      await api('/live/chat', {
        method: 'POST',
        body: JSON.stringify({ clase_id: activeClass.id, mensaje: chatInput.trim() }),
      });
      setChatInput('');
      await loadLive();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error enviando mensaje', 'err');
    }
  };

  const sendReact = async (emoji: string) => {
    if (!activeClass) return;
    await api('/live/react', { method: 'POST', body: JSON.stringify({ clase_id: activeClass.id, emoji }) });
    await loadLive();
  };

  const sendBuzon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/buzon', {
        method: 'POST',
        body: JSON.stringify({ tutor_id: tutorId, asunto, mensaje: preguntaMsg }),
      });
      setAsunto('');
      setPreguntaMsg('');
      await loadBuzon();
      onToast('Consulta enviada al tutor.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error enviando consulta', 'err');
    }
  };

  const replyBuzon = async (id: number) => {
    const respuesta = (replyText[id] || '').trim();
    if (!respuesta) return;
    try {
      await api(`/buzon/${id}/reply`, { method: 'POST', body: JSON.stringify({ respuesta }) });
      setReplyText((prev) => ({ ...prev, [id]: '' }));
      await loadBuzon();
      onToast('Respuesta enviada.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error respondiendo', 'err');
    }
  };

  if (mode === 'buzon') {
    return (
      <div className="space-y-5 max-w-4xl">
        {currentUser.rol === 'estudiante' && (
          <form onSubmit={sendBuzon} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#1D4ED8]" /> Escribir consulta académica a un tutor
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={tutorId}
                onChange={(e) => setTutorId(Number(e.target.value))}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              >
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre_completo} ({t.especialidad || t.rol})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Asunto (ej: Duda en Simulacro Álgebra)"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <textarea
              required
              rows={3}
              value={preguntaMsg}
              onChange={(e) => setPreguntaMsg(e.target.value)}
              placeholder="Describe tu pregunta..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold">
              Enviar pregunta
            </button>
          </form>
        )}

        <div className="space-y-3">
          {buzonList.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              No hay mensajes en el buzón todavía.
            </div>
          ) : (
            buzonList.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900">{m.asunto}</div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      m.estado === 'respondido' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {m.estado === 'respondido' ? 'Respondido' : 'Pendiente'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {m.estudiante_nombre ? `Estudiante: ${m.estudiante_nombre} · ` : ''}
                  {m.tutor_nombre ? `Tutor: ${m.tutor_nombre} · ` : ''}
                  {m.fecha_creacion}
                </div>
                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg">{m.mensaje}</p>
                {m.respuesta ? (
                  <div className="text-xs text-emerald-950 bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                    <strong>Respuesta:</strong> {m.respuesta}
                  </div>
                ) : (
                  canBroadcast && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={replyText[m.id] || ''}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [m.id]: e.target.value }))}
                        placeholder="Escribir respuesta al estudiante..."
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => replyBuzon(m.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold shrink-0"
                      >
                        Responder
                      </button>
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Live view + calendar history
  const ytId = activeClass && activeClass.tipo_stream === 'youtube' ? extractYoutubeId(activeClass.link_stream) : null;

  return (
    <div className="space-y-5">
      {canBroadcast && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Radio className="w-4 h-4 text-red-600" /> Control de Clase en Vivo
            </h2>
            {activeClass && (
              <button
                type="button"
                onClick={stopLive}
                className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <StopCircle className="w-3.5 h-3.5" /> Finalizar transmisión actual
              </button>
            )}
          </div>

          <form onSubmit={startLive} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Título de la sesión *"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <select value={materia} onChange={(e) => setMateria(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs">
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.label}>{s.label}</option>
              ))}
            </select>
            <select
              value={tipoStream}
              onChange={(e) => setTipoStream(e.target.value as 'youtube' | 'jitsi' | 'meet' | 'zoom')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            >
              <option value="youtube">YouTube Live</option>
              <option value="jitsi">Sala Jitsi Meet</option>
              <option value="meet">Google Meet</option>
              <option value="zoom">Zoom</option>
            </select>
            <input
              type="text"
              required
              value={linkStream}
              onChange={(e) => setLinkStream(e.target.value)}
              placeholder="Enlace YouTube / Jitsi / Meet *"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold sm:col-span-2 lg:col-span-1">
              Iniciar clase en vivo
            </button>
          </form>
        </div>
      )}

      {activeClass ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-600 uppercase">
                  <span className="w-2 h-2 rounded-full bg-red-600" /> En vivo · {activeClass.materia}
                </span>
                <h3 className="font-bold text-base text-slate-900">{activeClass.titulo}</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-mono font-semibold inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> {conectados} conectados
              </span>
            </div>

            {ytId ? (
              <iframe
                title={activeClass.titulo}
                src={`https://www.youtube.com/embed/${ytId}`}
                className="w-full aspect-video rounded-xl border border-slate-200"
                allowFullScreen
              />
            ) : activeClass.tipo_stream === 'jitsi' ? (
              <iframe
                title={activeClass.titulo}
                src={activeClass.link_stream}
                allow="camera; microphone; fullscreen; display-capture"
                className="w-full aspect-video rounded-xl border border-slate-200"
              />
            ) : (
              <div className="p-8 rounded-xl bg-slate-900 text-white text-center space-y-3">
                <p className="text-sm">Esta sesión se transmite en sala externa ({activeClass.tipo_stream.toUpperCase()}).</p>
                <a
                  href={activeClass.link_stream}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold"
                >
                  Abrir sala de clase
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {['👏', '🔥', '💡', '❤️', '👍'].map((emoji) => {
                const cnt = reactions.find((r) => r.emoji === emoji)?.total || 0;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => sendReact(emoji)}
                    className="px-2.5 py-1 rounded-full border border-slate-200 hover:bg-slate-50 text-xs"
                  >
                    {emoji} {cnt > 0 ? <span className="font-mono font-semibold">{cnt}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 flex flex-col h-[360px] sm:h-[460px] min-w-0">
            <h4 className="font-bold text-xs uppercase text-slate-500 pb-2 border-b border-slate-100">Chat de la clase</h4>
            <div className="flex-1 overflow-y-auto space-y-2 py-3">
              {messages.length === 0 && <p className="text-xs text-slate-400">Sin mensajes aún.</p>}
              {messages.map((msg) => (
                <div key={msg.id} className="text-xs p-2 rounded-lg bg-slate-50 break-words">
                  <div className="font-semibold text-slate-900">
                    {msg.nombre_usuario}{' '}
                    <span className="text-[10px] font-normal text-slate-500">({msg.rol_usuario})</span>
                  </div>
                  <div className="text-slate-700 mt-0.5">{msg.mensaje}</div>
                </div>
              ))}
            </div>
            <form onSubmit={sendChat} className="flex gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Escribe en el chat..."
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <button type="submit" className="p-2 rounded-lg bg-[#0F3D7A] text-white shrink-0" aria-label="Enviar">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          No hay una transmisión en vivo activa en este momento.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#1D4ED8]" /> Historial y calendario de sesiones
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">Sin sesiones registradas.</p>
        ) : (
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-100 text-xs">
                <div>
                  <strong>{h.titulo}</strong> · <span className="text-slate-500">{h.materia}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-500">{h.iniciada_en}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${h.estado === 'activo' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                    {h.estado === 'activo' ? 'En vivo' : 'Finalizada'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
