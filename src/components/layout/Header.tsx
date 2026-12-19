import React, { useState } from 'react';
import { PlusCircle, LogOut, ChevronRight, RefreshCw, Cloud, Check, Menu, Clock } from 'lucide-react';
import { useAppStore } from '../../db/store';
import { Usuario } from '../../types';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

interface HeaderProps {
  titulo: string;
  subtitulo: string;
  onNuevaFactura: () => void;
  usuarioActual?: Usuario | null;
  onCerrarSesion?: () => void;
  onToggleMenuMovil?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  titulo, 
  subtitulo, 
  onNuevaFactura, 
  usuarioActual, 
  onCerrarSesion,
  onToggleMenuMovil
}) => {
  const { state, sincronizarConSupabase, sincronizarConNeon, actualizarTiempoInactividad } = useAppStore();
  const [sincronizando, setSincronizando] = useState(false);
  const [sincronizadoOk, setSincronizadoOk] = useState(false);
  const tiempoInactividad = state.inactividadMinutos || 15;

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

  return (
    <header className="h-14 bg-white border-b border-slate-200/80 px-3 sm:px-6 flex items-center justify-between z-10 select-none">
      {/* Botón de Menú Móvil + Migas de Pan Institucionales */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onToggleMenuMovil}
          className="md:hidden p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition shrink-0"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span className="hidden sm:inline text-xs font-semibold text-slate-400 shrink-0">NeuroLabs</span>
        <span className="hidden sm:inline px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
          v3.4.1
        </span>
        <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-slate-300 shrink-0" />
        <div className="min-w-0">
          <h2 className="text-xs font-bold text-slate-900 tracking-tight truncate">
            {titulo}
          </h2>
          <p className="hidden md:block text-[10.5px] text-slate-400 font-medium truncate">
            {subtitulo}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        {/* Selector de Tiempo de Cierre Automático por Inactividad */}
        <label
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[#E6E3DC] text-[10.5px] font-mono text-slate-700"
          title="Tiempo máximo de inactividad antes de cerrar sesión automáticamente"
        >
          <Clock className="w-3 h-3 text-[#0F5132]" />
          <select
            value={tiempoInactividad}
            onChange={(e) => actualizarTiempoInactividad(Number(e.target.value))}
            aria-label="Tiempo de bloqueo por inactividad"
            className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
          >
            <option value={5}>Auto-cierre: 5 min</option>
            <option value={10}>Auto-cierre: 10 min</option>
            <option value={15}>Auto-cierre: 15 min</option>
            <option value={30}>Auto-cierre: 30 min</option>
            <option value={60}>Auto-cierre: 60 min</option>
          </select>
        </label>

        {/* Badge Estado Contable */}
        <Badge variant="outline" className="hidden lg:inline-flex gap-1.5 py-1 px-2.5 font-mono text-[10px] bg-[#FAF9F6] border-[#E6E3DC]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
          <span className="font-sans font-bold text-slate-700">Contabilidad en Línea</span>
        </Badge>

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
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline text-slate-800">{esNeonActivo ? 'Neon Cloud 24/7' : 'Supabase Cloud'}</span>
              </>
            )}
          </Button>
        )}
        {/* Folios Restantes de Resolución DIAN */}
        {(() => {
          const restantes = state.dianConfig.rangoHasta - state.dianConfig.consecutivoActual;
          const fechaVence = new Date(state.dianConfig.resolucionFechaHasta);
          const hoy = new Date();
          const diasRestantes = Math.ceil((fechaVence.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
          const alerta = restantes < 100 || diasRestantes < 30;

          return (
            <Badge 
              variant={alerta ? 'warning' : 'secondary'}
              className="hidden sm:inline-flex gap-1.5 font-mono text-[10.5px] py-1 px-2.5"
              title={`Resolución ${state.dianConfig.resolucionNumero}: Vigente hasta ${state.dianConfig.resolucionFechaHasta} (${diasRestantes} días restantes)`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${alerta ? 'bg-amber-600 animate-ping' : 'bg-emerald-600'}`} />
              <span className="font-sans font-medium text-slate-500">Folios:</span>
              <span>{restantes}</span>
            </Badge>
          );
        })()}

        {/* Estado Conexión DIAN */}
        <Badge variant="outline" className="hidden md:inline-flex gap-1.5 py-1 px-2.5 font-medium text-[10.5px]">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-slate-500">DIAN:</span>
          <span className="font-bold text-slate-800">
            {state.dianConfig.usarSimuladorDian
              ? 'Pruebas'
              : state.dianConfig.ambiente === '1'
                ? 'En Vivo'
                : 'Habilitación'}
          </span>
        </Badge>

        {/* Botón Primario de Emisión (solo modo empresarial privado) o Badge Sector Público */}
        {esAlcaldia ? (
          <Badge variant="outline" className="hidden sm:inline-flex gap-1.5 py-1 px-2.5 bg-emerald-50 border-emerald-200 text-[#0F5132] font-bold text-[10.5px]">
            <span>Entidad Territorial • NICSP</span>
          </Badge>
        ) : (
          <Button
            onClick={onNuevaFactura}
            size="sm"
            className="gap-1.5 shadow-2xs font-semibold"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Nueva Factura</span>
          </Button>
        )}

        {/* Perfil del Usuario Autenticado */}
        {usuarioActual && (
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="flex items-center gap-2 px-2 py-1 rounded-md bg-slate-50 border border-slate-200/80">
              <div className="w-6 h-6 rounded bg-slate-900 text-white flex items-center justify-center font-bold text-[10px] uppercase shadow-2xs">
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

