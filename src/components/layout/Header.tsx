import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  ChevronDown,
  LogOut,
  ChevronRight,
  RefreshCw,
  Cloud,
  Check,
  Menu,
  Clock,
  FileText,
  ShoppingBag,
  FileSpreadsheet,
  Users,
  Wallet,
  Layers,
  Landmark,
  Receipt,
  ShieldCheck
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Usuario } from '../../types';
import { TabActiva } from './Sidebar';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

interface HeaderProps {
  titulo: string;
  subtitulo: string;
  onNuevaFactura: () => void;
  onNavegar?: (tab: TabActiva) => void;
  usuarioActual?: Usuario | null;
  onCerrarSesion?: () => void;
  onToggleMenuMovil?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  titulo, 
  subtitulo, 
  onNuevaFactura,
  onNavegar,
  usuarioActual, 
  onCerrarSesion,
  onToggleMenuMovil
}) => {
  const { state, sincronizarConSupabase, sincronizarConNeon, actualizarTiempoInactividad } = useAppStore();
  const [sincronizando, setSincronizando] = useState(false);
  const [sincronizadoOk, setSincronizadoOk] = useState(false);
  const [crearAbierto, setCrearAbierto] = useState(false);
  const crearWrapRef = useRef<HTMLDivElement>(null);
  const crearBtnRef = useRef<HTMLButtonElement>(null);
  const tiempoInactividad = state.inactividadMinutos || 15;

  useEffect(() => {
    if (!crearAbierto) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (crearWrapRef.current && !crearWrapRef.current.contains(e.target as Node)) {
        setCrearAbierto(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCrearAbierto(false);
        crearBtnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [crearAbierto]);

  const esAlcaldia = state.empresa?.perfilNormativo === 'PUBLICO_ALCALDIA';
  const esNeonActivo = state.cloudProvider === 'NEON_WORKER' && Boolean(state.cloudNeonConfig?.conectado && state.cloudNeonConfig?.jwtToken);
  const licenciaSuspendida = esNeonActivo && Boolean(state.cloudNeonConfig?.bloqueoMensaje || state.cloudNeonConfig?.licenciaEstado === 'SUSPENDIDO');
  const puedeSincronizarNube = esNeonActivo || Boolean(state.supabaseConfig?.url && state.supabaseConfig?.anonKey);

  const handleSincronizarNube = async () => {
    if (!puedeSincronizarNube) return;
    setSincronizando(true);
    try {
      if (esNeonActivo) {
        await sincronizarConNeon('SUBIR');
      } else {
        // Sincronización bidireccional con Supabase
        await sincronizarConSupabase('BAJAR');
        await sincronizarConSupabase('SUBIR');
      }
      setSincronizadoOk(true);
      setTimeout(() => setSincronizadoOk(false), 3000);
    } catch (e) {
      console.error('Error sincronizando con la nube:', e);
    } finally {
      setSincronizando(false);
    }
  };

  const accionesRapidas = esAlcaldia
    ? [
        { label: 'Presupuesto CCPET / CDP / RP', sub: 'Cadena presupuestal', icon: Landmark, action: () => onNavegar?.('pub_presupuesto') },
        { label: 'Liquidación Predial & Rentas', sub: 'Catastro e ICA municipal', icon: Receipt, action: () => onNavegar?.('pub_tributario') },
        { label: 'SECOP II & Entes de Control', sub: 'CHIP / FUT / SIA Observa', icon: ShieldCheck, action: () => onNavegar?.('pub_control') },
        { label: 'Tercero / Contratista', sub: 'Registro único de terceros', icon: Users, action: () => onNavegar?.('terceros') },
      ]
    : [
        { label: 'Factura Electrónica DIAN', sub: 'Emisión inmediata con CUFE', icon: FileText, action: () => onNuevaFactura(), destacado: true },
        { label: 'Compra / Gasto a Proveedor', sub: 'Causación contable e IVA', icon: ShoppingBag, action: () => onNavegar?.('compras') },
        { label: 'Cotización Comercial', sub: 'Propuesta y conversión a venta', icon: FileSpreadsheet, action: () => onNavegar?.('cotizaciones') },
        { label: 'Tercero (Cliente / Prov.)', sub: 'Directorio fiscal y DIAN', icon: Users, action: () => onNavegar?.('terceros') },
        { label: 'Movimiento de Tesorería', sub: 'Bancos, caja menor y egresos', icon: Wallet, action: () => onNavegar?.('tesoreria') },
        { label: 'Asiento Contable Manual', sub: 'Comprobante de diario NIIF', icon: Layers, action: () => onNavegar?.('asientos') },
      ];

  return (
    <header className="h-15 min-h-[60px] bg-white border-b border-slate-200/90 px-3 sm:px-6 flex items-center justify-between gap-3 z-30 select-none">
      {/* Botón de Menú Móvil + Migas de Pan Institucionales */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMenuMovil}
          className="md:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-semibold text-slate-400">NeuroLabs</span>
          <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
            v3.4.1
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
        </div>

        <div className="min-w-0">
          <h2 className="text-[13.5px] font-extrabold text-slate-900 tracking-tight truncate">
            {titulo}
          </h2>
          <p className="hidden md:block text-[11px] text-slate-500 font-medium truncate">
            {subtitulo}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Franja Consolidada de Estado Fiscal y Seguridad */}
        <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-50/90 border border-slate-200/90 text-[10.5px]">
          {/* Estado Conexión DIAN */}
          <div className="flex items-center gap-1.5" title="Estado actual del conector DIAN">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-500 font-medium">DIAN:</span>
            <span className="font-bold text-slate-800">
              {state.dianConfig.usarSimuladorDian
                ? 'Pruebas'
                : state.dianConfig.ambiente === '1'
                  ? 'En Vivo'
                  : 'Habilitación'}
            </span>
          </div>

          <span className="h-3.5 w-px bg-slate-200" aria-hidden="true" />

          {/* Folios Restantes de Resolución DIAN */}
          {(() => {
            const restantes = state.dianConfig.rangoHasta - state.dianConfig.consecutivoActual;
            const fechaVence = new Date(state.dianConfig.resolucionFechaHasta);
            const hoy = new Date();
            const diasRestantes = Math.ceil((fechaVence.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
            const alerta = restantes < 100 || diasRestantes < 30;

            return (
              <div
                className={`flex items-center gap-1 font-mono ${alerta ? 'text-amber-700 font-bold' : 'text-slate-700 font-semibold'}`}
                title={`Resolución ${state.dianConfig.resolucionNumero}: Vigente hasta ${state.dianConfig.resolucionFechaHasta} (${diasRestantes} días restantes)`}
              >
                <span className="font-sans font-medium text-slate-500">Folios:</span>
                <span>{restantes}</span>
              </div>
            );
          })()}

          <span className="hidden xl:inline-block h-3.5 w-px bg-slate-200" aria-hidden="true" />

          {/* Selector de Tiempo de Cierre Automático por Inactividad */}
          <label
            className="hidden xl:inline-flex items-center gap-1 font-mono text-slate-700"
            title="Tiempo máximo de inactividad antes de cerrar sesión automáticamente"
          >
            <Clock className="w-3 h-3 text-[#0F5132]" />
            <select
              value={tiempoInactividad}
              onChange={(e) => actualizarTiempoInactividad(Number(e.target.value))}
              aria-label="Tiempo de bloqueo por inactividad"
              className="bg-transparent font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value={5}>5 min</option>
              <option value={10}>10 min</option>
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={60}>60 min</option>
            </select>
          </label>
        </div>

        {/* Botón de Sincronización en Tiempo Real con la Nube (Neon 24/7 o Supabase) */}
        {puedeSincronizarNube && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleSincronizarNube}
            disabled={sincronizando}
            className="h-8 gap-1.5 text-xs font-semibold border-slate-200 hover:border-slate-300 hover:bg-slate-50"
            title={esNeonActivo ? 'Sincronización en tiempo real con Neon PostgreSQL 24/7' : 'Sincronización en tiempo real con Supabase (Pull & Push)'}
          >
            {sincronizando ? (
              <>
                <RefreshCw className="w-3 h-3 text-slate-700 animate-spin" />
                <span className="hidden sm:inline text-slate-700">Sincronizando...</span>
              </>
            ) : licenciaSuspendida ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-red-600" />
                <span className="hidden sm:inline text-red-700 font-bold">Licencia Suspendida</span>
              </>
            ) : sincronizadoOk ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="hidden sm:inline text-emerald-700 font-bold">¡En Línea!</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#0F5132]" />
                <span className="hidden sm:inline text-slate-800">{esNeonActivo ? 'Neon Cloud 24/7' : 'Supabase Cloud'}</span>
              </>
            )}
          </Button>
        )}

        {/* Badge Sector Público (solo en modo Alcaldía) */}
        {esAlcaldia && (
          <Badge variant="default" className="hidden md:inline-flex gap-1.5 py-1 px-2.5 text-[10px]">
            <span>Entidad Territorial • NICSP</span>
          </Badge>
        )}

        {/* Botón Maestro "+ Crear" (Estilo SaaS Contable con Panel de Accesos Directos) */}
        <div ref={crearWrapRef} className="relative">
          <Button
            ref={crearBtnRef}
            size="sm"
            aria-expanded={crearAbierto}
            onClick={() => setCrearAbierto((prev) => !prev)}
            className="h-8 gap-1.5 px-3 shadow-xs font-bold bg-[#0F5132] hover:bg-[#0B3D26] text-white rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{esAlcaldia ? 'Gestión' : 'Crear'}</span>
            <ChevronDown className={`w-3 h-3 opacity-85 transition-transform ${crearAbierto ? 'rotate-180' : ''}`} />
          </Button>

          {crearAbierto && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white border border-slate-200 shadow-[var(--shadow-elevated)] p-2 z-50 animate-fade-in">
              <div className="px-2.5 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {esAlcaldia ? 'Accesos Sector Público' : 'Creación Rápida'}
                </span>
                <span className="text-[10px] font-semibold text-[#0F5132]">
                  {esAlcaldia ? 'CCPET / NICSP' : 'NIIF / DIAN'}
                </span>
              </div>
              <div className="space-y-0.5">
                {accionesRapidas.map((acc) => {
                  const Icon = acc.icon;
                  return (
                    <button
                      key={acc.label}
                      type="button"
                      onClick={() => {
                        setCrearAbierto(false);
                        acc.action();
                      }}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition cursor-pointer ${
                        (acc as { destacado?: boolean }).destacado
                          ? 'bg-emerald-50/70 hover:bg-emerald-100/70 text-[#0F5132]'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        (acc as { destacado?: boolean }).destacado
                          ? 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{acc.label}</div>
                        <div className="text-[10.5px] text-slate-500 truncate">{acc.sub}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Perfil del Usuario Autenticado */}
        {usuarioActual && (
          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
            <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="w-6 h-6 rounded-full bg-[#0F5132] text-white flex items-center justify-center font-bold text-[10px] uppercase shadow-2xs">
                {usuarioActual.username.slice(0, 2)}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-[11px] font-bold text-slate-900 leading-tight truncate max-w-[120px]">
                  {usuarioActual.nombreCompleto}
                </p>
                <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-wider block">
                  {usuarioActual.rol}
                </span>
              </div>
            </div>

            {onCerrarSesion && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onCerrarSesion}
                title="Cerrar sesión segura"
                className="text-slate-400 hover:text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

