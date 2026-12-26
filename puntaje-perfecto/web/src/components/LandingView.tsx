import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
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
  isDirectorSetupRoute: boolean;
  onNavigate: (path: string) => void;
  onAuthenticated: (user: User) => void;
}

const AREA_DETAILS = [
  {
    id: 'matematicas',
    name: 'Matemáticas',
    weight: 'Peso ×3',
    focus: 'Interpretación de gráficas, álgebra, geometría métrica y probabilidad aplicada.',
  },
  {
    id: 'lectura',
    name: 'Lectura Crítica',
    weight: 'Peso ×3',
    focus: 'Comprensión literal e inferencial de textos continuos y discontinuos, y postura argumentativa.',
  },
  {
    id: 'ciencias',
    name: 'Ciencias Naturales',
    weight: 'Peso ×3',
    focus: 'Biología, química, física y análisis de situaciones científicas en contexto.',
  },
  {
    id: 'sociales',
    name: 'Sociales y Ciudadanas',
    weight: 'Peso ×3',
    focus: 'Constitución Política, pensamiento social, historia contemporánea y multiperspectivismo.',
  },
  {
    id: 'ingles',
    name: 'Inglés',
    weight: 'Peso ×1',
    focus: 'Vocabulario funcional, lectura de avisos, gramática en contexto e interpretación textual.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  summary,
  isDirectorSetupRoute,
  onNavigate,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Ruta aparte (/activar-direccion) para crear la cuenta principal de Dirección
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

  // ---------------- Ruta aparte: /activar-direccion ----------------
  if (isDirectorSetupRoute) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#F4F8FD] text-[#0F172A]">
        <header className="bg-white border-b border-[#DCE7F5] border-t-4 border-t-[#0F3D7A]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-3 text-left min-w-0"
            >
              <img
                src="/img/logo-puntaje.jpg"
                alt="Puntaje Perfecto"
                width={42}
                height={42}
                className="w-10 h-10 object-contain bg-white shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-[#0F3D7A] text-lg leading-tight truncate">
                  Puntaje Perfecto
                </div>
                <div className="text-xs text-[#475569] truncate">Activación de Dirección</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D7A] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al aula
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md bg-white border border-[#CFE0F5] rounded-xl p-6 sm:p-8 shadow-[0_6px_24px_rgba(15,61,122,0.08)] pp-reveal">
            {summary === null ? (
              <p className="text-sm text-[#475569] text-center py-6">Verificando estado inicial…</p>
            ) : summary.hasAdmin ? (
              <div className="space-y-4 text-center py-2">
                <div className="w-12 h-12 rounded-full bg-[#EAF2FC] text-[#0F3D7A] mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h1 className="font-bold text-xl text-[#0F3D7A]">Dirección ya activada</h1>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Ya existe una cuenta principal de Dirección registrada para esta temporada. Ingresa desde el portal principal con tu correo y contraseña.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="w-full min-h-[2.75rem] py-2.5 px-4 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-sm font-semibold transition-colors"
                >
                  Ir al ingreso del aula
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5 pb-4 border-b border-[#E6EEF9] flex items-start justify-between gap-3">
                  <div>
                    <h1 className="font-bold text-xl text-[#0F3D7A]">Configuración inicial de Dirección</h1>
                    <p className="text-sm text-[#475569] mt-1">
                      Crea la cuenta principal del Director para matricular estudiantes, tutores y simulacros de esta temporada.
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#EAF2FC] text-[#0F3D7A] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                    {error}
                  </div>
                )}

                <form onSubmit={handleBootstrapDirector} className="space-y-4">
                  <div>
                    <label htmlFor="dir-name" className="block text-sm font-semibold text-[#1E293B] mb-1">
                      Nombre completo del Director
                    </label>
                    <input
                      id="dir-name"
                      name="name"
                      type="text"
                      required
                      autoComplete="name"
                      enterKeyHint="next"
                      value={dirNombre}
                      onChange={(e) => setDirNombre(e.target.value)}
                      placeholder="Nombre y apellidos"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-email" className="block text-sm font-semibold text-[#1E293B] mb-1">
                      Correo electrónico
                    </label>
                    <input
                      id="dir-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      spellCheck={false}
                      enterKeyHint="next"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="direccion@puntajeperfecto.org"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-tel" className="block text-sm font-semibold text-[#1E293B] mb-1">
                      Teléfono o WhatsApp (opcional)
                    </label>
                    <input
                      id="dir-tel"
                      name="tel"
                      type="tel"
                      autoComplete="tel"
                      enterKeyHint="next"
                      value={dirTelefono}
                      onChange={(e) => setDirTelefono(e.target.value)}
                      placeholder="300 000 0000"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-pass" className="block text-sm font-semibold text-[#1E293B] mb-1">
                      Contraseña inicial
                    </label>
                    <div className="relative">
                      <input
                        id="dir-pass"
                        name="new-password"
                        type={showPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        enterKeyHint="done"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#475569] hover:text-[#0F3D7A]"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[2.75rem] py-2.5 px-4 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] disabled:opacity-60 text-white text-[0.9375rem] font-semibold transition-colors"
                  >
                    {loading ? 'Activando Dirección…' : 'Crear cuenta de Dirección'}
                  </button>
                </form>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ---------------- Home (/) : Presentación + Login Estudiantes / Tutores / Dirección ----------------
  return (
    <div className="min-h-[100dvh] flex flex-col bg-white text-[#0F172A]">
      <header className="bg-white border-b border-[#DCE7F5] border-t-4 border-t-[#0F3D7A]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <a href="#inicio" className="flex items-center gap-3 min-w-0">
            <img
              src="/img/logo-puntaje.jpg"
              alt="Puntaje Perfecto"
              width={44}
              height={44}
              className="w-10 h-10 sm:w-11 sm:h-11 object-contain bg-white shrink-0"
            />
            <div className="min-w-0">
              <div className="font-bold text-[#0F3D7A] text-base sm:text-lg leading-tight">
                Puntaje Perfecto
              </div>
              <div className="text-xs text-[#475569]">
                Preparación ICFES Saber 11°
              </div>
            </div>
          </a>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-[#334155]" aria-label="Navegación principal">
            <a href="#areas" className="py-1.5 hover:text-[#0F3D7A] transition-colors">
              Áreas de estudio
            </a>
            <a href="#metodologia" className="py-1.5 hover:text-[#0F3D7A] transition-colors">
              Metodología
            </a>
          </nav>
        </div>
      </header>

      <main id="inicio" className="flex-1 bg-[#F4F8FD]">
        {summary?.activeLiveClass && (
          <div className="bg-[#0F3D7A] px-4 py-2.5 text-center text-sm text-white pp-reveal">
            Clase en vivo activa ahora: <strong>{summary.activeLiveClass.materia}</strong> — {summary.activeLiveClass.titulo}. Inicia sesión para entrar.
          </div>
        )}

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
            <div className="space-y-2.5 sm:space-y-3 pp-reveal">
              <p className="text-sm font-semibold text-[#1558B0]">
                Aula virtual · Temporada Saber 11°
              </p>
              <h1
                className="font-bold text-[#0A2540] tracking-[-0.015em] leading-[1.15] pp-heading-balance"
                style={{ fontSize: 'clamp(1.65rem, 1.25rem + 2vw, 2.75rem)' }}
              >
                Preparación seria y acompañada para presentar el examen ICFES.
              </h1>
              <p className="text-base sm:text-[1.0625rem] text-[#334155] pp-prose-pretty">
                {summary?.acercaDe ||
                  'Estudia las cinco pruebas del Examen de Estado con guías organizadas por tema, videoclases semanales, simulacros cronometrados y retroalimentación directa de tus tutores.'}
              </p>
            </div>

            <figure className="bg-white border border-[#DCE7F5] rounded-xl overflow-hidden shadow-[0_2px_10px_rgba(15,61,122,0.04)] pp-reveal-delay-1 pp-hero-figure pp-interactive-card hover:border-[#9CC0EE] hover:shadow-[0_10px_28px_rgba(15,61,122,0.08)]">
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center">
                <div className="sm:col-span-5 bg-white p-3 flex items-center justify-center overflow-hidden">
                  <img
                    src="/img/estudiante-hero.png"
                    alt="Estudiante Puntaje Perfecto preparando su examen ICFES Saber 11°"
                    width={460}
                    height={460}
                    className="w-full max-h-48 sm:max-h-64 object-contain"
                  />
                </div>
                <figcaption className="sm:col-span-7 p-4 sm:p-6 border-t sm:border-t-0 sm:border-l border-[#E6EEF9] flex flex-col justify-between gap-3 sm:gap-4 min-w-0">
                  <div className="space-y-2">
                    <h2 className="font-bold text-base text-[#0F3D7A] pp-heading-balance">
                      Todo el ciclo académico en un mismo lugar
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      Cada estudiante matriculado accede a su material semanal, presenta evaluaciones con puntaje ponderado y resuelve inquietudes directamente en clase o por el buzón académico.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E6EEF9] text-sm text-[#334155] flex flex-wrap gap-x-5 gap-y-1.5">
                    {summary && summary.totalEstudiantes > 0 ? (
                      <span>
                        <strong className="font-bold text-[#0F3D7A]">{summary.totalEstudiantes}</strong>{' '}
                        {summary.totalEstudiantes === 1 ? 'estudiante matriculado' : 'estudiantes matriculados'}
                      </span>
                    ) : (
                      <span className="font-semibold text-[#0F3D7A]">Inscripciones abiertas</span>
                    )}
                    <span>
                      <strong className="font-bold text-[#0F3D7A]">{summary ? summary.totalRecursos : 8}</strong> guías de estudio
                    </span>
                    {summary && summary.totalQuizzes > 0 && (
                      <span>
                        <strong className="font-bold text-[#0F3D7A]">{summary.totalQuizzes}</strong>{' '}
                        {summary.totalQuizzes === 1 ? 'simulacro activo' : 'simulacros activos'}
                      </span>
                    )}
                  </div>
                </figcaption>
              </div>
            </figure>
          </div>

          <div className="lg:col-span-5 pp-reveal-delay-2 min-w-0">
            <div className="bg-white border border-[#CFE0F5] rounded-xl p-5 sm:p-7 shadow-[0_4px_18px_rgba(15,61,122,0.06)]">
              <div className="mb-5 pb-4 border-b border-[#E6EEF9]">
                <h2 className="font-bold text-xl text-[#0F3D7A]">Ingreso al aula virtual</h2>
                <p className="text-sm text-[#475569] mt-1">
                  Acceso para estudiantes, tutores y dirección con el correo y la contraseña asignados.
                </p>
              </div>

              {error && (
                <div role="alert" className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-semibold text-[#1E293B] mb-1">
                    Correo electrónico
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="username"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="estudiante@correo.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] transition-colors focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                  />
                </div>

                <div>
                  <label htmlFor="login-pass" className="block text-sm font-semibold text-[#1E293B] mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      id="login-pass"
                      name="password"
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      enterKeyHint="done"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Ingresa tu clave"
                      className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#CBD5E1] bg-white text-[0.9375rem] text-[#0F172A] transition-colors focus:border-[#0F3D7A] focus:outline-none focus:ring-2 focus:ring-[#0F3D7A]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#475569] hover:text-[#0F3D7A] transition-colors"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[2.75rem] py-2.5 px-4 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] disabled:opacity-60 text-white text-[0.9375rem] font-semibold transition-all duration-200 hover:shadow-[0_4px_12px_rgba(15,61,122,0.22)] active:translate-y-px"
                >
                  {loading ? 'Ingresando…' : 'Ingresar al aula'}
                </button>

                <p className="text-xs text-[#475569] pt-1">
                  Si acabas de inscribirte o olvidaste tu clave, solicítala con tu tutor o dirección académica.
                </p>
              </form>
            </div>
          </div>
        </section>

        <section id="areas" className="bg-white border-y border-[#DCE7F5] py-12 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-8 space-y-2 pp-reveal">
              <h2 className="font-bold text-2xl text-[#0A2540] pp-heading-balance">
                Las cinco pruebas del examen Saber 11°
              </h2>
              <p className="text-sm sm:text-base text-[#475569] pp-prose-pretty">
                Cada área está dividida en cinco dominios temáticos para avanzar paso a paso con guías descargables y evaluaciones reales.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px border border-[#DCE7F5] rounded-xl overflow-hidden bg-[#DCE7F5] pp-stagger-grid">
              {AREA_DETAILS.map((area, idx) => (
                <div
                  key={area.id}
                  className={`p-5 space-y-2 pp-interactive-card bg-[#F8FBFF] hover:bg-white ${
                    idx === AREA_DETAILS.length - 1 ? 'sm:col-span-2 lg:col-span-1' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-[#1558B0] shrink-0" />
                    <span className="text-xs font-semibold text-[#1558B0]">{area.weight}</span>
                  </div>
                  <h3 className="font-bold text-base text-[#0F172A]">{area.name}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{area.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="metodologia" className="bg-white py-12 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 pp-stagger-grid">
            <div className="pt-4 border-t-2 border-[#0F3D7A] space-y-1.5 pp-interactive-card">
              <div className="text-xs font-bold text-[#1558B0]">01 · Material por semanas</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Guías y videoclases ordenadas</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Cada tema reúne lecturas base, ejercicios tipo ICFES y explicaciones grabadas para repasar al ritmo del grupo.
              </p>
            </div>

            <div className="pt-4 border-t-2 border-[#0F3D7A] space-y-1.5 pp-interactive-card">
              <div className="text-xs font-bold text-[#1558B0]">02 · Evaluación real</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Simulacros con revisión de fallos</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Pruebas cronometradas con ponderación oficial del examen, límite de intentos y detalle exacto de las preguntas por reforzar.
              </p>
            </div>

            <div className="pt-4 border-t-2 border-[#0F3D7A] space-y-1.5 pp-interactive-card">
              <div className="text-xs font-bold text-[#1558B0]">03 · Acompañamiento</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Clases en vivo y buzón directo</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Sesiones sincrónicas con participación en chat, seguimiento de asistencia y atención personalizada con los tutores.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F3D7A] py-5 px-4 text-center text-xs sm:text-sm text-white/90">
        Puntaje Perfecto · Plataforma educativa operada sobre infraestructura de{' '}
        <a
          href="https://neurolabsolutions.org"
          target="_blank"
          rel="noopener noreferrer"
          className="text-white font-semibold underline underline-offset-2 hover:text-sky-100"
        >
          NeuroLabs Tech Solutions S.A.S.
        </a>
      </footer>
    </div>
  );
};
