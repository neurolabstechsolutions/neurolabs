import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Edit2, Play, Plus, Trash2, Users } from 'lucide-react';
import { api, fileToDataUrl } from '../lib/api';
import { SUBJECTS, getSubjectMeta } from '../lib/subjects';
import { QuizItem, QuizQuestion, QuizSubmissionResult, User } from '../types';

interface QuizzesPanelProps {
  currentUser: User;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

const emptyQuestion = (): QuizQuestion => ({
  pregunta: '',
  opcion_a: '',
  opcion_b: '',
  opcion_c: '',
  opcion_d: '',
  respuesta_correcta: 'A',
  valor_pregunta: 2.0,
  imagen_url: '',
});

export const QuizzesPanel: React.FC<QuizzesPanelProps> = ({ currentUser, onToast }) => {
  const canManage = currentUser.rol === 'admin' || currentUser.rol === 'tutor';
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [mode, setMode] = useState<'list' | 'build' | 'take' | 'result' | 'admin_results'>('list');

  // Builder state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [qTitle, setQTitle] = useState('');
  const [qMod, setQMod] = useState('matematicas');
  const [qTime, setQTime] = useState(60);
  const [qMaxInt, setQMaxInt] = useState(3);
  const [questions, setQuestions] = useState<QuizQuestion[]>([emptyQuestion()]);

  // Runner state
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [runnerQuestions, setRunnerQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [lastResult, setLastResult] = useState<QuizSubmissionResult | null>(null);

  // Admin results table
  const [quizResults, setQuizResults] = useState<Array<{ id: number; nombre_completo: string; email: string; colegio: string; puntaje: number; puntaje_icfes: number; intento_num: number; tiempo_empleado: string; fecha_realizacion: string }>>([]);

  const loadQuizzes = async () => {
    try {
      const res = await api<{ quizzes: QuizItem[] }>('/quizzes');
      setQuizzes(res.quizzes);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando simulacros', 'err');
    }
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  // Countdown timer during quiz attempt
  useEffect(() => {
    if (mode !== 'take' || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          handleSubmitAttempt();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [mode, activeQuiz?.id]);

  const startCreate = () => {
    setEditingId(null);
    setQTitle('');
    setQMod('matematicas');
    setQTime(60);
    setQMaxInt(3);
    setQuestions([emptyQuestion()]);
    setMode('build');
  };

  const startEdit = async (q: QuizItem) => {
    try {
      const res = await api<{ quiz: QuizItem; preguntas: QuizQuestion[] }>(`/quizzes/${q.id}`);
      setEditingId(q.id);
      setQTitle(res.quiz.titulo);
      setQMod(res.quiz.modulo);
      setQTime(res.quiz.tiempo_limite);
      setQMaxInt(res.quiz.max_intentos || 3);
      setQuestions(res.preguntas.length ? res.preguntas : [emptyQuestion()]);
      setMode('build');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando simulacro', 'err');
    }
  };

  const saveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        titulo: qTitle,
        modulo: qMod,
        tiempo_limite: qTime,
        max_intentos: qMaxInt,
        preguntas: questions,
      };
      if (editingId) {
        await api(`/quizzes/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        onToast('Simulacro actualizado.');
      } else {
        await api('/quizzes', { method: 'POST', body: JSON.stringify(payload) });
        onToast('Simulacro creado.');
      }
      setMode('list');
      await loadQuizzes();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error guardando simulacro', 'err');
    }
  };

  const deleteQuiz = async (id: number) => {
    if (!window.confirm('¿Eliminar este simulacro y sus resultados?')) return;
    try {
      await api(`/quizzes/${id}`, { method: 'DELETE' });
      await loadQuizzes();
      onToast('Simulacro eliminado.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error eliminando simulacro', 'err');
    }
  };

  const startAttempt = async (q: QuizItem) => {
    try {
      const res = await api<{ quiz: QuizItem; preguntas: QuizQuestion[]; misIntentos: number }>(`/quizzes/${q.id}`);
      if (res.misIntentos >= (res.quiz.max_intentos || 3) && currentUser.rol === 'estudiante') {
        onToast(`Agotaste los ${res.quiz.max_intentos || 3} intentos permitidos.`, 'err');
        return;
      }
      setActiveQuiz(res.quiz);
      setRunnerQuestions(res.preguntas);
      setAnswers({});
      setSecondsLeft((res.quiz.tiempo_limite || 60) * 60);
      setStartedAt(Date.now());
      setMode('take');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'No se pudo iniciar', 'err');
    }
  };

  const handleSubmitAttempt = async () => {
    if (!activeQuiz) return;
    const elapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');
    try {
      const res = await api<{ resultado: QuizSubmissionResult }>(`/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ respuestas: answers, tiempo_empleado: `${mm}:${ss}` }),
      });
      setLastResult(res.resultado);
      setMode('result');
      await loadQuizzes();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error calificando simulacro', 'err');
    }
  };

