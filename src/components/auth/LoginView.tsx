import React, { useState, useRef, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle,
  Building2,
  Cloud
} from 'lucide-react';
import { Usuario, RolUsuario } from '../../types';
import { useAppStore } from '../../db/store';
import { DEFAULT_NEON_WORKER_URL, migrateLegacyWorkerUrl } from '../../services/cloud/neonWorkerClient';
import { isWebCloudRuntime } from '../../services/cloud/runtimeEnv';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';

interface LoginViewProps {
  onLogin: (usuario: Usuario, recordar: boolean) => void;
  avisoExterno?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, avisoExterno }) => {
  const { state, validarCredenciales, iniciarSesionCloudNeon, registrarAuditoria } = useAppStore();
  const esWebCloud = isWebCloudRuntime();
  const [modoAcceso, setModoAcceso] = useState<'CLOUD' | 'LOCAL'>(
    esWebCloud || state.cloudNeonConfig?.workerUrl ? 'CLOUD' : 'LOCAL'
  );
  const [empresaNit, setEmpresaNit] = useState(
    esWebCloud
      ? state.cloudNeonConfig?.empresaIdOrNit || ''
      : state.cloudNeonConfig?.empresaIdOrNit || state.empresa?.nit || ''
  );
  const [username, setUsername] = useState(state.cloudNeonConfig?.username || '');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [recordarSesion, setRecordarSesion] = useState(false);
  const [error, setError] = useState<string | null>(avisoExterno || null);
  const [cargando, setCargando] = useState(false);
  const [intentoEnvio, setIntentoEnvio] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (esWebCloud && modoAcceso !== 'CLOUD') {
      setModoAcceso('CLOUD');
    }
  }, [esWebCloud, modoAcceso]);

  useEffect(() => {
    if (error && errorSummaryRef.current) {
      errorSummaryRef.current.focus();
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIntentoEnvio(true);
    setError(null);

    const userClean = username.trim();
    const passClean = password.trim();
    const nitClean = empresaNit.trim();

    if (modoAcceso === 'CLOUD' && !nitClean) {
      setError('Ingresa el NIT o ID de la empresa asignado.');
      return;
    }

    if (!userClean) {
      setError('Por favor ingresa tu usuario o correo electrónico institucional.');
      return;
    }

    if (!passClean) {
      setError('Por favor ingresa tu contraseña de acceso.');
      return;
    }

    setCargando(true);
    try {
      if (modoAcceso === 'CLOUD') {
        const workerUrl = migrateLegacyWorkerUrl(state.cloudNeonConfig?.workerUrl || DEFAULT_NEON_WORKER_URL);
        const res = await iniciarSesionCloudNeon({
          workerUrl,
          empresaIdOrNit: nitClean,
          username: userClean,
          password: passClean,
        });
        if (!res.ok || !res.usuario) {
          setError(res.error || 'No fue posible validar las credenciales o la licencia en la nube.');
          setCargando(false);
          return;
        }
        const rolVal = (['ADMIN', 'CONTADOR', 'AUXILIAR'].includes(res.usuario.rol)
          ? res.usuario.rol
          : 'CONTADOR') as RolUsuario;
        const usuarioCloud: Usuario = {
          id: res.usuario.id,
          username: res.usuario.username,
          nombreCompleto: res.usuario.nombreCompleto,
          rol: rolVal,
          email: `${res.usuario.username}@${nitClean.replace(/\D/g, '') || 'empresa'}.cloud`,
          activo: true,
          ultimoIngreso: new Date().toISOString(),
        };
        onLogin(usuarioCloud, recordarSesion);
        return;
      }

      // Acceso Local (solo disponible en la versión de Escritorio)
      const usuarioLocal = validarCredenciales(userClean, passClean);
      if (usuarioLocal) {
        registrarAuditoria('SISTEMA', 'EDITAR', `Inicio de sesión local: ${usuarioLocal.nombreCompleto} (${usuarioLocal.rol})`);
        onLogin(usuarioLocal, recordarSesion);
      } else {
        setError('Credenciales incorrectas o usuario inactivo en el sistema. Verifica usuario y contraseña.');
        setCargando(false);
      }
    } catch (err: any) {
      setError(`Error de autenticación: ${err.message}`);
      setCargando(false);
    }
  };

  const nitInvalido = intentoEnvio && modoAcceso === 'CLOUD' && !empresaNit.trim();
  const userInvalido = intentoEnvio && !username.trim();
  const passInvalido = intentoEnvio && !password.trim();

  if (esWebCloud) {
    return (
      <main className="min-h-screen stripe-mesh-backdrop text-white flex flex-col justify-between select-none relative overflow-x-hidden">
        {/* Topbar minimalista Stripe / Mercury */}
        <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[8px] bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
              <img
                src={LOGO_NEUROLABS_BASE64}
                alt="Logo NeuroLabs Cloud"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">
                  NeuroLabs
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/15 text-[#E0E7FF] border border-white/20">
                  Contabilidad Cloud
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-mono truncate">
                contabilidad.neurolabsolutions.org
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono text-slate-200">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              <span>Neon PostgreSQL 24/7</span>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-slate-200">
              v3.5.7
            </span>
          </div>
        </header>

        {/* Cuerpo Central Asimétrico Stripe + Mercury */}
        <div className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center my-auto z-10">
          {/* Columna Izquierda: Display Ligero Stripe + Preview Composited Fintech */}
          <section className="hidden lg:flex lg:col-span-7 flex-col space-y-8 pr-4">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-[#E0E7FF] w-fit">
                <ShieldCheck className="w-3.5 h-3.5 text-[#A5B4FC]" aria-hidden="true" />
                <span>Infraestructura Contable &amp; Fiscal Multi-Empresa · NIIF / NICSP</span>
              </div>

              <h1
                className="text-[44px] xl:text-[50px] font-light tracking-[-0.03em] leading-[1.08] text-white"
                style={{ textWrap: 'balance' }}
              >
                Finanzas empresariales, tesorería real y control DIAN en la nube.
              </h1>

              <p
                className="text-[15px] font-light text-slate-200/90 leading-relaxed max-w-xl"
                style={{ textWrap: 'pretty' }}
              >
                Accede desde cualquier navegador o teléfono a tus estados financieros auditados, arqueo de caja en tiempo real y facturación UBL 2.1 con aislamiento estricto por NIT.
              </p>
            </div>

            {/* Panel Composited estilo Mercury / Stripe Dashboard */}
            <div className="rounded-[16px] bg-[#171721]/90 border border-white/15 p-5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] space-y-4 max-w-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#EA2261]" aria-hidden="true" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F5E9D4]" aria-hidden="true" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span className="ml-2 text-[11px] font-mono text-slate-300">
                    ledger.neurolabsolutions.org · Multi-Tenant
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#533AFD]/30 text-[#C7D2FE] border border-[#635BFF]/40">
                  SHA-256 Verificado
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-[10px] bg-[#1E1E2A] border border-white/10 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium block">
                    Partida Doble
                  </span>
                  <span className="text-lg font-normal font-mono text-white mt-1 block">
                    100% PUC
                  </span>
                  <span className="text-[10px] text-emerald-300 mt-0.5 block">Balanceado</span>
                </div>
                <div className="rounded-[10px] bg-[#1E1E2A] border border-white/10 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium block">
                    Efectivo Real
                  </span>
                  <span className="text-lg font-normal font-mono text-white mt-1 block">
                    1105 / 1110
                  </span>
                  <span className="text-[10px] text-[#A5B4FC] mt-0.5 block">Sin traslados inflados</span>
                </div>
                <div className="rounded-[10px] bg-[#1E1E2A] border border-white/10 p-3">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium block">
                    Respaldo Nube
                  </span>
                  <span className="text-lg font-normal font-mono text-white mt-1 block">
                    TLS 1.3
                  </span>
                  <span className="text-[10px] text-slate-300 mt-0.5 block">Aislado por NIT</span>
                </div>
              </div>
            </div>
          </section>

          {/* Columna Derecha: Tarjeta Blanca Elevada de Autenticación */}
          <section className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="rounded-[16px] bg-white text-[#0D253D] border border-white/60 shadow-[0_24px_64px_-12px_rgba(10,37,64,0.42)] p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#533AFD] mb-1">
                  Portal Empresarial Multi-Tenant
                </p>
                <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[#0D253D]" style={{ textWrap: 'balance' }}>
                  Ingresa a tu empresa
                </h2>
                <p className="text-xs text-[#64748D] mt-1 leading-relaxed">
                  Conecta con el NIT asignado y tus credenciales corporativas en Neon PostgreSQL.
                </p>
              </div>

              {error && (
                <div
                  ref={errorSummaryRef}
                  tabIndex={-1}
                  role="alert"
                  className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-start gap-2.5 max-h-40 overflow-y-auto focus-visible:outline-2 focus-visible:outline-[#533AFD]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
                  <span className="leading-snug break-words min-w-0">
                    {/<[a-z][\s\S]*>/i.test(error)
                      ? 'No se pudo procesar la respuesta del servidor en la nube. Verifica tu conexión e inténtalo de nuevo.'
                      : error}
                  </span>
                </div>
              )}

              <form onSubmit={handleSubmit} method="POST" noValidate className="space-y-4">
                <div>
                  <label htmlFor="login-nit" className="block text-[11px] font-semibold text-[#0D253D]">
                    NIT o ID de Empresa <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <span id="nit-hint" className="block text-[10.5px] text-[#64748D] mb-1.5">
                    Número tributario sin espacios (ej. 900123456-1)
                  </span>
                  <div className="relative">
                    <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748D] pointer-events-none" aria-hidden="true" />
                    <Input
                      id="login-nit"
                      name="empresaNit"
                      type="text"
                      value={empresaNit}
                      onChange={(e) => setEmpresaNit(e.target.value)}
                      placeholder="Ej: 900123456-1"
                      autoComplete="organization"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="next"
                      aria-describedby={nitInvalido ? 'nit-hint nit-error' : 'nit-hint'}
                      aria-invalid={nitInvalido}
                      required
                      className="pl-9 font-mono h-10 rounded-[8px] border-[#A8C3DE] focus-visible:border-[#533AFD] focus-visible:ring-[#533AFD]"
                    />
                  </div>
                  {nitInvalido && (
                    <p id="nit-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                      Ingresa el NIT o ID de la empresa para conectarte a tu espacio en la nube.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="login-username" className="block text-[11px] font-semibold text-[#0D253D]">
                    Usuario Corporativo <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <span id="user-hint" className="block text-[10.5px] text-[#64748D] mb-1.5">
                    Identificador asignado por tu administrador
                  </span>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748D] pointer-events-none" aria-hidden="true" />
                    <Input
                      id="login-username"
                      name="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin"
                      autoComplete="username"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="next"
                      aria-describedby={userInvalido ? 'user-hint user-error' : 'user-hint'}
                      aria-invalid={userInvalido}
                      required
                      autoFocus
                      className="pl-9 h-10 rounded-[8px] border-[#A8C3DE] focus-visible:border-[#533AFD] focus-visible:ring-[#533AFD]"
                    />
                  </div>
                  {userInvalido && (
                    <p id="user-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                      Ingresa tu usuario corporativo autorizado.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-[11px] font-semibold text-[#0D253D] mb-1.5">
                    Contraseña <span aria-hidden="true" className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748D] pointer-events-none" aria-hidden="true" />
                    <Input
                      id="login-password"
                      name="password"
                      type={mostrarPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoComplete="current-password"
                      enterKeyHint="done"
                      aria-describedby={passInvalido ? 'pass-error' : undefined}
                      aria-invalid={passInvalido}
                      required
                      className="pl-9 pr-10 h-10 rounded-[8px] border-[#A8C3DE] focus-visible:border-[#533AFD] focus-visible:ring-[#533AFD]"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarPassword(!mostrarPassword)}
                      aria-pressed={mostrarPassword}
                      aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748D] hover:text-[#0D253D] p-1.5 rounded-full transition cursor-pointer"
                    >
                      {mostrarPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                  </div>
                  {passInvalido && (
                    <p id="pass-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                      Ingresa tu contraseña de seguridad.
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label htmlFor="login-remember" className="flex items-center gap-2 cursor-pointer select-none text-[#273951]">
                    <input
                      id="login-remember"
                      type="checkbox"
                      name="remember"
                      checked={recordarSesion}
                      onChange={(e) => setRecordarSesion(e.target.checked)}
                      className="w-4 h-4 rounded border-[#A8C3DE] accent-[#533AFD]"
                    />
                    <span className="text-[11.5px] font-medium">Mantener sesión iniciada</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={cargando}
                  className="w-full h-10 rounded-full bg-[#533AFD] hover:bg-[#4434D4] active:bg-[#2E2B8C] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-[0_8px_20px_-6px_rgba(83,58,253,0.55)] disabled:opacity-50 cursor-pointer"
                >
                  {cargando ? (
                    <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <span>Ingresar a Contabilidad Cloud</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-[#E3E8EE] flex items-center justify-between text-[10.5px] text-[#64748D]">
                <span className="font-mono">JWT · HTTPS TLS 1.3</span>
                <span className="font-mono text-[#533AFD] font-semibold">API Edge Activa</span>
              </div>
            </div>
          </section>
        </div>

        {/* Pie Web */}
        <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300/80 z-10">
          <span>NeuroLabs Cloud · Plataforma Contable SaaS Colombia</span>
          <span className="font-mono">NIIF Pymes · NICSP / CCPET · DIAN UBL 2.1</span>
        </footer>
      </main>
    );
  }

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#F6F5F1] text-slate-900 select-none">
      {/* =========================================================================
          COLUMNA IZQUIERDA: TERMINAL DE ACCESO (42% ancho en desktop)
          Superficie blanca plana separada por línea hairline de 1px (#E6E3DC)
          ========================================================================= */}
      <div className="lg:col-span-5 xl:col-span-5 min-w-0 min-h-screen bg-white flex flex-col justify-between border-r border-[#E6E3DC]">
        {/* Cabecera Institucional (franja hairline superior) */}
        <div className="px-6 sm:px-10 py-5 border-b border-[#E6E3DC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[5px] bg-white border border-[#E6E3DC] p-1 flex items-center justify-center shrink-0">
              <img 
                src={LOGO_NEUROLABS_BASE64} 
                alt="Logo Oficial NeuroLabs" 
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-xs font-bold tracking-tight text-slate-900 uppercase truncate">
                {esWebCloud
                  ? 'NeuroLabs ERP Cloud'
                  : (state.empresa?.razonSocial || 'NeuroLabs Tech Solutions S.A.S.')}
              </h1>
              <p className="text-[10.5px] font-mono text-slate-500 font-medium mt-0.5 truncate">
                {esWebCloud
                  ? 'Consola Contable Multi-Empresa · Nube 24/7'
                  : `NIT ${state.empresa?.nit || '902100749-9'} · ${state.empresa?.ciudad || 'Colombia'}`}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-[4px] bg-[#FAF9F6] text-[#0F5132] font-mono text-[10px] font-bold border border-[#E6E3DC] shrink-0">
            v3.5.7
          </span>
        </div>

        {/* Zona Central: Formulario de Autenticación */}
        <div className="w-full max-w-sm mx-auto my-auto px-6 py-8">
          <div className="mb-6">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0F5132] mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{esWebCloud ? 'Acceso Empresarial en la Nube' : 'Acceso Contable & Fiscal'}</span>
            </p>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight" style={{ textWrap: 'balance' }}>
              Iniciar Sesión
            </h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed" style={{ textWrap: 'pretty' }}>
              {esWebCloud
                ? 'Ingresa el NIT de tu empresa y tus credenciales autorizadas. Datos aislados en tiempo real.'
                : 'Ingresa tus credenciales autorizadas. La sesión se bloquea automáticamente tras inactividad.'}
            </p>
          </div>

          {/* Selector Modo Nube vs Acceso Local (en Web Cloud se opera exclusivamente por Nube Multi-Tenant) */}
          {!esWebCloud ? (
            <div className="mb-5">
              <Tabs value={modoAcceso} onValueChange={(v) => { setModoAcceso(v as 'CLOUD' | 'LOCAL'); setError(null); }}>
                <TabsList className="grid grid-cols-2 w-full bg-[#FAF9F6] border border-[#E6E3DC] p-0.5 rounded-[5px]">
                  <TabsTrigger value="CLOUD" className="text-[11px] gap-1.5 rounded-[4px] data-[state=active]:bg-white data-[state=active]:text-[#0F5132] data-[state=active]:border data-[state=active]:border-[#E6E3DC]">
                    <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Nube 24/7 (NIT)</span>
                  </TabsTrigger>
                  <TabsTrigger value="LOCAL" className="text-[11px] gap-1.5 rounded-[4px] data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:border data-[state=active]:border-[#E6E3DC]">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Equipo Local</span>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          ) : (
            <div className="mb-5 px-3 py-2 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC] flex items-center justify-between text-[10.5px]">
              <span className="flex items-center gap-1.5 font-semibold text-[#0F5132]">
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Conexión Cloud 24/7 Activa</span>
              </span>
              <span className="font-mono text-slate-500">Neon PostgreSQL</span>
            </div>
          )}

          {/* Mensaje de Error Accesible y Enfocable */}
          {error && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              className="mb-4 p-3 rounded-[5px] bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-start gap-2.5 max-h-40 overflow-y-auto overflow-x-hidden min-w-0 focus-visible:outline-2 focus-visible:outline-[#0F5132]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
              <span className="leading-snug break-words min-w-0">
                {/<[a-z][\s\S]*>/i.test(error)
                  ? 'No se pudo procesar la respuesta del servidor en la nube. Verifica tu conexión e inténtalo de nuevo.'
                  : error}
              </span>
            </div>
          )}

          {/* Formulario Semántico (Modern Web Guidance: autofill-sign-in-form + validate-input-after-interaction) */}
          <form onSubmit={handleSubmit} method="POST" noValidate className="space-y-4">
            {modoAcceso === 'CLOUD' && (
              <div>
                <label htmlFor="login-nit" className="block text-[11px] font-bold text-slate-700">
                  NIT o ID de Empresa <span aria-hidden="true" className="text-rose-600">*</span>
                </label>
                <span id="nit-hint" className="block text-[10px] text-slate-500 mb-1">
                  Número tributario asignado sin espacios (ej. 900123456-1)
                </span>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  <Input
                    id="login-nit"
                    name="empresaNit"
                    type="text"
                    value={empresaNit}
                    onChange={(e) => setEmpresaNit(e.target.value)}
                    placeholder={esWebCloud ? 'Ej: 900123456-1' : '902100749-9'}
                    autoComplete="organization"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    aria-describedby={nitInvalido ? 'nit-hint nit-error' : 'nit-hint'}
                    aria-invalid={nitInvalido}
                    required
                    className="pl-9 font-mono"
                  />
                </div>
                {nitInvalido && (
                  <p id="nit-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                    Ingresa el NIT o ID de la empresa para conectarte a tu espacio en la nube.
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="block text-[11px] font-bold text-slate-700">
                Usuario Corporativo <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <span id="user-hint" className="block text-[10px] text-slate-500 mb-1">
                Tu nombre de usuario asignado (sin espacios ni mayúsculas)
              </span>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                <Input
                  id="login-username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={modoAcceso === 'CLOUD' ? 'admin' : 'finanzas'}
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  aria-describedby={userInvalido ? 'user-hint user-error' : 'user-hint'}
                  aria-invalid={userInvalido}
                  required
                  autoFocus
                  className="pl-9"
                />
              </div>
              {userInvalido && (
                <p id="user-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                  Ingresa tu usuario corporativo autorizado.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-[11px] font-bold text-slate-700 mb-1">
                Contraseña de Seguridad <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                <Input
                  id="login-password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  enterKeyHint="done"
                  aria-describedby={passInvalido ? 'pass-error' : undefined}
                  aria-invalid={passInvalido}
                  required
                  className="pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  aria-pressed={mostrarPassword}
                  aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1.5 rounded-[4px] transition cursor-pointer"
                >
                  {mostrarPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
              {passInvalido && (
                <p id="pass-error" className="mt-1 text-[10.5px] text-rose-700 font-medium">
                  Ingresa tu contraseña de seguridad.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label htmlFor="login-remember" className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
                <input
                  id="login-remember"
                  type="checkbox"
                  name="remember"
                  checked={recordarSesion}
                  onChange={(e) => setRecordarSesion(e.target.checked)}
                  className="w-4 h-4 rounded-[3px] border-[#D3CEC3] accent-[#0F5132] focus:ring-[#0F5132]"
                />
                <span className="font-medium text-[11.5px]">Recordar sesión en este equipo</span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={cargando}
              className="w-full gap-2 font-bold h-9.5"
            >
              {cargando ? (
                <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <span>{esWebCloud ? 'Ingresar al Portal Cloud' : 'Ingresar a la Suite Financiera'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Pie Izquierdo */}
        <div className="px-6 sm:px-10 py-4 border-t border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-mono">TLS 1.3 · DIAN UBL 2.1</span>
          <span className="font-mono font-bold text-[#0F5132]">
            v3.5.7 · {esWebCloud ? 'Web Cloud SaaS' : 'Edición Ejecutiva'}
          </span>
        </div>
      </div>

      {/* =========================================================================
          COLUMNA DERECHA: ESPECIFICACIÓN EDITORIAL SIN TARJETAS (58% ancho)
          Papel institucional cálido #FAF9F6 dividido por líneas hairline 1px #E6E3DC
          ========================================================================= */}
      <div className="hidden lg:flex lg:col-span-7 xl:col-span-7 min-h-screen bg-[#FAF9F6] text-slate-900 flex-col justify-between">
        {/* Cabecera de Estado Técnico */}
        <div className="px-10 lg:px-14 py-5 border-b border-[#E6E3DC] flex items-center justify-between bg-[#F6F5F1]">
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold text-slate-700">
            <span className="w-2 h-2 rounded-full bg-[#0F5132]" aria-hidden="true" />
            <span>{esWebCloud ? 'PLATAFORMA CONTABLE CLOUD · MULTI-EMPRESA' : 'MOTOR DIAN UBL 2.1 · PRODUCCIÓN Y HABILITACIÓN'}</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            {esWebCloud ? 'Cloudflare + Neon PostgreSQL' : 'Res. 000042 / 000165 · SHA-384'}
          </span>
        </div>

        {/* Bloque Central: Titular + Matriz Continua 1px */}
        <div className="px-10 lg:px-14 my-auto py-10 max-w-2xl space-y-8">
          <div>
            <p className="text-[10.5px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2">
              {esWebCloud ? 'Arquitectura Financiera SaaS · Colombia' : 'Infraestructura Contable & Fiscal'}
            </p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight leading-[1.15]" style={{ textWrap: 'balance' }}>
              Contabilidad de partida doble, tesorería real y control fiscal en un solo libro.
            </h2>
            <p className="text-[13px] text-slate-600 mt-3 leading-relaxed" style={{ textWrap: 'pretty' }}>
              {esWebCloud ? (
                <>
                  Plataforma empresarial operada por <strong className="text-slate-900 font-semibold">NeuroLabs Cloud</strong> con aislamiento estricto por NIT, operación dual NIIF para Pymes / sector público NICSP y respaldo continuo 24/7.
                </>
              ) : (
                <>
                  Suite financiera diseñada para <strong className="text-slate-900 font-semibold">NeuroLabs Tech Solutions S.A.S.</strong> con operación dual bajo NIIF para Pymes y marco normativo público NICSP / CCPET.
                </>
              )}
            </p>
          </div>

          {/* Matriz de Capacidades (Sin tarjetas flotantes — celdas unidas con líneas de 1px) */}
          <div className="border border-[#E6E3DC] bg-white divide-y divide-[#E6E3DC]">
            <div className="grid grid-cols-12">
              <div className="col-span-2 p-4 border-r border-[#E6E3DC] font-mono text-[11px] font-bold text-[#0F5132] bg-[#FAF9F6]">
                01 / DIAN
              </div>
              <div className="col-span-10 p-4">
                <h3 className="text-xs font-bold text-slate-900">Facturación Electrónica, Notas y Documentos Soporte</h3>
                <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                  Construcción UBL 2.1, cálculo estricto de CUFE/CUDE, QR verificable y trazabilidad fiscal integrada.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-12">
              <div className="col-span-2 p-4 border-r border-[#E6E3DC] font-mono text-[11px] font-bold text-[#0F5132] bg-[#FAF9F6]">
                02 / NIIF
              </div>
              <div className="col-span-10 p-4">
                <h3 className="text-xs font-bold text-slate-900">Libro Diario, Control de Efectivo Real y Estados PDF</h3>
                <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                  Asientos automáticos de partida doble, arqueo de caja menor sin inflar saldos e informes de asamblea con sello SHA-256.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-12">
              <div className="col-span-2 p-4 border-r border-[#E6E3DC] font-mono text-[11px] font-bold text-[#0F5132] bg-[#FAF9F6]">
                03 / CLOUD
              </div>
              <div className="col-span-10 p-4">
                <h3 className="text-xs font-bold text-slate-900">Respaldo Continuo en Neon PostgreSQL &amp; Auditoría</h3>
                <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                  Acceso desde navegador o escritorio con sincronización 24/7 vía Cloudflare Workers, control de licencias y bitácora de cambios.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Derecho Institucional */}
        <div className="px-10 lg:px-14 py-4 border-t border-[#E6E3DC] bg-[#F6F5F1] flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-medium text-slate-700">
            {esWebCloud
              ? 'NEUROLABS CLOUD · PLATAFORMA MULTI-EMPRESA'
              : `${(state.empresa?.razonSocial || 'NEUROLABS TECH SOLUTIONS S.A.S.').toUpperCase()} · NIT ${state.empresa?.nit || '902100749-9'}`}
          </span>
          <span className="font-mono text-slate-600">{esWebCloud ? 'Acceso Web Seguro' : 'Terminal Autorizada'}</span>
        </div>
      </div>
    </main>
  );
};
