import React, { useEffect, useState } from 'react';
import { BarChart3, Clock, Printer, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import { getSubjectMeta } from '../lib/subjects';
import { User } from '../types';

interface ReportsAndRankingPanelProps {
  tab: 'ranking' | 'notas' | 'analiticas';
  currentUser: User;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export const ReportsAndRankingPanel: React.FC<ReportsAndRankingPanelProps> = ({ tab, currentUser, onToast }) => {
  const [ranking, setRanking] = useState<Array<{ id: number; nombre_completo: string; colegio: string; promedio: number; icfes_acumulado: number; simulacros_completados: number }>>([]);
  const [myResults, setMyResults] = useState<Array<{ id: number; quiz_titulo: string; modulo: string; puntaje: number; puntaje_icfes: number; aciertos: number; total_preguntas: number; intento_num: number; tiempo_empleado: string; fecha_realizacion: string }>>([]);
  const [analytics, setAnalytics] = useState<{
    summary: { estudiantes_activos: number; estudiantes_totales: number; tutores_totales: number; quizzes_totales: number; intentos_totales: number; promedio_global: number };
    timeLeaderboard: Array<{ id: number; nombre_completo: string; colegio: string; total_segundos: number }>;
    recentAttempts: Array<{ id: number; nombre_completo: string; quiz_titulo: string; modulo: string; puntaje: number; puntaje_icfes: number; intento_num: number; fecha_realizacion: string }>;
    studentMetrics: Array<{ id: number; nombre_completo: string; documento: string; email: string; colegio: string; grado: string; estado: string; quizzes_hechos: number; promedio_puntaje: number }>;
  } | null>(null);

  useEffect(() => {
    if (tab === 'ranking') {
      api<{ ranking: typeof ranking }>('/ranking')
        .then((r) => setRanking(r.ranking))
        .catch((e) => onToast(e.message, 'err'));
    } else if (tab === 'notas') {
      api<{ results: typeof myResults }>('/results/my')
        .then((r) => setMyResults(r.results))
        .catch((e) => onToast(e.message, 'err'));
    } else if (tab === 'analiticas' && (currentUser.rol === 'admin' || currentUser.rol === 'tutor')) {
      api<NonNullable<typeof analytics>>('/analytics/summary')
        .then((r) => setAnalytics(r))
        .catch((e) => onToast(e.message, 'err'));
    }
  }, [tab]);

  if (tab === 'ranking') {
    const top3 = ranking.slice(0, 3);
    return (
      <div className="space-y-5">
        <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-amber-300 uppercase tracking-wider">Salón de la Fama</div>
            <h2 className="text-2xl font-extrabold mt-1">Mejores Promedios de la Temporada</h2>
          </div>
          <Trophy className="w-10 h-10 text-amber-400" />
        </div>

        {top3.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {top3.map((r, i) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 text-center">
                <div className="text-xs font-bold uppercase text-amber-600">Puesto #{i + 1}</div>
                <div className="font-bold text-base text-slate-900 mt-1">{r.nombre_completo}</div>
                <div className="text-xs text-slate-500">{r.colegio || 'Puntaje Perfecto'}</div>
                <div className="text-3xl font-extrabold font-mono text-[#1D4ED8] mt-3">{r.promedio}/100</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {r.simulacros_completados} simulacros · {r.icfes_acumulado} pts ICFES
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="pp-table-wrap pp-table-stack">
            <table className="text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Estudiante</th>
                  <th className="py-3 px-4">Colegio</th>
                  <th className="py-3 px-4">Simulacros</th>
                  <th className="py-3 px-4">Promedio</th>
                  <th className="py-3 px-4">ICFES Acum.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ranking.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      El ranking se activará cuando los estudiantes presenten su primer simulacro.
                    </td>
                  </tr>
                )}
                {ranking.map((r, i) => (
                  <tr key={r.id}>
                    <th className="py-3 px-4 font-mono">#{i + 1}</th>
                    <td data-label="Estudiante" className="py-3 px-4 font-semibold text-slate-900">{r.nombre_completo}</td>
                    <td data-label="Colegio" className="py-3 px-4 text-slate-600">{r.colegio || '—'}</td>
                    <td data-label="Simulacros" className="py-3 px-4 font-mono">{r.simulacros_completados}</td>
                    <td data-label="Promedio" className="py-3 px-4 font-mono font-bold text-[#1D4ED8]">{r.promedio}/100</td>
                    <td data-label="ICFES" className="py-3 px-4 font-mono">{r.icfes_acumulado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (tab === 'notas') {
    const recent = [...myResults].reverse();
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="font-bold text-sm text-slate-900 mb-3">Evolución de Puntajes</h2>
          {myResults.length === 0 ? (
            <p className="text-xs text-slate-500">Aún no has presentado simulacros.</p>
          ) : (
            <div
              className="flex items-end gap-2 h-40 pt-4 pb-2 border-b border-slate-200 overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Gráfico de evolución de puntajes"
            >
              {myResults.map((r) => (
                <div key={r.id} className="flex-1 flex flex-col items-center gap-1 min-w-[44px] shrink-0">
                  <span className="text-[10px] font-mono font-bold text-[#1D4ED8]">{Math.round(r.puntaje)}</span>
                  <div
                    className="w-full max-w-[36px] rounded-t-md bg-[#1D4ED8]"
                    style={{ height: `${Math.max(8, Math.round(r.puntaje))}%` }}
                    title={`${r.quiz_titulo}: ${r.puntaje}/100`}
                  />
                  <span className="text-[10px] text-slate-500 truncate max-w-[64px]">{r.quiz_titulo}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="pp-table-wrap pp-table-stack">
            <table className="text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                <tr>
                  <th className="py-3 px-4">Simulacro</th>
                  <th className="py-3 px-4">Área</th>
                  <th className="py-3 px-4">Intento</th>
                  <th className="py-3 px-4">Puntaje</th>
                  <th className="py-3 px-4">ICFES</th>
                  <th className="py-3 px-4">Aciertos</th>
                  <th className="py-3 px-4">Tiempo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((r) => (
                  <tr key={r.id}>
                    <th className="py-3 px-4 font-semibold text-slate-900">{r.quiz_titulo}</th>
                    <td data-label="Área" className="py-3 px-4">{getSubjectMeta(r.modulo).label}</td>
                    <td data-label="Intento" className="py-3 px-4 font-mono">#{r.intento_num}</td>
                    <td data-label="Puntaje" className="py-3 px-4 font-mono font-bold text-[#1D4ED8]">{Math.round(r.puntaje)}/100</td>
                    <td data-label="ICFES" className="py-3 px-4 font-mono">{r.puntaje_icfes}</td>
                    <td data-label="Aciertos" className="py-3 px-4 font-mono">{r.aciertos}/{r.total_preguntas}</td>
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

  // Analíticas & Reporte Consolidado (Admin / Tutor)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4 no-print">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#1D4ED8]" />
          <h2 className="font-bold text-sm text-slate-900">Analíticas Académicas e Informe Imprimible</h2>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" /> Imprimir reporte PDF
        </button>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Estudiantes activos</div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{analytics.summary.estudiantes_activos}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total matriculados</div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{analytics.summary.estudiantes_totales}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Tutores</div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{analytics.summary.tutores_totales}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Intentos realizados</div>
              <div className="text-2xl font-extrabold font-mono text-slate-900 mt-1">{analytics.summary.intentos_totales}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Promedio global</div>
              <div className="text-2xl font-extrabold font-mono text-[#1D4ED8] mt-1">{analytics.summary.promedio_global}/100</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-bold text-sm text-slate-900 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1D4ED8]" /> Tiempo de estudio activo
              </h3>
              <div className="space-y-2">
                {analytics.timeLeaderboard.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-slate-50">
                    <div className="min-w-0">
                      <strong>{t.nombre_completo}</strong>
                      <span className="text-slate-500 ml-1">· {t.colegio || 'Sin colegio'}</span>
                    </div>
                    <span className="font-mono font-semibold text-slate-800 shrink-0">{Math.round(t.total_segundos / 60)} min</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-bold text-sm text-slate-900 mb-3">Consolidado por estudiante</h3>
              <div className="pp-table-wrap pp-table-stack">
                <table className="text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <tr>
                      <th className="py-2 px-3">Estudiante</th>
                      <th className="py-2 px-3">Colegio</th>
                      <th className="py-2 px-3">Simulacros</th>
                      <th className="py-2 px-3">Promedio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.studentMetrics.map((s) => (
                      <tr key={s.id}>
                        <th className="py-2 px-3 font-semibold text-slate-900">{s.nombre_completo}</th>
                        <td data-label="Colegio" className="py-2 px-3 text-slate-600">{s.colegio || '—'}</td>
                        <td data-label="Simulacros" className="py-2 px-3 font-mono">{s.quizzes_hechos}</td>
                        <td data-label="Promedio" className="py-2 px-3 font-mono font-bold text-[#1D4ED8]">{s.promedio_puntaje}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
