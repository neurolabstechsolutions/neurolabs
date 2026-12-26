import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Eye, EyeOff, GraduationCap, LogIn, Menu, ShieldCheck, X } from 'lucide-react';
import { api, setStoredToken } from '../lib/api';
import { User } from '../types';

export interface PublicTutor {
  id: number;
  nombre_completo: string;
  especialidad: string;
  foto_url: string;
}

export interface PublicSummary {
  totalEstudiantes: number;
  totalTutores: number;
  totalQuizzes: number;
  totalRecursos: number;
  hasAdmin: boolean;
  activeLiveClass: { id: number; titulo: string; materia: string; tipo_stream: string } | null;
  acercaDe: string;
  tutors?: PublicTutor[];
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

function useLightDismissFallback(ref: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [ref]);
}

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

  // Vitrina interactiva superior de docentes
  const [selectedTutorId, setSelectedTutorId] = useState<number | string | null>(null);

  // Carrusel de 5 áreas ICFES
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pendingSlideRef = useRef<number | null>(null);
  const lastSettledRef = useRef<number>(0);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const mobileMenuRef = useRef<HTMLDialogElement | null>(null);
  const loginDialogRef = useRef<HTMLDialogElement | null>(null);

  useLightDismissFallback(mobileMenuRef);
  useLightDismissFallback(loginDialogRef);

  const findNearestSlide = useCallback((track: HTMLDivElement): number => {
    const slides = Array.from(track.children) as HTMLElement[];
    if (!slides.length) return 0;
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let bestIdx = 0;
    let bestDist = Infinity;
    slides.forEach((el, idx) => {
      const center = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(center - trackCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, []);

  const scrollToSlide = useCallback((targetIdx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const slides = Array.from(track.children) as HTMLElement[];
    const clamped = ((targetIdx % slides.length) + slides.length) % slides.length;
    const slide = slides[clamped];
    if (!slide) return;
    pendingSlideRef.current = clamped;
    setActiveSlide(clamped);
    const targetLeft = slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, targetLeft) });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || isDirectorSetupRoute) return;

    let rafId = 0;
    let debounceTimer = 0;
    const supportsScrollEnd = 'onscrollend' in window;

    const handleSettle = () => {
      const idx = pendingSlideRef.current !== null ? pendingSlideRef.current : findNearestSlide(track);
      pendingSlideRef.current = null;
      setActiveSlide((prev) => (prev === idx ? prev : idx));
      if (idx !== lastSettledRef.current) {
        lastSettledRef.current = idx;
        setStatusMessage(`Área ${idx + 1} de ${AREA_DETAILS.length}: ${AREA_DETAILS[idx]?.name || ''}`);
      }
    };

    const onScroll = () => {
      if (pendingSlideRef.current === null) {
        if (!rafId) {
          rafId = window.requestAnimationFrame(() => {
            rafId = 0;
            const nearest = findNearestSlide(track);
            setActiveSlide((prev) => (prev === nearest ? prev : nearest));
          });
        }
      }
      if (!supportsScrollEnd) {
        window.clearTimeout(debounceTimer);
        debounceTimer = window.setTimeout(handleSettle, 140);
      }
    };

    track.addEventListener('scroll', onScroll, { passive: true });
    if (supportsScrollEnd) {
      track.addEventListener('scrollend', handleSettle);
    }

    return () => {
      track.removeEventListener('scroll', onScroll);
      if (supportsScrollEnd) track.removeEventListener('scrollend', handleSettle);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (debounceTimer) window.clearTimeout(debounceTimer);
    };
  }, [findNearestSlide, isDirectorSetupRoute]);

  const handleStepSlide = (delta: number) => {
    const base = pendingSlideRef.current !== null ? pendingSlideRef.current : activeSlide;
    scrollToSlide(base + delta);
  };

  const openLoginModal = () => {
    setError('');
    mobileMenuRef.current?.close();
    loginDialogRef.current?.showModal();
  };

  const closeLoginModal = () => {
    loginDialogRef.current?.close();
  };

  const openMobileMenu = () => {
    mobileMenuRef.current?.showModal();
  };

  const closeMobileMenu = () => {
    mobileMenuRef.current?.close();
  };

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
      loginDialogRef.current?.close();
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

  const closedByProps = { closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>;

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

  // ---------------- Home (/) : Presentación despejada + Menú hamburguesa + Modal de acceso ----------------
  return (
    <div className="min-h-[100dvh] flex flex-col bg-white text-[#0F172A]">
      <header
        className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DCE7F5] border-t-4 border-t-[#0F3D7A]"
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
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

          {/* Navegación Desktop */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#334155]" aria-label="Navegación principal">
            <a href="#areas" className="py-1.5 hover:text-[#0F3D7A] transition-colors">
              Áreas de estudio
            </a>
            <a href="#metodologia" className="py-1.5 hover:text-[#0F3D7A] transition-colors">
              Metodología
            </a>
            <button
              type="button"
              onClick={openLoginModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-sm font-semibold transition-all duration-200 hover:shadow-[0_4px_12px_rgba(15,61,122,0.22)]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Ingresar al aula
            </button>
          </nav>

          {/* Botón Hamburguesa Móvil */}
          <button
            type="button"
            onClick={openMobileMenu}
            aria-label="Abrir menú de navegación"
            className="md:hidden p-2.5 rounded-lg border border-[#DCE7F5] text-[#0F3D7A] hover:bg-[#F4F8FD] shrink-0"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Menú Hamburguesa Móvil (<dialog> modal nativo) */}
      <dialog
        ref={mobileMenuRef}
        className="pp-drawer"
        aria-labelledby="mobile-menu-title"
        {...closedByProps}
        onClick={(e) => {
          if (e.target === mobileMenuRef.current) closeMobileMenu();
        }}
      >
        <div className="w-72 max-w-[85dvw] h-full bg-white border-r border-[#DCE7F5] shadow-2xl flex flex-col justify-between p-5">
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E6EEF9]">
              <div className="flex items-center gap-2.5">
                <img
                  src="/img/logo-puntaje.jpg"
                  alt=""
                  width={36}
                  height={36}
                  className="w-9 h-9 object-contain bg-white"
                />
                <span id="mobile-menu-title" className="font-bold text-[#0F3D7A] text-base">
                  Puntaje Perfecto
                </span>
              </div>
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Cerrar menú"
                className="p-2 rounded-lg text-[#475569] hover:bg-[#F4F8FD] hover:text-[#0F3D7A]"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="flex flex-col gap-1.5 text-base font-semibold text-[#1E293B]" aria-label="Menú móvil">
              <a
                href="#inicio"
                onClick={closeMobileMenu}
                className="px-3.5 py-3 rounded-lg hover:bg-[#F4F8FD] hover:text-[#0F3D7A] transition-colors"
              >
                Inicio
              </a>
              <a
                href="#areas"
                onClick={closeMobileMenu}
                className="px-3.5 py-3 rounded-lg hover:bg-[#F4F8FD] hover:text-[#0F3D7A] transition-colors"
              >
                Áreas de estudio
              </a>
              <a
                href="#metodologia"
                onClick={closeMobileMenu}
                className="px-3.5 py-3 rounded-lg hover:bg-[#F4F8FD] hover:text-[#0F3D7A] transition-colors"
              >
                Metodología
              </a>
            </nav>
          </div>

          <div className="pt-4 border-t border-[#E6EEF9] space-y-3">
            <button
              type="button"
              onClick={openLoginModal}
              className="w-full min-h-[2.75rem] py-3 px-4 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              Ingresar al aula
            </button>
            <p className="text-xs text-[#64748B] text-center">
              Acceso para estudiantes, tutores y dirección
            </p>
          </div>
        </div>
      </dialog>

      {/* Modal de Ingreso al Aula (<dialog> nativo para no tapar el contenido) */}
      <dialog
        ref={loginDialogRef}
        className="pp-modal"
        aria-labelledby="login-modal-title"
        {...closedByProps}
      >
        <div className="bg-white border border-[#CFE0F5] rounded-2xl p-5 sm:p-7 shadow-2xl overflow-y-auto max-h-[calc(100dvh-2rem)]">
          <div className="flex items-start justify-between gap-3 mb-5 pb-4 border-b border-[#E6EEF9]">
            <div>
              <h1 id="login-modal-title" className="font-bold text-xl text-[#0F3D7A]">
                Ingreso al aula virtual
              </h1>
              <p className="text-sm text-[#475569] mt-1">
                Acceso para estudiantes, tutores y dirección con el correo asignado.
              </p>
            </div>
            <button
              type="button"
              onClick={closeLoginModal}
              aria-label="Cerrar ventana de ingreso"
              className="p-2 rounded-lg text-[#475569] hover:bg-[#F4F8FD] hover:text-[#0F3D7A] shrink-0"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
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
                autoFocus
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
      </dialog>

      <main id="inicio" className="flex-1 bg-gradient-to-b from-[#EAF2FD] via-[#F4F8FD] to-[#E6F0FC]">
        {summary?.activeLiveClass && (
          <div className="bg-[#0F3D7A] px-4 py-2.5 text-center text-sm text-white pp-reveal">
            Clase en vivo activa ahora: <strong>{summary.activeLiveClass.materia}</strong> — {summary.activeLiveClass.titulo}.{' '}
            <button type="button" onClick={openLoginModal} className="underline font-semibold ml-1">
              Ingresar ahora
            </button>
          </div>
        )}

        {/* Barra superior interactiva: Conoce a tus Docentes */}
        <section aria-label="Equipo docente" className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pp-reveal">
          <div className="bg-white/85 backdrop-blur-md border border-[#CFE0F5] rounded-2xl px-4 py-3 shadow-[0_10px_28px_-16px_rgba(15,61,122,0.20)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="w-8 h-8 rounded-full bg-[#EAF2FC] text-[#0F3D7A] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <div className="text-xs font-bold text-[#0F3D7A] leading-tight">Conoce a tus docentes</div>
                  <div className="text-[11px] text-[#475569]">
                    {summary?.tutors && summary.tutors.length > 0
                      ? `${summary.tutors.length} ${summary.tutors.length === 1 ? 'tutor activo' : 'tutores activos'} · Toca para conocer su área`
                      : 'Tutores especializados en las 5 pruebas Saber 11°'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                {summary?.tutors && summary.tutors.length > 0
                  ? summary.tutors.map((t) => {
                      const active = selectedTutorId === t.id;
                      const initials = t.nombre_completo
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() || '')
                        .join('');
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedTutorId((prev) => (prev === t.id ? null : t.id))}
                          aria-expanded={active}
                          className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border text-left transition shrink-0 ${
                            active
                              ? 'bg-[#0F3D7A] border-[#0F3D7A] text-white shadow-sm'
                              : 'bg-[#F8FBFF] border-[#DCE7F5] text-[#0F172A] hover:border-[#0F3D7A]/40 hover:bg-white'
                          }`}
                        >
                          {t.foto_url ? (
                            <img
                              src={t.foto_url}
                              alt={t.nombre_completo}
                              className="w-7 h-7 rounded-full object-cover ring-1 ring-white/40 shrink-0"
                            />
                          ) : (
                            <span
                              className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                                active ? 'bg-white text-[#0F3D7A]' : 'bg-[#0F3D7A] text-white'
                              }`}
                            >
                              {initials || 'PP'}
                            </span>
                          )}
                          <span className="text-xs font-semibold whitespace-nowrap">
                            {t.nombre_completo.split(' ').slice(0, 2).join(' ')}
                          </span>
                          {t.especialidad && (
                            <span className={`text-[11px] whitespace-nowrap ${active ? 'text-sky-200' : 'text-[#475569]'}`}>
                              · {t.especialidad}
                            </span>
                          )}
                        </button>
                      );
                    })
                  : AREA_DETAILS.map((area) => {
                      const active = selectedTutorId === area.id;
                      return (
                        <button
                          key={area.id}
                          type="button"
                          onClick={() => setSelectedTutorId((prev) => (prev === area.id ? null : area.id))}
                          aria-expanded={active}
                          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition shrink-0 ${
                            active
                              ? 'bg-[#0F3D7A] border-[#0F3D7A] text-white shadow-sm'
                              : 'bg-[#F8FBFF] border-[#DCE7F5] text-[#0F3D7A] hover:border-[#0F3D7A]/40 hover:bg-white'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${active ? 'bg-sky-300' : 'bg-[#1558B0]'}`} />
                          {area.name}
                        </button>
                      );
                    })}
              </div>
            </div>

            {/* Spotlight desplegable elegante del docente seleccionado */}
            {selectedTutorId !== null && (() => {
              const tutor = summary?.tutors?.find((x) => x.id === selectedTutorId);
              const areaFallback = AREA_DETAILS.find((a) => a.id === selectedTutorId);
              if (!tutor && !areaFallback) return null;
              return (
                <div className="mt-3 pt-3 border-t border-[#E6EEF9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 pp-reveal">
                  <div className="flex items-center gap-3 min-w-0">
                    {tutor?.foto_url ? (
                      <img
                        src={tutor.foto_url}
                        alt={tutor.nombre_completo}
                        className="w-11 h-11 rounded-full object-cover border border-[#CFE0F5] shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#EAF2FC] text-[#0F3D7A] font-bold text-sm flex items-center justify-center shrink-0">
                        {tutor
                          ? tutor.nombre_completo
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((w) => w[0]?.toUpperCase() || '')
                              .join('')
                          : areaFallback?.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#0A2540]">
                        {tutor ? tutor.nombre_completo : `Tutoría de ${areaFallback?.name}`}
                      </div>
                      <p className="text-xs text-[#475569]">
                        {tutor
                          ? `Docente titular de ${tutor.especialidad || 'Preparación ICFES Saber 11°'} · Clases en vivo, guías y seguimiento en buzón.`
                          : areaFallback?.focus}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openLoginModal}
                    className="px-4 py-1.5 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-xs font-semibold shrink-0 self-start sm:self-auto transition"
                  >
                    Ingresar a sus clases →
                  </button>
                </div>
              );
            })()}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5 pp-reveal min-w-0">
            <p className="text-sm font-semibold text-[#1558B0]">
              Aula virtual · Temporada Saber 11°
            </p>
            <h1
              className="font-bold text-[#0A2540] tracking-[-0.015em] leading-[1.15] pp-heading-balance"
              style={{ fontSize: 'clamp(1.75rem, 1.3rem + 2vw, 2.85rem)' }}
            >
              Preparación seria y acompañada para presentar el examen ICFES.
            </h1>
            <p className="text-base sm:text-[1.0625rem] text-[#334155] pp-prose-pretty">
              {summary?.acercaDe ||
                'Estudia las cinco pruebas del Examen de Estado con guías organizadas por tema, videoclases semanales, simulacros cronometrados y retroalimentación directa de tus tutores.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={openLoginModal}
                className="w-full sm:w-auto min-h-[2.75rem] px-6 py-3 rounded-lg bg-[#0F3D7A] hover:bg-[#0B2E5E] text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-all duration-200 hover:shadow-[0_6px_16px_rgba(15,61,122,0.24)] active:translate-y-px"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                Ingresar al aula
              </button>
              <a
                href="#areas"
                className="w-full sm:w-auto min-h-[2.75rem] px-5 py-3 rounded-lg bg-white border border-[#CFE0F5] hover:border-[#0F3D7A] text-[#0F3D7A] text-sm sm:text-base font-semibold inline-flex items-center justify-center transition-colors"
              >
                Ver áreas de estudio
              </a>
            </div>

            <div className="pt-2 text-sm text-[#334155] flex flex-wrap gap-x-5 gap-y-1.5">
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
          </div>

          <div className="lg:col-span-6 pp-reveal-delay-1 min-w-0">
            <figure className="bg-white border border-[#DCE7F5] rounded-2xl overflow-hidden shadow-[0_6px_24px_rgba(15,61,122,0.06)] pp-hero-figure pp-interactive-card hover:border-[#9CC0EE] hover:shadow-[0_12px_30px_rgba(15,61,122,0.09)]">
              <div className="bg-white p-4 sm:p-6 flex items-center justify-center overflow-hidden border-b border-[#E6EEF9]">
                <img
                  src="/img/estudiante-hero.png"
                  alt="Estudiante Puntaje Perfecto preparando su examen ICFES Saber 11°"
                  width={460}
                  height={460}
                  className="w-full max-h-56 sm:max-h-72 object-contain"
                />
              </div>
              <figcaption className="p-5 sm:p-6 space-y-2 bg-white">
                <h2 className="font-bold text-base sm:text-lg text-[#0F3D7A] pp-heading-balance">
                  Todo el ciclo académico en un mismo lugar
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Cada estudiante matriculado accede a su material semanal, presenta evaluaciones con puntaje ponderado y resuelve inquietudes directamente en clase o por el buzón académico.
                </p>
              </figcaption>
            </figure>
          </div>
        </section>

        <section
          id="areas"
          className="bg-gradient-to-b from-white via-[#F9FCFF] to-[#F1F6FD] border-y border-[#DCE7F5] py-12 px-4 sm:px-6 shadow-[0_14px_30px_-18px_rgba(15,61,122,0.16)]"
          aria-roledescription="carousel"
          aria-label="Las cinco pruebas del examen Saber 11°"
        >
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6 pp-reveal">
              <div className="max-w-2xl space-y-2">
                <h2 className="font-bold text-2xl text-[#0A2540] pp-heading-balance">
                  Las cinco pruebas del examen Saber 11°
                </h2>
                <p className="text-sm sm:text-base text-[#475569] pp-prose-pretty">
                  Desliza o navega por cada área para conocer sus dominios temáticos, guías descargables y simulacros ponderados.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleStepSlide(-1)}
                  aria-label="Área anterior"
                  className="p-2.5 rounded-full border border-[#CFE0F5] bg-white text-[#0F3D7A] hover:bg-[#EAF2FC] hover:border-[#0F3D7A] focus-visible:outline-2 focus-visible:outline-[#0F3D7A] transition-colors touch-manipulation"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepSlide(1)}
                  aria-label="Siguiente área"
                  className="p-2.5 rounded-full border border-[#CFE0F5] bg-white text-[#0F3D7A] hover:bg-[#EAF2FC] hover:border-[#0F3D7A] focus-visible:outline-2 focus-visible:outline-[#0F3D7A] transition-colors touch-manipulation"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              ref={trackRef}
              tabIndex={0}
              role="group"
              aria-label="Diapositivas de áreas ICFES"
              className="pp-carousel-track focus-visible:outline-2 focus-visible:outline-[#0F3D7A] rounded-xl"
            >
              {AREA_DETAILS.map((area, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <article
                    key={area.id}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`${idx + 1} de ${AREA_DETAILS.length}`}
                    className={`pp-carousel-slide rounded-2xl p-6 border transition-all duration-300 flex flex-col justify-between gap-4 ${
                      isActive
                        ? 'bg-white border-[#0F3D7A] shadow-[0_8px_24px_rgba(15,61,122,0.10)]'
                        : 'bg-[#F8FBFF] border-[#DCE7F5] hover:bg-white hover:border-[#9CC0EE]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#1558B0]">
                          <span className="inline-block w-2 h-2 rounded-full bg-[#1558B0]" />
                          Área 0{idx + 1}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF2FC] text-xs font-semibold text-[#0F3D7A]">
                          {area.weight}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-[#0A2540]">{area.name}</h3>
                      <p className="text-sm text-[#475569] leading-relaxed">{area.focus}</p>
                    </div>

                    <div className="pt-3 border-t border-[#E6EEF9] flex items-center justify-between text-xs text-[#475569]">
                      <span>5 dominios temáticos</span>
                      <button
                        type="button"
                        onClick={openLoginModal}
                        className="font-semibold text-[#0F3D7A] hover:underline"
                      >
                        Entrar al área →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {statusMessage}
            </p>

            <nav className="flex items-center justify-center gap-2 mt-5" aria-label="Elegir área">
              {AREA_DETAILS.map((area, idx) => {
                const current = activeSlide === idx;
                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    aria-label={`Ir a ${area.name}`}
                    aria-current={current ? 'true' : undefined}
                    className="pp-carousel-dot focus-visible:outline-2 focus-visible:outline-[#0F3D7A] rounded-full"
                  >
                    <span
                      className={`block h-2.5 rounded-full transition-all duration-300 ${
                        current ? 'w-7 bg-[#0F3D7A]' : 'w-2.5 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          </div>
        </section>

        <section
          id="metodologia"
          className="bg-gradient-to-b from-[#EFF5FD] via-[#E3EEFA] to-[#D1E3F8] py-12 sm:py-14 px-4 sm:px-6 shadow-[inset_0_-18px_36px_-22px_rgba(15,61,122,0.22)]"
        >
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pp-stagger-grid">
            <div className="p-5 sm:p-6 bg-white/85 backdrop-blur-sm rounded-xl border border-[#CFE0F5] border-t-4 border-t-[#0F3D7A] space-y-1.5 pp-interactive-card shadow-[0_10px_24px_-14px_rgba(15,61,122,0.18)]">
              <div className="text-xs font-bold text-[#1558B0]">01 · Material por semanas</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Guías y videoclases ordenadas</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Cada tema reúne lecturas base, ejercicios tipo ICFES y explicaciones grabadas para repasar al ritmo del grupo.
              </p>
            </div>

            <div className="p-5 sm:p-6 bg-white/85 backdrop-blur-sm rounded-xl border border-[#CFE0F5] border-t-4 border-t-[#0F3D7A] space-y-1.5 pp-interactive-card shadow-[0_10px_24px_-14px_rgba(15,61,122,0.18)]">
              <div className="text-xs font-bold text-[#1558B0]">02 · Evaluación real</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Simulacros con revisión de fallos</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Pruebas cronometradas con ponderación oficial del examen, límite de intentos y detalle exacto de las preguntas por reforzar.
              </p>
            </div>

            <div className="p-5 sm:p-6 bg-white/85 backdrop-blur-sm rounded-xl border border-[#CFE0F5] border-t-4 border-t-[#0F3D7A] space-y-1.5 pp-interactive-card shadow-[0_10px_24px_-14px_rgba(15,61,122,0.18)]">
              <div className="text-xs font-bold text-[#1558B0]">03 · Acompañamiento</div>
              <h3 className="font-bold text-lg text-[#0F172A]">Clases en vivo y buzón directo</h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                Sesiones sincrónicas con participación en chat, seguimiento de asistencia y atención personalizada con los tutores.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#0F3D7A] py-5 px-4 text-center text-xs sm:text-sm text-white/90 shadow-[0_-10px_28px_-12px_rgba(15,61,122,0.3)]">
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
