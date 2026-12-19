import { RolUsuario } from '../../types';
import { TabActiva } from '../../components/layout/Sidebar';

export interface PermisoTab {
  permitido: boolean;
  motivo?: string;
}

const TABS_SOLO_ADMIN = new Set<TabActiva>([
  'supabase',
  'config_empresa',
  'config_dian',
  'auditoria',
]);

const TABS_RESTRINGIDAS_AUXILIAR = new Set<TabActiva>([
  'supabase',
  'config_empresa',
  'config_dian',
  'auditoria',
  'respaldos',
  'asamblea',
  'simulador',
  'cierre_fiscal',
  'nomina',
  'impuestos_dian',
  'exogena',
  'certificados_tributarios',
  'reportes',
  'pub_presupuesto',
  'pub_control',
]);

/**
 * Evalúa si un rol de usuario puede acceder a una pestaña/módulo del ERP.
 */
export function verificarPermisoModulo(rol: RolUsuario | undefined, tab: TabActiva): PermisoTab {
  const rolActual: RolUsuario = rol || 'AUXILIAR';
  if (rolActual === 'ADMIN') {
    return { permitido: true };
  }
  if (rolActual === 'CONTADOR') {
    if (TABS_SOLO_ADMIN.has(tab)) {
      return {
        permitido: false,
        motivo: 'Solo el Administrador General puede modificar infraestructura nube, certificados DIAN, perfil societario o auditoría.',
      };
    }
    return { permitido: true };
  }
  if (TABS_RESTRINGIDAS_AUXILIAR.has(tab)) {
    return {
      permitido: false,
      motivo: 'Tu rol Auxiliar Contable solo habilita módulos operativos de facturación, compras, tesorería y catálogos.',
    };
  }
  return { permitido: true };
}
