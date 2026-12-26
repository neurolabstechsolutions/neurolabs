import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Edit3,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  PlaySquare,
  Radio,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from './lib/api';
import { SUBJECTS } from './lib/subjects';
import { User } from './types';
import { LandingView, PublicSummary } from './components/LandingView';
import { UsersPanel } from './components/UsersPanel';
import { SubjectsPanel } from './components/SubjectsPanel';
import { VideosPanel } from './components/VideosPanel';
import { QuizzesPanel } from './components/QuizzesPanel';
import { LiveAndBuzonPanel } from './components/LiveAndBuzonPanel';
import { ReportsAndRankingPanel } from './components/ReportsAndRankingPanel';

type TabKey =
  | 'inicio'
  | 'areas'
  | 'simulacros'
  | 'videoteca'
  | 'vivo'
  | 'buzon'
  | 'ranking'
  | 'notas'
  | 'estudiantes'
  | 'analiticas';

interface NavItem {
  id: TabKey;
  label: string;
  icon: React.ReactNode;
  roles: Array<User['rol']>;
}

const ROLE_LABELS: Record<User['rol'], string> = {
  admin: 'Dirección Académica',
  tutor: 'Tutor ICFES',
  estudiante: 'Estudiante',
};

export function App() {
  const [routePath, setRoutePath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [acercaDe, setAcercaDe] = useState('');
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('inicio');
  const [users, setUsers] = useState<User[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  // Modals: profile & about text
  const [profileOpen, setProfileOpen] = useState(false);
  const [pNombre, setPNombre] = useState('');
  const [pTelefono, setPTelefono] = useState('');
  const [pColegio, setPColegio] = useState('');
  const [pGrado, setPGrado] = useState('');
  const [pEspecialidad, setPEspecialidad] = useState('');
  const [pPassword, setPPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [aboutDraft, setAboutDraft] = useState('');
  const [savingAbout, setSavingAbout] = useState(false);

  const drawerRef = useRef<HTMLDialogElement | null>(null);

  const navigateTo = useCallback((path: string) => {
    const target = path.startsWith('/') ? path : `/${path}`;
    if (typeof window !== 'undefined' && window.location.pathname !== target) {
      window.history.pushState(null, '', target);
    }
    setRoutePath(target);
  }, []);

  useEffect(() => {
    const onPopState = () => setRoutePath(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const loadSummary = useCallback(async () => {
    try {
      const data = await api<PublicSummary & { ok: boolean }>('/public/summary');
      setSummary({
        totalEstudiantes: data.totalEstudiantes,
        totalTutores: data.totalTutores,
        totalQuizzes: data.totalQuizzes,
        totalRecursos: data.totalRecursos,
        hasAdmin: data.hasAdmin,
        activeLiveClass: data.activeLiveClass,
        acercaDe: data.acercaDe,
        tutors: data.tutors || [],
      });
      if (data.acercaDe) setAcercaDe(data.acercaDe);
    } catch {
      // keep existing summary state if offline briefly
    }
  }, []);

  const loadUsers = useCallback(async (role: User['rol']) => {
    if (role !== 'admin' && role !== 'tutor') {
      setUsers([]);
      return;
    }
    try {
      const res = await api<{ ok: boolean; users: User[] }>('/users');
      setUsers(res.users || []);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      await loadSummary();
      const token = getStoredToken();
      if (token) {
        try {
          const me = await api<{ ok: boolean; user: User; acercaDe: string }>('/auth/me');
          if (!cancelled && me.user) {
            setCurrentUser(me.user);
            if (me.acercaDe) setAcercaDe(me.acercaDe);
            await loadUsers(me.user.rol);
          }
        } catch {
          setStoredToken('');
        }
      }
      if (!cancelled) setBooting(false);
    }
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [loadSummary, loadUsers]);

  // Active navigation time telemetry ping (60s)
  useEffect(() => {
    if (!currentUser) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return;
      void api('/telemetry/ping', {
        method: 'POST',
        body: JSON.stringify({ seconds: 60 }),
      }).catch(() => undefined);
    }, 60000);
    return () => window.clearInterval(id);
  }, [currentUser]);

  const handleAuthenticated = async (user: User) => {
    setCurrentUser(user);
    setActiveTab('inicio');
    if (routePath === '/activar-direccion') {
      navigateTo('/');
    }
    await Promise.all([loadSummary(), loadUsers(user.rol)]);
    showToast(`Bienvenido, ${user.nombre_completo.split(' ')[0]}`);
  };

  const handleLogout = () => {
    setStoredToken('');
    setCurrentUser(null);
    setUsers([]);
    setActiveTab('inicio');
    void loadSummary();
  };

  const openProfile = () => {
    if (!currentUser) return;
    setPNombre(currentUser.nombre_completo || '');
    setPTelefono(currentUser.telefono || '');
    setPColegio(currentUser.colegio || '');
    setPGrado(currentUser.grado || '11°');
    setPEspecialidad(currentUser.especialidad || '');
    setPPassword('');
    setProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSavingProfile(true);
    try {
      const payload: Record<string, string> = {
        nombre_completo: pNombre,
        telefono: pTelefono,
        colegio: pColegio,
        grado: pGrado,
        especialidad: pEspecialidad,
      };
      if (pPassword.trim()) payload.nueva_password = pPassword.trim();
      const res = await api<{ ok: boolean; user: User }>('/auth/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      setCurrentUser(res.user);
      setProfileOpen(false);
      showToast('Perfil actualizado correctamente.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el perfil.', 'err');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAbout(true);
    try {
      await api('/config/acerca', {
        method: 'PUT',
        body: JSON.stringify({ acercaDe: aboutDraft }),
      });
      setAcercaDe(aboutDraft);
      setSummary((prev) => (prev ? { ...prev, acercaDe: aboutDraft } : prev));
      setAboutModalOpen(false);
      showToast('Mensaje institucional actualizado.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo guardar.', 'err');
    } finally {
      setSavingAbout(false);
    }
  };

  const navItems: NavItem[] = useMemo(
    () => [
      { id: 'inicio', label: 'Inicio', icon: <Home className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'areas', label: 'Áreas ICFES', icon: <BookOpen className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'simulacros', label: 'Simulacros', icon: <ClipboardCheck className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'videoteca', label: 'Videoteca', icon: <PlaySquare className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'vivo', label: 'Clases en Vivo', icon: <Radio className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'buzon', label: 'Buzón de Dudas', icon: <MessageSquare className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'ranking', label: 'Salón de la Fama', icon: <Award className="w-4 h-4" />, roles: ['admin', 'tutor', 'estudiante'] },
      { id: 'notas', label: 'Mis Calificaciones', icon: <BarChart3 className="w-4 h-4" />, roles: ['estudiante'] },
      { id: 'estudiantes', label: 'Estudiantes y Equipo', icon: <Users className="w-4 h-4" />, roles: ['admin', 'tutor'] },
      { id: 'analiticas', label: 'Analíticas e Informes', icon: <BarChart3 className="w-4 h-4" />, roles: ['admin', 'tutor'] },
    ],
    []
  );

  const visibleNav = useMemo(() => {
    if (!currentUser) return [];
    return navItems.filter((item) => item.roles.includes(currentUser.rol));
  }, [currentUser, navItems]);

  const studentsOnly = useMemo(
    () => users.filter((u) => u.rol === 'estudiante'),
    [users]
  );

  const openDrawer = () => {
    drawerRef.current?.showModal();
  };

  const closeDrawer = () => {
    drawerRef.current?.close();
  };

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    closeDrawer();
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#004481] text-white font-bold text-lg mx-auto flex items-center justify-center animate-pulse">
            PP
          </div>
          <p className="text-sm font-semibold text-slate-600">Cargando Puntaje Perfecto…</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LandingView
        summary={summary}
        isDirectorSetupRoute={routePath === '/activar-direccion'}
        onNavigate={navigateTo}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const activeNav = visibleNav.find((n) => n.id === activeTab) || visibleNav[0];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F3D7A] text-slate-100">
      <div className="px-5 py-4 border-b border-white/15 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/img/logo-puntaje.jpg"
            alt="Puntaje Perfecto"
            className="w-10 h-10 rounded-lg object-contain bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <p className="font-bold text-sm text-white truncate">Puntaje Perfecto</p>
            <p className="text-[11px] text-sky-200 truncate">ICFES Saber 11°</p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeDrawer}
          className="md:hidden p-1.5 rounded-lg text-slate-200 hover:bg-white/10"
          aria-label="Cerrar menú"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Navegación principal">
        {visibleNav.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-white text-[#0F3D7A] shadow-sm font-semibold'
                  : 'text-sky-100 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
              {item.id === 'vivo' && summary?.activeLiveClass && (
                <span className="ml-auto inline-flex h-2 w-2 rounded-full bg-rose-400" title="En vivo ahora" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <button
          type="button"
          onClick={() => {
            closeDrawer();
            openProfile();
          }}
          className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition"
        >
          <div className="w-9 h-9 rounded-full bg-sky-500/20 text-sky-200 font-bold text-xs flex items-center justify-center shrink-0">
            {currentUser.nombre_completo.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">{currentUser.nombre_completo}</p>
            <p className="text-[11px] text-sky-200 truncate">{ROLE_LABELS[currentUser.rol]}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-white/15 text-xs font-semibold text-slate-200 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-white transition"
        >
          <LogOut className="w-4 h-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F8FD] text-[#0F172A] flex">
      {/* Desktop persistent sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 no-print">
        {SidebarContent}
      </aside>

      {/* Mobile navigation drawer (<dialog> with showModal()) */}
      <dialog
        ref={drawerRef}
        className="pp-drawer"
        aria-label="Menú de navegación"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
      >
        <div className="w-72 max-w-[85vw] h-full shadow-2xl">{SidebarContent}</div>
      </dialog>

      {/* Main content area */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 bg-gradient-to-b from-[#F4F8FD] via-[#EEF5FD] to-[#DCE8FA]">
        <header
          className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#DCE7F5] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 no-print shadow-[0_4px_16px_-12px_rgba(15,61,122,0.18)]"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={openDrawer}
              className="md:hidden p-2 rounded-xl border border-[#DCE7F5] text-[#0F3D7A] hover:bg-[#F4F8FD] shrink-0"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-[#0F3D7A] pp-heading-balance">
                {activeNav?.label || 'Panel Principal'}
              </h1>
              <p className="text-xs text-[#475569] hidden sm:block">
                Puntaje Perfecto · {ROLE_LABELS[currentUser.rol]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {summary?.activeLiveClass && (
              <button
                type="button"
                onClick={() => setActiveTab('vivo')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100"
              >
                <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                <span className="hidden sm:inline">Clase en vivo:</span> {summary.activeLiveClass.materia}
              </button>
            )}
            <button
              type="button"
              onClick={openProfile}
              className="px-3 py-1.5 rounded-lg border border-[#DCE7F5] bg-white text-xs font-semibold text-[#0F3D7A] hover:bg-[#F4F8FD]"
            >
              Mi Perfil
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6 min-w-0">
          {activeTab === 'inicio' && (
            <div className="space-y-6 max-w-5xl">
              {/* Cabecera abierta sin forma de tarjeta cerrada, con paleta azul cielo y profundidad */}
              <div
                className="relative pl-4 sm:pl-6 py-4 sm:py-5 border-l-4 border-[#1558B0] flex flex-col lg:flex-row lg:items-end justify-between gap-4 shadow-[0_14px_30px_-18px_rgba(15,61,122,0.28)]"
                style={{
                  background:
                    'linear-gradient(110deg, rgba(224,238,255,0.92) 0%, rgba(242,247,254,0.88) 55%, rgba(255,255,255,0.75) 100%)',
                }}
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1558B0]">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    {ROLE_LABELS[currentUser.rol]} · Temporada Saber 11°
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2E5E] tracking-tight">
                    Hola,{' '}
                    <span className="text-[#1558B0]">
                      {currentUser.nombre_completo.split(' ')[0]}
                    </span>
                  </h2>
                  <p className="text-sm text-[#334155] leading-relaxed pp-prose-pretty">
                    {acercaDe ||
                      'Programa de preparación ICFES Saber 11° con simulacros cronometrados, guías por dominio, clases en vivo y seguimiento académico.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {currentUser.rol === 'admin' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveTab('estudiantes')}
                        className="px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-sm font-semibold hover:bg-[#0B2E5E] shadow-[0_4px_12px_rgba(15,61,122,0.22)] transition"
                      >
                        Matricular estudiante
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAboutDraft(acercaDe);
                          setAboutModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#BDD4F2] bg-white/90 text-[#0F3D7A] text-sm font-semibold hover:bg-white transition"
                      >
                        <Edit3 className="w-4 h-4" /> Editar mensaje
                      </button>
                    </>
                  )}
                  {currentUser.rol === 'tutor' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveTab('simulacros')}
                        className="px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-sm font-semibold hover:bg-[#0B2E5E] shadow-[0_4px_12px_rgba(15,61,122,0.22)] transition"
                      >
                        Gestionar simulacros
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('vivo')}
                        className="px-3.5 py-2 rounded-lg border border-[#BDD4F2] bg-white/90 text-[#0F3D7A] text-sm font-semibold hover:bg-white transition"
                      >
                        Clase en vivo
                      </button>
                    </>
                  )}
                  {currentUser.rol === 'estudiante' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveTab('simulacros')}
                        className="px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-sm font-semibold hover:bg-[#0B2E5E] shadow-[0_4px_12px_rgba(15,61,122,0.22)] transition"
                      >
                        Presentar simulacro
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('videoteca')}
                        className="px-3.5 py-2 rounded-lg border border-[#BDD4F2] bg-white/90 text-[#0F3D7A] text-sm font-semibold hover:bg-white transition"
                      >
                        Ver videoteca
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Resumen numérico compacto ajustado a su contenido (no tarjetas gigantes) */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="bg-white/95 border border-[#CFE0F5] rounded-xl inline-flex flex-wrap divide-y sm:divide-y-0 sm:divide-x divide-[#E6EEF9] max-w-full shadow-[0_8px_20px_-14px_rgba(15,61,122,0.22)]">
                  <div className="px-5 py-3 flex items-baseline gap-2.5">
                    <span className="text-xl font-bold text-[#0F3D7A] tabular-nums">{summary?.totalEstudiantes ?? 0}</span>
                    <span className="text-xs font-medium text-[#475569]">Estudiantes</span>
                  </div>
                  <div className="px-5 py-3 flex items-baseline gap-2.5">
                    <span className="text-xl font-bold text-[#0F3D7A] tabular-nums">{summary?.totalTutores ?? 0}</span>
                    <span className="text-xs font-medium text-[#475569]">Tutores</span>
                  </div>
                  <div className="px-5 py-3 flex items-baseline gap-2.5">
                    <span className="text-xl font-bold text-[#0F3D7A] tabular-nums">{summary?.totalQuizzes ?? 0}</span>
                    <span className="text-xs font-medium text-[#475569]">Simulacros</span>
                  </div>
                  <div className="px-5 py-3 flex items-baseline gap-2.5">
                    <span className="text-xl font-bold text-[#0F3D7A] tabular-nums">{summary?.totalRecursos ?? 0}</span>
                    <span className="text-xs font-medium text-[#475569]">Guías</span>
                  </div>
                </div>

                {summary?.tutors && summary.tutors.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
                    <span className="text-xs font-semibold text-[#1558B0] shrink-0">Docentes:</span>
                    {summary.tutors.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab('buzon')}
                        className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/95 border border-[#CFE0F5] hover:border-[#0F3D7A] text-xs font-semibold text-[#0F3D7A] shrink-0 transition"
                        title={`Consultar a ${t.nombre_completo}`}
                      >
                        {t.foto_url ? (
                          <img src={t.foto_url} alt="" className="w-6 h-6 rounded-full object-cover" />
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-[#0F3D7A] text-white text-[10px] flex items-center justify-center">
                            {t.nombre_completo
                              .split(' ')
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((w) => w[0]?.toUpperCase() || '')
                              .join('')}
                          </span>
                        )}
                        <span>{t.nombre_completo.split(' ').slice(0, 2).join(' ')}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dos columnas limpias con sombreado inferior suave */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <section className="lg:col-span-6 bg-white/95 border border-[#CFE0F5] rounded-xl overflow-hidden shadow-[0_12px_26px_-16px_rgba(15,61,122,0.22)]">
                  <div className="px-5 py-3.5 border-b border-[#E6EEF9] flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0A2540]">
                      {currentUser.rol === 'admin'
                        ? 'Gestión de Dirección'
                        : currentUser.rol === 'tutor'
                          ? 'Herramientas Docentes'
                          : 'Tu ruta de estudio'}
                    </h3>
                  </div>
                  <div className="divide-y divide-[#E6EEF9]">
                    {(currentUser.rol === 'admin'
                      ? [
                          { tab: 'estudiantes' as TabKey, title: 'Matrícula de estudiantes y tutores', desc: 'Registrar ingresos, activar o suspender cuentas y exportar listado.' },
                          { tab: 'areas' as TabKey, title: 'Materiales y dominios ICFES', desc: 'Organizar guías PDF, enlaces y temarios por materia.' },
                          { tab: 'simulacros' as TabKey, title: 'Banco de simulacros', desc: 'Configurar pruebas cronometradas y consultar puntajes.' },
                          { tab: 'analiticas' as TabKey, title: 'Analíticas e informe imprimible', desc: 'Consolidado académico y tiempos de estudio activo.' },
                        ]
                      : currentUser.rol === 'tutor'
                        ? [
                            { tab: 'areas' as TabKey, title: 'Publicar guías por área', desc: 'Cargar talleres y predicciones en los 25 dominios.' },
                            { tab: 'videoteca' as TabKey, title: 'Videoteca por semanas', desc: 'Subir clases grabadas y revisar visualizaciones.' },
                            { tab: 'vivo' as TabKey, title: 'Transmitir clase en vivo', desc: 'Abrir sala con chat en tiempo real y asistencia.' },
                            { tab: 'buzon' as TabKey, title: 'Responder dudas en buzón', desc: 'Atender preguntas directas de los estudiantes.' },
                          ]
                        : [
                            { tab: 'areas' as TabKey, title: 'Guías y materiales por área', desc: 'Descargar cartillas y talleres organizados por tema.' },
                            { tab: 'simulacros' as TabKey, title: 'Simulacros Saber 11°', desc: 'Presentar pruebas ponderadas y revisar fallos.' },
                            { tab: 'videoteca' as TabKey, title: 'Clases grabadas por semana', desc: 'Repasar explicaciones a tu propio ritmo.' },
                            { tab: 'notas' as TabKey, title: 'Mis calificaciones y evolución', desc: 'Consultar historial de intentos y puntaje ICFES.' },
                          ]
                    ).map((item) => (
                      <button
                        key={item.tab}
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="w-full text-left px-5 py-3.5 hover:bg-[#F4F8FD] transition flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F3D7A]">{item.title}</div>
                          <div className="text-xs text-[#475569] mt-0.5">{item.desc}</div>
                        </div>
                        <span className="text-xs font-semibold text-[#1558B0] shrink-0">Abrir →</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="lg:col-span-6 bg-white/95 border border-[#CFE0F5] rounded-xl overflow-hidden shadow-[0_12px_26px_-16px_rgba(15,61,122,0.22)]">
                  <div className="px-5 py-3.5 border-b border-[#E6EEF9] flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0A2540]">Áreas Evaluadas ICFES Saber 11°</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('areas')}
                      className="text-xs font-semibold text-[#1558B0] hover:underline"
                    >
                      Ver materiales →
                    </button>
                  </div>
                  <div className="divide-y divide-[#E6EEF9]">
                    {SUBJECTS.filter((s) => s.id !== 'general').map((subj) => (
                      <button
                        key={subj.id}
                        type="button"
                        onClick={() => setActiveTab('areas')}
                        className="w-full text-left px-5 py-3 hover:bg-[#F4F8FD] transition flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: subj.accent }}
                          />
                          <div className="min-w-0">
                            <span className="text-sm font-semibold text-[#0F172A]">{subj.label}</span>
                            <span className="text-xs text-[#64748B] ml-2">5 dominios</span>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#0F3D7A] shrink-0">Peso ×{subj.icfesWeight}</span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {activeTab === 'areas' && (
            <SubjectsPanel currentUser={currentUser} students={studentsOnly} onToast={showToast} />
          )}

          {activeTab === 'simulacros' && <QuizzesPanel currentUser={currentUser} onToast={showToast} />}

          {activeTab === 'videoteca' && (
            <VideosPanel currentUser={currentUser} students={studentsOnly} onToast={showToast} />
          )}

          {activeTab === 'vivo' && (
            <LiveAndBuzonPanel mode="live" currentUser={currentUser} onToast={showToast} />
          )}

          {activeTab === 'buzon' && (
            <LiveAndBuzonPanel mode="buzon" currentUser={currentUser} onToast={showToast} />
          )}

          {activeTab === 'ranking' && (
            <ReportsAndRankingPanel tab="ranking" currentUser={currentUser} onToast={showToast} />
          )}

          {activeTab === 'notas' && (
            <ReportsAndRankingPanel tab="notas" currentUser={currentUser} onToast={showToast} />
          )}

          {activeTab === 'estudiantes' && (currentUser.rol === 'admin' || currentUser.rol === 'tutor') && (
            <UsersPanel
              currentUser={currentUser}
              users={users}
              onRefresh={async () => {
                await Promise.all([loadUsers(currentUser.rol), loadSummary()]);
              }}
              onToast={showToast}
            />
          )}

          {activeTab === 'analiticas' && (currentUser.rol === 'admin' || currentUser.rol === 'tutor') && (
            <ReportsAndRankingPanel tab="analiticas" currentUser={currentUser} onToast={showToast} />
          )}
        </main>
      </div>

      {/* Profile Modal */}
      {profileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Mi Perfil</h3>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={pNombre}
                  onChange={(e) => setPNombre(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Teléfono / WhatsApp</label>
                  <input
                    type="text"
                    value={pTelefono}
                    onChange={(e) => setPTelefono(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Grado</label>
                  <input
                    type="text"
                    value={pGrado}
                    onChange={(e) => setPGrado(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Colegio</label>
                <input
                  type="text"
                  value={pColegio}
                  onChange={(e) => setPColegio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              {currentUser.rol !== 'estudiante' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Área / Especialidad</label>
                  <input
                    type="text"
                    value={pEspecialidad}
                    onChange={(e) => setPEspecialidad(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nueva contraseña (dejar vacío para conservar actual)
                </label>
                <input
                  type="password"
                  value={pPassword}
                  onChange={(e) => setPPassword(e.target.value)}
                  minLength={6}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-4 py-2 rounded-xl bg-[#004481] text-white text-sm font-semibold hover:bg-[#003366] disabled:opacity-60"
                >
                  {savingProfile ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin About Banner Modal */}
      {aboutModalOpen && currentUser.rol === 'admin' && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Mensaje Institucional de Bienvenida</h3>
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveAbout} className="space-y-4">
              <textarea
                rows={4}
                required
                value={aboutDraft}
                onChange={(e) => setAboutDraft(e.target.value)}
                className="w-full rounded-xl border border-slate-300 p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAboutModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingAbout}
                  className="px-4 py-2 rounded-xl bg-[#004481] text-white text-sm font-semibold hover:bg-[#003366] disabled:opacity-60"
                >
                  {savingAbout ? 'Guardando…' : 'Actualizar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Banner */}
      {toast && (
        <div
          role="status"
          style={{
            bottom: 'max(1rem, env(safe-area-inset-bottom, 0px))',
          }}
          className={`fixed left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold text-white no-print ${
            toast.type === 'err' ? 'bg-rose-600' : 'bg-[#0F3D7A]'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default App;
