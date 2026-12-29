import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle,
  Scale,
  Database,
  Receipt,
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
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white text-slate-900 select-none">
      {/* =========================================================================
          COLUMNA IZQUIERDA: PORTAL DE ACCESO CORPORATIVO (45% ancho en desktop)
          ========================================================================= */}
      <div className="lg:col-span-5 xl:col-span-5 min-w-0 min-h-screen bg-white flex flex-col justify-between p-6 sm:p-10 lg:p-14 border-r border-slate-200">
        {/* Cabecera Institucional */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 p-1 shadow-2xs flex items-center justify-center shrink-0">
            <img 
              src={LOGO_NEUROLABS_BASE64} 
              alt="Logo Oficial NeuroLabs" 
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xs font-bold tracking-tight text-slate-900 uppercase truncate max-w-[210px]">
                {state.empresa?.razonSocial || 'NeuroLabs Tech Solutions S.A.S.'}
              </h1>
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[9px] font-bold border border-emerald-300 shrink-0">
                v3.4.1
              </span>
            </div>
            <p className="text-[10px] font-mono text-slate-500 font-semibold">
              NIT: {state.empresa?.nit || '902100749-9'} • {state.empresa?.ciudad || 'Colombia'}
            </p>
          </div>
        </div>

        {/* Zona Central: Formulario de Autenticación */}
        <div className="w-full max-w-sm mx-auto my-auto py-8">
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default" className="gap-1.5 font-semibold uppercase text-[10px]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0F5132]" />
                <span>Suite Contable &amp; DIAN</span>
              </Badge>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight" style={{ textWrap: 'balance' }}>
              Iniciar Sesión
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed" style={{ textWrap: 'pretty' }}>
              Ingresa tus credenciales autorizadas. Por seguridad, el sistema bloquea la sesión tras inactividad prolongada.
            </p>
          </div>

          {/* Selector Modo Nube vs Acceso Local */}
          <div className="mb-5">
            <Tabs value={modoAcceso} onValueChange={(v) => { setModoAcceso(v as 'CLOUD' | 'LOCAL'); setError(null); }}>
              <TabsList className="grid grid-cols-2 w-full bg-slate-100">
                <TabsTrigger value="CLOUD" className="text-[11px] gap-1.5">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Nube 24/7 (NIT)</span>
                </TabsTrigger>
                <TabsTrigger value="LOCAL" className="text-[11px] gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Equipo Local</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Mensaje de Error Accesible */}
          {error && (
            <div 
              role="alert" 
              className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5 max-h-40 overflow-y-auto overflow-x-hidden min-w-0"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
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
                <label htmlFor="login-nit" className="block text-xs font-bold text-slate-700 mb-1.5">
                  NIT o ID de Empresa
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input
                    id="login-nit"
                    name="empresaNit"
                    type="text"
                    value={empresaNit}
                    onChange={(e) => setEmpresaNit(e.target.value)}
                    placeholder="902100749-9"
                    required
                    className="pl-9 font-mono"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="login-username" className="block text-xs font-bold text-slate-700 mb-1.5">
                Usuario Corporativo
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <Input
                  id="login-username"
                  name="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={modoAcceso === 'CLOUD' ? 'admin' : 'finanzas'}
                  autoComplete="username"
                  required
                  autoFocus
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                Contraseña de Seguridad
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <Input
                  id="login-password"
                  name="password"
                  type={mostrarPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                  required
                  className="pl-9 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword(!mostrarPassword)}
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1 rounded transition cursor-pointer"
                  tabIndex={-1}
                >
                  {mostrarPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none text-slate-600">
                <input
                  type="checkbox"
                  name="remember"
                  checked={recordarSesion}
                  onChange={(e) => setRecordarSesion(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span className="font-medium text-[11.5px]">Recordar sesión en este equipo</span>
              </label>
            </div>

            <Button
              type="submit"
              disabled={cargando}
              className="w-full gap-2 shadow-xs font-bold"
            >
              {cargando ? (
                <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <span>Ingresar a la Suite Financiera</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Pie Izquierdo */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>Cifrado TLS • Normativa DIAN</span>
          <span className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            v3.4.1 • Suite Ejecutiva
          </span>
        </div>
      </div>

      {/* =========================================================================
          COLUMNA DERECHA: PANEL INSTITUCIONAL & CERTIFICACIÓN DIAN (55% ancho)
          Gradiente corporativo verde-slate NeuroLabs, alta legibilidad
          ========================================================================= */}
      <div className="hidden lg:flex lg:col-span-7 xl:col-span-7 min-h-screen bg-gradient-to-br from-[#071E15] via-[#0B2220] to-[#0F172A] text-white flex-col justify-between p-10 lg:p-14 relative overflow-hidden">
        {/* Marca de Agua Sutil de Fondo */}
        <div className="absolute inset-0 opacity-[0.04] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

        {/* Cabecera de Estado y Certificación */}
        <div className="relative z-10 flex items-center justify-between">
          <Badge variant="outline" className="gap-2 border-emerald-800/70 text-emerald-100 bg-emerald-950/60 py-1 px-3">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Motor DIAN UBL 2.1 • Habilitado en Producción</span>
          </Badge>

          <span className="text-[11px] font-mono text-emerald-200/70">
            Res. 000042 / 000165
          </span>
        </div>

        {/* Bloque Central Informativo */}
        <div className="relative z-10 max-w-xl my-auto py-10 space-y-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Infraestructura Contable & Fiscal
            </p>
            <h2 className="text-3xl font-bold text-white tracking-tight leading-tight">
              Gestión Financiera Institucional, Facturación Electrónica & Cumplimiento Tributario.
            </h2>
            <p className="text-sm text-slate-400 mt-3 leading-relaxed">
              Software ERP desarrollado para NeuroLabs Tech Solutions S.A.S. con soporte integral de contabilidad bajo NIIF para Pymes, nómina electrónica, tesorería y eventos RADIAN.
            </p>
          </div>

          {/* Tres Pilares Ejecutivos */}
          <div className="grid grid-cols-1 gap-3.5 pt-2">
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 border border-slate-700/80">
                <Receipt className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Facturación Electrónica DIAN</h3>
                <p className="text-[11.5px] text-slate-400 mt-0.5 leading-relaxed">
                  Emisión con firma digital XMLDSig, cálculo estricto de CUFE y validación previa oficial ante la DIAN en tiempo real.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 border border-slate-700/80">
                <Scale className="w-4 h-4 text-slate-200" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Contabilidad NIIF & Plan Único de Cuentas (PUC)</h3>
                <p className="text-[11.5px] text-slate-400 mt-0.5 leading-relaxed">
                  Causaciones automáticas en libro diario, conciliación bancaria, control de activos fijos y estados financieros (PyG y Balance).
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800/80 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800 text-slate-200 flex items-center justify-center shrink-0 border border-slate-700/80">
                <Database className="w-4 h-4 text-slate-200" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Seguridad & Sincronización en la Nube</h3>
                <p className="text-[11.5px] text-slate-400 mt-0.5 leading-relaxed">
                  Base de datos local ultrarrápida respaldada continuamente en Neon PostgreSQL 24/7 o Supabase Cloud y bitácora de auditoría inalterable.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Pie Derecho Institucional */}
        <div className="relative z-10 pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>{(state.empresa?.razonSocial || 'NEUROLABS TECH SOLUTIONS S.A.S.').toUpperCase()} • NIT: {state.empresa?.nit || '902100749-9'}</span>
          <span className="text-slate-300 font-mono">Terminal Autorizada</span>
        </div>
      </div>
    </div>
  );
};
