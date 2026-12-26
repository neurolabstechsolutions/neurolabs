import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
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
  onAuthenticated: (user: User) => void;
}

const AREA_DETAILS = [
  {
    id: 'matematicas',
    name: 'Matemáticas',
    weight: 'Peso ×3',
    accent: '#1D4ED8',
    focus: 'Interpretación de gráficas, álgebra, geometría métrica y probabilidad aplicada.',
  },
  {
    id: 'lectura',
    name: 'Lectura Crítica',
    weight: 'Peso ×3',
    accent: '#6D28D9',
    focus: 'Comprensión literal e inferencial de textos continuos y discontinuos, y postura argumentativa.',
  },
  {
    id: 'ciencias',
    name: 'Ciencias Naturales',
    weight: 'Peso ×3',
    accent: '#047857',
    focus: 'Biología, química, física y análisis de situaciones científicas en contexto.',
  },
  {
    id: 'sociales',
    name: 'Sociales y Ciudadanas',
    weight: 'Peso ×3',
    accent: '#B45309',
    focus: 'Constitución Política, pensamiento social, historia contemporánea y multiperspectivismo.',
  },
  {
    id: 'ingles',
    name: 'Inglés',
    weight: 'Peso ×1',
    accent: '#BE185D',
    focus: 'Vocabulario funcional, lectura de avisos, gramática en contexto e interpretación textual.',
  },
];

