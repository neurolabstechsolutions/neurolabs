import React, { useState, useMemo } from 'react';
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
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  tabActiva, 
  setTabActiva,
  menuMovilAbierto = false,
  onCerrarMenuMovil,
  rolUsuario = 'ADMIN'
}) => {
  const { state } = useAppStore();
  const { empresa, dianConfig } = state;
  const [busqueda, setBusqueda] = useState('');
  const [colapsada, setColapsada] = useState(false);

  const handleSeleccionarTab = (tab: TabActiva) => {
    setTabActiva(tab);
    onCerrarMenuMovil?.();
  };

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
    return (
    <div className="flex flex-col justify-between h-full select-none bg-white">
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* Cabecera con Logotipo Oficial NeuroLabs */}
        <div className={`border-b border-slate-100 bg-white sticky top-0 z-20 ${compacta ? 'p-3' : 'p-4'}`}>
          <div className={`flex items-center ${compacta ? 'flex-col gap-2.5' : 'justify-between gap-2'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 border border-slate-200/90 shadow-2xs">
                <img
                  src={LOGO_NEUROLABS_BASE64}
                  alt="Logo NeuroLabs"
                  className="w-full h-full object-contain"
                />
              </div>
              {!compacta && (
                <div className="overflow-hidden">
                  <div className="flex items-center gap-1.5">
                    <h1 className="text-[13px] font-extrabold tracking-tight text-slate-900 leading-none">
                      NeuroLabs
                    </h1>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-[#0F5132] border border-emerald-200">
                      ERP
                    </span>
                  </div>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold mt-1 truncate max-w-[132px]">
                    {empresa?.razonSocial || 'NEUROLABS ERP'}
                  </p>
                </div>
              )}
            </div>

            {esMovil ? (
              <button
                type="button"
                onClick={onCerrarMenuMovil}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setColapsada((v) => !v)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F5132] hover:bg-emerald-50/70 transition cursor-pointer shrink-0"
                title={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
                aria-label={compacta ? 'Expandir menú lateral' : 'Colapsar menú lateral'}
              >
                {compacta ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            )}
          </div>

          {!compacta && (
            <>
              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-500 font-mono">
                <span>NIT: {empresa.nit}-{empresa.dv}</span>
                <span className="flex items-center gap-1 text-[10px] text-slate-400 font-sans truncate max-w-[95px]">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{empresa.ciudad}</span>
                </span>
              </div>

              {/* Buscador Rápido de Módulos */}
              <div className="mt-2.5 relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar módulo..."
                  aria-label="Buscar módulo en navegación"
                  className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50/90 hover:bg-white focus:bg-white border border-slate-200 rounded-lg text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0F5132] focus:border-[#0F5132] transition"
                />
              </div>
            </>
          )}
        </div>

        {/* Grupos de Navegación Ejecutiva */}
        <nav className={`space-y-4 ${compacta ? 'p-1.5' : 'p-2.5'}`} aria-label="Menú principal del sistema">
          {gruposFiltrados.map((grupo, gIdx) => (
            <div key={gIdx} className="space-y-0.5">
              {!compacta ? (
                <p className="px-2.5 text-[9.5px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  {grupo.titulo}
                </p>
              ) : (
                gIdx > 0 && <div className="my-1.5 mx-2 border-t border-slate-100" />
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
                      compacta ? 'justify-center px-0 py-2 rounded-lg' : 'justify-between px-2.5 py-1.5 rounded-r-lg rounded-l-[4px]'
                    } text-xs transition-all cursor-pointer group border-l-[3px] ${
                      esActivo
                        ? 'bg-emerald-50/90 text-[#0F5132] font-bold border-[#0F5132]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent font-medium'
                    }`}
                  >
                    <div className={`flex items-center ${compacta ? 'justify-center' : 'gap-2.5 truncate'}`}>
                      <Icon className={`w-4 h-4 shrink-0 ${esActivo ? 'text-[#0F5132]' : 'text-slate-400 group-hover:text-slate-600'}`} />
                      {!compacta && <span className="truncate">{item.label}</span>}
                    </div>
                    {!compacta && item.badge && (
                      <span className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold shrink-0 ${
                        esActivo ? 'bg-[#0F5132] text-white' : 'bg-slate-100 text-slate-600 border border-slate-200/80'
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

      {/* Pie con Estado DIAN y Versión */}
      {compacta ? (
        <div
          className="p-2 m-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-center shrink-0"
          title={`DIAN: ${dianConfig.usarSimuladorDian ? 'Pruebas' : dianConfig.ambiente === '1' ? 'Producción' : 'Habilitación'} • v3.4.1`}
        >
          <span className={`inline-block w-2 h-2 rounded-full ${dianConfig.usarSimuladorDian ? 'bg-amber-500' : 'bg-emerald-600'}`} />
          <div className="text-[9px] font-mono font-bold text-[#0F5132] mt-0.5">v3.4</div>
        </div>
      ) : (
        <div className="p-3 m-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs shrink-0">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10.5px] font-semibold text-slate-600">Conexión DIAN</span>
            {dianConfig.usarSimuladorDian ? (
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                Pruebas
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-emerald-50 text-[#0F5132] border border-emerald-200">
                {dianConfig.ambiente === '1' ? 'Producción' : 'Habilitación'}
              </span>
            )}
          </div>
          <div className="text-[10px] text-slate-500 flex items-center justify-between font-mono">
            <span>Prefijo: {dianConfig.prefijo}</span>
            <span className="text-slate-900 font-bold"># {dianConfig.consecutivoActual}</span>
          </div>
          <div className="mt-2 pt-1.5 border-t border-slate-200/70 text-[9.5px] text-[#0F5132] text-center font-bold">
            NeuroLabs ERP • {esAlcaldia ? 'Sector Público' : 'Edición Ejecutiva'} v3.4.1
          </div>
        </div>
      )}
    </div>
  );
  };

  return (
    <>
      {/* 1. Sidebar de Escritorio */}
      <aside className={`hidden md:flex ${colapsada ? 'w-[72px]' : 'w-64'} shrink-0 bg-white border-r border-slate-200/90 flex-col justify-between select-none h-screen transition-all duration-200`}>
        {renderContenido(false)}
      </aside>

      {/* 2. Drawer de Navegación Móvil */}
      {menuMovilAbierto && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" 
            onClick={onCerrarMenuMovil}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white border-r border-slate-200 flex flex-col justify-between select-none h-full shadow-2xl z-10 animate-fade-in">
            {renderContenido(true)}
          </aside>
        </div>
      )}
    </>
  );
};
