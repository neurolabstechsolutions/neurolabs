import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  FileText,
  Users,
  Package,
  BookOpen,
  Layers,
  PieChart,
  Wallet,
  Settings,
  Database,
  Building2,
  MapPin,
  CheckCircle,
  ShieldCheck,
  Receipt,
  FileSpreadsheet,
  ArrowDownLeft,
  ArrowUpRight,
  ShoppingBag,
  FileCheck2,
  Users2,
  FileBadge2,
  Lock,
  Calculator,
  Boxes,
  History,
  Cloud,
  X,
  Presentation,
  TrendingUp,
  Landmark,
  PanelLeftClose,
  PanelLeftOpen,
  Search
} from 'lucide-react';
import { useAppStore } from '../../db/store';
import { verificarPermisoModulo } from '../../services/auth/rbac';
import { isWebCloudRuntime } from '../../services/cloud/runtimeEnv';
import { RolUsuario } from '../../types';
import { LOGO_NEUROLABS_BASE64 } from '../../assets/logoBase64';

export type TabActiva = 
  | 'dashboard'
  | 'facturacion'
  | 'notas_credito'
  | 'notas_debito'
  | 'cotizaciones'
  | 'compras'
  | 'radian'
  | 'soporte_doc'
  | 'nomina'
  | 'terceros'
  | 'inventario'
  | 'kardex_activos'
  | 'puc'
  | 'asientos'
  | 'reportes'
  | 'asamblea'
  | 'simulador'
  | 'conciliacion'
  | 'cierre_fiscal'
  | 'tesoreria'
  | 'impuestos_dian'
  | 'certificados_tributarios'
  | 'exogena'
  | 'auditoria'
  | 'config_empresa'
  | 'config_dian'
  | 'respaldos'
  | 'supabase'
  | 'pub_presupuesto'
  | 'pub_tributario'
  | 'pub_control';

