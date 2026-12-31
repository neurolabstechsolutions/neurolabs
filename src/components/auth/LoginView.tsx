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
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../ui/tabs';

interface LoginViewProps {
  onLogin: (usuario: Usuario, recordar: boolean) => void;
  avisoExterno?: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, avisoExterno }) => {
  const { state, validarCredenciales, iniciarSesionCloudNeon, registrarAuditoria } = useAppStore();
  const [modoAcceso, setModoAcceso] = useState<'CLOUD' | 'LOCAL'>(
    state.cloudNeonConfig?.workerUrl ? 'CLOUD' : 'LOCAL'
  );
  const [empresaNit, setEmpresaNit] = useState(
    state.cloudNeonConfig?.empresaIdOrNit || state.empresa?.nit || ''
  );
  const [username, setUsername] = useState(state.cloudNeonConfig?.username || '');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [recordarSesion, setRecordarSesion] = useState(false);
  const [error, setError] = useState<string | null>(avisoExterno || null);
  const [cargando, setCargando] = useState(false);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error && errorSummaryRef.current) {
      errorSummaryRef.current.focus();
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          email: `${res.usuario.username}@${nitClean.replace(/\D/g, '')}.cloud`,
          activo: true,
          ultimoIngreso: new Date().toISOString(),
        };
        onLogin(usuarioCloud, recordarSesion);
        return;
      }

      // Acceso Local (modo offline o usuarios locales del ERP)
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
                {state.empresa?.razonSocial || 'NeuroLabs Tech Solutions S.A.S.'}
              </h1>
              <p className="text-[10.5px] font-mono text-slate-500 font-medium mt-0.5 truncate">
                NIT {state.empresa?.nit || '902100749-9'} · {state.empresa?.ciudad || 'Colombia'}
              </p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-[4px] bg-[#FAF9F6] text-[#0F5132] font-mono text-[10px] font-bold border border-[#E6E3DC] shrink-0">
            v3.5.4
          </span>
        </div>

        {/* Zona Central: Formulario de Autenticación */}
        <div className="w-full max-w-sm mx-auto my-auto px-6 py-8">
          <div className="mb-6">
            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0F5132] mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Acceso Contable &amp; Fiscal</span>
            </p>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight" style={{ textWrap: 'balance' }}>
              Iniciar Sesión
            </h2>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed" style={{ textWrap: 'pretty' }}>
              Ingresa tus credenciales autorizadas. La sesión se bloquea automáticamente tras inactividad.
            </p>
          </div>

          {/* Selector Modo Nube vs Acceso Local */}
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

          {/* Formulario Semántico */}
          <form onSubmit={handleSubmit} method="POST" className="space-y-4">
            {modoAcceso === 'CLOUD' && (
              <div>
                <label htmlFor="login-nit" className="block text-[11px] font-bold text-slate-700 mb-1">
                  NIT o ID de Empresa <span aria-hidden="true" className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  <Input
                    id="login-nit"
                    name="empresaNit"
                    type="text"
                    value={empresaNit}
                    onChange={(e) => setEmpresaNit(e.target.value)}
                    placeholder="902100749-9"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    aria-invalid={Boolean(error && !empresaNit.trim())}
                    required
                    className="pl-9 font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="block text-[11px] font-bold text-slate-700 mb-1">
                Usuario Corporativo <span aria-hidden="true" className="text-rose-600">*</span>
              </label>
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
                  aria-invalid={Boolean(error && !username.trim())}
                  required
                  autoFocus
                  className="pl-9"
                />
              </div>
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
                  aria-invalid={Boolean(error && !password.trim())}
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
                  <span>Ingresar a la Suite Financiera</span>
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
            v3.5.4 · Edición Ejecutiva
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
            <span>MOTOR DIAN UBL 2.1 · PRODUCCIÓN Y HABILITACIÓN</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Res. 000042 / 000165 · SHA-384
          </span>
        </div>

        {/* Bloque Central: Titular + Matriz Continua 1px */}
        <div className="px-10 lg:px-14 my-auto py-10 max-w-2xl space-y-8">
          <div>
            <p className="text-[10.5px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-2">
              Infraestructura Contable &amp; Fiscal
            </p>
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight leading-[1.15]" style={{ textWrap: 'balance' }}>
              Contabilidad de partida doble, facturación electrónica y control presupuestal en un solo libro.
            </h2>
            <p className="text-[13px] text-slate-600 mt-3 leading-relaxed" style={{ textWrap: 'pretty' }}>
              Suite financiera diseñada para <strong className="text-slate-900 font-semibold">NeuroLabs Tech Solutions S.A.S.</strong> con operación dual bajo NIIF para Pymes y marco normativo público NICSP / CCPET.
            </p>
          </div>

          {/* Matriz de Capacidades (Sin tarjetas flotantes — celdas unidas con líneas de 1px) */}
          <div className="border border-[#E6E3DC] bg-white divide-y divide-[#E6E3DC]">
            <div className="grid grid-cols-12">
              <div className="col-span-2 p-4 border-r border-[#E6E3DC] font-mono text-[11px] font-bold text-[#0F5132] bg-[#FAF9F6]">
                01 / DIAN
              </div>
              <div className="col-span-10 p-4">
                <h3 className="text-xs font-bold text-slate-900">Facturación Electrónica, Notas y Eventos RADIAN</h3>
                <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                  Firma XMLDSig XAdES-BES con certificado .p12, cálculo estricto de CUFE/CUDE y transmisión SOAP directa sin intermediarios.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-12">
              <div className="col-span-2 p-4 border-r border-[#E6E3DC] font-mono text-[11px] font-bold text-[#0F5132] bg-[#FAF9F6]">
                02 / NIIF
              </div>
              <div className="col-span-10 p-4">
                <h3 className="text-xs font-bold text-slate-900">Libro Diario, PUC, Tesorería y Estados Financieros</h3>
                <p className="text-[11.5px] text-slate-600 mt-0.5 leading-relaxed">
                  Asientos automáticos balanceados por movimiento, conciliación bancaria, arqueo de caja menor y reportes PDF certificados.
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
                  Persistencia local instantánea sincronizada 24/7 vía Cloudflare Workers, control multi-empresa y bitácora inalterable de cambios.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Derecho Institucional */}
        <div className="px-10 lg:px-14 py-4 border-t border-[#E6E3DC] bg-[#F6F5F1] flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-medium text-slate-700">
            {(state.empresa?.razonSocial || 'NEUROLABS TECH SOLUTIONS S.A.S.').toUpperCase()} · NIT {state.empresa?.nit || '902100749-9'}
          </span>
          <span className="font-mono text-slate-600">Terminal Autorizada</span>
        </div>
      </div>
    </main>
  );
};
