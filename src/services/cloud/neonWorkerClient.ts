import { AppState, CloudNeonConfig } from '../../types';

export const DEFAULT_NEON_WORKER_URL = 'https://api.neurolabsolutions.org';
export const LEGACY_NEON_WORKER_URL = 'https://neurolabs-erp-cloud.neurolabs-tech-solutions.workers.dev';
export const ERP_APP_VERSION = 'v3.5.7';

export interface NeonHealthResponse {
  ok: boolean;
  service?: string;
  pingMs?: number;
  timestamp?: string;
  error?: string;
}

export interface NeonLoginResponse {
  ok: boolean;
  token?: string;
  empresa?: {
    id: string;
    nit: string;
    razonSocial: string;
    estado: 'ACTIVO' | 'SUSPENDIDO';
    plan: string;
    fechaVencimiento?: string | null;
    maxUsuarios?: number;
    avisoMensaje?: string | null;
    avisoTipo?: 'INFO' | 'WARNING' | 'CRITICAL';
  };
  usuario?: {
    id: string;
    username: string;
    nombreCompleto: string;
    rol: string;
  };
  error?: string;
}

export interface NeonSessionStatusResponse {
  ok: boolean;
  bloqueado?: boolean;
  revocado?: boolean;
  mensaje?: string;
  empresa?: NeonLoginResponse['empresa'];
  usuario?: NeonLoginResponse['usuario'];
}

export interface NeonBootstrapResponse {
  ok: boolean;
  empresaId?: string;
  nit?: string;
  username?: string;
  error?: string;
}

export interface NeonTenantStatusResponse {
  ok: boolean;
  empresa?: {
    id: string;
    nit: string;
    razon_social: string;
    estado: 'ACTIVO' | 'SUSPENDIDO';
    fecha_vencimiento?: string | null;
  };
  error?: string;
}

const COLLECTION_KEYS: Array<keyof AppState> = [
  'puc',
  'terceros',
  'productos',
  'facturas',
  'notasCredito',
  'notasDebito',
  'eventosRadian',
  'compras',
  'documentosSoporte',
  'empleados',
  'nominas',
  'cotizaciones',
  'movimientosTesoreria',
  'ventasRapidas',
  'gastosCajaMenor',
  'escenariosSimulador',
  'actasAsamblea',
  'kardex',
  'activosFijos',
  'partidasExtracto',
  'accionistas',
  'movimientosAccionarios',
  'asientos',
  'usuarios',
  'auditoriaLogs',
];

const PUBLIC_SECTOR_ARRAY_KEYS = [
  'cuentasBancarias',
  'rubros',
  'modificaciones',
  'cdps',
  'rps',
  'obligaciones',
  'ordenesPago',
  'pac',
  'contratos',
  'predios',
  'liquidacionesTributarias',
  'pqrsd',
  'bienesAlmacen',
] as const;

const TRANSACTIONAL_COLLECTIONS = [
  'facturas',
  'notasCredito',
  'notasDebito',
  'eventosRadian',
  'compras',
  'documentosSoporte',
  'nominas',
  'cotizaciones',
  'movimientosTesoreria',
  'ventasRapidas',
  'gastosCajaMenor',
  'escenariosSimulador',
  'actasAsamblea',
  'kardex',
  'partidasExtracto',
  'asientos',
  'auditoriaLogs',
];

export function migrateLegacyWorkerUrl(url?: string): string {
  const clean = (url || '').trim().replace(/\/+$/, '');
  if (!clean || clean.toLowerCase() === LEGACY_NEON_WORKER_URL) {
    return DEFAULT_NEON_WORKER_URL;
  }
  return clean;
}

function normalizeWorkerUrl(url: string): string {
  return migrateLegacyWorkerUrl(url);
}

async function parseJsonSafe<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    const trimmed = text.trim();
    const looksHtml = /^<!doctype/i.test(trimmed) || /^<(html|head|body|svg|style)/i.test(trimmed);
    if (looksHtml) {
      throw new Error(
        `El servidor en la nube devolvió HTML en lugar de JSON (HTTP ${res.status}). Verifica tu conexión o el dominio api.neurolabsolutions.org.`
      );
    }
    throw new Error(trimmed.slice(0, 260) || `Error HTTP ${res.status}`);
  }
}