export const LandingView: React.FC<LandingViewProps> = ({ summary, onAuthenticated }) => {
  const needsBootstrap = summary !== null && !summary.hasAdmin;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Configuración única inicial para Dirección cuando no hay administradores registrados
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
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F6F2] text-[#1C1B18]">
      <header className="bg-white border-b border-[#E5E2DA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center gap-3 min-w-0">
            <img
              src="/img/logo-puntaje.jpg"
              alt="Puntaje Perfecto"
              width={40}
              height={40}
              className="w-10 h-10 rounded-lg object-cover border border-[#E5E2DA] shrink-0"
            />
            <div className="min-w-0">
              <div className="font-serif font-semibold text-[#1C1B18] text-lg leading-tight truncate">
                Puntaje Perfecto
              </div>
              <div className="text-xs text-[#57534E] truncate">
                Preparación ICFES Saber 11°
              </div>
            </div>
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium text-[#44403C]" aria-label="Navegación principal">
            <a href="#areas" className="hover:text-[#0E3A66] transition-colors">
              Áreas de estudio
            </a>
            <a href="#metodologia" className="hover:text-[#0E3A66] transition-colors">
              Metodología
            </a>
          </nav>
        </div>
      </header>

      <main id="inicio" className="flex-1">
        {summary?.activeLiveClass && (
          <div className="bg-[#FFF8E6] border-b border-[#EED9A5] px-4 py-2.5 text-center text-sm text-[#6B4B00]">
            En este momento hay una clase en vivo de <strong>{summary.activeLiveClass.materia}</strong> ({summary.activeLiveClass.titulo}). Inicia sesión para ingresar a la transmisión.
          </div>
        )}

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#0E3A66]">
                Aula virtual · Temporada Saber 11°
              </p>
              <h1
                className="font-serif font-semibold text-[#141413] tracking-[-0.015em] leading-[1.16] pp-heading-balance"
                style={{ fontSize: 'clamp(1.85rem, 1.35rem + 2vw, 2.75rem)' }}
              >
                Preparación seria y acompañada para presentar el examen ICFES.
              </h1>
              <p className="text-base sm:text-[1.0625rem] text-[#44403C] pp-prose-pretty">
                {summary?.acercaDe ||
                  'Estudia las cinco pruebas del Examen de Estado con guías organizadas por tema, videoclases semanales, simulacros cronometrados y retroalimentación directa de tus tutores.'}
              </p>
            </div>

            <figure className="bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-5 bg-[#EFECE5]">
                  <img
                    src="/img/estudiante-hero.png"
                    alt="Estudiante en sesión de estudio para el examen Saber 11°"
                    className="w-full h-56 sm:h-full object-cover object-top"
                  />
                </div>
                <figcaption className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h2 className="font-serif font-semibold text-base text-[#1C1B18]">
                      Todo el ciclo académico en un mismo lugar
                    </h2>
                    <p className="text-sm text-[#57534E] leading-relaxed">
                      Cada estudiante matriculado accede a su material semanal, presenta evaluaciones con puntaje ponderado y resuelve inquietudes directamente en clase o por el buzón académico.
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#ECE9E2] text-sm text-[#44403C] flex flex-wrap gap-x-5 gap-y-1.5">
                    {summary && summary.totalEstudiantes > 0 ? (
                      <span>
                        <strong className="font-semibold text-[#1C1B18]">{summary.totalEstudiantes}</strong>{' '}
                        {summary.totalEstudiantes === 1 ? 'estudiante matriculado' : 'estudiantes matriculados'}
                      </span>
                    ) : (
                      <span>Inscripciones abiertas</span>
                    )}
                    <span>
                      <strong className="font-semibold text-[#1C1B18]">{summary ? summary.totalRecursos : 8}</strong> guías de estudio
                    </span>
                    {summary && summary.totalQuizzes > 0 && (
                      <span>
                        <strong className="font-semibold text-[#1C1B18]">{summary.totalQuizzes}</strong>{' '}
                        {summary.totalQuizzes === 1 ? 'simulacro activo' : 'simulacros activos'}
                      </span>
                    )}
                  </div>
                </figcaption>
              </div>
            </figure>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white border border-[#DEDAD0] rounded-xl p-6 sm:p-7 shadow-[0_1px_3px_rgba(28,27,24,0.04)]">
              <div className="mb-5 pb-4 border-b border-[#EFECE5]">
                <h2 className="font-serif font-semibold text-xl text-[#141413]">
                  {needsBootstrap ? 'Configuración inicial de Dirección' : 'Ingreso al aula virtual'}
                </h2>
                <p className="text-sm text-[#57534E] mt-1">
                  {needsBootstrap
                    ? 'Registra la cuenta principal de Dirección para habilitar matrículas y tutores de esta temporada.'
                    : 'Usa el correo y la contraseña asignados por la academia.'}
                </p>
              </div>

              {error && (
                <div role="alert" className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                  {error}
                </div>
              )}

              {needsBootstrap ? (
                <form onSubmit={handleBootstrapDirector} className="space-y-4">
                  <div>
                    <label htmlFor="dir-name" className="block text-sm font-medium text-[#292524] mb-1">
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
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-email" className="block text-sm font-medium text-[#292524] mb-1">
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
                      placeholder="direccion@colegio.edu.co"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-tel" className="block text-sm font-medium text-[#292524] mb-1">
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
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="dir-pass" className="block text-sm font-medium text-[#292524] mb-1">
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
                        className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#57534E] hover:text-[#1C1B18]"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[2.75rem] py-2.5 px-4 rounded-lg bg-[#0E3A66] hover:bg-[#0A2C4E] disabled:opacity-60 text-white text-[0.9375rem] font-semibold transition-colors"
                  >
                    {loading ? 'Guardando cuenta…' : 'Crear cuenta de Dirección'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="block text-sm font-medium text-[#292524] mb-1">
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
                      placeholder="nombre@correo.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="login-pass" className="block text-sm font-medium text-[#292524] mb-1">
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
                        className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#D6D3CB] bg-white text-[0.9375rem] text-[#1C1B18] focus:border-[#0E3A66] focus:outline-none focus:ring-2 focus:ring-[#0E3A66]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#57534E] hover:text-[#1C1B18]"
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full min-h-[2.75rem] py-2.5 px-4 rounded-lg bg-[#0E3A66] hover:bg-[#0A2C4E] disabled:opacity-60 text-white text-[0.9375rem] font-semibold transition-colors"
                  >
                    {loading ? 'Ingresando…' : 'Ingresar al aula'}
                  </button>

                  <p className="text-xs text-[#57534E] pt-1">
                    Si olvidaste tu contraseña o acabas de inscribirte, solicítala con tu director o tutor de grupo.
                  </p>
                </form>
              )}
            </div>
          </div>
        </section>

        <section id="areas" className="bg-white border-y border-[#E5E2DA] py-12 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="max-w-2xl mb-8 space-y-2">
              <h2 className="font-serif font-semibold text-2xl text-[#141413] pp-heading-balance">
                Las cinco pruebas del examen Saber 11°
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] pp-prose-pretty">
                Cada área está dividida en cinco dominios temáticos para avanzar paso a paso con guías descargables y evaluaciones reales.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 border border-[#E5E2DA] rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-[#E5E2DA] bg-[#FAF9F6]">
              {AREA_DETAILS.map((area) => (
                <div key={area.id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-block w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: area.accent }}
                    />
                    <span className="text-xs font-medium text-[#57534E]">{area.weight}</span>
                  </div>
                  <h3 className="font-semibold text-base text-[#1C1B18]">{area.name}</h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{area.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="metodologia" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-4 border-t border-[#D6D3CB] space-y-1.5">
              <div className="text-xs font-semibold text-[#0E3A66]">01 · Material por semanas</div>
              <h3 className="font-serif font-semibold text-lg text-[#1C1B18]">Guías y videoclases ordenadas</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Cada tema reúne lecturas base, ejercicios tipo ICFES y explicaciones grabadas para repasar al ritmo del grupo.
              </p>
            </div>

            <div className="pt-4 border-t border-[#D6D3CB] space-y-1.5">
              <div className="text-xs font-semibold text-[#0E3A66]">02 · Evaluación real</div>
              <h3 className="font-serif font-semibold text-lg text-[#1C1B18]">Simulacros con revisión de fallos</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Pruebas cronometradas con ponderación oficial del examen, límite de intentos y detalle exacto de las preguntas por reforzar.
              </p>
            </div>

            <div className="pt-4 border-t border-[#D6D3CB] space-y-1.5">
              <div className="text-xs font-semibold text-[#0E3A66]">03 · Acompañamiento</div>
              <h3 className="font-serif font-semibold text-lg text-[#1C1B18]">Clases en vivo y buzón directo</h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Sesiones sincrónicas con participación en chat, seguimiento de asistencia y atención personalizada con los tutores.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#E5E2DA] py-5 px-4 text-center text-xs sm:text-sm text-[#57534E]">
        Puntaje Perfecto · Plataforma educativa operada sobre infraestructura de{' '}
        <a
          href="https://neurolabsolutions.org"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#1C1B18] font-medium hover:underline"
        >
          NeuroLabs Tech Solutions S.A.S.
        </a>
      </footer>
    </div>
  );
};