  const viewQuizResults = async (q: QuizItem) => {
    try {
      const res = await api<{ results: typeof quizResults }>(`/quizzes/${q.id}/results`);
      setActiveQuiz(q);
      setQuizResults(res.results);
      setMode('admin_results');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Error cargando resultados', 'err');
    }
  };

  if (mode === 'build') {
    return (
      <form onSubmit={saveQuiz} className="space-y-5 max-w-4xl">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-slate-900">
              {editingId ? 'Editar simulacro ICFES' : 'Diseñador de simulacros ICFES'}
            </h2>
            <button type="button" onClick={() => setMode('list')} className="text-xs font-semibold text-slate-500">
              Volver a lista
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              placeholder="Título del simulacro *"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:col-span-2"
            />
            <select value={qMod} onChange={(e) => setQMod(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs">
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={5}
                max={300}
                value={qTime}
                onChange={(e) => setQTime(Number(e.target.value))}
                title="Minutos"
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <input
                type="number"
                min={1}
                max={10}
                value={qMaxInt}
                onChange={(e) => setQMaxInt(Number(e.target.value))}
                title="Intentos máx."
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          </div>
        </div>

        {questions.map((q, idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-xs px-2.5 py-1 rounded bg-blue-50 text-[#1D4ED8]">Pregunta #{idx + 1}</span>
              <div className="flex items-center gap-2">
                <select
                  value={q.valor_pregunta}
                  onChange={(e) =>
                    setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, valor_pregunta: Number(e.target.value) } : it)))
                  }
                  className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900"
                >
                  <option value={2.0}>Peso: 2.0 pts</option>
                  <option value={3.0}>Peso: 3.0 pts (Alta)</option>
                </select>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded border border-red-200 text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <textarea
              required
              rows={2}
              value={q.pregunta}
              onChange={(e) => setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, pregunta: e.target.value } : it)))}
              placeholder="Enunciado de la pregunta..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
            />

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-slate-600">Imagen opcional (≤ 250 KB):</label>
              <input
                type="file"
                accept="image/*"
                className="w-full max-w-full min-w-0 text-xs"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 260000) {
                    onToast('Usa una imagen comprimida menor a 250 KB.', 'err');
                    return;
                  }
                  const dataUrl = await fileToDataUrl(f);
                  setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, imagen_url: dataUrl } : it)));
                }}
              />
              {q.imagen_url && (
                <button
                  type="button"
                  onClick={() => setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, imagen_url: '' } : it)))}
                  className="text-xs text-red-600 underline"
                >
                  Quitar imagen
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                const key = `opcion_${letter.toLowerCase()}` as keyof QuizQuestion;
                return (
                  <input
                    key={letter}
                    type="text"
                    required
                    value={String(q[key] || '')}
                    onChange={(e) =>
                      setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: e.target.value } : it)))
                    }
                    placeholder={`Opción ${letter})`}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">Respuesta correcta:</span>
              {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => prev.map((it, i) => (i === idx ? { ...it, respuesta_correcta: letter } : it)))
                  }
                  className={`px-3 py-1 rounded-md text-xs font-bold border ${
                    q.respuesta_correcta === letter
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Agregar otra pregunta
          </button>
          <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold hover:bg-blue-800">
            Guardar simulacro ({questions.length} preguntas)
          </button>
        </div>
      </form>
    );
  }

  if (mode === 'take' && activeQuiz) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = String(secondsLeft % 60).padStart(2, '0');
    return (
      <div className="space-y-5 max-w-3xl">
        <div className="sticky top-16 z-20 bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div>
            <h2 className="font-bold text-sm sm:text-base text-slate-900">{activeQuiz.titulo}</h2>
            <div className="text-xs text-slate-500">
              Respondidas: {Object.keys(answers).length} de {runnerQuestions.length}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-mono text-xs font-bold inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {mins}:{secs}
            </span>
            <button type="button" onClick={() => setMode('list')} className="text-xs text-slate-500 hover:text-slate-900">
              Salir
            </button>
          </div>
        </div>

        {runnerQuestions.map((q, idx) => (
          <div key={q.id || idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="font-bold text-[#1D4ED8]">Pregunta {idx + 1}</span>
              <span className="font-mono">{q.valor_pregunta} pts</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 leading-relaxed whitespace-pre-line">{q.pregunta}</p>
            {q.imagen_url && (
              <img src={q.imagen_url} alt={`Gráfico pregunta ${idx + 1}`} className="max-h-72 rounded-lg border border-slate-200" />
            )}
            <div className="grid grid-cols-1 gap-2 pt-1">
              {(['A', 'B', 'C', 'D'] as const).map((letter) => {
                const text = String(q[`opcion_${letter.toLowerCase()}` as keyof QuizQuestion] || '');
                const selected = answers[String(q.id)] === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [String(q.id)]: letter }))}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition ${
                      selected
                        ? 'border-[#1D4ED8] bg-blue-50 text-blue-950 font-semibold'
                        : 'border-slate-200 hover:border-slate-400 text-slate-700'
                    }`}
                  >
                    <strong className="mr-2">{letter})</strong>
                    {text}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={handleSubmitAttempt}
          className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-sm"
        >
          Finalizar y calificar simulacro
        </button>
      </div>
    );
  }

  if (mode === 'result' && lastResult) {
    return (
      <div className="max-w-2xl space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {lastResult.quiz_titulo} · Intento {lastResult.intento_num} de {lastResult.max_intentos}
            </div>
            <div className="text-5xl font-extrabold font-mono text-[#1D4ED8] mt-2">
              {Math.round(lastResult.puntaje)}
              <span className="text-xl text-slate-400">/100</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs">
            <div className="p-3 rounded-xl bg-blue-50">
              <div className="text-slate-500">Equivalente ICFES</div>
              <div className="text-lg font-extrabold font-mono text-[#1D4ED8]">{lastResult.puntaje_icfes}</div>
              <div className="text-[10px] text-slate-500">Peso ×{lastResult.peso_mod}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-slate-500">Aciertos</div>
              <div className="text-lg font-extrabold font-mono text-slate-900">
                {lastResult.aciertos}/{lastResult.total_preguntas}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50">
              <div className="text-slate-500">Tiempo</div>
              <div className="text-lg font-extrabold font-mono text-slate-900">{lastResult.tiempo_empleado}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMode('list')}
            className="px-5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
          >
            Volver a Simulacros
          </button>
        </div>

        {lastResult.incorrectas.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Preguntas para repasar ({lastResult.incorrectas.length})</h3>
            {lastResult.incorrectas.map((err, i) => (
              <div key={i} className="p-3.5 rounded-lg bg-red-50/70 border border-red-200 text-xs space-y-1">
                <div className="font-semibold text-slate-900">{i + 1}. {err.pregunta}</div>
                <div className="text-red-700">Tu respuesta: {err.tu_respuesta}</div>
                <div className="text-emerald-700 font-semibold">Correcta: Opción {err.correcta}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'admin_results' && activeQuiz) {
    return (
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-sm text-slate-900">Resultados — {activeQuiz.titulo}</h2>
            <p className="text-xs text-slate-500">{quizResults.length} intentos registrados</p>
          </div>
          <div className="flex gap-2 no-print">
            <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border text-xs font-semibold">
              Imprimir PDF
            </button>
            <button type="button" onClick={() => setMode('list')} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">
              Volver
            </button>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="pp-table-wrap pp-table-stack">
            <table className="text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Estudiante</th>
                  <th className="py-3 px-4">Colegio</th>
                  <th className="py-3 px-4">Intento</th>
                  <th className="py-3 px-4">Puntaje</th>
                  <th className="py-3 px-4">ICFES</th>
                  <th className="py-3 px-4">Tiempo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quizResults.map((r) => (
                  <tr key={r.id}>
                    <th className="py-3 px-4 font-semibold text-slate-900">{r.nombre_completo}</th>
                    <td data-label="Colegio" className="py-3 px-4 text-slate-600">{r.colegio || '—'}</td>
                    <td data-label="Intento" className="py-3 px-4 font-mono">#{r.intento_num}</td>
                    <td data-label="Puntaje" className="py-3 px-4 font-mono font-bold text-[#1D4ED8]">{r.puntaje}/100</td>
                    <td data-label="ICFES" className="py-3 px-4 font-mono">{r.puntaje_icfes}</td>
                    <td data-label="Tiempo" className="py-3 px-4 font-mono">{r.tiempo_empleado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="pb-4 border-b border-[#DCE7F5] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-[#0A2540]">Banco de Simulacros ICFES</h2>
          <p className="text-xs text-[#475569]">Hasta 3 intentos por evaluación con ponderación automática por materia.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={startCreate}
            className="px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold hover:bg-[#0B2E5E] inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Crear simulacro
          </button>
        )}
      </div>

      {quizzes.length === 0 ? (
        <div className="bg-white border border-[#DCE7F5] rounded-xl p-8 text-center text-xs text-[#475569]">
          No hay simulacros creados todavía para esta temporada.
        </div>
      ) : (
        <div className="bg-white border border-[#DCE7F5] rounded-xl divide-y divide-[#E6EEF9] overflow-hidden">
          {quizzes.map((q) => {
            const meta = getSubjectMeta(q.modulo);
            const exhausted = currentUser.rol === 'estudiante' && q.mis_intentos >= (q.max_intentos || 3);
            return (
              <article key={q.id} className="px-4 sm:px-5 py-3.5 hover:bg-[#F8FBFF] transition flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="px-2 py-0.5 rounded text-[11px] font-semibold"
                      style={{ backgroundColor: meta.softBg, color: meta.accent }}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[11px] text-[#64748B]">{q.tiempo_limite} min</span>
                    <span className="text-[11px] text-[#64748B]">· {q.total_preguntas} preguntas</span>
                    <span className="text-[11px] text-[#64748B]">
                      · Intentos: {q.mis_intentos}/{q.max_intentos || 3}
                    </span>
                    {q.mi_mejor_puntaje !== null && (
                      <span className="text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Mejor: {Math.round(q.mi_mejor_puntaje)}
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-sm text-[#0F172A] break-words">{q.titulo}</h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={exhausted}
                    onClick={() => startAttempt(q)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {exhausted ? 'Intentos agotados' : 'Presentar'}
                  </button>

                  {canManage && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => viewQuizResults(q)}
                        className="p-1.5 rounded-lg border border-[#DCE7F5] text-[#475569] hover:bg-[#EAF2FC]"
                        title="Ver resultados"
                      >
                        <Users className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="p-1.5 rounded-lg border border-[#DCE7F5] text-[#475569] hover:bg-[#EAF2FC]"
                        title="Editar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteQuiz(q.id)}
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
      )}
    </div>
  );
};