export class NeonWorkerService {
  /**
   * Verifica que el Cloudflare Worker y Neon PostgreSQL respondan 24/7.
   */
  static async testHealth(workerUrl: string): Promise<{ ok: boolean; mensaje: string; pingMs?: number }> {
    const baseUrl = normalizeWorkerUrl(workerUrl);
    if (!baseUrl) {
      return { ok: false, mensaje: 'Ingresa la URL del Cloudflare Worker (ej. https://neurolabs-erp-cloud.tu-subdominio.workers.dev).' };
    }
    try {
      const res = await fetch(`${baseUrl}/health`, { method: 'GET' });
      const data = await parseJsonSafe<NeonHealthResponse>(res);
      if (!res.ok || !data.ok) {
        return { ok: false, mensaje: data.error || `El Worker respondió HTTP ${res.status}` };
      }
      return {
        ok: true,
        pingMs: data.pingMs,
        mensaje: `Conexión activa con Neon PostgreSQL vía Cloudflare Workers (${data.pingMs ?? '?'} ms).`,
      };
    } catch (err) {
      return { ok: false, mensaje: `No se pudo contactar al Worker: ${(err as Error).message}` };
    }
  }

  /**
   * Inicia sesión como empresa (tenant) y obtiene JWT firmado por 7 días + estado de licencia.
   */
  static async loginTenant(params: {
    workerUrl: string;
    empresaIdOrNit: string;
    username: string;
    password: string;
    appVersion?: string;
  }): Promise<NeonLoginResponse> {
    const baseUrl = normalizeWorkerUrl(params.workerUrl);
    if (!baseUrl) return { ok: false, error: 'URL del Cloudflare Worker requerida.' };

    const res = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        empresaIdOrNit: params.empresaIdOrNit.trim(),
        username: params.username.trim(),
        password: params.password,
        appVersion: params.appVersion || ERP_APP_VERSION,
      }),
    });
    return parseJsonSafe<NeonLoginResponse>(res);
  }

  /**
   * Heartbeat de sesión y verificación de licencia/revocación remota en vivo.
   */
  static async checkSession(
    cfg: CloudNeonConfig,
    appVersion: string = ERP_APP_VERSION
  ): Promise<NeonSessionStatusResponse> {
    const baseUrl = normalizeWorkerUrl(cfg.workerUrl);
    if (!baseUrl || !cfg.jwtToken) {
      return { ok: false, mensaje: 'Sin sesión cloud activa.' };
    }
    try {
      const res = await fetch(`${baseUrl}/auth/session?appVersion=${encodeURIComponent(appVersion)}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${cfg.jwtToken}`,
          'X-App-Version': appVersion,
        },
      });
      const data = await parseJsonSafe<{
        ok?: boolean;
        error?: string;
        empresa?: NeonLoginResponse['empresa'];
        usuario?: NeonLoginResponse['usuario'];
      }>(res);
      if (!res.ok || !data.ok) {
        return {
          ok: false,
          bloqueado: res.status === 403,
          revocado: res.status === 401,
          mensaje: data.error || `Error de sesión (${res.status}).`,
        };
      }
      return {
        ok: true,
        empresa: data.empresa,
        usuario: data.usuario,
      };
    } catch {
      // Sin internet temporalmente: no expulsar ni bloquear trabajo offline local
      return { ok: true };
    }
  }

  /**
   * Provisiona una nueva empresa cliente en Neon PostgreSQL (requiere MASTER_ADMIN_KEY).
   */
  static async bootstrapTenant(params: {
    workerUrl: string;
    masterKey: string;
    empresaId?: string;
    nit: string;
    razonSocial: string;
    plan?: string;
    fechaVencimiento?: string;
    adminUsername: string;
    adminPassword: string;
    adminNombre?: string;
  }): Promise<NeonBootstrapResponse> {
    const baseUrl = normalizeWorkerUrl(params.workerUrl);
    if (!baseUrl) return { ok: false, error: 'URL del Cloudflare Worker requerida.' };
    if (!params.masterKey.trim()) return { ok: false, error: 'Ingresa tu MASTER_ADMIN_KEY de administrador SaaS.' };

    const res = await fetch(`${baseUrl}/auth/bootstrap-tenant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': params.masterKey.trim(),
      },
      body: JSON.stringify({
        empresaId: params.empresaId?.trim() || undefined,
        nit: params.nit.trim(),
        razonSocial: params.razonSocial.trim(),
        plan: params.plan?.trim() || 'PYME',
        fechaVencimiento: params.fechaVencimiento?.trim() || undefined,
        adminUsername: params.adminUsername.trim(),
        adminPassword: params.adminPassword,
        adminNombre: params.adminNombre?.trim() || undefined,
      }),
    });
    return parseJsonSafe<NeonBootstrapResponse>(res);
  }

  /**
   * Activa o suspende remotamente la licencia de una empresa cliente en Neon (requiere MASTER_ADMIN_KEY).
   */
  static async setTenantStatus(params: {
    workerUrl: string;
    masterKey: string;
    empresaIdOrNit: string;
    estado: 'ACTIVO' | 'SUSPENDIDO';
    fechaVencimiento?: string;
  }): Promise<NeonTenantStatusResponse> {
    const baseUrl = normalizeWorkerUrl(params.workerUrl);
    if (!baseUrl) return { ok: false, error: 'URL del Cloudflare Worker requerida.' };
    if (!params.masterKey.trim()) return { ok: false, error: 'MASTER_ADMIN_KEY requerida.' };

    const res = await fetch(`${baseUrl}/admin/tenants/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': params.masterKey.trim(),
      },
      body: JSON.stringify({
        empresaIdOrNit: params.empresaIdOrNit.trim(),
        estado: params.estado,
        fechaVencimiento: params.fechaVencimiento?.trim() || undefined,
      }),
    });
    return parseJsonSafe<NeonTenantStatusResponse>(res);
  }

  /**
   * Empaqueta todo el AppState actual y lo sube atómicamente a Neon PostgreSQL bajo el tenant del JWT.
   */
  static async pushAllData(
    cfg: CloudNeonConfig,
    state: AppState
  ): Promise<{ exito: boolean; mensaje: string; counts?: Record<string, number>; bloqueado?: boolean }> {
    const baseUrl = normalizeWorkerUrl(cfg.workerUrl);
    if (!baseUrl || !cfg.jwtToken) {
      return { exito: false, mensaje: 'Inicia sesión primero con la empresa en Neon + Cloudflare Workers.' };
    }

    const records: Array<{ coleccion: string; id: string; datos: Record<string, unknown> }> = [];

    for (const key of COLLECTION_KEYS) {
      const items = state[key];
      if (!Array.isArray(items)) continue;
      for (const item of items) {
        if (!item || typeof item !== 'object') continue;
        const obj = item as unknown as Record<string, unknown>;
        const id = String(obj.id || obj.codigo || `${key}_${records.length}`);
        records.push({
          coleccion: String(key),
          id,
          datos: obj,
        });
      }
    }

    if (state.publicSector) {
      records.push({
        coleccion: 'publicSectorMeta',
        id: 'config',
        datos: {
          vigenciaActual: state.publicSector.vigenciaActual,
          codigoEntidadCHIP: state.publicSector.codigoEntidadCHIP,
          categoriaMunicipio: state.publicSector.categoriaMunicipio,
        },
      });
      for (const pubKey of PUBLIC_SECTOR_ARRAY_KEYS) {
        const arr = state.publicSector[pubKey];
        if (!Array.isArray(arr)) continue;
        for (const item of arr) {
          if (!item || typeof item !== 'object') continue;
          const obj = item as unknown as Record<string, unknown>;
          records.push({
            coleccion: `pub_${pubKey}`,
            id: String(obj.id || obj.codigo || `${pubKey}_${records.length}`),
            datos: obj,
          });
        }
      }
    }

    const res = await fetch(`${baseUrl}/sync/push`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.jwtToken}`,
      },
      body: JSON.stringify({
        empresa: state.empresa,
        dianConfig: state.dianConfig,
        fondoCajaMenor: state.fondoCajaMenor,
        records,
      }),
    });

    const data = await parseJsonSafe<{
      ok?: boolean;
      error?: string;
      counts?: Record<string, number>;
    }>(res);

    if (!res.ok || !data.ok) {
      return {
        exito: false,
        bloqueado: res.status === 403,
        mensaje: data.error || `Error al subir datos a Neon (HTTP ${res.status}).`,
      };
    }

    return {
      exito: true,
      counts: data.counts,
      mensaje: `Sincronización completada con Neon PostgreSQL (${records.length} registros guardados).`,
    };
  }

  /**
   * Descarga el estado completo de la empresa autenticada desde Neon PostgreSQL.
   */
  static async pullAllData(
    cfg: CloudNeonConfig,
    fallbackState: AppState
  ): Promise<{ exito: boolean; datos?: Partial<AppState>; mensaje: string; hasRemoteData?: boolean; bloqueado?: boolean }> {
    const baseUrl = normalizeWorkerUrl(cfg.workerUrl);
    if (!baseUrl || !cfg.jwtToken) {
      return { exito: false, mensaje: 'Configuración de Neon Workers incompleta o sin sesión activa.' };
    }

    const res = await fetch(`${baseUrl}/sync/pull`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.jwtToken}`,
      },
    });

    const data = await parseJsonSafe<{
      ok?: boolean;
      error?: string;
      configs?: {
        empresa_json?: AppState['empresa'];
        dian_config_json?: AppState['dianConfig'];
        fondo_caja_menor_json?: AppState['fondoCajaMenor'];
      } | null;
      collections?: Record<string, unknown[]>;
    }>(res);

    if (!res.ok || !data.ok) {
      return {
        exito: false,
        bloqueado: res.status === 403,
        mensaje: data.error || `Error al descargar de Neon (HTTP ${res.status}).`,
      };
    }

    const collections = data.collections || {};
    const hasCollections = Object.values(collections).some((arr) => Array.isArray(arr) && arr.length > 0);
    const hasRemoteConfig = Boolean(data.configs?.empresa_json && (data.configs.empresa_json as any).nit);
    const hasRemoteData = hasCollections || hasRemoteConfig;

    const hydrated: Partial<AppState> = {
      empresa: hasRemoteConfig ? data.configs!.empresa_json : fallbackState.empresa,
      dianConfig: (data.configs?.dian_config_json && (data.configs.dian_config_json as any).prefijo)
        ? data.configs.dian_config_json
        : fallbackState.dianConfig,
      fondoCajaMenor: (data.configs?.fondo_caja_menor_json && typeof (data.configs.fondo_caja_menor_json as any).montoFijo === 'number')
        ? data.configs.fondo_caja_menor_json
        : fallbackState.fondoCajaMenor,
    };

    const pick = <T,>(key: keyof AppState, fallback: T[]): T[] => {
      const list = collections[String(key)];
      return Array.isArray(list) ? (list as T[]) : fallback;
    };

    hydrated.puc = pick('puc', fallbackState.puc);
    hydrated.terceros = pick('terceros', fallbackState.terceros);
    hydrated.productos = pick('productos', fallbackState.productos);
    hydrated.facturas = pick('facturas', []);
    hydrated.notasCredito = pick('notasCredito', []);
    hydrated.notasDebito = pick('notasDebito', []);
    hydrated.eventosRadian = pick('eventosRadian', []);
    hydrated.compras = pick('compras', []);
    hydrated.documentosSoporte = pick('documentosSoporte', []);
    hydrated.empleados = pick('empleados', []);
    hydrated.nominas = pick('nominas', []);
    hydrated.cotizaciones = pick('cotizaciones', []);
    hydrated.movimientosTesoreria = pick('movimientosTesoreria', []);
    hydrated.ventasRapidas = pick('ventasRapidas', []);
    hydrated.gastosCajaMenor = pick('gastosCajaMenor', []);
    hydrated.escenariosSimulador = pick('escenariosSimulador', []);
    hydrated.actasAsamblea = pick('actasAsamblea', []);
    hydrated.kardex = pick('kardex', []);
    hydrated.activosFijos = pick('activosFijos', []);
    hydrated.partidasExtracto = pick('partidasExtracto', []);
    hydrated.accionistas = pick('accionistas', fallbackState.accionistas || []);
    hydrated.movimientosAccionarios = pick('movimientosAccionarios', []);
    hydrated.asientos = pick('asientos', []);
    hydrated.usuarios = pick('usuarios', fallbackState.usuarios);
    hydrated.auditoriaLogs = pick('auditoriaLogs', []);

    const pubMetaArr = collections['publicSectorMeta'];
    const hasPublicArrays = PUBLIC_SECTOR_ARRAY_KEYS.some((k) => Array.isArray(collections[`pub_${k}`]));
    if ((Array.isArray(pubMetaArr) && pubMetaArr.length > 0) || hasPublicArrays) {
      const meta = (pubMetaArr?.[0] || {}) as Record<string, unknown>;
      const pickPub = <T,>(k: (typeof PUBLIC_SECTOR_ARRAY_KEYS)[number]): T[] =>
        Array.isArray(collections[`pub_${k}`]) ? (collections[`pub_${k}`] as T[]) : [];
      hydrated.publicSector = {
        vigenciaActual: Number(meta.vigenciaActual) || new Date().getFullYear(),
        codigoEntidadCHIP: String(meta.codigoEntidadCHIP || '214774500'),
        categoriaMunicipio: (meta.categoriaMunicipio as any) || '6',
        cuentasBancarias: pickPub('cuentasBancarias'),
        rubros: pickPub('rubros'),
        modificaciones: pickPub('modificaciones'),
        cdps: pickPub('cdps'),
        rps: pickPub('rps'),
        obligaciones: pickPub('obligaciones'),
        ordenesPago: pickPub('ordenesPago'),
        pac: pickPub('pac'),
        contratos: pickPub('contratos'),
        predios: pickPub('predios'),
        liquidacionesTributarias: pickPub('liquidacionesTributarias'),
        pqrsd: pickPub('pqrsd'),
        bienesAlmacen: pickPub('bienesAlmacen'),
      };
    }

    return {
      exito: true,
      hasRemoteData,
      datos: hydrated,
      mensaje: `Datos descargados desde Neon PostgreSQL (${hydrated.facturas?.length || 0} facturas, ${hydrated.asientos?.length || 0} asientos).`,
    };
  }

  /**
   * Elimina un registro puntual en Neon PostgreSQL.
   */
  static async deleteRecord(
    cfg: CloudNeonConfig,
    coleccion: string,
    id: string
  ): Promise<{ ok: boolean; error?: string }> {
    const baseUrl = normalizeWorkerUrl(cfg.workerUrl);
    if (!baseUrl || !cfg.jwtToken) return { ok: false, error: 'Sin sesión activa' };
    try {
      const res = await fetch(`${baseUrl}/sync/record`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.jwtToken}`,
        },
        body: JSON.stringify({ coleccion, id }),
      });
      return await parseJsonSafe<{ ok: boolean; error?: string }>(res);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  /**
   * Limpia colecciones transaccionales del tenant actual en Neon (respetando catálogos base).
   */
  static async clearTransactionalTables(
    cfg: CloudNeonConfig
  ): Promise<{ ok: boolean; error?: string }> {
    const baseUrl = normalizeWorkerUrl(cfg.workerUrl);
    if (!baseUrl || !cfg.jwtToken) return { ok: false, error: 'Sin sesión activa' };
    try {
      const res = await fetch(`${baseUrl}/sync/clear-transactional`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.jwtToken}`,
        },
        body: JSON.stringify({ colecciones: TRANSACTIONAL_COLLECTIONS }),
      });
      return await parseJsonSafe<{ ok: boolean; error?: string }>(res);
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }
}
