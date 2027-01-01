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
  Search,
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
import { isWebCloudRuntime } from '../../services/cloud/runtimeEnv';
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
  menuMovilAbierto?: boolean;
  onAbrirBuscador?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  titulo, 
  subtitulo, 
  onNuevaFactura,
  onNavegar,
  usuarioActual, 
  onCerrarSesion,
  onToggleMenuMovil,
  menuMovilAbierto = false,
  onAbrirBuscador,
}) => {
  const { state, sincronizarConSupabase, sincronizarConNeon, actualizarTiempoInactividad } = useAppStore();
  const esWebCloud = isWebCloudRuntime();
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
    <header className="h-14 min-h-[56px] bg-white border-b border-[#E6E3DC] px-3 sm:px-5 flex items-center justify-between gap-3 z-30 select-none">
      {/* Botón de Menú Móvil + Migas de Pan Institucionales */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleMenuMovil}
          aria-expanded={menuMovilAbierto}
          aria-controls="mobile-nav-drawer"
          className="md:hidden p-1.5 rounded-[4px] text-slate-600 hover:text-slate-900 hover:bg-[#FAF9F6] transition shrink-0 cursor-pointer"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-semibold text-slate-400">
            {esWebCloud ? 'Cloud SaaS' : 'NeuroLabs'}
          </span>
          <span className="px-1.5 py-0.5 rounded-[3px] font-mono text-[9.5px] font-bold bg-[#FAF9F6] text-[#0F5132] border border-[#E6E3DC]">
            v3.5.7
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <h2 className="text-[13px] font-bold text-slate-900 tracking-tight truncate">
            {titulo}
          </h2>
          <p className="hidden md:block text-[11px] text-slate-500 font-normal truncate">
            {subtitulo}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onAbrirBuscador && (
          <button
            type="button"
            onClick={onAbrirBuscador}
            className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-medium border transition cursor-pointer ${
              esWebCloud
                ? 'rounded-full bg-[#F6F9FC] hover:bg-[#EDF2F7] border-[#E3E8EE] text-[#273951]'
                : 'rounded-[4px] bg-[#FAF9F6] hover:bg-[#EFECE6] border-[#E6E3DC] text-slate-600'
            }`}
            title="Buscar módulo o acción rápida (Ctrl + K)"
            aria-label="Abrir buscador rápido"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="hidden md:inline">Buscar...</span>
            <kbd className="hidden xl:inline text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-white border border-[#E3E8EE] text-slate-500">
              Ctrl+K
            </kbd>
          </button>
        )}

        {/* Matriz Inline Hairline de Estado Fiscal y Seguridad */}
        <div className="hidden lg:flex items-stretch border border-[#E6E3DC] bg-[#FAF9F6] rounded-[4px] divide-x divide-[#E6E3DC] text-[10.5px]">
          <div className="flex items-center gap-1.5 px-2.5 py-1" title="Estado actual del conector DIAN">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0F5132]" aria-hidden="true" />
            <span className="text-slate-500 font-medium">DIAN:</span>
            <span className="font-mono font-bold text-slate-900">
              {state.dianConfig.usarSimuladorDian
                ? 'Pruebas'
                : state.dianConfig.ambiente === '1'
                  ? 'En Vivo'
                  : 'Habilitación'}
            </span>
          </div>

          {(() => {
            const restantes = state.dianConfig.rangoHasta - state.dianConfig.consecutivoActual;
            const fechaVence = new Date(state.dianConfig.resolucionFechaHasta);
            const hoy = new Date();
            const diasRestantes = Math.ceil((fechaVence.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
            const alerta = restantes < 100 || diasRestantes < 30;

            return (
              <div
                className={`flex items-center gap-1 px-2.5 py-1 font-mono ${alerta ? 'text-amber-700 font-bold' : 'text-slate-800 font-semibold'}`}
                title={`Resolución ${state.dianConfig.resolucionNumero}: Vigente hasta ${state.dianConfig.resolucionFechaHasta} (${diasRestantes} días restantes)`}
              >
                <span className="font-sans font-medium text-slate-500">Folios:</span>
                <span>{restantes}</span>
              </div>
            );
          })()}

          <label
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 font-mono text-slate-700"
            title="Tiempo máximo de inactividad antes de cerrar sesión automáticamente"
          >
            <Clock className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
            <select
              value={tiempoInactividad}
              onChange={(e) => actualizarTiempoInactividad(Number(e.target.value))}
              aria-label="Tiempo de bloqueo por inactividad"
              className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value={5}>5m</option>
              <option value={10}>10m</option>
              <option value={15}>15m</option>
              <option value={30}>30m</option>
              <option value={60}>60m</option>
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
            className="h-8 gap-1.5 text-xs font-semibold border-[#D3CEC3] hover:bg-[#FAF9F6]"
            title={esNeonActivo ? 'Sincronización en tiempo real con Neon PostgreSQL 24/7' : 'Sincronización en tiempo real con Supabase (Pull & Push)'}
          >
            {sincronizando ? (
              <>
                <RefreshCw className="w-3 h-3 text-slate-700 animate-spin" aria-hidden="true" />
                <span className="hidden sm:inline text-slate-700">Sincronizando...</span>
              </>
            ) : licenciaSuspendida ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-rose-700" aria-hidden="true" />
                <span className="hidden sm:inline text-rose-700 font-bold">Suspendida</span>
              </>
            ) : sincronizadoOk ? (
              <>
                <Check className="w-3 h-3 text-[#0F5132]" aria-hidden="true" />
                <span className="hidden sm:inline text-[#0F5132] font-bold">En Línea</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-[#0F5132]" aria-hidden="true" />
                <span className="hidden sm:inline text-slate-800">{esNeonActivo ? 'Neon 24/7' : 'Supabase'}</span>
              </>
            )}
          </Button>
        )}

        {/* Badge Sector Público (solo en modo Alcaldía) */}
        {esAlcaldia && (
          <Badge variant="default" className="hidden md:inline-flex gap-1.5 py-1 px-2 text-[10px] font-mono">
            <span>NICSP · CCPET</span>
          </Badge>
        )}

        {/* Botón Maestro "+ Crear" / "Gestión" con matriz hairline de accesos */}
        <div ref={crearWrapRef} className="relative">
          <Button
            ref={crearBtnRef}
            size="sm"
            aria-expanded={crearAbierto}
            onClick={() => setCrearAbierto((prev) => !prev)}
            className={`h-8 gap-1.5 px-3.5 font-semibold text-white ${
              esWebCloud
                ? 'bg-[#533AFD] hover:bg-[#4434D4] rounded-full shadow-[0_4px_14px_-4px_rgba(83,58,253,0.45)]'
                : 'bg-[#0F5132] hover:bg-[#0B3D26] rounded-[5px]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{esAlcaldia ? 'Gestión' : 'Crear'}</span>
            <ChevronDown className={`w-3 h-3 opacity-85 transition-transform ${crearAbierto ? 'rotate-180' : ''}`} aria-hidden="true" />
          </Button>

          {crearAbierto && (
            <div className="absolute right-0 mt-1.5 w-72 rounded-[5px] bg-white border border-[#D3CEC3] shadow-[var(--shadow-elevated)] z-50 overflow-hidden animate-fade-in">
              <div className="px-3 py-2 border-b border-[#E6E3DC] bg-[#FAF9F6] flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                  {esAlcaldia ? 'Accesos Sector Público' : 'Operación Rápida'}
                </span>
                <span className="text-[10px] font-mono font-bold text-[#0F5132]">
                  {esAlcaldia ? 'CCPET' : 'NIIF / DIAN'}
                </span>
              </div>
              <div className="divide-y divide-[#EFECE6]">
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
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition cursor-pointer ${
                        (acc as { destacado?: boolean }).destacado
                          ? 'bg-emerald-50/50 hover:bg-emerald-50 text-[#0F5132]'
                          : 'hover:bg-[#FAF9F6] text-slate-700'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-[4px] flex items-center justify-center shrink-0 border ${
                        (acc as { destacado?: boolean }).destacado
                          ? 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-[#FAF9F6] text-slate-600 border-[#E6E3DC]'
                      }`}>
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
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
          <div className="flex items-center gap-1.5 pl-2 border-l border-[#E6E3DC]">
            <div className="flex items-center gap-2 px-2 py-1 rounded-[4px] bg-[#FAF9F6] border border-[#E6E3DC]">
              <div className="w-6 h-6 rounded-[3px] bg-[#0F5132] text-white flex items-center justify-center font-mono font-bold text-[10px] uppercase">
                {usuarioActual.username.slice(0, 2)}
              </div>
              <div className="hidden xl:block text-left">
                <p className="text-[11px] font-bold text-slate-900 leading-tight truncate max-w-[120px]">
                  {usuarioActual.nombreCompleto}
                </p>
                <span className="text-[9px] font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                  {usuarioActual.rol}
                </span>
              </div>
            </div>

            {onCerrarSesion && (
              <Button
                variant="ghost"
                size="icon"
                onClick={onCerrarSesion}
                aria-label="Cerrar sesión segura"
                title="Cerrar sesión segura"
                className="text-slate-500 hover:text-rose-700 hover:bg-rose-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

