import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  ArrowRight,
  Plus,
  LayoutDashboard,
  FileText,
  Wallet,
  ShoppingBag,
  BookOpen,
  Layers,
  PieChart,
  Users,
  Package,
  Presentation,
  Settings,
  Cloud,
  Calculator,
  Receipt,
  Building2,
} from 'lucide-react';
import { TabActiva } from './Sidebar';
import { RolUsuario } from '../../types';
import { verificarPermisoModulo } from '../../services/auth/rbac';
import { isWebCloudRuntime } from '../../services/cloud/runtimeEnv';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: TabActiva) => void;
  onNuevaFactura: () => void;
  rolUsuario: RolUsuario;
  esAlcaldia?: boolean;
}

interface CommandItem {
  id: string;
  label: string;
  grupo: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
  tab?: TabActiva;
  action?: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onNuevaFactura,
  rolUsuario,
  esAlcaldia = false,
}) => {
  const esWebCloud = isWebCloudRuntime();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  const items: CommandItem[] = useMemo(() => {
    const base: CommandItem[] = esAlcaldia
      ? [
          { id: 'pub_presupuesto', tab: 'pub_presupuesto', label: 'Presupuesto CCPET, CDP / RP & PAC', grupo: 'Hacienda Pública', keywords: 'cdp rp pac presupuesto', icon: Building2 },
          { id: 'pub_tributario', tab: 'pub_tributario', label: 'Predial IGAC, ICA & Asobancaria', grupo: 'Rentas', keywords: 'predial ica impuestos', icon: Receipt },
          { id: 'pub_control', tab: 'pub_control', label: 'SECOP II, CHIP / FUT / SIA & PQRSD', grupo: 'Control', keywords: 'secop chip fut pqrsd', icon: Presentation },
          { id: 'asientos', tab: 'asientos', label: 'Libro Diario NICSP', grupo: 'Contabilidad', keywords: 'asientos diario puc', icon: Layers },
          { id: 'reportes', tab: 'reportes', label: 'Estados Financieros Públicos', grupo: 'Contabilidad', keywords: 'balance pyg reportes', icon: PieChart },
        ]
      : [
          { id: 'act-new-fac', label: 'Emitir Nueva Factura Electrónica DIAN', grupo: 'Acción Rápida', keywords: 'nueva factura cufe emitir venta', icon: Plus, action: onNuevaFactura },
          { id: 'dashboard', tab: 'dashboard', label: 'Resumen Gerencial', grupo: 'Inicio', keywords: 'dashboard inicio kpis', icon: LayoutDashboard },
          { id: 'facturacion', tab: 'facturacion', label: 'Facturas Electrónicas DIAN', grupo: 'Ventas', keywords: 'facturas ventas cufe pdf xml', icon: FileText },
          { id: 'tesoreria', tab: 'tesoreria', label: 'Tesorería, Control Efectivo Real & Caja Menor', grupo: 'Finanzas', keywords: 'caja menor bancos efectivo real gastos vales', icon: Wallet },
          { id: 'compras', tab: 'compras', label: 'Compras y Cuentas por Pagar', grupo: 'Compras', keywords: 'proveedores cxp gastos facturas compra', icon: ShoppingBag },
          { id: 'reportes', tab: 'reportes', label: 'Estados Financieros, Balance Real & Socios', grupo: 'Contabilidad', keywords: 'balance general pyg socios accionistas', icon: PieChart },
          { id: 'asamblea', tab: 'asamblea', label: 'Junta de Socios, Peritaje & Balance Real PDF', grupo: 'Dirección', keywords: 'asamblea acta peritaje balance real', icon: Presentation },
          { id: 'asientos', tab: 'asientos', label: 'Libro Diario y Asientos Contables', grupo: 'Contabilidad', keywords: 'partida doble comprobantes diario', icon: Layers },
          { id: 'puc', tab: 'puc', label: 'Plan Único de Cuentas (PUC)', grupo: 'Contabilidad', keywords: 'cuentas catalogo 1105 1110', icon: BookOpen },
          { id: 'terceros', tab: 'terceros', label: 'Clientes, Proveedores y Contratistas', grupo: 'Catálogos', keywords: 'terceros nit clientes proveedores', icon: Users },
          { id: 'inventario', tab: 'inventario', label: 'Productos y Servicios', grupo: 'Catálogos', keywords: 'productos precios iva inventario', icon: Package },
          { id: 'impuestos_dian', tab: 'impuestos_dian', label: 'Declaraciones Tributarias (IVA 300 / Rete 350)', grupo: 'Impuestos', keywords: 'iva retencion impuestos dian', icon: Calculator },
          { id: 'config_empresa', tab: 'config_empresa', label: 'Perfil Corporativo & Logo Empresa', grupo: 'Configuración', keywords: 'empresa nit logo ciudad', icon: Building2 },
          { id: 'config_dian', tab: 'config_dian', label: 'Configuración DIAN (.p12 / Resoluciones)', grupo: 'Configuración', keywords: 'dian p12 software id resolucion', icon: Settings },
          { id: 'supabase', tab: 'supabase', label: 'Sincronización Nube 24/7 (Neon / Supabase)', grupo: 'Nube', keywords: 'neon cloud sincronizar respaldo', icon: Cloud },
        ];

    return base.filter((it) => !it.tab || verificarPermisoModulo(rolUsuario, it.tab).permitido);
  }, [esAlcaldia, onNuevaFactura, rolUsuario]);

  const filtrados = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.grupo.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (isOpen && !dlg.open) {
      setQuery('');
      setActiveIdx(0);
      dlg.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!isOpen && dlg.open) {
      dlg.close();
    }
  }, [isOpen]);

  const ejecutar = (item: CommandItem) => {
    onClose();
    if (item.action) {
      item.action();
    } else if (item.tab) {
      onSelectTab(item.tab);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (filtrados.length ? (prev + 1) % filtrados.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (filtrados.length ? (prev - 1 + filtrados.length) % filtrados.length : 0));
    } else if (e.key === 'Enter' && filtrados[activeIdx]) {
      e.preventDefault();
      ejecutar(filtrados[activeIdx]);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="Buscador rápido de módulos y acciones"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="w-full max-w-xl rounded-[12px] overflow-hidden shadow-2xl"
    >
      <div
        onKeyDown={handleKeyDown}
        className={`w-full border ${
          esWebCloud
            ? 'bg-white border-[#E3E8EE] text-[#0D253D] rounded-[12px]'
            : 'bg-white border-[#E6E3DC] text-slate-900 rounded-[6px]'
        } overflow-hidden`}
      >
        <div
          className={`flex items-center gap-2.5 px-4 py-3 border-b ${
            esWebCloud ? 'border-[#E3E8EE] bg-[#F7F9FC]' : 'border-[#E6E3DC] bg-[#FAF9F6]'
          }`}
        >
          <Search
            className={`w-4 h-4 shrink-0 ${esWebCloud ? 'text-[#533AFD]' : 'text-[#0F5132]'}`}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Ir a módulo o ejecutar acción (ej: Balance Real, Tesorería, Factura)..."
            aria-label="Buscar módulo o acción"
            className="flex-1 bg-transparent text-xs font-medium focus:outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar buscador rápido"
            className="p-1 rounded-[4px] text-slate-400 hover:text-slate-700 hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto divide-y divide-[#EEF2F6]">
          {filtrados.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No se encontraron módulos para “{query}”.
            </div>
          ) : (
            filtrados.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => ejecutar(item)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                    active
                      ? esWebCloud
                        ? 'bg-[#EEF2FF] text-[#0D253D]'
                        : 'bg-[#FAF9F6] text-[#0F5132]'
                      : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0 border ${
                        active
                          ? esWebCloud
                            ? 'bg-[#533AFD] text-white border-[#533AFD]'
                            : 'bg-[#0F5132] text-white border-[#0F5132]'
                          : 'bg-[#F7F9FC] text-slate-500 border-[#E3E8EE]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.label}</div>
                      <div className="text-[10px] font-mono text-slate-400">{item.grupo}</div>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active
                        ? esWebCloud
                          ? 'text-[#533AFD]'
                          : 'text-[#0F5132]'
                        : 'text-slate-300'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })
          )}
        </div>

        <div
          className={`px-4 py-2 border-t flex items-center justify-between text-[10px] font-mono text-slate-500 ${
            esWebCloud ? 'border-[#E3E8EE] bg-[#F7F9FC]' : 'border-[#E6E3DC] bg-[#FAF9F6]'
          }`}
        >
          <span>↑ ↓ navegar · Enter abrir</span>
          <span>Esc cerrar</span>
        </div>
      </div>
    </dialog>
  );
};
