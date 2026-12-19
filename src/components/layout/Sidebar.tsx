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
  Landmark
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

  const renderContenido = (esMovil: boolean = false) => (
    <div className="flex flex-col justify-between h-full select-none">
      <div className="flex-1 overflow-y-auto">
        {/* Cabecera con Logotipo Oficial NeuroLabs */}
        <div className="p-4 border-b border-slate-200/70 bg-white sticky top-0 z-20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 border border-slate-200 shadow-2xs">
                <img
                  src={LOGO_NEUROLABS_BASE64}
                  alt="Logo NeuroLabs"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="overflow-hidden">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-xs font-black tracking-tight text-slate-900 leading-none">
                    NeuroLabs
                  </h1>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                    ERP
                  </span>
                </div>
                <p className="text-[9.5px] uppercase tracking-wider text-slate-500 font-semibold mt-1 truncate max-w-[140px]">
                  {empresa?.razonSocial || 'NEUROLABS ERP'}
                </p>
              </div>
            </div>

            {esMovil && (
              <button
                type="button"
                onClick={onCerrarMenuMovil}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-500 font-mono">
            <span>NIT: {empresa.nit}-{empresa.dv}</span>
            <span className="flex items-center gap-1 text-[10px] text-slate-400 font-sans">
              <MapPin className="w-3 h-3 text-slate-400" />
              {empresa.ciudad}
            </span>
          </div>

          {/* Buscador Rápido de Módulos */}
          <div className="mt-3">
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Filtrar módulos..."
              className="w-full px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md text-[11px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition"
            />
          </div>
        </div>

        {/* Grupos de Navegación Ejecutiva */}
        <nav className="p-2 space-y-4">
          {gruposFiltrados.map((grupo, gIdx) => (
            <div key={gIdx} className="space-y-0.5">
              <p className="px-2.5 text-[9.5px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                {grupo.titulo}
              </p>
              {grupo.items.map((item) => {
                const Icon = item.icon;
                const esActivo = tabActiva === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => handleSeleccionarTab(item.id as TabActiva)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer group ${
                      esActivo
                        ? 'bg-slate-900 text-white font-semibold shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-medium'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${esActivo ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[9.5px] px-1.5 py-0.2 rounded font-mono font-bold shrink-0 ${
                        esActivo ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-700'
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
      <div className="p-3 m-2 rounded-xl bg-white border border-[#E6E3DC] text-xs shrink-0 shadow-2xs">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10.5px] font-semibold text-slate-600">Conexión DIAN</span>
          {dianConfig.usarSimuladorDian ? (
            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              Pruebas
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
              {dianConfig.ambiente === '1' ? 'Producción' : 'Habilitación'}
            </span>
          )}
        </div>
        <div className="text-[10px] text-slate-500 flex items-center justify-between font-mono">
          <span>Prefijo: {dianConfig.prefijo}</span>
          <span className="text-slate-900 font-bold"># {dianConfig.consecutivoActual}</span>
        </div>
        <div className="mt-2 pt-1.5 border-t border-slate-100 text-[9.5px] text-emerald-800 text-center font-bold">
          NeuroLabs ERP • {esAlcaldia ? 'Sector Público' : 'Edición Ejecutiva'} v3.4.1
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. Sidebar de Escritorio */}
      <aside className="hidden md:flex w-64 shrink-0 bg-[#FAF9F6] border-r border-[#E6E3DC] flex-col justify-between select-none h-screen transition-all">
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