interface SidebarProps {
  tabActiva: TabActiva;
  setTabActiva: (tab: TabActiva) => void;
  menuMovilAbierto?: boolean;
  onCerrarMenuMovil?: () => void;
  rolUsuario?: RolUsuario;
  onAbrirBuscador?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  tabActiva, 
  setTabActiva,
  menuMovilAbierto = false,
  onCerrarMenuMovil,
  rolUsuario = 'ADMIN',
  onAbrirBuscador,
}) => {
  const { state } = useAppStore();
  const { empresa, dianConfig } = state;
  const esWebCloud = isWebCloudRuntime();
  const [busqueda, setBusqueda] = useState('');
  const [colapsada, setColapsada] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const solicitarCerrarDrawer = useCallback(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !drawer.open) return;
    if (!scroller) {
      drawer.close();
      onCerrarMenuMovil?.();
      return;
    }
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, [onCerrarMenuMovil]);

  const handleSeleccionarTab = (tab: TabActiva) => {
    setTabActiva(tab);
    if (drawerRef.current?.open) {
      solicitarCerrarDrawer();
    } else {
      onCerrarMenuMovil?.();
    }
  };

  // Control nativo de apertura/cierre + scroll-snap + fallbacks para Drawer móvil
  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!drawer || !scroller || !sheet) return;

    const handleBackdropScrollFallback = () => {
      if (CSS.supports('animation-timeline: scroll()')) return;
      const w = sheet.offsetWidth || 1;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w));
      drawer.style.setProperty('--drawer-backdrop', String(ratio));
    };

    scroller.addEventListener('scroll', handleBackdropScrollFallback, { passive: true });

    const visibleThreshold = Math.min(0.15, 1 / Math.max(1, window.innerWidth));
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          onCerrarMenuMovil?.();
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    const handleCancel = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
        solicitarCerrarDrawer();
      }
    };
    drawer.addEventListener('cancel', handleCancel);

    return () => {
      scroller.removeEventListener('scroll', handleBackdropScrollFallback);
      observer.disconnect();
      drawer.removeEventListener('cancel', handleCancel);
    };
  }, [onCerrarMenuMovil, solicitarCerrarDrawer]);

  useEffect(() => {
    const drawer = drawerRef.current;
    const scroller = scrollerRef.current;
    if (!drawer || !scroller) return;

    let cancelado = false;
    const abrirConSnap = async () => {
      if (menuMovilAbierto && !drawer.open) {
        drawer.showModal();
        if (!CSS.supports('scroll-initial-target', 'nearest')) {
          scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
          );
        }
        if (!cancelado) {
          scroller.scrollTo({ left: 0, behavior: 'auto' });
          closeBtnRef.current?.focus({ preventScroll: true });
        }
      } else if (!menuMovilAbierto && drawer.open) {
        solicitarCerrarDrawer();
      }
    };
    abrirConSnap();
    return () => {
      cancelado = true;
    };
  }, [menuMovilAbierto, solicitarCerrarDrawer]);

  const esAlcaldia = empresa?.perfilNormativo === 'PUBLICO_ALCALDIA';

  const gruposMenu = esAlcaldia
    ? [
        {
          titulo: 'PRESUPUESTO Y HACIENDA PÚBLICA',
          items: [
            { id: 'pub_presupuesto', label: 'Presupuesto CCPET, CDP/RP & PAC', icon: Landmark, badge: `${state.publicSector?.cdps?.length || 0} CDP` },
            { id: 'pub_tributario', label: 'Predial IGAC, ICA & Asobancaria', icon: Receipt, badge: `${state.publicSector?.liquidacionesTributarias?.length || 0}` },
            { id: 'pub_control', label: 'SECOP II, CHIP/FUT/SIA & PQRSD', icon: ShieldCheck },
          ],
        },
        {
          titulo: 'CONTABILIDAD PÚBLICA (NICSP)',
          items: [
            { id: 'puc', label: 'Catálogo CGN (Res. 533)', icon: BookOpen },
            { id: 'asientos', label: 'Libro Diario NICSP', icon: Layers, badge: `${state.asientos.length}` },
            { id: 'conciliacion', label: 'Conciliación Bancaria', icon: FileCheck2, badge: state.partidasExtracto?.filter(p => p.estadoConciliacion === 'PENDIENTE').length ? `${state.partidasExtracto.filter(p => p.estadoConciliacion === 'PENDIENTE').length} pend` : undefined },
            { id: 'reportes', label: 'Estados Financieros Públicos', icon: PieChart },
            { id: 'cierre_fiscal', label: 'Cierre de Vigencia Anual', icon: Lock },
          ],
        },
        {
          titulo: 'DIAN Y TALENTO HUMANO',
          items: [
            { id: 'soporte_doc', label: 'Documento Soporte (Contratistas)', icon: FileCheck2 },
            { id: 'nomina', label: 'Nómina Pública y DIAN', icon: Users2, badge: `${state.empleados.length} emp` },
            { id: 'facturacion', label: 'Facturación Electrónica DIAN', icon: FileText, badge: `${state.facturas.length}` },
            { id: 'notas_credito', label: 'Notas Crédito DIAN', icon: ArrowDownLeft, badge: state.notasCredito.length ? `${state.notasCredito.length}` : undefined },
          ],
        },
        {
          titulo: 'TERCEROS Y CONTROL',
          items: [
            { id: 'terceros', label: 'Contratistas y Contribuyentes', icon: Users, badge: `${state.terceros.length}` },
            { id: 'exogena', label: 'Medios Magnéticos (Exógena)', icon: FileSpreadsheet },
            { id: 'certificados_tributarios', label: 'Certificados de Retención', icon: FileBadge2 },
            { id: 'auditoria', label: 'Auditoría y Usuarios', icon: History, badge: `${state.auditoriaLogs?.length || 0}` },
            { id: 'config_empresa', label: 'Perfil Entidad Territorial', icon: Building2 },
            { id: 'config_dian', label: 'Conexión Directa DIAN', icon: Settings },
            { id: 'supabase', label: 'Respaldo en la Nube', icon: Cloud, badge: (state.cloudProvider === 'NEON_WORKER' ? state.cloudNeonConfig?.conectado : state.supabaseConfig?.conectado) ? 'En línea' : 'Local' },
            { id: 'respaldos', label: 'Copias de Seguridad', icon: Database },
          ],
        },
      ]
    : [
    {
      titulo: 'VENTAS Y FACTURACIÓN',
      items: [
        { id: 'dashboard', label: 'Resumen Gerencial', icon: LayoutDashboard },
        { id: 'facturacion', label: 'Facturas Electrónicas', icon: FileText, badge: `${state.facturas.length}` },
        { id: 'notas_credito', label: 'Notas Crédito DIAN', icon: ArrowDownLeft, badge: state.notasCredito.length ? `${state.notasCredito.length}` : undefined },
        { id: 'notas_debito', label: 'Notas Débito DIAN', icon: ArrowUpRight, badge: state.notasDebito?.length ? `${state.notasDebito.length}` : undefined },
        { id: 'cotizaciones', label: 'Cotizaciones', icon: FileSpreadsheet, badge: state.cotizaciones.length ? `${state.cotizaciones.length}` : undefined },
      ]
    },
    {
      titulo: 'COMPRAS Y PROVEEDORES',
      items: [
        { id: 'compras', label: 'Compras y Gastos (CxP)', icon: ShoppingBag, badge: `${state.compras.length}` },
        { id: 'radian', label: 'Eventos RADIAN', icon: ShieldCheck, badge: state.eventosRadian?.length ? `${state.eventosRadian.length}` : undefined },
        { id: 'soporte_doc', label: 'Documento Soporte', icon: FileCheck2 },
      ]
    },
    {
      titulo: 'TALENTO HUMANO',
      items: [
        { id: 'nomina', label: 'Nómina Electrónica', icon: Users2, badge: `${state.empleados.length} emp` },
      ]
    },
    {
      titulo: 'FINANZAS Y CONTABILIDAD',
      items: [
        { id: 'tesoreria', label: 'Tesorería, Cajas y Bancos', icon: Wallet },
        { id: 'conciliacion', label: 'Conciliación Bancaria', icon: FileCheck2, badge: state.partidasExtracto?.filter(p => p.estadoConciliacion === 'PENDIENTE').length ? `${state.partidasExtracto.filter(p => p.estadoConciliacion === 'PENDIENTE').length} pend` : undefined },
        { id: 'puc', label: 'Plan de Cuentas (PUC)', icon: BookOpen },
        { id: 'asientos', label: 'Libro Diario y Asientos', icon: Layers, badge: `${state.asientos.length}` },
        { id: 'reportes', label: 'Estados Financieros (PyG)', icon: PieChart },
        { id: 'asamblea', label: 'Junta de Socios y Auditoría', icon: Presentation },
        { id: 'simulador', label: 'Planeación e Inversión', icon: TrendingUp },
        { id: 'cierre_fiscal', label: 'Cierre Contable Anual', icon: Lock },
      ]
    },
    {
      titulo: 'IMPUESTOS Y DIAN',
      items: [
        { id: 'impuestos_dian', label: 'Declaraciones (300 / 350)', icon: Calculator },
        { id: 'exogena', label: 'Medios Magnéticos (Exógena)', icon: FileSpreadsheet },
        { id: 'certificados_tributarios', label: 'Certificados de Retención', icon: FileBadge2 },
      ]
    },
    {
      titulo: 'CATÁLOGOS Y CONTROL',
      items: [
        { id: 'terceros', label: 'Clientes y Proveedores', icon: Users, badge: `${state.terceros.length}` },
        { id: 'inventario', label: 'Productos y Servicios', icon: Package, badge: `${state.productos.length}` },
        { id: 'kardex_activos', label: 'Kardex y Activos Fijos', icon: Boxes, badge: `${state.activosFijos?.length || 0} act` },
        { id: 'auditoria', label: 'Auditoría y Usuarios', icon: History, badge: `${state.auditoriaLogs?.length || 0}` },
        { id: 'config_empresa', label: 'Perfil de Empresa', icon: Building2 },
        { id: 'config_dian', label: 'Conexión Directa DIAN', icon: Settings },
        { id: 'supabase', label: 'Respaldo en la Nube', icon: Cloud, badge: (state.cloudProvider === 'NEON_WORKER' ? state.cloudNeonConfig?.conectado : state.supabaseConfig?.conectado) ? 'En línea' : 'Local' },
        { id: 'respaldos', label: 'Copias de Seguridad', icon: Database },
      ]
    }
  ];

  const gruposFiltrados = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return gruposMenu
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          const permitido = verificarPermisoModulo(rolUsuario, item.id as TabActiva).permitido;
          if (!permitido) return false;
          if (!q) return true;
          return (
            item.label.toLowerCase().includes(q) ||
            g.titulo.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [busqueda, gruposMenu, rolUsuario]);

  const renderContenido = (esMovil: boolean = false) => {
    const compacta = colapsada && !esMovil;
    if (esWebCloud) {
      return (
        <div className="flex flex-col justify-between h-full select-none bg-[#0A2540] text-slate-200">
          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {/* Cabecera Navy Stripe/Mercury */}
            <div className={`border-b border-white/10 bg-[#0A2540] sticky top-0 z-20 ${compacta ? 'p-3' : 'px-3.5 pt-3.5 pb-3'}`}>
              <div className={`flex items-center ${compacta ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-[8px] bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
                    <img
                      src={empresa?.logoUrl || LOGO_NEUROLABS_BASE64}
                      alt={`Logo ${empresa?.razonSocial || 'ERP Cloud'}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  {!compacta && (
                    <div className="overflow-hidden">
                      <div className="flex items-center gap-1.5">
                        <h1 className="text-[13px] font-semibold tracking-tight text-white leading-none truncate max-w-[100px]">
                          {empresa?.sigla || 'Cloud ERP'}
                        </h1>
                        <span className="text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-[#533AFD]/30 text-[#C7D2FE] border border-[#635BFF]/40">
                          WEB
                        </span>
                      </div>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mt-1 truncate max-w-[132px]">
                        {empresa?.razonSocial || 'ERP CLOUD'}
                      </p>
                    </div>
                  )}
                </div>

                {esMovil ? (
                  <button
                    ref={closeBtnRef}
                    type="button"
                    autoFocus
                    onClick={solicitarCerrarDrawer}
                    className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    aria-label="Cerrar menú de navegación"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setColapsada((v) => !v)}
                    className="p-1.5 rounded-[6px] text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                    title={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                    aria-label={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                  >
                    {compacta ? <PanelLeftOpen className="w-4 h-4" aria-hidden="true" /> : <PanelLeftClose className="w-4 h-4" aria-hidden="true" />}
                  </button>
                )}
              </div>

              {!compacta && (
                <>
                  <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10.5px] text-slate-300 font-mono">
                    <span>NIT {empresa.nit}{empresa.dv ? `-${empresa.dv}` : ''}</span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-400 font-sans truncate max-w-[95px]">
                      <MapPin className="w-3 h-3 text-[#A5B4FC] shrink-0" aria-hidden="true" />
                      <span className="truncate">{empresa.ciudad || 'Cloud'}</span>
                    </span>
                  </div>

                  {/* Buscador Rápido + Acceso Ctrl+K */}
                  <div className="mt-2.5 space-y-1.5">
                    {onAbrirBuscador && (
                      <button
                        type="button"
                        onClick={onAbrirBuscador}
                        className="w-full px-2.5 py-1.5 rounded-[7px] bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] text-slate-200 flex items-center justify-between transition cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <Search className="w-3 h-3 text-[#A5B4FC]" aria-hidden="true" />
                          <span>Ir rápido a módulo...</span>
                        </span>
                        <kbd className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-black/25 text-slate-300">
                          Ctrl+K
                        </kbd>
                      </button>
                    )}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Filtrar menú..."
                        aria-label="Filtrar módulos en navegación"
                        className="w-full pl-8 pr-2.5 py-1.5 bg-white/5 border border-white/10 rounded-[7px] text-[11px] text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#635BFF] focus:border-[#635BFF] transition"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Grupos de Navegación Web Stripe/Mercury */}
            <nav className={`space-y-4 ${compacta ? 'p-1.5' : 'px-2.5 py-3'}`} aria-label="Menú principal del sistema">
              {gruposFiltrados.map((grupo, gIdx) => (
                <div key={gIdx} className="space-y-0.5">
                  {!compacta ? (
                    <p className="px-2.5 text-[9.5px] font-mono font-semibold text-slate-400/90 uppercase tracking-wider mb-1">
                      {grupo.titulo}
                    </p>
                  ) : (
                    gIdx > 0 && <div className="my-1.5 mx-2 border-t border-white/10" />
                  )}
                  {grupo.items.map((item) => {
                    const Icon = item.icon;
                    const esActivo = tabActiva === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSeleccionarTab(item.id as TabActiva)}
                        title={compacta ? item.label : undefined}
                        aria-current={esActivo ? 'page' : undefined}
                        className={`w-full flex items-center ${
                          compacta ? 'justify-center px-0 py-2 rounded-[8px]' : 'justify-between px-2.5 py-1.5 rounded-[8px]'
                        } text-[12px] transition-colors cursor-pointer group ${
                          esActivo
                            ? 'bg-[#533AFD] text-white font-semibold shadow-[0_4px_14px_-4px_rgba(83,58,253,0.6)]'
                            : 'text-slate-300 hover:text-white hover:bg-white/10 font-normal'
                        }`}
                      >
                        <div className={`flex items-center ${compacta ? 'justify-center' : 'gap-2.5 truncate'}`}>
                          <Icon
                            className={`w-3.5 h-3.5 shrink-0 ${
                              esActivo ? 'text-white' : 'text-slate-400 group-hover:text-[#A5B4FC]'
                            }`}
                            aria-hidden="true"
                          />
                          {!compacta && <span className="truncate">{item.label}</span>}
                        </div>
                        {!compacta && item.badge && (
                          <span
                            className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-semibold shrink-0 ${
                              esActivo ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {compacta ? (
            <div
              className="px-2 py-2.5 border-t border-white/10 bg-[#071D33] text-center shrink-0"
              title={`Contabilidad Cloud • v3.5.7`}
            >
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
              <div className="text-[9px] font-mono font-bold text-[#A5B4FC] mt-0.5">v3.5</div>
            </div>
          ) : (
            <div className="px-3.5 py-3 border-t border-white/10 bg-[#071D33] text-xs shrink-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10.5px] font-medium text-slate-300">Respaldo Cloud</span>
                <span className="px-2 py-0.5 rounded-full font-mono text-[9.5px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Neon 24/7
                </span>
              </div>
              <div className="text-[10px] text-slate-400 flex items-center justify-between font-mono">
                <span>Prefijo: {dianConfig.prefijo}</span>
                <span className="text-white font-semibold"># {dianConfig.consecutivoActual}</span>
              </div>
              <div className="mt-2 pt-1.5 border-t border-white/10 text-[9.5px] font-mono text-[#A5B4FC] text-center font-semibold">
                Contabilidad Cloud • {esAlcaldia ? 'Sector Público' : 'Fintech Web'} v3.5.7
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
    <div className="flex flex-col justify-between h-full select-none bg-[#FAF9F6]">
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* Cabecera con Logotipo Oficial NeuroLabs */}
        <div className={`border-b border-[#E6E3DC] bg-[#FAF9F6] sticky top-0 z-20 ${compacta ? 'p-3' : 'px-3.5 pt-3.5 pb-3'}`}>
          <div className={`flex items-center ${compacta ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[4px] bg-white p-1 flex items-center justify-center shrink-0 border border-[#E6E3DC]">
                <img
                  src={empresa?.logoUrl || LOGO_NEUROLABS_BASE64}
                  alt={`Logo ${empresa?.razonSocial || 'ERP Cloud'}`}
                  className="w-full h-full object-contain"
                />
              </div>
              {!compacta && (
                <div className="overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-[13px] font-extrabold tracking-tight text-slate-900 leading-none truncate max-w-[100px]">
                      {esWebCloud ? (empresa?.sigla || 'Cloud ERP') : 'NeuroLabs'}
                    </h1>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-[3px] bg-white text-[#0F5132] border border-[#E6E3DC]">
                      ERP
                    </span>
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mt-1 truncate max-w-[132px]">
                    {empresa?.razonSocial || 'ERP CLOUD'}
                  </p>
                </div>
              )}
            </div>

            {esMovil ? (
              <button
                ref={closeBtnRef}
                type="button"
                autoFocus
                onClick={solicitarCerrarDrawer}
                className="p-1.5 rounded-[4px] text-slate-500 hover:text-slate-900 hover:bg-[#EFECE6] transition cursor-pointer"
                aria-label="Cerrar menú de navegación"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setColapsada((v) => !v)}
                className="p-1.5 rounded-[4px] text-slate-500 hover:text-[#0F5132] hover:bg-[#EFECE6] transition cursor-pointer shrink-0"
                title={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                aria-label={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
              >
                {compacta ? <PanelLeftOpen className="w-4 h-4" aria-hidden="true" /> : <PanelLeftClose className="w-4 h-4" aria-hidden="true" />}
              </button>
            )}
          </div>

          {!compacta && (
            <>
              <div className="mt-2.5 pt-2 border-t border-[#E6E3DC] flex items-center justify-between text-[10.5px] text-slate-600 font-mono">
                <span>NIT {empresa.nit}-{empresa.dv}</span>
                <span className="flex items-center gap-1 text-[10px] text-slate-500 font-sans truncate max-w-[95px]">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{empresa.ciudad}</span>
                </span>
              </div>

              {/* Buscador Rápido de Módulos */}
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Filtrar módulo..."
                  aria-label="Buscar módulo en navegación"
                  className="w-full pl-8 pr-2.5 py-1.5 bg-white border border-[#D3CEC3] rounded-[4px] text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition"
                />
              </div>
            </>
          )}
        </div>

        {/* Grupos de Navegación Ejecutiva */}
        <nav className={`space-y-3.5 ${compacta ? 'p-1.5' : 'px-2 py-2.5'}`} aria-label="Menú principal del sistema">
          {gruposFiltrados.map((grupo, gIdx) => (
            <div key={gIdx} className="space-y-0.5">
              {!compacta ? (
                <p className="px-2.5 text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {grupo.titulo}
                </p>
              ) : (
                gIdx > 0 && <div className="my-1.5 mx-2 border-t border-[#E6E3DC]" />
              )}
              {grupo.items.map((item) => {
                const Icon = item.icon;
                const esActivo = tabActiva === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSeleccionarTab(item.id as TabActiva)}
                    title={compacta ? item.label : undefined}
                    aria-current={esActivo ? 'page' : undefined}
                    className={`w-full flex items-center ${
                      compacta ? 'justify-center px-0 py-2 rounded-[4px]' : 'justify-between px-2.5 py-1.5 rounded-r-[4px]'
                    } text-[12px] transition-colors cursor-pointer group border-l-2 ${
                      esActivo
                        ? 'bg-white text-[#0F5132] font-bold border-[#0F5132] border-y border-r border-y-[#E6E3DC] border-r-[#E6E3DC]'
                        : 'text-slate-700 hover:text-slate-900 hover:bg-[#EFECE6]/70 border-transparent font-medium'
                    }`}
                  >
                    <div className={`flex items-center ${compacta ? 'justify-center' : 'gap-2.5 truncate'}`}>
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${esActivo ? 'text-[#0F5132]' : 'text-slate-400 group-hover:text-slate-700'}`} aria-hidden="true" />
                      {!compacta && <span className="truncate">{item.label}</span>}
                    </div>
                    {!compacta && item.badge && (
                      <span className={`text-[9.5px] px-1.5 py-0.5 rounded-[3px] font-mono font-bold shrink-0 ${
                        esActivo ? 'bg-[#0F5132] text-white' : 'bg-[#F6F5F1] text-slate-600 border border-[#E6E3DC]'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Pie Hairline con Estado DIAN y Versión (sin tarjeta flotante) */}
      {compacta ? (
        <div
          className="px-2 py-2.5 border-t border-[#E6E3DC] bg-[#F6F5F1] text-center shrink-0"
          title={`DIAN: ${dianConfig.usarSimuladorDian ? 'Pruebas' : dianConfig.ambiente === '1' ? 'Producción' : 'Habilitación'} • v3.5.0`}
        >
          <span className={`inline-block w-2 h-2 rounded-full ${dianConfig.usarSimuladorDian ? 'bg-amber-500' : 'bg-[#0F5132]'}`} aria-hidden="true" />
          <div className="text-[9px] font-mono font-bold text-[#0F5132] mt-0.5">v3.5</div>
        </div>
      ) : (
        <div className="px-3.5 py-3 border-t border-[#E6E3DC] bg-[#F6F5F1] text-xs shrink-0">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10.5px] font-semibold text-slate-600">Conexión DIAN</span>
            {dianConfig.usarSimuladorDian ? (
              <span className="px-1.5 py-0.5 rounded-[3px] font-mono text-[9.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                Pruebas
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-[3px] font-mono text-[9.5px] font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                {dianConfig.ambiente === '1' ? 'Producción' : 'Habilitación'}
              </span>
            )}
          </div>
          <div className="text-[10px] text-slate-500 flex items-center justify-between font-mono">
            <span>Prefijo: {dianConfig.prefijo}</span>
            <span className="text-slate-900 font-bold"># {dianConfig.consecutivoActual}</span>
          </div>
          <div className="mt-2 pt-1.5 border-t border-[#E6E3DC] text-[9.5px] font-mono text-[#0F5132] text-center font-bold">
            {esWebCloud ? 'NeuroLabs Cloud' : 'NeuroLabs ERP'} • {esAlcaldia ? 'Sector Público' : 'Edición Ejecutiva'} v3.5.7
          </div>
        </div>
      )}
    </div>
  );
  };

  return (
    <>
      {/* 1. Sidebar de Escritorio */}
      <aside
        className={`hidden md:flex ${colapsada ? 'w-[68px]' : 'w-64'} shrink-0 ${
          esWebCloud ? 'bg-[#0A2540] border-r border-white/10' : 'bg-[#FAF9F6] border-r border-[#E6E3DC]'
        } flex-col justify-between select-none h-screen transition-all duration-200`}
      >
        {renderContenido(false)}
      </aside>

      {/* 2. Drawer de Navegación Móvil (<dialog> modal con scroll-snap nativo) */}
      <dialog
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-label="Menú principal de navegación"
        className="Drawer md:hidden"
        onClick={(e) => {
          if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
            solicitarCerrarDrawer();
          }
        }}
      >
        <div ref={scrollerRef} className="Drawer-scroller">
          <nav ref={sheetRef} className="Drawer-sheet select-none">
            {renderContenido(true)}
          </nav>
        </div>
      </dialog>
    </>
  );
};
