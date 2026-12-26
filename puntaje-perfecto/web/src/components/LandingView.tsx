import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, Lock, PlayCircle, ShieldCheck, Users } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { SUBJECTS } from '../lib/subjects';
import { User } from '../types';

export interface PublicSummary {
  totalEstudiantes: number;
  totalTutores: number;
  totalQuizzes: number;
  totalRecursos: number;
  hasAdmin: boolean;
  activeLiveClass: { id: number; titulo: string; materia: string; tipo_stream: string } | null;
  acercaDe: string;
}

interface LandingViewProps {
  summary: PublicSummary | null;
  onAuthenticated: (user: User) => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ summary, onAuthenticated }) => {
  const needsBootstrap = summary !== null && !summary.hasAdmin;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // One-time Director setup fields when 0 admins exist
  const [dirNombre, setDirNombre] = useState('');
  const [dirTelefono, setDirTelefono] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api<{ ok: true; token: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrapDirector = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api<{ ok: true; token: string; user: User }>('/auth/bootstrap-director', {
        method: 'POST',
        body: JSON.stringify({
          nombre: dirNombre,
          email,
          telefono: dirTelefono,
          password,
        }),
      });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta de Dirección.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/img/logo-puntaje.jpg"
              alt="Logo Puntaje Perfecto"
              className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-slate-900 text-base leading-none truncate">Puntaje Perfecto</div>
              <div className="text-[11px] text-slate-500 mt-1 truncate">Preparación ICFES Saber 11°</div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#areas" className="hover:text-slate-900 transition">Áreas ICFES</a>
            <a href="#plataforma" className="hover:text-slate-900 transition">Cómo funciona</a>
            <a
              href="https://neurolabsolutions.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs px-3 py-1.5 rounded-md border border-slate-200 hover:border-slate-400 text-slate-700 transition"
            >
              Tecnología NeuroLabs
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {summary?.activeLiveClass && (
          <div className="bg-red-50 border-b border-red-200 px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-red-800">
            Clase en vivo activa ahora: <strong>{summary.activeLiveClass.titulo}</strong> ({summary.activeLiveClass.materia}) — Inicia sesión para entrar.
          </div>
        )}

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
              <span>Nueva temporada de inscripciones</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.08]">
              Tu ruta estructurada hacia un <span className="text-[#1D4ED8]">Puntaje Perfecto</span> en el ICFES.
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {summary?.acercaDe ||
                'Simulacros ponderados por área, banco de guías y predicciones oficiales, videoteca organizada por semanas y acompañamiento directo de tutores.'}
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900">
                  {summary ? summary.totalEstudiantes : '--'}
                </div>
                <div className="text-[11px] font-medium text-slate-500 mt-0.5">Estudiantes activos</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900">
                  {summary ? summary.totalQuizzes : '--'}
                </div>
                <div className="text-[11px] font-medium text-slate-500 mt-0.5">Simulacros</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                <div className="text-xl sm:text-2xl font-extrabold font-mono text-slate-900">
                  {summary ? summary.totalRecursos : '--'}
                </div>
                <div className="text-[11px] font-medium text-slate-500 mt-0.5">Guías disponibles</div>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-4 pt-2">
              <img
                src="/img/estudiante-hero.png"
                alt="Estudiante Puntaje Perfecto"
                width={96}
                height={96}
                className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
              />
              <div className="text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-slate-900">Acceso unificado por roles</div>
                <p>Estudiantes, tutores y dirección académica ingresan desde este mismo portal con trazabilidad individual.</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lg:pl-6">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 max-w-md mx-auto">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {needsBootstrap ? 'Configuración Inicial de Dirección' : 'Ingresar a la Plataforma'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {needsBootstrap
                      ? 'Crea la cuenta principal del Director para abrir la temporada e inscribir estudiantes.'
                      : 'Ingresa con el correo y contraseña asignados por la academia.'}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                  {needsBootstrap ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
              </div>

              {error && (
                <div role="alert" className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {needsBootstrap ? (
                <form onSubmit={handleBootstrapDirector} className="space-y-4">
                  <div>
                    <label htmlFor="dir-name" className="block text-xs font-semibold text-slate-700 mb-1">
                      Nombre completo del Director
                    </label>
                    <input
                      id="dir-name"
                      type="text"
                      required
                      value={dirNombre}
                      onChange={(e) => setDirNombre(e.target.value)}
                      placeholder="Ej: Richard Acosta Almarales"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="dir-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Correo electrónico de acceso
                    </label>
                    <input
                      id="dir-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="director@puntajeperfecto.org"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="dir-tel" className="block text-xs font-semibold text-slate-700 mb-1">
                      Teléfono / WhatsApp (opcional)
                    </label>
                    <input
                      id="dir-tel"
                      type="tel"
                      value={dirTelefono}
                      onChange={(e) => setDirTelefono(e.target.value)}
                      placeholder="300 000 0000"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="dir-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                      Contraseña inicial (mín. 6 caracteres)
                    </label>
                    <div className="relative">
                      <input
                        id="dir-pass"
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Define una clave segura"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <span>{loading ? 'Activando Dirección...' : 'Crear cuenta de Director e iniciar'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="login-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                      Contraseña
                    </label>
                    <div className="relative">
                      <input
                        id="login-pass"
                        type={showPass ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Tu contraseña"
                        className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-100 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
                  >
                    <span>{loading ? 'Validando credenciales...' : 'Ingresar a Puntaje Perfecto'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <section id="areas" className="bg-white border-y border-slate-200 py-14 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] mb-2">Estructura Saber 11°</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                5 áreas evaluadas con 25 dominios temáticos
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {SUBJECTS.filter((s) => s.id !== 'general').map((subj) => (
                <div key={subj.id} className="rounded-xl border border-slate-200 p-4 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: subj.accent }}
                    />
                    <span className="text-[11px] font-mono font-semibold text-slate-500">
                      Peso ICFES ×{subj.icfesWeight}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm">{subj.label}</h3>
                  <p className="text-xs text-slate-500 mt-1">5 dominios · Guías y simulacros</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="plataforma" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <CheckCircle2 className="w-5 h-5 text-[#1D4ED8]" />
            <h3 className="font-bold text-sm text-slate-900">Simulacros Ponderados</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Evaluación cronometrada con tope de intentos, puntaje sobre 100, equivalente ICFES por materia y revisión de respuestas fallidas.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <PlayCircle className="w-5 h-5 text-[#1D4ED8]" />
            <h3 className="font-bold text-sm text-slate-900">Videoteca y Clases en Vivo</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Clases grabadas organizadas por semana con seguimiento de avance, más sesiones en vivo con chat en tiempo real y reacciones.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-[#1D4ED8]">
              <BookOpen className="w-5 h-5" />
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-sm text-slate-900">Matrícula por Temporada</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Control de acceso activo/inactivo por estudiante, buzón directo con tutores, Salón de la Fama y reportes imprimibles.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-center text-xs text-slate-500">
        Puntaje Perfecto · Plataforma ejecutada sobre infraestructura cloud de{' '}
        <a href="https://neurolabsolutions.org" target="_blank" rel="noopener noreferrer" className="text-slate-800 font-semibold hover:underline">
          NeuroLabs Tech Solutions S.A.S.
        </a>
      </footer>
    </div>
  );
};
