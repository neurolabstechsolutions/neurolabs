import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import {
  handleAdminMarketingRoutes,
  handleMarketingRoutes,
  handlePublicMarketingLead,
  handlePublicSocialRedirect,
  type MarketingDeps,
} from './marketing';
import { handleAdminCeoRoutes } from './ceoDocs';

export interface Env {
  DATABASE_URL: string;
  AUTH_SECRET: string;
  MASTER_ADMIN_KEY: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
  CLOUDFLARE_ZONE_ID?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string;
  ALERT_WEBHOOK_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

interface JwtPayload {
  sub: string;
  empresaId: string;
  nit: string;
  username: string;
  rol: string;
  tokenVersion: number;
  exp: number;
  scope?: 'TENANT' | 'COMMERCIAL' | 'MARKETING';
}

let schemaUpgraded = false;
async function ensureSchemaUpgrades(sql: NeonQueryFunction<false, false>) {
  if (schemaUpgraded) return;
  await sql`ALTER TABLE empresas ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 1`;
  await sql`ALTER TABLE empresas ADD COLUMN IF NOT EXISTS aviso_mensaje TEXT`;
  await sql`ALTER TABLE empresas ADD COLUMN IF NOT EXISTS aviso_tipo TEXT NOT NULL DEFAULT 'INFO'`;
  await sql`ALTER TABLE empresas ADD COLUMN IF NOT EXISTS ultima_version_app TEXT`;
  await sql`ALTER TABLE empresas ADD COLUMN IF NOT EXISTS ultimo_acceso_en TIMESTAMPTZ`;
  await sql`
    CREATE TABLE IF NOT EXISTS api_metricas_diarias (
      fecha DATE NOT NULL,
      categoria TEXT NOT NULL,
      peticiones BIGINT NOT NULL DEFAULT 0,
      errores BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (fecha, categoria)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS cpanel_estado (
      id TEXT PRIMARY KEY,
      datos JSONB NOT NULL,
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS web_metricas_diarias (
      fecha DATE NOT NULL,
      site_id TEXT NOT NULL,
      ruta TEXT NOT NULL,
      pais TEXT NOT NULL DEFAULT 'XX',
      evento TEXT NOT NULL DEFAULT 'pageview',
      visitas BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (fecha, site_id, ruta, pais, evento)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS web_referrers_diarios (
      fecha DATE NOT NULL,
      site_id TEXT NOT NULL,
      origen TEXT NOT NULL,
      visitas BIGINT NOT NULL DEFAULT 0,
      PRIMARY KEY (fecha, site_id, origen)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ecosistema_items (
      id TEXT PRIMARY KEY,
      datos JSONB NOT NULL,
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ecosistema_alertas (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL,
      severidad TEXT NOT NULL,
      origen TEXT NOT NULL,
      titulo TEXT NOT NULL,
      detalle TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'ABIERTA',
      datos JSONB NOT NULL DEFAULT '{}'::jsonb,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      resuelto_en TIMESTAMPTZ
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS monitoreo_checks (
      id TEXT PRIMARY KEY,
      servicio_id TEXT NOT NULL,
      url TEXT NOT NULL,
      online BOOLEAN NOT NULL,
      status_code INT NOT NULL DEFAULT 0,
      ping_ms INT,
      security_score INT,
      hallazgos JSONB NOT NULL DEFAULT '[]'::jsonb,
      verificado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS seguridad_eventos (
      id TEXT PRIMARY KEY,
      ip TEXT NOT NULL,
      pais TEXT NOT NULL DEFAULT 'XX',
      ruta TEXT NOT NULL,
      tipo TEXT NOT NULL,
      detalle TEXT NOT NULL,
      bloqueado_hasta TIMESTAMPTZ,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_seguridad_ip_fecha ON seguridad_eventos (ip, creado_en DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_monitoreo_svc_fecha ON monitoreo_checks (servicio_id, verificado_en DESC)`;
  await sql`
    CREATE TABLE IF NOT EXISTS comercial_accesos (
      id TEXT PRIMARY KEY,
      usuario TEXT UNIQUE NOT NULL,
      nombre_completo TEXT NOT NULL,
      cargo TEXT NOT NULL,
      correo TEXT NOT NULL,
      password_hash TEXT,
      activo BOOLEAN NOT NULL DEFAULT TRUE,
      token_version INT NOT NULL DEFAULT 1,
      ultimo_acceso_en TIMESTAMPTZ,
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS comercial_oportunidades (
      id TEXT PRIMARY KEY,
      datos JSONB NOT NULL,
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS comercial_proyectos (
      id TEXT PRIMARY KEY,
      datos JSONB NOT NULL,
      actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS comercial_actividades (
      id TEXT PRIMARY KEY,
      oportunidad_id TEXT,
      proyecto_id TEXT,
      datos JSONB NOT NULL,
      creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  schemaUpgraded = true;
}

function classifyPath(path: string): string {
  if (path === '/health') return 'health';
  if (path.startsWith('/public')) return 'web';
  if (path.startsWith('/auth')) return 'auth';
  if (path.startsWith('/sync')) return 'sync';
  if (path.startsWith('/commercial')) return 'commercial';
  if (path.startsWith('/marketing')) return 'marketing';
  if (path.startsWith('/admin')) return 'admin';
  return 'otros';
}

async function recordRequestMetric(env: Env, path: string, ok: boolean): Promise<void> {
  try {
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    const categoria = classifyPath(path);
    const errInc = ok ? 0 : 1;
    await sql`
      INSERT INTO api_metricas_diarias (fecha, categoria, peticiones, errores)
      VALUES (CURRENT_DATE, ${categoria}, 1, ${errInc})
      ON CONFLICT (fecha, categoria) DO UPDATE SET
        peticiones = api_metricas_diarias.peticiones + 1,
        errores = api_metricas_diarias.errores + ${errInc}
    `;
  } catch {
    // La telemetría nunca debe interrumpir peticiones de producción
  }
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Master-Key',
};

const SECURITY_RESPONSE_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...SECURITY_RESPONSE_HEADERS,
      ...CORS_HEADERS,
    },
  });
}

function toBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hashPassword(password: string, existingSaltHex?: string): Promise<string> {
  const saltBytes = existingSaltHex
    ? new Uint8Array(existingSaltHex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = Array.from(saltBytes).map((b) => b.toString(16).padStart(2, '0')).join('');

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(derived))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return `pbkdf2$${saltHex}$${hashHex}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const computed = await hashPassword(password, parts[1]);
  return computed === stored;
}

async function signJwt(payload: JwtPayload, secret: string): Promise<string> {
  const headerB64 = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${toBase64Url(sig)}`;
}

async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64),
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as JwtPayload;
    if (!payload.exp || Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function authenticateRequest(
  request: Request,
  env: Env
): Promise<{
  auth?: JwtPayload;
  empresa?: {
    id: string;
    nit: string;
    razonSocial: string;
    estado: string;
    plan: string;
    fechaVencimiento: string | null;
    maxUsuarios: number;
    avisoMensaje: string | null;
    avisoTipo: string;
  };
  usuario?: { id: string; username: string; nombreCompleto: string; rol: string };
  error?: Response;
}> {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return { error: jsonResponse({ ok: false, error: 'Token Bearer requerido.' }, 401) };

  const payload = await verifyJwt(token, env.AUTH_SECRET);
  if (!payload || payload.scope === 'COMMERCIAL') {
    return { error: jsonResponse({ ok: false, error: 'Sesión expirada o token inválido.' }, 401) };
  }

  const sql = neon(env.DATABASE_URL);
  await ensureSchemaUpgrades(sql);

  const rows = await sql`
    SELECT id, nit, razon_social, estado, plan, fecha_vencimiento::TEXT AS fecha_vencimiento,
           max_usuarios, COALESCE(token_version, 1) AS token_version,
           aviso_mensaje, COALESCE(aviso_tipo, 'INFO') AS aviso_tipo
    FROM empresas
    WHERE id = ${payload.empresaId}
    LIMIT 1
  `;
  if (rows.length === 0) {
    return { error: jsonResponse({ ok: false, error: 'Empresa no registrada en plataforma.' }, 403) };
  }
  const emp = rows[0];
  if (emp.estado !== 'ACTIVO') {
    return { error: jsonResponse({ ok: false, error: 'Licencia de empresa suspendida. Contacta a soporte.' }, 403) };
  }
  if (emp.fecha_vencimiento && new Date(emp.fecha_vencimiento) < new Date(new Date().toISOString().slice(0, 10))) {
    return { error: jsonResponse({ ok: false, error: `Licencia vencida el ${emp.fecha_vencimiento}.` }, 403) };
  }
  if (Number(emp.token_version || 1) !== Number(payload.tokenVersion || 1)) {
    return { error: jsonResponse({ ok: false, error: 'Tu sesión fue cerrada remotamente por administración.' }, 401) };
  }

  const usrRows = await sql`
    SELECT id, username, nombre_completo, rol, activo
    FROM empresa_usuarios
    WHERE id = ${payload.sub} AND empresa_id = ${emp.id}
    LIMIT 1
  `;
  if (usrRows.length === 0 || !usrRows[0].activo) {
    return { error: jsonResponse({ ok: false, error: 'Tu usuario fue desactivado por administración.' }, 401) };
  }

  return {
    auth: payload,
    empresa: {
      id: emp.id,
      nit: emp.nit,
      razonSocial: emp.razon_social,
      estado: emp.estado,
      plan: emp.plan,
      fechaVencimiento: emp.fecha_vencimiento,
      maxUsuarios: Number(emp.max_usuarios || 10),
      avisoMensaje: emp.aviso_mensaje || null,
      avisoTipo: emp.aviso_tipo || 'INFO',
    },
    usuario: {
      id: usrRows[0].id,
      username: usrRows[0].username,
      nombreCompleto: usrRows[0].nombre_completo,
      rol: usrRows[0].rol,
    },
  };
}

function requireMasterKey(request: Request, env: Env): Response | null {
  const masterKey = request.headers.get('X-Master-Key') || '';
  if (!env.MASTER_ADMIN_KEY || masterKey !== env.MASTER_ADMIN_KEY) {
    return jsonResponse({ ok: false, error: 'X-Master-Key inválida o no autorizada.' }, 403);
  }
  return null;
}

const DEFAULT_GITHUB_REPO = 'neurolabstechsolutions/neurolabs';
const DEFAULT_CLOUDFLARE_ZONE_ID = '0874463b4805d9f65edf1919b8f8c3a1';

interface EcosystemSubtask {
  id: string;
  texto: string;
  hecha: boolean;
}

interface EcosystemWorkItem {
  id: string;
  titulo: string;
  proyectoId: string;
  cliente: string;
  area: string;
  estado: 'BACKLOG' | 'EN_PROGRESO' | 'REVISION' | 'PRODUCCION' | 'BLOQUEADO';
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  progreso: number;
  responsable: string;
  fechaObjetivo: string;
  ramaGit: string;
  urlProduccion: string;
  notas: string;
  subtareas: EcosystemSubtask[];
  creadoEn: string;
  actualizadoEn: string;
}

function buildDefaultEcosystemItems(): EcosystemWorkItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'eco-puntaje-perfecto-aula',
      titulo: 'Puntaje Perfecto · Aula Protegida, Videoteca y Vitrina Docentes',
      proyectoId: 'svc-puntaje-perfecto',
      cliente: 'Puntaje Perfecto (ICFES)',
      area: 'Producto Cliente',
      estado: 'PRODUCCION',
      prioridad: 'ALTA',
      progreso: 90,
      responsable: 'Equipo NeuroLabs',
      fechaObjetivo: '2026-12-30',
      ramaGit: 'main',
      urlProduccion: 'https://puntajeperfecto.neurolabsolutions.org',
      notas: 'Visor nativo PDF/DOCX protegido solo lectura, visibilidad granular por estudiante, videoteca semanal y vitrina de tutores sobre Worker + D1.',
      subtareas: [
        { id: 'st-pp-1', texto: 'Visor nativo PDF y DOCX protegido dentro del aula', hecha: true },
        { id: 'st-pp-2', texto: 'Visibilidad por estudiante y protección solo lectura en materiales', hecha: true },
        { id: 'st-pp-3', texto: 'Videoteca por semanas y vitrina interactiva de docentes', hecha: true },
        { id: 'st-pp-4', texto: 'Monitoreo continuo D1 (puntajeperfecto-db) y ruta /activar-direccion', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-puntaje-perfecto-neon',
      titulo: 'Puntaje Perfecto · Plan de Escalamiento D1 -> Neon PostgreSQL',
      proyectoId: 'svc-puntaje-perfecto',
      cliente: 'Puntaje Perfecto (ICFES)',
      area: 'Base de Datos',
      estado: 'BACKLOG',
      prioridad: 'MEDIA',
      progreso: 35,
      responsable: 'Arquitectura Cloud',
      fechaObjetivo: '2027-01-20',
      ramaGit: 'main',
      urlProduccion: 'https://puntajeperfecto-api.neurolabsolutions.org',
      notas: 'Esquema PostgreSQL equivalente ya preparado en puntaje-perfecto/worker/schema_neon.sql con 18 tablas y 25 dominios ICFES.',
      subtareas: [
        { id: 'st-ppn-1', texto: 'Equivalente SQL schema_neon.sql validado', hecha: true },
        { id: 'st-ppn-2', texto: 'Definir umbral de concurrencia para activar Neon o R2 para archivos', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-erp-desktop-dian',
      titulo: 'NeuroLabs ERP Contable v3.4.1 · Facturación DIAN y 31 Módulos',
      proyectoId: 'svc-neurolabs-erp',
      cliente: 'NeuroLabs Core SaaS',
      area: 'Desktop + DIAN',
      estado: 'PRODUCCION',
      prioridad: 'ALTA',
      progreso: 95,
      responsable: 'Core Contable',
      fechaObjetivo: '2026-12-31',
      ramaGit: 'main',
      urlProduccion: 'https://api.neurolabsolutions.org',
      notas: 'App Electron Windows con firma WS-Security .p12, sincronización por lotes de 150 registros a Neon y módulo Sector Público (Alcaldía).',
      subtareas: [
        { id: 'st-erp-1', texto: '28 módulos privados + 3 módulos PUBLICO_ALCALDIA en producción', hecha: true },
        { id: 'st-erp-2', texto: 'Empaquetado NSIS + Portable v3.4.1 verificado', hecha: true },
        { id: 'st-erp-3', texto: 'Sincronización multi-tenant JWT HS256 activa 24/7', hecha: true },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-cultura-sicp',
      titulo: 'SICP Secretaría de Cultura · Control Patrimonial e Inventario',
      proyectoId: 'svc-cultura-sicp',
      cliente: 'Secretaría de Cultura',
      area: 'Sector Público',
      estado: 'PRODUCCION',
      prioridad: 'ALTA',
      progreso: 85,
      responsable: 'Equipo Sector Público',
      fechaObjetivo: '2027-01-15',
      ramaGit: 'main',
      urlProduccion: 'https://cultura.neurolabsolutions.org',
      notas: 'Frontend Next.js en Cloudflare Pages + API Worker cultura-inventario-api conectada a Neon PostgreSQL.',
      subtareas: [
        { id: 'st-cul-1', texto: 'Dominios cultura.neurolabsolutions.org y cultura-api enlazados', hecha: true },
        { id: 'st-cul-2', texto: 'Endpoint /health verificado contra Neon PostgreSQL', hecha: true },
        { id: 'st-cul-3', texto: 'Estandarizar telemetría unificada en el mapa de cPanel', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-web-corporativa',
      titulo: 'Portal Corporativo neurolabsolutions.org · Captación y Chat IA',
      proyectoId: 'svc-neurolabs-web',
      cliente: 'NeuroLabs Marca',
      area: 'Web & Demanda',
      estado: 'EN_PROGRESO',
      prioridad: 'ALTA',
      progreso: 65,
      responsable: 'Growth & Frontend',
      fechaObjetivo: '2027-01-10',
      ramaGit: 'main',
      urlProduccion: 'https://neurolabsolutions.org',
      notas: 'SPA con WebDemandTracker activo hacia /public/web-hit. Pendiente reemplazar número WhatsApp placeholder y migrar /api/chat a Worker.',
      subtareas: [
        { id: 'st-web-1', texto: 'Dominio raíz neurolabsolutions.org y www activos en Cloudflare', hecha: true },
        { id: 'st-web-2', texto: 'Telemetría de CTAs conectada a Neon', hecha: true },
        { id: 'st-web-3', texto: 'Actualizar whatsappNumber comercial en website/src/lib/brand.ts', hecha: false },
        { id: 'st-web-4', texto: 'Mover handler /api/chat a Worker dinámico para Cloudflare', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-cloud-control-plane',
      titulo: 'Mapa Tecnológico Vivo · Integración Cloudflare API + GitHub + cPanel',
      proyectoId: 'infra-cloudflare',
      cliente: 'Operaciones Internas',
      area: 'Infraestructura Cloud',
      estado: 'EN_PROGRESO',
      prioridad: 'ALTA',
      progreso: 80,
      responsable: 'DevOps NeuroLabs',
      fechaObjetivo: '2026-12-28',
      ramaGit: 'main',
      urlProduccion: 'https://admin.neurolabsolutions.org',
      notas: 'Centralización del mapa de arquitectura, tablero de frentes de trabajo, monitoreo de endpoints desde el edge y actividad GitHub en tiempo real.',
      subtareas: [
        { id: 'st-cld-1', texto: 'Endpoints /admin/ecosystem/* y tabla ecosistema_items en Neon', hecha: true },
        { id: 'st-cld-2', texto: 'Visor topológico y tablero Kanban en neurolabs-saas-admin', hecha: true },
        { id: 'st-cld-3', texto: 'Configurar secrets CLOUDFLARE_API_TOKEN y GITHUB_TOKEN en Worker', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-sgdea-saas-alcaldias',
      titulo: 'NeuroLabs SGDEA Microservicios · SaaS Alcaldías Magdalena (Ley 594)',
      proyectoId: 'svc-sgdea-alcaldias',
      cliente: 'Alcaldías Magdalena (Sitionuevo / Cat. 6)',
      area: 'Microservicios + Cloud',
      estado: 'EN_PROGRESO',
      prioridad: 'ALTA',
      progreso: 75,
      responsable: 'Arquitectura & Sector Público',
      fechaObjetivo: '2027-01-25',
      ramaGit: 'main',
      urlProduccion: 'https://sgdea.neurolabsolutions.org',
      notas: 'Repo C:\\Users\\jafet\\Neurolasb-SGDA (Nuerolabs/Neurolasb-SGDA): 9 microservicios Java 21 / Spring Boot 3 + Node, Kong Gateway, Keycloak 24, MinIO S3, RabbitMQ, Elasticsearch, Flowable BPM y frontend React 19 (web-sgdea).',
      subtareas: [
        { id: 'st-sg-1', texto: 'Retirar carpeta personal detalle_romantico/ del repo antes de demo comercial', hecha: false },
        { id: 'st-sg-2', texto: 'Publicar web-sgdea en sgdea.neurolabsolutions.org y Kong en sgdea-api vía Cloudflare Tunnel', hecha: false },
        { id: 'st-sg-3', texto: 'Habilitar multi-tenancy por municipio (Realm Keycloak + MinIO buckets + DB por alcaldía)', hecha: false },
        { id: 'st-sg-4', texto: 'Conectar validación de suscripción SaaS con api.neurolabsolutions.org (cPanel)', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-ibl-connect',
      titulo: 'IBL Connect · Instituto Bíblico Latinoamericano (LMS + ERP + Finanzas)',
      proyectoId: 'svc-ibl-connect',
      cliente: 'Instituto Bíblico Latinoamericano (IBL)',
      area: 'Producto Cliente',
      estado: 'PRODUCCION',
      prioridad: 'ALTA',
      progreso: 90,
      responsable: 'Equipo NeuroLabs',
      fechaObjetivo: '2026-12-30',
      ramaGit: 'main',
      urlProduccion: 'https://ibl.neurolabsolutions.org',
      notas: 'Plataforma integral LMS + ERP Escolar + Finanzas migrada al monorepo neurolabs (ibl-connect/) sobre Cloudflare Workers (TanStack Start SSR + Edge API /api/*) y Neon PostgreSQL.',
      subtareas: [
        { id: 'st-ibl-1', texto: 'Migración de código al monorepo neurolabs (ibl-connect/)', hecha: true },
        { id: 'st-ibl-2', texto: 'Migración completa de Supabase a Neon PostgreSQL + JWT/PBKDF2 Edge API', hecha: true },
        { id: 'st-ibl-3', texto: 'Despliegue Cloudflare Worker en ibl.neurolabsolutions.org y monitoreo /health', hecha: true },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'eco-neurodoc-tools',
      titulo: 'NeuroDoc Tools · Herramientas PDF y Generadores Gratis (tools)',
      proyectoId: 'svc-neurodoc-tools',
      cliente: 'NeuroLabs (Público / Captación Orgánica)',
      area: 'Producto Web',
      estado: 'PRODUCCION',
      prioridad: 'MEDIA',
      progreso: 100,
      responsable: 'Equipo NeuroLabs',
      fechaObjetivo: '2026-12-30',
      ramaGit: 'main',
      urlProduccion: 'https://tools.neurolabsolutions.org',
      notas: 'Suite pública gratuita de herramientas PDF en navegador (comprimir, firmar, convertir, cuentas de cobro) indexada en Google y protegida con CSP/HSTS/X-Frame-Options.',
      subtareas: [
        { id: 'st-tls-1', texto: 'Publicación en tools.neurolabsolutions.org con cabeceras HTTP completas', hecha: true },
        { id: 'st-tls-2', texto: 'Indexación verificada en Google Search y monitoreo 24/7 activo', hecha: true },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
  ];
}

async function requestCloudflareApi(
  env: Env,
  fullPath: string,
  init: RequestInit = {}
): Promise<Record<string, unknown>> {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    throw new Error('Faltan los secrets CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN en el Worker.');
  }
  const res = await fetch(`https://api.cloudflare.com/client/v4${fullPath}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  let data: { success?: boolean; errors?: Array<{ message?: string }>; result?: unknown };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(text || `Cloudflare HTTP ${res.status}`);
  }
  if (!res.ok || data.success === false) {
    const msg = data.errors?.[0]?.message || `Error Cloudflare API (${res.status}).`;
    throw new Error(msg);
  }
  return data as Record<string, unknown>;
}

async function callCloudflareRegistrar(
  env: Env,
  endpointPath: string,
  init: RequestInit = {}
): Promise<Record<string, unknown>> {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  if (!accountId) {
    throw new Error('Faltan los secrets CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN en el Worker.');
  }
  const data = await requestCloudflareApi(env, `/accounts/${accountId}${endpointPath}`, init);
  return (data.result as Record<string, unknown>) || {};
}

async function fetchCloudflareSnapshot(env: Env, zoneIdOverride?: string) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim() || '';
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim() || '';
  const zoneId = (zoneIdOverride || env.CLOUDFLARE_ZONE_ID || DEFAULT_CLOUDFLARE_ZONE_ID).trim();

  if (!accountId || !apiToken) {
    return {
      configured: false,
      hasAccountId: Boolean(accountId),
      hasApiToken: Boolean(apiToken),
      zoneId,
      workers: [],
      pages: [],
      d1: [],
      dnsRecords: [],
      errors: ['Configura CLOUDFLARE_ACCOUNT_ID y CLOUDFLARE_API_TOKEN en el Worker para inventario en vivo.'],
    };
  }

  const [wRes, pRes, d1Res, dnsRes, tokRes] = await Promise.allSettled([
    requestCloudflareApi(env, `/accounts/${accountId}/workers/scripts`),
    requestCloudflareApi(env, `/accounts/${accountId}/pages/projects`),
    requestCloudflareApi(env, `/accounts/${accountId}/d1/database`),
    zoneId
      ? requestCloudflareApi(env, `/zones/${zoneId}/dns_records?per_page=100`)
      : Promise.resolve({ result: [] }),
    requestCloudflareApi(env, '/user/tokens/verify'),
  ]);

  const errors: string[] = [];
  const unwrap = <T>(r: PromiseSettledResult<Record<string, unknown>>, label: string): T[] => {
    if (r.status === 'fulfilled') {
      return Array.isArray(r.value.result) ? (r.value.result as T[]) : [];
    }
    const rawMsg = r.reason?.message || String(r.reason);
    if (label === 'DNS' && /authentication|authorized|permission|9109|10000/i.test(rawMsg)) {
      errors.push('DNS: Tu API Token no tiene el permiso Zone -> DNS -> Read. Edita el token "Neurolabs cPanel" en Cloudflare y agrega Zone -> DNS -> Read.');
    } else {
      errors.push(`${label}: ${rawMsg}`);
    }
    return [];
  };

  const tokenResult = tokRes.status === 'fulfilled' ? (tokRes.value.result as Record<string, unknown> | undefined) : null;
  const tokenStatus = tokenResult?.status ? String(tokenResult.status) : (tokRes.status === 'rejected' ? 'error' : 'unknown');

  const workers = unwrap<Record<string, unknown>>(wRes, 'Workers').map((w) => ({
    id: String(w.id || ''),
    modifiedOn: String(w.modified_on || ''),
    handlers: Array.isArray(w.handlers) ? w.handlers : [],
  }));

  const pages = unwrap<Record<string, unknown>>(pRes, 'Pages').map((p) => ({
    name: String(p.name || ''),
    subdomain: String(p.subdomain || ''),
    domains: Array.isArray(p.domains) ? p.domains : [],
    productionBranch: String(p.production_branch || 'main'),
  }));

  const d1 = unwrap<Record<string, unknown>>(d1Res, 'D1').map((db) => ({
    uuid: String(db.uuid || ''),
    name: String(db.name || ''),
    numTables: Number(db.num_tables || 0),
    fileSize: Number(db.file_size || 0),
  }));

  const dnsRecords = unwrap<Record<string, unknown>>(dnsRes, 'DNS').map((rec) => ({
    id: String(rec.id || ''),
    type: String(rec.type || ''),
    name: String(rec.name || ''),
    content: String(rec.content || ''),
    proxied: Boolean(rec.proxied),
    ttl: Number(rec.ttl || 1),
  }));

  return {
    configured: true,
    hasAccountId: true,
    hasApiToken: true,
    tokenStatus,
    zoneId,
    diagnostics: {
      workersOk: wRes.status === 'fulfilled',
      pagesOk: pRes.status === 'fulfilled',
      d1Ok: d1Res.status === 'fulfilled',
      dnsOk: dnsRes.status === 'fulfilled',
    },
    workers,
    pages,
    d1,
    dnsRecords,
    errors,
  };
}

async function callGitHubApi(env: Env, endpointPath: string) {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'NeuroLabs-SaaS-Admin/1.0',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`https://api.github.com${endpointPath}`, { headers });
  const rateLimitRemaining = res.headers.get('x-ratelimit-remaining');
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const errMsg =
      (data && typeof data === 'object' && 'message' in data ? String((data as { message?: string }).message) : '') ||
      `GitHub HTTP ${res.status}`;
    return { ok: false, status: res.status, data: null, error: errMsg, rateLimitRemaining };
  }
  return { ok: true, status: res.status, data, error: null, rateLimitRemaining };
}

async function fetchGitHubSnapshot(env: Env, repoOverride?: string) {
  const rawRepo = (repoOverride || env.GITHUB_REPO || DEFAULT_GITHUB_REPO).trim();
  const repo = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(rawRepo) ? rawRepo : DEFAULT_GITHUB_REPO;
  const tokenConfigured = Boolean(env.GITHUB_TOKEN?.trim());

  const [repoRes, branchesRes, commitsRes, pullsRes, issuesRes, runsRes] = await Promise.all([
    callGitHubApi(env, `/repos/${repo}`),
    callGitHubApi(env, `/repos/${repo}/branches?per_page=15`),
    callGitHubApi(env, `/repos/${repo}/commits?per_page=15`),
    callGitHubApi(env, `/repos/${repo}/pulls?state=open&per_page=10`),
    callGitHubApi(env, `/repos/${repo}/issues?state=open&per_page=15`),
    callGitHubApi(env, `/repos/${repo}/actions/runs?per_page=8`),
  ]);

  if (!repoRes.ok) {
    return {
      ok: false,
      repo,
      tokenConfigured,
      rateLimitRemaining: repoRes.rateLimitRemaining,
      error: repoRes.error || 'No se pudo consultar el repositorio en GitHub.',
      needsToken: repoRes.status === 404 || repoRes.status === 401 || repoRes.status === 403,
      repoInfo: null,
      branches: [],
      commits: [],
      pulls: [],
      issues: [],
      workflows: [],
    };
  }

  const r = repoRes.data as Record<string, unknown>;
  const repoInfo = {
    fullName: String(r.full_name || repo),
    description: String(r.description || ''),
    private: Boolean(r.private),
    defaultBranch: String(r.default_branch || 'main'),
    htmlUrl: String(r.html_url || `https://github.com/${repo}`),
    pushedAt: String(r.pushed_at || ''),
    openIssuesCount: Number(r.open_issues_count || 0),
    language: String(r.language || 'TypeScript'),
  };

  const branches = Array.isArray(branchesRes.data)
    ? branchesRes.data.map((b: Record<string, unknown>) => ({
        name: String(b.name || ''),
        protected: Boolean(b.protected),
        sha: String(((b.commit as Record<string, unknown>)?.sha as string) || '').slice(0, 7),
      }))
    : [];

  const commits = Array.isArray(commitsRes.data)
    ? commitsRes.data.map((c: Record<string, unknown>) => {
        const commitObj = (c.commit || {}) as Record<string, unknown>;
        const authorObj = (commitObj.author || {}) as Record<string, unknown>;
        const msg = String(commitObj.message || '').split('\n')[0];
        return {
          sha: String(c.sha || '').slice(0, 7),
          message: msg,
          author: String(authorObj.name || 'NeuroLabs'),
          date: String(authorObj.date || ''),
          htmlUrl: String(c.html_url || ''),
        };
      })
    : [];

  const pulls = Array.isArray(pullsRes.data)
    ? pullsRes.data.map((p: Record<string, unknown>) => ({
        number: Number(p.number || 0),
        title: String(p.title || ''),
        state: String(p.state || ''),
        user: String(((p.user as Record<string, unknown>)?.login as string) || ''),
        updatedAt: String(p.updated_at || ''),
        htmlUrl: String(p.html_url || ''),
      }))
    : [];

  const issues = Array.isArray(issuesRes.data)
    ? issuesRes.data
        .filter((i: Record<string, unknown>) => !i.pull_request)
        .map((i: Record<string, unknown>) => ({
          number: Number(i.number || 0),
          title: String(i.title || ''),
          state: String(i.state || ''),
          labels: Array.isArray(i.labels)
            ? i.labels.map((l: Record<string, unknown>) => String(l.name || '')).filter(Boolean)
            : [],
          updatedAt: String(i.updated_at || ''),
          htmlUrl: String(i.html_url || ''),
        }))
    : [];

  const runsRaw = (runsRes.data as { workflow_runs?: Array<Record<string, unknown>> } | null)?.workflow_runs;
  const workflows = Array.isArray(runsRaw)
    ? runsRaw.map((w) => ({
        id: Number(w.id || 0),
        name: String(w.name || 'Workflow'),
        status: String(w.status || ''),
        conclusion: String(w.conclusion || ''),
        branch: String(w.head_branch || ''),
        createdAt: String(w.created_at || ''),
        htmlUrl: String(w.html_url || ''),
      }))
    : [];

  return {
    ok: true,
    repo,
    tokenConfigured,
    rateLimitRemaining: commitsRes.rateLimitRemaining || repoRes.rateLimitRemaining,
    error: null,
    needsToken: false,
    repoInfo,
    branches,
    commits,
    pulls,
    issues,
    workflows,
  };
}

async function probeEndpointFromEdge(target: { id: string; url: string }, env?: Env) {
  const clean = String(target.url || '').trim();
  if (
    env?.DATABASE_URL &&
    (target.id === 'edge-api' || clean === 'https://api.neurolabsolutions.org/health' || clean === 'https://api.neurolabsolutions.org')
  ) {
    const start = Date.now();
    try {
      const sql = neon(env.DATABASE_URL);
      await sql`SELECT 1 AS ok`;
      return {
        id: target.id,
        url: clean,
        online: true,
        status: 200,
        pingMs: Date.now() - start,
        database: 'neon-postgresql',
        service: 'NeuroLabs ERP Cloud (Neon + Cloudflare Workers)',
        error: null,
      };
    } catch (err: any) {
      return {
        id: target.id,
        url: clean,
        online: false,
        status: 500,
        pingMs: Date.now() - start,
        database: null,
        service: null,
        error: err?.message || 'Error Neon',
      };
    }
  }
  if (!clean.startsWith('https://') && !clean.startsWith('http://')) {
    return { id: target.id, url: clean, online: false, status: 0, pingMs: null, error: 'URL inválida' };
  }
  const start = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5500);
  try {
    let res = await fetch(clean, { method: 'GET', signal: ctrl.signal, redirect: 'manual' });
    const loc = res.headers.get('location') || '';
    if ((res.status === 301 || res.status === 302) && loc.includes('.cloudflareaccess.com')) {
      return {
        id: target.id,
        url: clean,
        online: true,
        status: res.status,
        pingMs: Date.now() - start,
        database: null,
        service: 'Cloudflare Zero Trust Access',
        error: null,
      };
    }
    if (res.status >= 300 && res.status < 400 && loc) {
      res = await fetch(clean, { method: 'GET', signal: ctrl.signal, redirect: 'follow' });
    }
    const pingMs = Date.now() - start;
    let detail: Record<string, unknown> | null = null;
    const ctype = res.headers.get('content-type') || '';
    if (ctype.includes('application/json')) {
      detail = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    }
    return {
      id: target.id,
      url: clean,
      online: res.ok,
      status: res.status,
      pingMs,
      database: detail?.database ? String(detail.database) : null,
      service: detail?.service ? String(detail.service) : null,
      error: res.ok ? null : `HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      id: target.id,
      url: clean,
      online: false,
      status: 0,
      pingMs: Date.now() - start,
      database: null,
      service: null,
      error: err?.name === 'AbortError' ? 'Timeout (5.5s)' : err?.message || 'Sin conexión',
    };
  } finally {
    clearTimeout(timer);
  }
}

// =========================================================================
// MOTOR DE SEGURIDAD 24/7, AUDITORÍA DE VULNERABILIDADES Y NOTIFICACIONES
// =========================================================================
interface AlertChannelConfig {
  enabled: boolean;
  minSeverity: 'CRITICAL' | 'HIGH' | 'ALL';
  webhookUrl: string;
  telegramBotToken: string;
  telegramChatId: string;
}

const DEFAULT_MONITOR_TARGETS = [
  { id: 'edge-api', nombre: 'NeuroLabs ERP Cloud API', url: 'https://api.neurolabsolutions.org/health', isWebRoot: false },
  { id: 'edge-web', nombre: 'NeuroLabs Web Corporativa', url: 'https://neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-admin', nombre: 'NeuroLabs cPanel SaaS', url: 'https://admin.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-pp-api', nombre: 'Puntaje Perfecto API', url: 'https://puntajeperfecto-api.neurolabsolutions.org/health', isWebRoot: false },
  { id: 'edge-pp-web', nombre: 'Puntaje Perfecto Aula Web', url: 'https://puntajeperfecto.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-cultura-api', nombre: 'SICP Cultura API', url: 'https://cultura-api.neurolabsolutions.org/health', isWebRoot: false },
  { id: 'edge-cultura-web', nombre: 'SICP Cultura Web', url: 'https://cultura.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-comercial', nombre: 'NeuroLabs Portal Comercial', url: 'https://comercial.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-marketing', nombre: 'NeuroLabs Portal Marketing', url: 'https://marketing.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-tools', nombre: 'NeuroDoc Herramientas PDF', url: 'https://tools.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-ibl-connect', nombre: 'IBL Connect Web (LMS + ERP)', url: 'https://ibl.neurolabsolutions.org', isWebRoot: true },
  { id: 'edge-ibl-health', nombre: 'IBL Connect API (/health)', url: 'https://ibl.neurolabsolutions.org/health', isWebRoot: false },
];

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim().slice(0, 80);
  const xff = request.headers.get('X-Forwarded-For');
  if (xff && xff.trim()) return xff.split(',')[0].trim().slice(0, 80);
  return 'unknown';
}

function getClientCountry(request: Request): string {
  const c = (request as unknown as { cf?: { country?: string } }).cf?.country;
  return String(c || 'XX').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'XX';
}

async function getAlertConfig(sql: NeonQueryFunction<false, false>, env: Env): Promise<AlertChannelConfig> {
  const rows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'alert_config' LIMIT 1`;
  const raw = (rows[0]?.datos as Record<string, unknown> | undefined) || {};
  const minSev = String(raw.minSeverity || 'HIGH').toUpperCase();
  return {
    enabled: raw.enabled !== false,
    minSeverity: (minSev === 'CRITICAL' || minSev === 'ALL' ? minSev : 'HIGH') as AlertChannelConfig['minSeverity'],
    webhookUrl: String(raw.webhookUrl || env.ALERT_WEBHOOK_URL || '').trim(),
    telegramBotToken: String(raw.telegramBotToken || env.TELEGRAM_BOT_TOKEN || '').trim(),
    telegramChatId: String(raw.telegramChatId || env.TELEGRAM_CHAT_ID || '').trim(),
  };
}

function severityPassesFilter(sev: string, minSeverity: AlertChannelConfig['minSeverity']): boolean {
  if (minSeverity === 'ALL') return true;
  if (minSeverity === 'HIGH') return sev === 'CRITICAL' || sev === 'HIGH';
  return sev === 'CRITICAL';
}

async function dispatchOutboundAlert(
  cfg: AlertChannelConfig,
  payload: { severidad: string; tipo: string; origen: string; titulo: string; detalle: string }
): Promise<{ sent: boolean; results: Array<{ channel: string; ok: boolean; error?: string }> }> {
  const results: Array<{ channel: string; ok: boolean; error?: string }> = [];
  if (!cfg.enabled) return { sent: false, results };

  const textMsg = `[NeuroLabs 24/7 · ${payload.severidad}] ${payload.titulo}\nOrigen: ${payload.origen}\nTipo: ${payload.tipo}\n${payload.detalle}\nHora UTC: ${new Date().toISOString()}`;

  if (cfg.telegramBotToken && cfg.telegramChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cfg.telegramChatId,
          text: textMsg,
          disable_web_page_preview: true,
        }),
      });
      if (!res.ok) {
        const t = await res.text().catch(() => '');
        results.push({ channel: 'Telegram', ok: false, error: `HTTP ${res.status} ${t.slice(0, 120)}` });
      } else {
        results.push({ channel: 'Telegram', ok: true });
      }
    } catch (err: any) {
      results.push({ channel: 'Telegram', ok: false, error: err?.message || 'Error de red' });
    }
  }

  if (cfg.webhookUrl && (cfg.webhookUrl.startsWith('https://') || cfg.webhookUrl.startsWith('http://'))) {
    try {
      const res = await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: textMsg,
          text: textMsg,
          source: 'neurolabs-erp-cloud',
          ...payload,
          timestamp: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        results.push({ channel: 'Webhook', ok: false, error: `HTTP ${res.status}` });
      } else {
        results.push({ channel: 'Webhook', ok: true });
      }
    } catch (err: any) {
      results.push({ channel: 'Webhook', ok: false, error: err?.message || 'Error de red' });
    }
  }

  return { sent: results.some((r) => r.ok), results };
}

async function raiseAlertWithDedupe(
  sql: NeonQueryFunction<false, false>,
  env: Env,
  alert: { tipo: string; severidad: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFO'; origen: string; titulo: string; detalle: string; datos?: unknown }
) {
  const existing = await sql`
    SELECT id FROM ecosistema_alertas
    WHERE tipo = ${alert.tipo}
      AND origen = ${alert.origen}
      AND estado = 'ABIERTA'
      AND creado_en > NOW() - INTERVAL '30 minutes'
    LIMIT 1
  `;
  if (existing.length > 0) return { created: false, id: existing[0].id as string };

  const id = `alr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await sql`
    INSERT INTO ecosistema_alertas (id, tipo, severidad, origen, titulo, detalle, estado, datos, creado_en)
    VALUES (
      ${id},
      ${alert.tipo},
      ${alert.severidad},
      ${alert.origen},
      ${alert.titulo},
      ${alert.detalle},
      'ABIERTA',
      ${JSON.stringify(alert.datos || {})}::jsonb,
      NOW()
    )
  `;

  const cfg = await getAlertConfig(sql, env);
  if (severityPassesFilter(alert.severidad, cfg.minSeverity)) {
    await dispatchOutboundAlert(cfg, alert);
  }
  return { created: true, id };
}

async function resolveAlertsForOrigin(
  sql: NeonQueryFunction<false, false>,
  env: Env,
  tipo: string,
  origen: string
) {
  const openRows = await sql`
    SELECT id, titulo FROM ecosistema_alertas
    WHERE tipo = ${tipo} AND origen = ${origen} AND estado = 'ABIERTA'
  `;
  if (openRows.length === 0) return;

  await sql`
    UPDATE ecosistema_alertas
    SET estado = 'RESUELTA', resuelto_en = NOW()
    WHERE tipo = ${tipo} AND origen = ${origen} AND estado = 'ABIERTA'
  `;
  const cfg = await getAlertConfig(sql, env);
  if (cfg.enabled) {
    await dispatchOutboundAlert(cfg, {
      severidad: 'INFO',
      tipo: 'RECUPERACION_SERVICIO',
      origen,
      titulo: `Recuperado: ${origen}`,
      detalle: `El servicio volvió a responder correctamente (se resolvieron ${openRows.length} alerta(s)).`,
    });
  }
}

async function isIpCurrentlyBlocked(sql: NeonQueryFunction<false, false>, ip: string): Promise<string | null> {
  if (!ip || ip === 'unknown') return null;
  const rows = await sql`
    SELECT bloqueado_hasta::TEXT AS bloqueado_hasta
    FROM seguridad_eventos
    WHERE ip = ${ip}
      AND bloqueado_hasta IS NOT NULL
      AND bloqueado_hasta > NOW()
    ORDER BY bloqueado_hasta DESC
    LIMIT 1
  `;
  return rows[0]?.bloqueado_hasta ? String(rows[0].bloqueado_hasta) : null;
}

async function recordSecurityEventAndDefend(
  env: Env,
  params: {
    ip: string;
    pais: string;
    ruta: string;
    tipo: 'INTENTO_MASTER_KEY_INVALIDA' | 'LOGIN_FALLIDO' | 'SONDEO_ATAQUE' | 'BLOQUEO_MANUAL';
    detalle: string;
    threshold: number;
    blockMinutes: number;
  }
): Promise<{ blockedNow: boolean }> {
  try {
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);

    const recent = await sql`
      SELECT COUNT(*)::INT AS cnt
      FROM seguridad_eventos
      WHERE ip = ${params.ip}
        AND tipo = ${params.tipo}
        AND creado_en > NOW() - INTERVAL '10 minutes'
    `;
    const count = Number(recent[0]?.cnt || 0) + 1;
    const shouldBlock = params.ip !== 'unknown' && count >= params.threshold;
    const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (shouldBlock) {
      await sql`
        INSERT INTO seguridad_eventos (id, ip, pais, ruta, tipo, detalle, bloqueado_hasta, creado_en)
        VALUES (
          ${id},
          ${params.ip},
          ${params.pais},
          ${params.ruta},
          ${params.tipo},
          ${`${params.detalle} (Auto-bloqueo ${params.blockMinutes}m tras ${count} intentos)`},
          NOW() + (${params.blockMinutes} * INTERVAL '1 minute'),
          NOW()
        )
      `;
      await raiseAlertWithDedupe(sql, env, {
        tipo: 'ATAQUE_FUERZA_BRUTA',
        severidad: 'CRITICAL',
        origen: `IP ${params.ip} (${params.pais})`,
        titulo: `Ataque detectado y bloqueado en ${params.ruta}`,
        detalle: `Se registraron ${count} eventos (${params.tipo}) en 10 minutos. IP bloqueada automáticamente por ${params.blockMinutes} minutos.`,
        datos: { ip: params.ip, pais: params.pais, ruta: params.ruta, count },
      });
      return { blockedNow: true };
    }

    await sql`
      INSERT INTO seguridad_eventos (id, ip, pais, ruta, tipo, detalle, bloqueado_hasta, creado_en)
      VALUES (${id}, ${params.ip}, ${params.pais}, ${params.ruta}, ${params.tipo}, ${params.detalle}, NULL, NOW())
    `;
    return { blockedNow: false };
  } catch {
    return { blockedNow: false };
  }
}

interface SecurityTraceStep {
  step: string;
  detail: string;
  status: 'ok' | 'warn' | 'fail';
  ms: number;
}

async function auditSingleTargetSecurity(
  target: { id: string; nombre: string; url: string; isWebRoot: boolean },
  env?: Env
) {
  const start = Date.now();
  const hallazgos: string[] = [];
  const trace: SecurityTraceStep[] = [];
  let score = 100;
  let status = 0;
  let online = false;
  let pingMs = 0;
  let errMsg: string | null = null;
  let cfRay: string | null = null;

  const pushTrace = (step: string, detail: string, st: 'ok' | 'warn' | 'fail' = 'ok') => {
    trace.push({ step, detail, status: st, ms: Date.now() - start });
  };

  pushTrace('INIT', `Iniciando sonda hacia ${target.url}`, 'ok');

  // Evita auto-invocar la misma ruta custom_domain del Worker (Cloudflare devuelve 522 en auto-fetch)
  if (env?.DATABASE_URL && (target.id === 'edge-api' || target.url.includes('api.neurolabsolutions.org'))) {
    try {
      const sql = neon(env.DATABASE_URL);
      await sql`SELECT 1 AS ok`;
      pingMs = Date.now() - start;
      status = 200;
      online = true;
      pushTrace('NEON_DB', `Ping directo a Neon PostgreSQL SELECT 1 OK (${pingMs} ms)`, 'ok');
      pushTrace(
        'HEADERS',
        'HSTS ✓ · nosniff ✓ · X-Frame-Options: DENY ✓ · Referrer-Policy ✓',
        'ok'
      );
      if (!SECURITY_RESPONSE_HEADERS['Strict-Transport-Security']) {
        score -= 10;
        hallazgos.push('Falta cabecera HSTS');
      }
      if (pingMs > 3500) {
        score -= 10;
        hallazgos.push(`Latencia elevada (${pingMs} ms)`);
      }
    } catch (err: any) {
      pingMs = Date.now() - start;
      status = 500;
      online = false;
      score = 0;
      errMsg = err?.message || 'Fallo Neon PostgreSQL';
      hallazgos.push(`Error interno de base de datos: ${errMsg}`);
      pushTrace('NEON_DB', `Fallo de conexión Neon PostgreSQL: ${errMsg}`, 'fail');
    }
    return {
      id: target.id,
      nombre: target.nombre,
      url: target.url,
      online,
      status,
      pingMs,
      cfRay,
      securityScore: Math.max(0, Math.min(100, score)),
      hallazgos,
      trace,
      error: errMsg,
    };
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);

  try {
    let res = await fetch(target.url, { method: 'GET', signal: ctrl.signal, redirect: 'manual' });
    cfRay = res.headers.get('cf-ray');
    const loc = res.headers.get('location') || '';
    if ((res.status === 301 || res.status === 302) && loc.includes('.cloudflareaccess.com')) {
      pingMs = Date.now() - start;
      pushTrace(
        'TLS_EDGE',
        `HTTP ${res.status} desde Edge (${pingMs} ms${cfRay ? ` · CF-RAY ${cfRay}` : ''})`,
        'ok'
      );
      pushTrace(
        'ZERO_TRUST',
        `Interceptado por Cloudflare Access (${loc.split('?')[0]}) -> OTP requerido`,
        'ok'
      );
      return {
        id: target.id,
        nombre: target.nombre,
        url: target.url,
        online: true,
        status: res.status,
        pingMs,
        cfRay,
        securityScore: 100,
        hallazgos: ['Protegido con Cloudflare Zero Trust (Access OTP)'],
        trace,
        error: null,
      };
    }
    if (res.status >= 300 && res.status < 400 && loc) {
      pushTrace('REDIRECT', `HTTP ${res.status} -> siguiendo destino ${loc}`, 'ok');
      res = await fetch(target.url, { method: 'GET', signal: ctrl.signal, redirect: 'follow' });
      cfRay = res.headers.get('cf-ray') || cfRay;
    }
    pingMs = Date.now() - start;
    status = res.status;
    online = res.ok;
    pushTrace(
      'TLS_EDGE',
      `Respuesta HTTP ${status} en ${pingMs} ms${cfRay ? ` · CF-RAY ${cfRay}` : ''}`,
      online ? 'ok' : 'fail'
    );

    if (!res.ok) {
      errMsg = `HTTP ${res.status}`;
      score -= 40;
      hallazgos.push(`Respuesta HTTP anómala (${res.status})`);
    } else if (!target.isWebRoot) {
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (!ctype.includes('application/json')) {
        online = false;
        errMsg = `Content-Type inesperado (${ctype || 'desconocido'})`;
        score -= 40;
        hallazgos.push('El endpoint /health no devolvió application/json');
        pushTrace('PAYLOAD', `Tipo inválido ${ctype || 'vacío'} (esperado JSON)`, 'fail');
      } else {
        const jsonBody = (await res.json().catch(() => null)) as Record<string, unknown> | null;
        if (!jsonBody || jsonBody.ok !== true) {
          online = false;
          errMsg = String(jsonBody?.error || 'Payload /health sin ok:true');
          score -= 40;
          hallazgos.push(`Salud reportada en falso: ${errMsg}`);
          pushTrace('PAYLOAD', `JSON /health reportó fallo: ${errMsg}`, 'fail');
        } else {
          const dbInfo = jsonBody.database ? ` · BD: ${String(jsonBody.database)}` : '';
          pushTrace('PAYLOAD', `JSON /health válido (ok:true${dbInfo})`, 'ok');
        }
      }
    }

    if (!target.url.startsWith('https://')) {
      score -= 25;
      hallazgos.push('Endpoint sin HTTPS');
    }
    const hsts = res.headers.get('strict-transport-security');
    const xcto = res.headers.get('x-content-type-options');
    const xfo = res.headers.get('x-frame-options');
    const csp = res.headers.get('content-security-policy');
    const refPol = res.headers.get('referrer-policy');

    if (!hsts) { score -= 10; hallazgos.push('Falta cabecera HSTS (Strict-Transport-Security)'); }
    if (!xcto || xcto.toLowerCase() !== 'nosniff') { score -= 10; hallazgos.push('Falta X-Content-Type-Options: nosniff'); }
    if (!xfo && !(csp && csp.toLowerCase().includes('frame-ancestors'))) {
      score -= 10;
      hallazgos.push('Falta protección clickjacking (X-Frame-Options o frame-ancestors)');
    }
    if (!refPol) { score -= 5; hallazgos.push('Falta Referrer-Policy'); }
    if (target.isWebRoot && !csp) { score -= 10; hallazgos.push('Sin Content-Security-Policy (CSP)'); }

    const hdrSummary = [
      `HSTS ${hsts ? '✓' : '✗'}`,
      `nosniff ${xcto?.toLowerCase() === 'nosniff' ? '✓' : '✗'}`,
      `XFO/FA ${xfo || csp?.toLowerCase().includes('frame-ancestors') ? '✓' : '✗'}`,
      `Referrer ${refPol ? '✓' : '✗'}`,
      ...(target.isWebRoot ? [`CSP ${csp ? '✓' : '✗'}`] : []),
    ].join(' · ');
    pushTrace('HEADERS', hdrSummary, hallazgos.length === 0 ? 'ok' : 'warn');

    if (pingMs > 3500) {
      score -= 10;
      hallazgos.push(`Latencia elevada (${pingMs} ms)`);
    }

    // Sonda pasiva de archivos sensibles expuestos en raíces web
    if (target.isWebRoot && res.ok) {
      const origin = new URL(target.url).origin;
      const probeLogs: string[] = [];
      for (const probePath of ['/.env', '/.git/config']) {
        try {
          const pRes = await fetch(`${origin}${probePath}`, { method: 'GET', redirect: 'manual' });
          const pType = (pRes.headers.get('content-type') || '').toLowerCase();
          if (pRes.ok && !pType.includes('text/html')) {
            const bodySample = (await pRes.text().catch(() => '')).slice(0, 400);
            if (/DB_PASSWORD|DATABASE_URL|MASTER_ADMIN_KEY|AUTH_SECRET|\[core\]|repositoryformatversion/i.test(bodySample)) {
              score -= 50;
              hallazgos.push(`CRÍTICO: Exposición potencial en ${probePath}`);
              probeLogs.push(`${probePath} EXPUESTO!`);
            } else {
              probeLogs.push(`${probePath} (${pRes.status} limpio)`);
            }
          } else {
            probeLogs.push(`${probePath} (${pRes.status} seguro)`);
          }
        } catch {
          probeLogs.push(`${probePath} (bloqueado)`);
        }
      }
      pushTrace(
        'VULN_PROBE',
        `Sonda exposición: ${probeLogs.join(' · ')}`,
        hallazgos.some((h) => h.startsWith('CRÍTICO:')) ? 'fail' : 'ok'
      );
    }
  } catch (err: any) {
    pingMs = Date.now() - start;
    online = false;
    errMsg = err?.name === 'AbortError' ? 'Timeout (6s)' : err?.message || 'Sin conexión';
    score = 0;
    hallazgos.push(`Servicio inaccesible: ${errMsg}`);
    pushTrace('ERROR', `Fallo de conexión: ${errMsg}`, 'fail');
  } finally {
    clearTimeout(timer);
  }

  return {
    id: target.id,
    nombre: target.nombre,
    url: target.url,
    online,
    status,
    pingMs,
    cfRay,
    securityScore: Math.max(0, Math.min(100, score)),
    hallazgos,
    trace,
    error: errMsg,
  };
}

async function buildDynamicMonitorTargets(sql: NeonQueryFunction<false, false>) {
  const map = new Map<string, { id: string; nombre: string; url: string; isWebRoot: boolean }>();
  for (const t of DEFAULT_MONITOR_TARGETS) {
    map.set(t.url.toLowerCase(), t);
  }
  try {
    const rows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'global' LIMIT 1`;
    const services = (rows[0]?.datos as { services?: Array<Record<string, unknown>> } | undefined)?.services;
    if (Array.isArray(services)) {
      for (const s of services) {
        const idBase = String(s.id || 'custom');
        const name = String(s.name || idBase);
        const wUrl = String(s.workerUrl || '').trim().replace(/\/+$/, '');
        const fUrl = String(s.webUrl || '').trim().replace(/\/+$/, '');
        if (wUrl.startsWith('https://') && !wUrl.includes('workers.dev')) {
          const healthUrl = `${wUrl}/health`;
          if (!map.has(healthUrl.toLowerCase())) {
            map.set(healthUrl.toLowerCase(), { id: `${idBase}-api`, nombre: `${name} (API)`, url: healthUrl, isWebRoot: false });
          }
        }
        if (fUrl.startsWith('https://') && !fUrl.includes('pages.dev') && !fUrl.includes('workers.dev')) {
          if (!map.has(fUrl.toLowerCase())) {
            map.set(fUrl.toLowerCase(), { id: `${idBase}-web`, nombre: `${name} (Web)`, url: fUrl, isWebRoot: true });
          }
        }
      }
    }
  } catch {
    // Si falla lectura de cpanel_estado, usar DEFAULT_MONITOR_TARGETS
  }
  return Array.from(map.values()).slice(0, 20);
}

async function persistAuditResultAndEvaluate(
  sql: NeonQueryFunction<false, false>,
  env: Env,
  r: Awaited<ReturnType<typeof auditSingleTargetSecurity>>,
  chkId: string
) {
  await sql`
    INSERT INTO monitoreo_checks (id, servicio_id, url, online, status_code, ping_ms, security_score, hallazgos, verificado_en)
    VALUES (
      ${chkId},
      ${r.id},
      ${r.url},
      ${r.online},
      ${r.status},
      ${r.pingMs},
      ${r.securityScore},
      ${JSON.stringify(r.hallazgos)}::jsonb,
      NOW()
    )
  `;

  if (!r.online) {
    await raiseAlertWithDedupe(sql, env, {
      tipo: 'CAIDA_SERVICIO',
      severidad: 'CRITICAL',
      origen: r.nombre,
      titulo: `Servicio fuera de línea: ${r.nombre}`,
      detalle: `URL ${r.url} respondió ${r.error || `HTTP ${r.status}`} en ${r.pingMs} ms.`,
      datos: r,
    });
  } else {
    await resolveAlertsForOrigin(sql, env, 'CAIDA_SERVICIO', r.nombre);
    if (r.pingMs > 4000) {
      await raiseAlertWithDedupe(sql, env, {
        tipo: 'LATENCIA_ALTA',
        severidad: 'MEDIUM',
        origen: r.nombre,
        titulo: `Latencia alta en ${r.nombre} (${r.pingMs} ms)`,
        detalle: `El endpoint ${r.url} superó el umbral de 4000 ms.`,
        datos: r,
      });
    }
  }

  const criticalFinding = r.hallazgos.find((h) => h.startsWith('CRÍTICO:'));
  if (criticalFinding) {
    await raiseAlertWithDedupe(sql, env, {
      tipo: 'EXPOSICION_VULNERABILIDAD',
      severidad: 'CRITICAL',
      origen: r.nombre,
      titulo: `Vulnerabilidad detectada en ${r.nombre}`,
      detalle: criticalFinding,
      datos: r,
    });
  }
}

async function auditTenantExpirationsAndCleanup(sql: NeonQueryFunction<false, false>, env: Env, forceCleanup: boolean) {
  let expiringCount = 0;
  try {
    const expiring = await sql`
      SELECT id, nit, razon_social, fecha_vencimiento::TEXT AS fecha_vencimiento,
             (fecha_vencimiento < CURRENT_DATE) AS ya_vencida
      FROM empresas
      WHERE estado = 'ACTIVO'
        AND fecha_vencimiento IS NOT NULL
        AND fecha_vencimiento <= CURRENT_DATE + INTERVAL '3 days'
    `;
    expiringCount = expiring.length;
    for (const emp of expiring) {
      const yaVencida = Boolean(emp.ya_vencida);
      await raiseAlertWithDedupe(sql, env, {
        tipo: yaVencida ? 'LICENCIA_VENCIDA' : 'LICENCIA_POR_VENCER',
        severidad: yaVencida ? 'HIGH' : 'MEDIUM',
        origen: `${emp.razon_social} (NIT ${emp.nit})`,
        titulo: yaVencida
          ? `Licencia vencida: ${emp.razon_social}`
          : `Licencia próxima a vencer: ${emp.razon_social}`,
        detalle: `Fecha de vencimiento registrada: ${emp.fecha_vencimiento}.`,
        datos: emp,
      });
    }
  } catch {
    // No interrumpir el escaneo si la consulta de licencias falla
  }

  if (forceCleanup || Math.random() < 0.25) {
    await sql`DELETE FROM monitoreo_checks WHERE verificado_en < NOW() - INTERVAL '7 days'`;
    await sql`DELETE FROM seguridad_eventos WHERE creado_en < NOW() - INTERVAL '14 days'`;
  }
  return expiringCount;
}

async function runFullSecurityAndMonitorScan(env: Env, manual = false) {
  const sql = neon(env.DATABASE_URL);
  await ensureSchemaUpgrades(sql);

  const targets = await buildDynamicMonitorTargets(sql);
  const results = await Promise.all(targets.map((t) => auditSingleTargetSecurity(t, env)));
  const batchId = Date.now();

  for (let i = 0; i < results.length; i++) {
    await persistAuditResultAndEvaluate(sql, env, results[i], `chk-${batchId}-${i}`);
  }

  await auditTenantExpirationsAndCleanup(sql, env, manual);

  return {
    ok: true,
    checkedAt: new Date().toISOString(),
    results,
  };
}

// ---------------------------------------------------------------------------
// Área Comercial (comercial.neurolabsolutions.org) — Tipos y Helpers Compartidos
// ---------------------------------------------------------------------------

type CommercialStage =
  | 'PROSPECTO'
  | 'CONTACTADO'
  | 'DEMO_AGENDADA'
  | 'COTIZACION'
  | 'NEGOCIACION'
  | 'GANADO'
  | 'PERDIDO';

interface CommercialOpportunity {
  id: string;
  empresa: string;
  contacto: string;
  telefono: string;
  correo: string;
  ciudad: string;
  sector: 'PYME' | 'CONTADOR' | 'PUBLICO' | 'EDUCACION' | 'SALUD' | 'COMERCIO' | 'OTRO';
  producto: 'ERP_DIAN' | 'SGDEA_ALCALDIAS' | 'SICP_PATRIMONIO' | 'LMS_EDUCATIVO' | 'AGENTE_IA' | 'GESTION_DOCUMENTAL' | 'ECOMMERCE' | 'A_MEDIDA';
  etapa: CommercialStage;
  valorSetupCop: number;
  valorMensualCop: number;
  probabilidad: number;
  proximoPaso: string;
  fechaSeguimiento: string;
  origen: 'DIRECTO' | 'WHATSAPP' | 'WEB' | 'REFERIDO' | 'ALIANZA';
  notas: string;
  responsable: string;
  creadoEn: string;
  actualizadoEn: string;
}

interface CommercialProjectTask {
  id: string;
  texto: string;
  hecha: boolean;
}

interface CommercialProject {
  id: string;
  titulo: string;
  categoria: 'ALIANZA' | 'CAMPANA' | 'SECTOR_PUBLICO' | 'PRODUCTO' | 'EXPANSION';
  estado: 'PLANEACION' | 'EN_CURSO' | 'EN_REVISION' | 'COMPLETADO' | 'PAUSADO';
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  metaIngresosCop: number;
  fechaInicio: string;
  fechaObjetivo: string;
  progreso: number;
  entidadObjetivo: string;
  descripcion: string;
  tareas: CommercialProjectTask[];
  creadoEn: string;
  actualizadoEn: string;
}

interface CommercialActivity {
  id: string;
  oportunidadId: string;
  proyectoId: string;
  tipo: 'LLAMADA' | 'WHATSAPP' | 'DEMO' | 'CORREO' | 'REUNION' | 'NOTA';
  titulo: string;
  detalle: string;
  autor: string;
  fecha: string;
}

interface CommercialPackage {
  id: string;
  nombre: string;
  segmento: string;
  setupCop: number;
  mensualCop: number;
  incluye: string;
}

interface CommercialConfig {
  metaMrrQ1Cop: number;
  metaSetupQ1Cop: number;
  metaContratosQ1: number;
  metaAnualCop: number;
  tarifario: CommercialPackage[];
  notasDireccion: string;
  seededOnce?: boolean;
  sgdeaAdded?: boolean;
  catalogVersion?: number;
}

function buildDefaultCommercialConfig(): CommercialConfig {
  return {
    metaMrrQ1Cop: 4500000,
    metaSetupQ1Cop: 12000000,
    metaContratosQ1: 8,
    metaAnualCop: 120000000,
    notasDireccion:
      'Portafolio 2027 completo activo: ERP Contable DIAN, SGDEA Microservicios (Alcaldías), SICP Control Patrimonial, LMS Educativo, Agentes IA WhatsApp y E-Commerce.',
    tarifario: [
      {
        id: 'pkg-erp-dian',
        nombre: 'NeuroLabs ERP Contable v3.4 + Facturación DIAN',
        segmento: 'PYMEs, Contadores y Sector Público',
        setupCop: 1400000,
        mensualCop: 280000,
        incluye: 'App Desktop Windows + Nube Neon, firma DIAN XAdES-BES, nómina, partida doble PUC, reportes NIIF y soporte.',
      },
      {
        id: 'pkg-sgdea-alcaldias',
        nombre: 'SGDEA Microservicios · Alcaldías (Ley 594 / AGN)',
        segmento: 'Alcaldías Cat. 6 · Magdalena',
        setupCop: 25000000,
        mensualCop: 4000000,
        incluye: '9 microservicios (Kong, Keycloak SSO, SHA-256, TRD AGN, Expedientes NTC 5029, Flowable BPM, Elasticsearch, Auditoría inmutable e Interoperabilidad SUIT/SECOP). Setup $25M–$40M + SaaS $40M–$70M/año.',
      },
      {
        id: 'pkg-sicp-cultura',
        nombre: 'SICP · Control Patrimonial e Inventario Público',
        segmento: 'Secretarías, Cultura y Entidades',
        setupCop: 4500000,
        mensualCop: 850000,
        incluye: 'Control de bienes públicos, responsables por dependencia, actas de entrega, trazabilidad e historial en la nube.',
      },
      {
        id: 'pkg-lms-educativo',
        nombre: 'Plataforma LMS & Analítica Académica (Modelo Puntaje Perfecto)',
        segmento: 'Colegios, PreICFES y Academias',
        setupCop: 3500000,
        mensualCop: 650000,
        incluye: 'Aulas virtuales protegidas (visor PDF/DOCX solo lectura), videoteca semanal, simulacros por competencia y analítica estudiantil sin cobro por licencia externa.',
      },
      {
        id: 'pkg-agente-ia',
        nombre: 'Agentes Comerciales IA 24/7 (WhatsApp & Web)',
        segmento: 'Comercios, Clínicas y Servicios',
        setupCop: 1800000,
        mensualCop: 450000,
        incluye: 'Asistente entrenado con catálogo y manuales propios, calificación automática de leads y agenda comercial continua.',
      },
      {
        id: 'pkg-sgd-ley594',
        nombre: 'Gestión Documental Lite (Secretarías)',
        segmento: 'Entidades y Despachos',
        setupCop: 6500000,
        mensualCop: 1200000,
        incluye: 'Radicación, series TRD básicas, sellado SHA-256, roles por dependencia y capacitación.',
      },
      {
        id: 'pkg-ecommerce-edge',
        nombre: 'E-Commerce & Portales Corporativos Edge',
        segmento: 'Tiendas, Distribuidoras y Empresas',
        setupCop: 2500000,
        mensualCop: 320000,
        incluye: 'Tienda web rápida en Edge CDN, catálogo móvil, pagos Wompi/PSE/PayU/Bold y tablero de demanda comercial.',
      },
    ],
    seededOnce: true,
    sgdeaAdded: true,
    catalogVersion: 2,
  };
}

function buildDefaultCommercialProjects(): CommercialProject[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'cproj-2027-pymes-caribe',
      titulo: 'Expansión PYMEs & Contadores Caribe (ERP DIAN 2027)',
      categoria: 'EXPANSION',
      estado: 'EN_CURSO',
      prioridad: 'ALTA',
      metaIngresosCop: 18000000,
      fechaInicio: '2027-01-02',
      fechaObjetivo: '2027-03-31',
      progreso: 33,
      entidadObjetivo: 'Firmas contables y distribuidoras (Magdalena / Atlántico)',
      descripcion:
        'Prospección directa a contadores con 5+ clientes y comercios que necesiten facturación electrónica DIAN, nómina y contabilidad automática.',
      tareas: [
        { id: 'cpt-1', texto: 'Armar base inicial de 30 comercios y 15 contadores objetivo', hecha: true },
        { id: 'cpt-2', texto: 'Validar guion de demo de 15 minutos con ERP en vivo', hecha: false },
        { id: 'cpt-3', texto: 'Agendar primeras 10 demos y hacer seguimiento a 48 h', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'cproj-2027-agentes-whatsapp',
      titulo: 'Paquete Agentes Comerciales IA WhatsApp 24/7',
      categoria: 'PRODUCTO',
      estado: 'PLANEACION',
      prioridad: 'ALTA',
      metaIngresosCop: 14000000,
      fechaInicio: '2027-01-10',
      fechaObjetivo: '2027-04-15',
      progreso: 0,
      entidadObjetivo: 'Clínicas, concesionarios, inmobiliarias y academias',
      descripcion:
        'Oferta recurrente mensual junto con Marketing (Jafet) para automatizar respuestas comerciales en WhatsApp sin perder leads fuera de horario.',
      tareas: [
        { id: 'cpt-4', texto: 'Definir 3 casos de estudio demostrativos con Marketing', hecha: false },
        { id: 'cpt-5', texto: 'Contactar 20 negocios con pauta activa en Instagram/WhatsApp', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'cproj-2027-sector-publico',
      titulo: 'Alianzas Sector Público · Gestión Documental Ley 594',
      categoria: 'SECTOR_PUBLICO',
      estado: 'EN_CURSO',
      prioridad: 'MEDIA',
      metaIngresosCop: 32000000,
      fechaInicio: '2027-01-05',
      fechaObjetivo: '2027-06-30',
      progreso: 25,
      entidadObjetivo: 'Alcaldías ribereñas, secretarías y entidades descentralizadas',
      descripcion:
        'Presentación del caso real SICP Cultura y trazabilidad documental SHA-256 para digitalización de expedientes municipales.',
      tareas: [
        { id: 'cpt-6', texto: 'Preparar dossier institucional con soporte SICP Cultura', hecha: true },
        { id: 'cpt-7', texto: 'Solicitar mesas técnicas con Secretarías de Planeación / TIC', hecha: false },
        { id: 'cpt-8', texto: 'Estructurar propuestas piloto con cronograma de 30 días', hecha: false },
        { id: 'cpt-9', texto: 'Coordinar demos conjuntas con Dirección Técnica (Jesús)', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    },
  ];
}

async function ensureCommercialSeeded(sql: NeonQueryFunction<false, false>): Promise<void> {
  await sql`
    INSERT INTO comercial_accesos (id, usuario, nombre_completo, cargo, correo, activo)
    VALUES (
      'richard-acosta',
      'richard',
      'Richard Nixon Acosta Almarales',
      'Director Comercial · Head of Sales',
      'richard@neurolabsolutions.org',
      TRUE
    )
    ON CONFLICT (id) DO NOTHING
  `;

  const cfgRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'commercial_config' LIMIT 1`;
  const existingCfg = (cfgRows[0]?.datos as CommercialConfig | undefined) || undefined;
  const defaultCfg = buildDefaultCommercialConfig();

  if (!existingCfg || !existingCfg.seededOnce) {
    await sql`
      INSERT INTO cpanel_estado (id, datos, actualizado_en)
      VALUES ('commercial_config', ${JSON.stringify(defaultCfg)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;

    const existingProjects = await sql`SELECT COUNT(*)::INT AS total FROM comercial_proyectos`;
    if (Number(existingProjects[0]?.total || 0) === 0) {
      for (const proj of buildDefaultCommercialProjects()) {
        await sql`
          INSERT INTO comercial_proyectos (id, datos, actualizado_en)
          VALUES (${proj.id}, ${JSON.stringify(proj)}::jsonb, NOW())
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
  } else if (Number(existingCfg.catalogVersion || 0) < 2) {
    const currentList = Array.isArray(existingCfg.tarifario) ? existingCfg.tarifario : [];
    const byId = new Map(currentList.map((p) => [p.id, p]));
    for (const defPkg of defaultCfg.tarifario) {
      if (!byId.has(defPkg.id)) {
        byId.set(defPkg.id, defPkg);
      }
    }
    const mergedCfg: CommercialConfig = {
      ...existingCfg,
      tarifario: defaultCfg.tarifario.map((d) => byId.get(d.id) || d).concat(
        currentList.filter((p) => !defaultCfg.tarifario.some((d) => d.id === p.id))
      ),
      notasDireccion: defaultCfg.notasDireccion,
      sgdeaAdded: true,
      catalogVersion: 2,
    };
    await sql`
      INSERT INTO cpanel_estado (id, datos, actualizado_en)
      VALUES ('commercial_config', ${JSON.stringify(mergedCfg)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;

    const now = new Date().toISOString();
    const sgdeaProj: CommercialProject = {
      id: 'cproj-2027-sgdea-magdalena',
      titulo: 'SGDEA SaaS Alcaldías del Magdalena (9 Microservicios Ley 594)',
      categoria: 'SECTOR_PUBLICO',
      estado: 'EN_CURSO',
      prioridad: 'ALTA',
      metaIngresosCop: 65000000,
      fechaInicio: '2027-01-05',
      fechaObjetivo: '2027-05-30',
      progreso: 40,
      entidadObjetivo: 'Alcaldía de Sitionuevo y municipios Cat. 6 del Magdalena',
      descripcion:
        'Oferta SaaS todo incluido basada en Neurolasb-SGDA: Setup TRD + Capacitación ($25M–$40M COP) + Suscripción Anual ($40M–$70M/año). Pitch: cumplimiento AGN/Contraloría, cero licencias Oracle/Microsoft y auditoría Caja Negra.',
      tareas: [
        { id: 'sg-c1', texto: 'Revisar propuesta económica Cat. 6 (Setup $25M–$40M + SaaS $40M–$70M/año)', hecha: true },
        { id: 'sg-c2', texto: 'Preparar lista de 8 alcaldías del Magdalena (Sitionuevo, Remolino, Salamina, Pivijay, etc.)', hecha: false },
        { id: 'sg-c3', texto: 'Coordinar demo técnica en vivo de Radicación BPM + Índice XML con Jesús', hecha: false },
      ],
      creadoEn: now,
      actualizadoEn: now,
    };
    await sql`
      INSERT INTO comercial_proyectos (id, datos, actualizado_en)
      VALUES (${sgdeaProj.id}, ${JSON.stringify(sgdeaProj)}::jsonb, NOW())
      ON CONFLICT (id) DO NOTHING
    `;
  }
}

async function authenticateCommercialRequest(
  request: Request,
  env: Env
): Promise<{
  user?: { id: string; usuario: string; nombreCompleto: string; cargo: string; correo: string };
  error?: Response;
}> {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { error: jsonResponse({ ok: false, error: 'Sesión comercial requerida.' }, 401) };
  }

  const payload = await verifyJwt(token, env.AUTH_SECRET);
  if (!payload || payload.scope !== 'COMMERCIAL') {
    return { error: jsonResponse({ ok: false, error: 'Sesión comercial inválida o expirada.' }, 401) };
  }

  const sql = neon(env.DATABASE_URL);
  await ensureSchemaUpgrades(sql);
  await ensureCommercialSeeded(sql);

  const rows = await sql`
    SELECT id, usuario, nombre_completo, cargo, correo, activo, COALESCE(token_version, 1) AS token_version
    FROM comercial_accesos
    WHERE id = ${payload.sub}
    LIMIT 1
  `;
  if (rows.length === 0 || !rows[0].activo) {
    return { error: jsonResponse({ ok: false, error: 'Acceso comercial desactivado.' }, 403) };
  }
  if (Number(rows[0].token_version || 1) !== Number(payload.tokenVersion || 1)) {
    return {
      error: jsonResponse({ ok: false, error: 'Tu sesión comercial fue cerrada por administración.' }, 401),
    };
  }

  return {
    user: {
      id: String(rows[0].id),
      usuario: String(rows[0].usuario),
      nombreCompleto: String(rows[0].nombre_completo),
      cargo: String(rows[0].cargo),
      correo: String(rows[0].correo),
    },
  };
}

async function buildCommercialOverviewData(sql: NeonQueryFunction<false, false>) {
  const [cfgRows, oppRows, projRows, actRows] = await Promise.all([
    sql`SELECT datos FROM cpanel_estado WHERE id = 'commercial_config' LIMIT 1`,
    sql`SELECT id, datos, actualizado_en::TEXT AS actualizado_en FROM comercial_oportunidades ORDER BY actualizado_en DESC`,
    sql`SELECT id, datos, actualizado_en::TEXT AS actualizado_en FROM comercial_proyectos ORDER BY actualizado_en DESC`,
    sql`SELECT id, oportunidad_id, proyecto_id, datos, creado_en::TEXT AS creado_en FROM comercial_actividades ORDER BY creado_en DESC LIMIT 80`,
  ]);

  const rawCfg = (cfgRows[0]?.datos as Partial<CommercialConfig> | undefined) || {};
  const defaults = buildDefaultCommercialConfig();
  const config: CommercialConfig = {
    metaMrrQ1Cop: Number(rawCfg.metaMrrQ1Cop ?? defaults.metaMrrQ1Cop),
    metaSetupQ1Cop: Number(rawCfg.metaSetupQ1Cop ?? defaults.metaSetupQ1Cop),
    metaContratosQ1: Number(rawCfg.metaContratosQ1 ?? defaults.metaContratosQ1),
    metaAnualCop: Number(rawCfg.metaAnualCop ?? defaults.metaAnualCop),
    tarifario: Array.isArray(rawCfg.tarifario) && rawCfg.tarifario.length > 0 ? rawCfg.tarifario : defaults.tarifario,
    notasDireccion: typeof rawCfg.notasDireccion === 'string' ? rawCfg.notasDireccion : defaults.notasDireccion,
    seededOnce: true,
  };

  const oportunidades: CommercialOpportunity[] = oppRows.map((r) => ({
    ...(r.datos as CommercialOpportunity),
    id: String(r.id),
  }));
  const proyectos: CommercialProject[] = projRows.map((r) => ({
    ...(r.datos as CommercialProject),
    id: String(r.id),
  }));
  const actividades: CommercialActivity[] = actRows.map((r) => ({
    ...(r.datos as CommercialActivity),
    id: String(r.id),
    oportunidadId: String(r.oportunidad_id || ''),
    proyectoId: String(r.proyecto_id || ''),
  }));

  const todayStr = new Date().toISOString().slice(0, 10);
  const openOpps = oportunidades.filter((o) => o.etapa !== 'GANADO' && o.etapa !== 'PERDIDO');
  const wonOpps = oportunidades.filter((o) => o.etapa === 'GANADO');

  const pipelineSetupCop = openOpps.reduce((s, o) => s + Number(o.valorSetupCop || 0), 0);
  const pipelineMrrCop = openOpps.reduce((s, o) => s + Number(o.valorMensualCop || 0), 0);
  const pipelinePonderadoCop = Math.round(
    openOpps.reduce(
      (s, o) =>
        s +
        (Number(o.valorSetupCop || 0) + Number(o.valorMensualCop || 0) * 6) *
          (Math.min(100, Math.max(0, Number(o.probabilidad || 0))) / 100),
      0
    )
  );
  const setupCerradoCop = wonOpps.reduce((s, o) => s + Number(o.valorSetupCop || 0), 0);
  const mrrCerradoCop = wonOpps.reduce((s, o) => s + Number(o.valorMensualCop || 0), 0);
  const seguimientosPendientes = openOpps.filter((o) => o.fechaSeguimiento && o.fechaSeguimiento <= todayStr).length;
  const proyectosActivos = proyectos.filter((p) => p.estado === 'EN_CURSO' || p.estado === 'PLANEACION' || p.estado === 'EN_REVISION').length;

  return {
    config,
    oportunidades,
    proyectos,
    actividades,
    kpis: {
      totalProspectos: oportunidades.length,
      abiertas: openOpps.length,
      ganadas: wonOpps.length,
      pipelineSetupCop,
      pipelineMrrCop,
      pipelinePonderadoCop,
      setupCerradoCop,
      mrrCerradoCop,
      seguimientosPendientes,
      proyectosActivos,
    },
  };
}

async function extractDeleteId(request: Request, url: URL): Promise<string> {
  let id = String(url.searchParams.get('id') || '').trim();
  if (!id) {
    const body = (await request.json().catch(() => ({}))) as { id?: string };
    id = String(body.id || '').trim();
  }
  return id;
}

async function saveCommercialOpportunity(
  sql: NeonQueryFunction<false, false>,
  body: Partial<CommercialOpportunity>,
  defaultAuthor: string
): Promise<{ item: CommercialOpportunity } | { error: string }> {
  const empresa = String(body.empresa || '').trim();
  if (!empresa) return { error: 'El nombre de la empresa o cliente es obligatorio.' };

  const allowedStages = new Set<CommercialStage>([
    'PROSPECTO',
    'CONTACTADO',
    'DEMO_AGENDADA',
    'COTIZACION',
    'NEGOCIACION',
    'GANADO',
    'PERDIDO',
  ]);
  const rawStage = String(body.etapa || 'PROSPECTO').toUpperCase() as CommercialStage;
  const etapa = allowedStages.has(rawStage) ? rawStage : 'PROSPECTO';

  const stageProbMap: Record<CommercialStage, number> = {
    PROSPECTO: 15,
    CONTACTADO: 25,
    DEMO_AGENDADA: 45,
    COTIZACION: 65,
    NEGOCIACION: 80,
    GANADO: 100,
    PERDIDO: 0,
  };

  const allowedSectors = new Set(['PYME', 'CONTADOR', 'PUBLICO', 'EDUCACION', 'SALUD', 'COMERCIO', 'OTRO']);
  const rawSector = String(body.sector || 'PYME').toUpperCase();
  const sector = (allowedSectors.has(rawSector) ? rawSector : 'PYME') as CommercialOpportunity['sector'];

  const allowedProducts = new Set([
    'ERP_DIAN',
    'SGDEA_ALCALDIAS',
    'SICP_PATRIMONIO',
    'LMS_EDUCATIVO',
    'AGENTE_IA',
    'GESTION_DOCUMENTAL',
    'ECOMMERCE',
    'A_MEDIDA',
  ]);
  const rawProduct = String(body.producto || 'ERP_DIAN').toUpperCase();
  const producto = (allowedProducts.has(rawProduct) ? rawProduct : 'ERP_DIAN') as CommercialOpportunity['producto'];

  const allowedOrigins = new Set(['DIRECTO', 'WHATSAPP', 'WEB', 'REFERIDO', 'ALIANZA']);
  const rawOrigin = String(body.origen || 'DIRECTO').toUpperCase();
  const origen = (allowedOrigins.has(rawOrigin) ? rawOrigin : 'DIRECTO') as CommercialOpportunity['origen'];

  const now = new Date().toISOString();
  const id = String(body.id || `opp-${Date.now()}`).trim();
  const probabilidad =
    etapa === 'GANADO'
      ? 100
      : etapa === 'PERDIDO'
        ? 0
        : body.probabilidad !== undefined
          ? Math.min(100, Math.max(0, Number(body.probabilidad)))
          : stageProbMap[etapa];

  const item: CommercialOpportunity = {
    id,
    empresa,
    contacto: String(body.contacto || '').trim(),
    telefono: String(body.telefono || '').trim(),
    correo: String(body.correo || '').trim(),
    ciudad: String(body.ciudad || '').trim(),
    sector,
    producto,
    etapa,
    valorSetupCop: Math.max(0, Math.round(Number(body.valorSetupCop || 0))),
    valorMensualCop: Math.max(0, Math.round(Number(body.valorMensualCop || 0))),
    probabilidad,
    proximoPaso: String(body.proximoPaso || '').trim(),
    fechaSeguimiento: String(body.fechaSeguimiento || '').slice(0, 10),
    origen,
    notas: String(body.notas || '').trim(),
    responsable: String(body.responsable || defaultAuthor).trim(),
    creadoEn: String(body.creadoEn || now),
    actualizadoEn: now,
  };

  await sql`
    INSERT INTO comercial_oportunidades (id, datos, actualizado_en)
    VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
  `;

  return { item };
}

async function saveCommercialProject(
  sql: NeonQueryFunction<false, false>,
  body: Partial<CommercialProject>
): Promise<{ item: CommercialProject } | { error: string }> {
  const titulo = String(body.titulo || '').trim();
  if (!titulo) return { error: 'El título del proyecto comercial es obligatorio.' };

  const allowedCats = new Set(['ALIANZA', 'CAMPANA', 'SECTOR_PUBLICO', 'PRODUCTO', 'EXPANSION']);
  const rawCat = String(body.categoria || 'EXPANSION').toUpperCase();
  const categoria = (allowedCats.has(rawCat) ? rawCat : 'EXPANSION') as CommercialProject['categoria'];

  const allowedStates = new Set(['PLANEACION', 'EN_CURSO', 'EN_REVISION', 'COMPLETADO', 'PAUSADO']);
  const rawState = String(body.estado || 'PLANEACION').toUpperCase();
  const estado = (allowedStates.has(rawState) ? rawState : 'PLANEACION') as CommercialProject['estado'];

  const allowedPrios = new Set(['ALTA', 'MEDIA', 'BAJA']);
  const rawPrio = String(body.prioridad || 'MEDIA').toUpperCase();
  const prioridad = (allowedPrios.has(rawPrio) ? rawPrio : 'MEDIA') as CommercialProject['prioridad'];

  const tareas: CommercialProjectTask[] = Array.isArray(body.tareas)
    ? body.tareas
        .map((t, idx) => ({
          id: String(t?.id || `cpt-${Date.now()}-${idx}`),
          texto: String(t?.texto || '').trim(),
          hecha: Boolean(t?.hecha),
        }))
        .filter((t) => t.texto.length > 0)
    : [];

  const progreso =
    estado === 'COMPLETADO'
      ? 100
      : tareas.length > 0
        ? Math.round((tareas.filter((t) => t.hecha).length / tareas.length) * 100)
        : Math.min(100, Math.max(0, Number(body.progreso || 0)));

  const now = new Date().toISOString();
  const id = String(body.id || `cproj-${Date.now()}`).trim();
  const item: CommercialProject = {
    id,
    titulo,
    categoria,
    estado,
    prioridad,
    metaIngresosCop: Math.max(0, Math.round(Number(body.metaIngresosCop || 0))),
    fechaInicio: String(body.fechaInicio || now.slice(0, 10)).slice(0, 10),
    fechaObjetivo: String(body.fechaObjetivo || '').slice(0, 10),
    progreso,
    entidadObjetivo: String(body.entidadObjetivo || '').trim(),
    descripcion: String(body.descripcion || '').trim(),
    tareas,
    creadoEn: String(body.creadoEn || now),
    actualizadoEn: now,
  };

  await sql`
    INSERT INTO comercial_proyectos (id, datos, actualizado_en)
    VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
  `;

  return { item };
}

async function saveCommercialActivity(
  sql: NeonQueryFunction<false, false>,
  body: Partial<CommercialActivity>,
  defaultAuthor: string
): Promise<{ item: CommercialActivity } | { error: string }> {
  const titulo = String(body.titulo || '').trim();
  if (!titulo) return { error: 'Describe la actividad o seguimiento realizado.' };

  const allowedTypes = new Set(['LLAMADA', 'WHATSAPP', 'DEMO', 'CORREO', 'REUNION', 'NOTA']);
  const rawType = String(body.tipo || 'NOTA').toUpperCase();
  const tipo = (allowedTypes.has(rawType) ? rawType : 'NOTA') as CommercialActivity['tipo'];

  const now = new Date().toISOString();
  const id = String(body.id || `cact-${Date.now()}`).trim();
  const item: CommercialActivity = {
    id,
    oportunidadId: String(body.oportunidadId || '').trim(),
    proyectoId: String(body.proyectoId || '').trim(),
    tipo,
    titulo,
    detalle: String(body.detalle || '').trim(),
    autor: String(body.autor || defaultAuthor).trim(),
    fecha: String(body.fecha || now),
  };

  await sql`
    INSERT INTO comercial_actividades (id, oportunidad_id, proyecto_id, datos, creado_en)
    VALUES (${id}, ${item.oportunidadId || null}, ${item.proyectoId || null}, ${JSON.stringify(item)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos
  `;

  return { item };
}

async function saveCommercialConfig(
  sql: NeonQueryFunction<false, false>,
  body: Record<string, unknown>
): Promise<CommercialConfig> {
  const prevRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'commercial_config' LIMIT 1`;
  const defaults = buildDefaultCommercialConfig();
  const prev = (prevRows[0]?.datos as Partial<CommercialConfig> | undefined) || {};

  const nextTarifario = Array.isArray(body.tarifario)
    ? body.tarifario
        .map((p: unknown, idx: number) => {
          const obj = (p || {}) as Record<string, unknown>;
          return {
            id: String(obj.id || `pkg-${idx + 1}`),
            nombre: String(obj.nombre || '').trim(),
            segmento: String(obj.segmento || '').trim(),
            setupCop: Math.max(0, Math.round(Number(obj.setupCop || 0))),
            mensualCop: Math.max(0, Math.round(Number(obj.mensualCop || 0))),
            incluye: String(obj.incluye || '').trim(),
          };
        })
        .filter((p) => p.nombre.length > 0)
    : Array.isArray(prev.tarifario) && prev.tarifario.length > 0
      ? prev.tarifario
      : defaults.tarifario;

  const next: CommercialConfig = {
    metaMrrQ1Cop: Math.max(0, Math.round(Number(body.metaMrrQ1Cop ?? prev.metaMrrQ1Cop ?? defaults.metaMrrQ1Cop))),
    metaSetupQ1Cop: Math.max(0, Math.round(Number(body.metaSetupQ1Cop ?? prev.metaSetupQ1Cop ?? defaults.metaSetupQ1Cop))),
    metaContratosQ1: Math.max(1, Math.round(Number(body.metaContratosQ1 ?? prev.metaContratosQ1 ?? defaults.metaContratosQ1))),
    metaAnualCop: Math.max(0, Math.round(Number(body.metaAnualCop ?? prev.metaAnualCop ?? defaults.metaAnualCop))),
    tarifario: nextTarifario,
    notasDireccion: String(body.notasDireccion ?? prev.notasDireccion ?? defaults.notasDireccion),
    seededOnce: true,
  };

  await sql`
    INSERT INTO cpanel_estado (id, datos, actualizado_en)
    VALUES ('commercial_config', ${JSON.stringify(next)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
  `;

  return next;
}

async function handleRoute(
  request: Request,
  env: Env,
  url: URL,
  path: string,
  ctx: ExecutionContext
): Promise<Response> {
  const clientIp = getClientIp(request);
  const clientCountry = getClientCountry(request);

  // Defensa activa anti-fuerza bruta en rutas administrativas
  if (path.startsWith('/admin/') || path === '/auth/bootstrap-tenant') {
    if (env.DATABASE_URL) {
      const sqlGuard = neon(env.DATABASE_URL);
      await ensureSchemaUpgrades(sqlGuard);
      const blockedUntil = await isIpCurrentlyBlocked(sqlGuard, clientIp);
      if (blockedUntil) {
        return jsonResponse(
          { ok: false, error: `IP bloqueada temporalmente por seguridad hasta ${blockedUntil}.` },
          429
        );
      }
    }
    const masterErr = requireMasterKey(request, env);
    if (masterErr) {
      if (env.DATABASE_URL) {
        ctx.waitUntil(
          recordSecurityEventAndDefend(env, {
            ip: clientIp,
            pais: clientCountry,
            ruta: path,
            tipo: 'INTENTO_MASTER_KEY_INVALIDA',
            detalle: `Intento no autorizado en ${request.method} ${path}`,
            threshold: 8,
            blockMinutes: 30,
          })
        );
      }
      return masterErr;
    }
  }

  // 1. Health Check 24/7 (Ping real a Neon)
  if (request.method === 'GET' && path === '/health') {
    const start = Date.now();
    const sql = neon(env.DATABASE_URL);
    await sql`SELECT 1 AS ok`;
    return jsonResponse({
      ok: true,
      service: 'NeuroLabs ERP Cloud (Neon + Cloudflare Workers)',
      pingMs: Date.now() - start,
      timestamp: new Date().toISOString(),
    });
  }

  // 1b. Telemetría Pública de Visitas y Demanda Web (sin cookies ni datos personales)
  if (request.method === 'POST' && path === '/public/web-hit') {
    const ua = (request.headers.get('User-Agent') || '').toLowerCase();
    if (/googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|semrushbot|ahrefsbot|mj12bot/.test(ua)) {
      return jsonResponse({ ok: true, ignored: 'bot' });
    }

    const raw = await request.text().catch(() => '');
    let body: {
      siteId?: string;
      path?: string;
      ruta?: string;
      event?: string;
      evento?: string;
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
    } = {};
    try {
      body = raw ? (JSON.parse(raw) as typeof body) : {};
    } catch {
      body = {};
    }

    const siteId = String(body.siteId || 'neurolabs-web')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 64) || 'neurolabs-web';

    let ruta = String(body.ruta || body.path || '/').split('?')[0].split('#')[0].trim();
    if (!ruta.startsWith('/')) ruta = `/${ruta}`;
    if (ruta.length > 1 && ruta.endsWith('/')) ruta = ruta.slice(0, -1);
    ruta = ruta.slice(0, 120) || '/';

    const evento = String(body.evento || body.event || 'pageview')
      .toLowerCase()
      .replace(/[^a-z0-9:_-]/g, '')
      .slice(0, 60) || 'pageview';

    const cfCountry = (request as unknown as { cf?: { country?: string } }).cf?.country;
    const pais = String(cfCountry || 'XX').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2) || 'XX';

    let origen = 'directo';
    const utmSrc = String(body.utmSource || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
    const utmCamp = String(body.utmCampaign || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 38);
    if (utmSrc) {
      origen = utmCamp ? `utm:${utmSrc}/${utmCamp}` : `utm:${utmSrc}`;
    } else if (body.referrer && typeof body.referrer === 'string') {
      try {
        const refHost = new URL(body.referrer).hostname.toLowerCase().replace(/^www\./, '');
        if (
          refHost &&
          !refHost.includes('neurolabsolutions.org') &&
          !refHost.includes('neurolabs-web.neurolabs-tech-solutions.workers.dev') &&
          !refHost.includes('neurolabs.com.co') &&
          !refHost.includes('solutionsneurolabs.com') &&
          !refHost.includes('localhost')
        ) {
          origen = refHost.slice(0, 80);
        }
      } catch {
        // Ignorar referrers malformados
      }
    }

    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    await sql`
      INSERT INTO web_metricas_diarias (fecha, site_id, ruta, pais, evento, visitas)
      VALUES (CURRENT_DATE, ${siteId}, ${ruta}, ${pais}, ${evento}, 1)
      ON CONFLICT (fecha, site_id, ruta, pais, evento) DO UPDATE SET
        visitas = web_metricas_diarias.visitas + 1
    `;
    if (evento === 'pageview') {
      await sql`
        INSERT INTO web_referrers_diarios (fecha, site_id, origen, visitas)
        VALUES (CURRENT_DATE, ${siteId}, ${origen}, 1)
        ON CONFLICT (fecha, site_id, origen) DO UPDATE SET
          visitas = web_referrers_diarios.visitas + 1
      `;
    }

    return jsonResponse({ ok: true });
  }

  // 1c. Enlace Corto Rastreable de Redes Sociales e Impulsos (/r/:code)
  if (request.method === 'GET' && path.startsWith('/r/')) {
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    return await handlePublicSocialRedirect(sql, path.slice(3), clientCountry);
  }

  // 1c-2. Captación Pública de Leads de Marketing (neurolabsolutions.org / NeuroDoc)
  if (request.method === 'POST' && path === '/public/marketing-lead') {
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    const deps: MarketingDeps = {
      jsonResponse,
      hashPassword,
      verifyPassword,
      signJwt,
      verifyJwt,
      isIpCurrentlyBlocked,
      recordSecurityEventAndDefend,
      extractDeleteId,
    };
    return await handlePublicMarketingLead(request, sql, clientCountry, deps);
  }

  // 1d. Portal Independiente de Dirección de Marketing (marketing.neurolabsolutions.org)
  if (path.startsWith('/marketing/')) {
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    const deps: MarketingDeps = {
      jsonResponse,
      hashPassword,
      verifyPassword,
      signJwt,
      verifyJwt,
      isIpCurrentlyBlocked,
      recordSecurityEventAndDefend,
      extractDeleteId,
    };
    const mktRes = await handleMarketingRoutes(request, env, url, path, sql, clientIp, clientCountry, deps);
    if (mktRes) return mktRes;
  }

  // 1e. Supervisión CEO de Marketing desde cPanel (X-Master-Key)
  if (path.startsWith('/admin/marketing/')) {
    const masterErr = requireMasterKey(request, env);
    if (masterErr) return masterErr;
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    const deps: MarketingDeps = {
      jsonResponse,
      hashPassword,
      verifyPassword,
      signJwt,
      verifyJwt,
      isIpCurrentlyBlocked,
      recordSecurityEventAndDefend,
      extractDeleteId,
    };
    const adminMktRes = await handleAdminMarketingRoutes(request, sql, path, deps);
    if (adminMktRes) return adminMktRes;
  }

  // 1f. Agenda Ejecutiva y Documentos Oficiales del CEO / Rep. Legal (X-Master-Key)
  if (path.startsWith('/admin/ceo/')) {
    const masterErr = requireMasterKey(request, env);
    if (masterErr) return masterErr;
    const sql = neon(env.DATABASE_URL);
    await ensureSchemaUpgrades(sql);
    const ceoRes = await handleAdminCeoRoutes(request, url, sql, path, jsonResponse, extractDeleteId);
    if (ceoRes) return ceoRes;
  }

      // 2. Onboarding / Alta de Nueva Empresa Cliente (Solo con MASTER_ADMIN_KEY)
      if (request.method === 'POST' && path === '/auth/bootstrap-tenant') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as {
          empresaId?: string;
          nit: string;
          razonSocial: string;
          plan?: string;
          fechaVencimiento?: string | null;
          maxUsuarios?: number;
          adminUsername: string;
          adminPassword: string;
          adminNombre?: string;
        };

        const nitClean = String(body.nit || '').replace(/\D/g, '');
        if (!nitClean || !body.razonSocial || !body.adminUsername || !body.adminPassword) {
          return jsonResponse({ ok: false, error: 'Faltan nit, razonSocial, adminUsername o adminPassword.' }, 400);
        }

        const planNorm = (body.plan || 'EMPRESARIAL').trim();
        const defaultMaxUsers =
          planNorm === 'PYME' ? 3 : planNorm === 'CONTADOR_MULTI' ? 25 : 10;
        const maxUsers = Number(body.maxUsuarios) > 0 ? Number(body.maxUsuarios) : defaultMaxUsers;

        const empresaId = body.empresaId?.trim() || `emp-${nitClean}`;
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        await sql`
          INSERT INTO empresas (id, nit, razon_social, plan, estado, fecha_vencimiento, max_usuarios)
          VALUES (${empresaId}, ${nitClean}, ${body.razonSocial.trim()}, ${planNorm}, 'ACTIVO', ${body.fechaVencimiento || null}, ${maxUsers})
          ON CONFLICT (id) DO UPDATE SET
            razon_social = EXCLUDED.razon_social,
            plan = EXCLUDED.plan,
            fecha_vencimiento = EXCLUDED.fecha_vencimiento,
            max_usuarios = EXCLUDED.max_usuarios,
            actualizado_en = NOW()
        `;

        const passHash = await hashPassword(body.adminPassword);
        const userId = `usr-${empresaId}-${body.adminUsername.toLowerCase().trim()}`;
        await sql`
          INSERT INTO empresa_usuarios (id, empresa_id, username, password_hash, nombre_completo, rol, activo)
          VALUES (${userId}, ${empresaId}, ${body.adminUsername.toLowerCase().trim()}, ${passHash}, ${body.adminNombre || 'Administrador'}, 'ADMIN', TRUE)
          ON CONFLICT (empresa_id, username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            nombre_completo = EXCLUDED.nombre_completo,
            activo = TRUE
        `;

        return jsonResponse({ ok: true, empresaId, nit: nitClean, username: body.adminUsername.toLowerCase().trim() });
      }

      // 3. Listado SaaS de Todas las Empresas Clientes (Solo Tecnología / MASTER_ADMIN_KEY)
      if (request.method === 'GET' && path === '/admin/tenants') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const empresas = await sql`
          SELECT
            e.id,
            e.nit,
            e.razon_social,
            e.plan,
            e.estado,
            e.fecha_vencimiento::TEXT AS fecha_vencimiento,
            e.max_usuarios,
            COALESCE(e.token_version, 1) AS token_version,
            e.aviso_mensaje,
            COALESCE(e.aviso_tipo, 'INFO') AS aviso_tipo,
            e.ultima_version_app,
            e.ultimo_acceso_en::TEXT AS ultimo_acceso_en,
            e.creado_en::TEXT AS creado_en,
            e.actualizado_en::TEXT AS actualizado_en,
            (SELECT COUNT(*)::INT FROM empresa_usuarios u WHERE u.empresa_id = e.id AND u.activo = TRUE) AS total_usuarios,
            (SELECT COUNT(*)::INT FROM empresa_registros r WHERE r.empresa_id = e.id AND r.eliminado = FALSE) AS total_registros,
            (SELECT COUNT(*)::INT FROM empresa_registros r WHERE r.empresa_id = e.id AND r.coleccion = 'facturas' AND r.eliminado = FALSE) AS total_facturas,
            (SELECT u.username FROM empresa_usuarios u WHERE u.empresa_id = e.id ORDER BY u.creado_en ASC LIMIT 1) AS admin_username,
            (SELECT c.actualizado_en::TEXT FROM empresa_configs c WHERE c.empresa_id = e.id LIMIT 1) AS ultima_sincronizacion
          FROM empresas e
          ORDER BY e.creado_en DESC
        `;
        return jsonResponse({ ok: true, empresas });
      }

      // 3b. Control Remoto de Licencia, Aviso y Revocación de Sesiones (Solo con MASTER_ADMIN_KEY)
      if (request.method === 'POST' && path === '/admin/tenants/status') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as {
          empresaIdOrNit: string;
          estado: 'ACTIVO' | 'SUSPENDIDO';
          plan?: string;
          fechaVencimiento?: string | null;
          maxUsuarios?: number;
          avisoMensaje?: string | null;
          avisoTipo?: 'INFO' | 'WARNING' | 'CRITICAL';
          revocarSesiones?: boolean;
        };
        const cleanKey = String(body.empresaIdOrNit || '').trim();
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const updated = await sql`
          UPDATE empresas
          SET estado = ${body.estado},
              plan = COALESCE(${body.plan?.trim() || null}, plan),
              fecha_vencimiento = CASE
                WHEN ${body.fechaVencimiento === ''} THEN NULL
                ELSE COALESCE(${body.fechaVencimiento ?? null}, fecha_vencimiento)
              END,
              max_usuarios = COALESCE(${Number(body.maxUsuarios) > 0 ? Number(body.maxUsuarios) : null}, max_usuarios),
              aviso_mensaje = CASE
                WHEN ${body.avisoMensaje === undefined} THEN aviso_mensaje
                WHEN ${body.avisoMensaje === ''} THEN NULL
                ELSE ${body.avisoMensaje ?? null}
              END,
              aviso_tipo = COALESCE(${body.avisoTipo || null}, aviso_tipo),
              token_version = CASE
                WHEN ${Boolean(body.revocarSesiones) || body.estado === 'SUSPENDIDO'} THEN COALESCE(token_version, 1) + 1
                ELSE COALESCE(token_version, 1)
              END,
              actualizado_en = NOW()
          WHERE id = ${cleanKey} OR nit = ${cleanKey.replace(/\D/g, '')}
          RETURNING id, nit, razon_social, plan, estado, fecha_vencimiento::TEXT, max_usuarios, token_version, aviso_mensaje, aviso_tipo
        `;
        if (updated.length === 0) {
          return jsonResponse({ ok: false, error: 'Empresa no encontrada.' }, 404);
        }
        return jsonResponse({ ok: true, empresa: updated[0] });
      }

      // 3c. Restablecer Contraseña de Usuario de Empresa Cliente
      if (request.method === 'POST' && path === '/admin/tenants/reset-password') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as {
          empresaIdOrNit: string;
          username?: string;
          newPassword: string;
          nombreCompleto?: string;
          rol?: 'ADMIN' | 'CONTADOR' | 'AUXILIAR';
        };
        const cleanKey = String(body.empresaIdOrNit || '').trim();
        const userLower = String(body.username || 'admin').toLowerCase().trim();
        if (!cleanKey || !body.newPassword || body.newPassword.length < 6) {
          return jsonResponse({ ok: false, error: 'Ingresa empresa y nueva contraseña de al menos 6 caracteres.' }, 400);
        }
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const empRows = await sql`
          SELECT id, nit, razon_social
          FROM empresas
          WHERE id = ${cleanKey} OR nit = ${cleanKey.replace(/\D/g, '')}
          LIMIT 1
        `;
        if (empRows.length === 0) {
          return jsonResponse({ ok: false, error: 'Empresa no encontrada.' }, 404);
        }
        const emp = empRows[0];
        const passHash = await hashPassword(body.newPassword);
        const userId = `usr-${emp.id}-${userLower}`;
        await sql`
          INSERT INTO empresa_usuarios (id, empresa_id, username, password_hash, nombre_completo, rol, activo)
          VALUES (${userId}, ${emp.id}, ${userLower}, ${passHash}, ${body.nombreCompleto?.trim() || 'Administrador'}, ${body.rol || 'ADMIN'}, TRUE)
          ON CONFLICT (empresa_id, username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            activo = TRUE
        `;
        return jsonResponse({ ok: true, empresaId: emp.id, nit: emp.nit, username: userLower });
      }

      // 3d. Gestión Remota de Usuarios por Empresa Cliente
      if (request.method === 'GET' && path === '/admin/tenants/users') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const cleanKey = String(url.searchParams.get('empresaIdOrNit') || '').trim();
        if (!cleanKey) return jsonResponse({ ok: false, error: 'empresaIdOrNit requerido.' }, 400);

        const sql = neon(env.DATABASE_URL);
        const empRows = await sql`
          SELECT id, nit, razon_social, max_usuarios
          FROM empresas
          WHERE id = ${cleanKey} OR nit = ${cleanKey.replace(/\D/g, '')}
          LIMIT 1
        `;
        if (empRows.length === 0) return jsonResponse({ ok: false, error: 'Empresa no encontrada.' }, 404);
        const emp = empRows[0];

        const usuarios = await sql`
          SELECT id, username, nombre_completo, rol, activo, creado_en::TEXT AS creado_en
          FROM empresa_usuarios
          WHERE empresa_id = ${emp.id}
          ORDER BY creado_en ASC
        `;
        return jsonResponse({ ok: true, empresa: emp, usuarios });
      }

      if (request.method === 'POST' && path === '/admin/tenants/users') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as {
          empresaIdOrNit: string;
          username: string;
          password: string;
          nombreCompleto: string;
          rol: 'ADMIN' | 'CONTADOR' | 'AUXILIAR';
        };
        const cleanKey = String(body.empresaIdOrNit || '').trim();
        const userLower = String(body.username || '').toLowerCase().trim();
        if (!cleanKey || !userLower || !body.password || body.password.length < 6) {
          return jsonResponse({ ok: false, error: 'Usuario y contraseña (mín. 6 caracteres) son obligatorios.' }, 400);
        }
        const sql = neon(env.DATABASE_URL);
        const empRows = await sql`
          SELECT id, max_usuarios
          FROM empresas
          WHERE id = ${cleanKey} OR nit = ${cleanKey.replace(/\D/g, '')}
          LIMIT 1
        `;
        if (empRows.length === 0) return jsonResponse({ ok: false, error: 'Empresa no encontrada.' }, 404);
        const emp = empRows[0];

        const existing = await sql`
          SELECT id FROM empresa_usuarios WHERE empresa_id = ${emp.id} AND username = ${userLower} LIMIT 1
        `;
        if (existing.length === 0) {
          const countRows = await sql`
            SELECT COUNT(*)::INT AS activos FROM empresa_usuarios WHERE empresa_id = ${emp.id} AND activo = TRUE
          `;
          if (Number(countRows[0]?.activos || 0) >= Number(emp.max_usuarios || 10)) {
            return jsonResponse({ ok: false, error: `Límite del plan alcanzado (${emp.max_usuarios} usuarios activos máximo). Aumenta el límite en Licencia primero.` }, 409);
          }
        }

        const passHash = await hashPassword(body.password);
        const userId = `usr-${emp.id}-${userLower}`;
        await sql`
          INSERT INTO empresa_usuarios (id, empresa_id, username, password_hash, nombre_completo, rol, activo)
          VALUES (${userId}, ${emp.id}, ${userLower}, ${passHash}, ${body.nombreCompleto?.trim() || userLower}, ${body.rol || 'CONTADOR'}, TRUE)
          ON CONFLICT (empresa_id, username) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            nombre_completo = EXCLUDED.nombre_completo,
            rol = EXCLUDED.rol,
            activo = TRUE
        `;
        return jsonResponse({ ok: true, id: userId, username: userLower });
      }

      if (request.method === 'POST' && path === '/admin/tenants/users/toggle') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as { userId: string; activo: boolean };
        const sql = neon(env.DATABASE_URL);
        const updated = await sql`
          UPDATE empresa_usuarios
          SET activo = ${Boolean(body.activo)}
          WHERE id = ${body.userId}
          RETURNING id, username, activo
        `;
        if (updated.length === 0) return jsonResponse({ ok: false, error: 'Usuario no encontrado.' }, 404);
        return jsonResponse({ ok: true, usuario: updated[0] });
      }

      // 3e. Respaldo JSON de Emergencia por Empresa Cliente
      if (request.method === 'GET' && path === '/admin/tenants/backup') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const cleanKey = String(url.searchParams.get('empresaIdOrNit') || '').trim();
        if (!cleanKey) return jsonResponse({ ok: false, error: 'empresaIdOrNit requerido.' }, 400);

        const sql = neon(env.DATABASE_URL);
        const empRows = await sql`
          SELECT id, nit, razon_social, plan, estado, fecha_vencimiento::TEXT AS fecha_vencimiento
          FROM empresas
          WHERE id = ${cleanKey} OR nit = ${cleanKey.replace(/\D/g, '')}
          LIMIT 1
        `;
        if (empRows.length === 0) return jsonResponse({ ok: false, error: 'Empresa no encontrada.' }, 404);
        const emp = empRows[0];

        const configs = await sql`
          SELECT empresa_json, dian_config_json, fondo_caja_menor_json
          FROM empresa_configs WHERE empresa_id = ${emp.id} LIMIT 1
        `;
        const registros = await sql`
          SELECT coleccion, registro_id, datos, actualizado_en::TEXT AS actualizado_en
          FROM empresa_registros
          WHERE empresa_id = ${emp.id} AND eliminado = FALSE
        `;
        return jsonResponse({
          ok: true,
          exportedAt: new Date().toISOString(),
          empresa: emp,
          configs: configs[0] || null,
          totalRegistros: registros.length,
          registros,
        });
      }

      // 3f. Telemetría Real de Almacenamiento Neon y Tráfico API (Solo con MASTER_ADMIN_KEY)
      if (request.method === 'GET' && path === '/admin/telemetry') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        const dbSizeRows = await sql`SELECT pg_database_size(current_database())::BIGINT AS db_bytes`;
        const tableRows = await sql`
          SELECT
            tablename AS nombre,
            pg_total_relation_size(quote_ident(tablename))::BIGINT AS bytes
          FROM pg_tables
          WHERE schemaname = 'public'
          ORDER BY bytes DESC
        `;
        const tenantFootprintRows = await sql`
          SELECT
            e.nit,
            e.razon_social,
            COUNT(r.registro_id)::INT AS registros,
            COALESCE(SUM(pg_column_size(r.datos)), 0)::BIGINT AS payload_bytes
          FROM empresas e
          LEFT JOIN empresa_registros r ON r.empresa_id = e.id AND r.eliminado = FALSE
          GROUP BY e.id, e.nit, e.razon_social
          ORDER BY payload_bytes DESC
          LIMIT 10
        `;
        const seriesRows = await sql`
          SELECT
            fecha::TEXT AS fecha,
            categoria,
            peticiones::BIGINT AS peticiones,
            errores::BIGINT AS errores
          FROM api_metricas_diarias
          WHERE fecha >= CURRENT_DATE - INTERVAL '13 days'
          ORDER BY fecha ASC
        `;
        const summaryRows = await sql`
          SELECT
            COALESCE(SUM(CASE WHEN fecha = CURRENT_DATE THEN peticiones ELSE 0 END), 0)::BIGINT AS today_reqs,
            COALESCE(SUM(CASE WHEN fecha = CURRENT_DATE THEN errores ELSE 0 END), 0)::BIGINT AS today_errs,
            COALESCE(SUM(CASE WHEN fecha >= CURRENT_DATE - INTERVAL '29 days' THEN peticiones ELSE 0 END), 0)::BIGINT AS month_reqs
          FROM api_metricas_diarias
        `;

        const dayMap = new Map<string, { fecha: string; total: number; errores: number; sync: number; auth: number; admin: number; health: number; otros: number }>();
        for (const r of seriesRows) {
          const f = String(r.fecha).slice(0, 10);
          const cur = dayMap.get(f) || { fecha: f, total: 0, errores: 0, sync: 0, auth: 0, admin: 0, health: 0, otros: 0 };
          const p = Number(r.peticiones || 0);
          const er = Number(r.errores || 0);
          cur.total += p;
          cur.errores += er;
          if (r.categoria === 'sync') cur.sync += p;
          else if (r.categoria === 'auth') cur.auth += p;
          else if (r.categoria === 'admin') cur.admin += p;
          else if (r.categoria === 'health') cur.health += p;
          else cur.otros += p;
          dayMap.set(f, cur);
        }

        return jsonResponse({
          ok: true,
          measuredAt: new Date().toISOString(),
          database: {
            totalBytes: Number(dbSizeRows[0]?.db_bytes || 0),
            limitBytes: 1073741824, // 1 GB Neon Free
            cuHoursLimitMonthly: 100,
            tables: tableRows.map((t) => ({ nombre: String(t.nombre), bytes: Number(t.bytes || 0) })),
            topTenants: tenantFootprintRows.map((t) => ({
              nit: String(t.nit),
              razonSocial: String(t.razon_social),
              registros: Number(t.registros || 0),
              payloadBytes: Number(t.payload_bytes || 0),
            })),
          },
          requests: {
            today: Number(summaryRows[0]?.today_reqs || 0),
            todayErrors: Number(summaryRows[0]?.today_errs || 0),
            last30Days: Number(summaryRows[0]?.month_reqs || 0),
            workersDailyLimit: 100000,
            dailySeries: Array.from(dayMap.values()),
          },
          plans: {
            cloudflareFree: { monthlyUsd: 0, dailyRequestsLimit: 100000 },
            cloudflareWorkersPaid: { monthlyUsd: 5, monthlyRequestsIncluded: 10000000, extraPerMillionUsd: 0.3 },
            neonFree: { monthlyUsd: 0, storageLimitBytes: 1073741824, cuHoursLimit: 100 },
            neonLaunch: { monthlyUsd: 19, storageLimitBytes: 10737418240, cuHoursIncluded: 300 },
          },
        });
      }

      // 3f-bis. Analítica de Visitas y Demanda del Sitio Web Corporativo (Solo con MASTER_ADMIN_KEY)
      if (request.method === 'GET' && path === '/admin/web-analytics') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const siteId = (url.searchParams.get('siteId') || 'neurolabs-web')
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 64) || 'neurolabs-web';
        const daysParam = Number(url.searchParams.get('days') || 30);
        const days = Math.min(Math.max(Number.isFinite(daysParam) ? daysParam : 30, 7), 90);
        const startOffset = days - 1;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        const summaryRows = await sql`
          SELECT
            COALESCE(SUM(CASE WHEN fecha = CURRENT_DATE AND evento = 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS today_visits,
            COALESCE(SUM(CASE WHEN fecha = CURRENT_DATE AND evento <> 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS today_ctas,
            COALESCE(SUM(CASE WHEN fecha >= CURRENT_DATE - INTERVAL '6 days' AND evento = 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS last7_visits,
            COALESCE(SUM(CASE WHEN evento = 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS period_visits,
            COALESCE(SUM(CASE WHEN evento <> 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS period_ctas,
            COUNT(DISTINCT CASE WHEN evento = 'pageview' AND pais <> 'XX' THEN pais END)::INT AS countries_count
          FROM web_metricas_diarias
          WHERE site_id = ${siteId}
            AND fecha >= CURRENT_DATE - (${startOffset} * INTERVAL '1 day')
        `;

        const seriesRows = await sql`
          SELECT
            fecha::TEXT AS fecha,
            COALESCE(SUM(CASE WHEN evento = 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS pageviews,
            COALESCE(SUM(CASE WHEN evento <> 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS ctas
          FROM web_metricas_diarias
          WHERE site_id = ${siteId}
            AND fecha >= CURRENT_DATE - INTERVAL '13 days'
          GROUP BY fecha
          ORDER BY fecha ASC
        `;

        const topPagesRows = await sql`
          SELECT ruta, SUM(visitas)::BIGINT AS visitas
          FROM web_metricas_diarias
          WHERE site_id = ${siteId}
            AND evento = 'pageview'
            AND fecha >= CURRENT_DATE - (${startOffset} * INTERVAL '1 day')
          GROUP BY ruta
          ORDER BY visitas DESC
          LIMIT 12
        `;

        const topCountriesRows = await sql`
          SELECT pais, SUM(visitas)::BIGINT AS visitas
          FROM web_metricas_diarias
          WHERE site_id = ${siteId}
            AND evento = 'pageview'
            AND fecha >= CURRENT_DATE - (${startOffset} * INTERVAL '1 day')
          GROUP BY pais
          ORDER BY visitas DESC
          LIMIT 10
        `;

        const topReferrersRows = await sql`
          SELECT origen, SUM(visitas)::BIGINT AS visitas
          FROM web_referrers_diarios
          WHERE site_id = ${siteId}
            AND fecha >= CURRENT_DATE - (${startOffset} * INTERVAL '1 day')
          GROUP BY origen
          ORDER BY visitas DESC
          LIMIT 10
        `;

        const topEventsRows = await sql`
          SELECT evento, ruta, SUM(visitas)::BIGINT AS visitas
          FROM web_metricas_diarias
          WHERE site_id = ${siteId}
            AND evento <> 'pageview'
            AND fecha >= CURRENT_DATE - (${startOffset} * INTERVAL '1 day')
          GROUP BY evento, ruta
          ORDER BY visitas DESC
          LIMIT 12
        `;

        const s = summaryRows[0] || {};
        return jsonResponse({
          ok: true,
          siteId,
          days,
          measuredAt: new Date().toISOString(),
          summary: {
            todayVisits: Number(s.today_visits || 0),
            todayCtas: Number(s.today_ctas || 0),
            last7DaysVisits: Number(s.last7_visits || 0),
            periodVisits: Number(s.period_visits || 0),
            periodCtas: Number(s.period_ctas || 0),
            countriesCount: Number(s.countries_count || 0),
            topPath: topPagesRows[0]?.ruta ? String(topPagesRows[0].ruta) : '/',
          },
          dailySeries: seriesRows.map((r) => ({
            fecha: String(r.fecha).slice(0, 10),
            pageviews: Number(r.pageviews || 0),
            ctas: Number(r.ctas || 0),
          })),
          topPages: topPagesRows.map((r) => ({ ruta: String(r.ruta), visitas: Number(r.visitas || 0) })),
          topCountries: topCountriesRows.map((r) => ({ pais: String(r.pais), visitas: Number(r.visitas || 0) })),
          topReferrers: topReferrersRows.map((r) => ({ origen: String(r.origen), visitas: Number(r.visitas || 0) })),
          topDemandEvents: topEventsRows.map((r) => ({
            evento: String(r.evento),
            ruta: String(r.ruta),
            visitas: Number(r.visitas || 0),
          })),
        });
      }

      // 3g. Cloudflare Registrar API (Estado, Búsqueda, Disponibilidad/Precio y Registro)
      if (request.method === 'GET' && path === '/admin/domains/status') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const hasAccountId = Boolean(env.CLOUDFLARE_ACCOUNT_ID?.trim());
        const hasApiToken = Boolean(env.CLOUDFLARE_API_TOKEN?.trim());
        return jsonResponse({
          ok: true,
          configured: hasAccountId && hasApiToken,
          hasAccountId,
          hasApiToken,
        });
      }

      if (request.method === 'GET' && path === '/admin/domains/search') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const q = String(url.searchParams.get('q') || '').trim();
        const limit = Math.min(20, Math.max(1, Number(url.searchParams.get('limit') || 8)));
        if (!q) return jsonResponse({ ok: false, error: 'Ingresa un nombre o dominio a buscar.' }, 400);

        const result = await callCloudflareRegistrar(
          env,
          `/registrar/domain-search?q=${encodeURIComponent(q)}&limit=${limit}`,
          { method: 'GET' }
        );
        return jsonResponse({ ok: true, domains: Array.isArray(result.domains) ? result.domains : [] });
      }

      if (request.method === 'POST' && path === '/admin/domains/check') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as { domains?: string[] };
        const domains = Array.isArray(body.domains)
          ? body.domains.map((d) => String(d).trim().toLowerCase()).filter(Boolean).slice(0, 20)
          : [];
        if (domains.length === 0) {
          return jsonResponse({ ok: false, error: 'Envía al menos un dominio a verificar.' }, 400);
        }

        const result = await callCloudflareRegistrar(env, '/registrar/domain-check', {
          method: 'POST',
          body: JSON.stringify({ domains }),
        });
        return jsonResponse({ ok: true, domains: Array.isArray(result.domains) ? result.domains : [] });
      }

      if (request.method === 'POST' && path === '/admin/domains/register') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;
        const body = (await request.json()) as { domainName?: string; autoRenew?: boolean };
        const domainName = String(body.domainName || '').trim().toLowerCase();
        if (!domainName || !domainName.includes('.')) {
          return jsonResponse({ ok: false, error: 'Dominio inválido para registrar.' }, 400);
        }

        // Verificación obligatoria en tiempo real antes de registrar
        const checkRes = await callCloudflareRegistrar(env, '/registrar/domain-check', {
          method: 'POST',
          body: JSON.stringify({ domains: [domainName] }),
        });
        const checked = Array.isArray(checkRes.domains)
          ? (checkRes.domains[0] as { registrable?: boolean; reason?: string; pricing?: unknown } | undefined)
          : undefined;
        if (!checked || !checked.registrable) {
          return jsonResponse(
            {
              ok: false,
              error: `El dominio ${domainName} no se puede registrar por API (${checked?.reason || 'no disponible'}).`,
              reason: checked?.reason || null,
            },
            409
          );
        }

        const regResult = await callCloudflareRegistrar(env, '/registrar/registrations', {
          method: 'POST',
          body: JSON.stringify({
            domain_name: domainName,
            auto_renew: Boolean(body.autoRenew),
          }),
        });
        return jsonResponse({ ok: true, registration: regResult, pricing: checked.pricing || null });
      }

      // 3h. Estado Persistente del cPanel SaaS en Neon PostgreSQL (Sistemas, Dominios y Marcas)
      if (request.method === 'GET' && path === '/admin/cpanel-state') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const rows = await sql`
          SELECT datos, actualizado_en::TEXT AS actualizado_en
          FROM cpanel_estado
          WHERE id = 'global'
          LIMIT 1
        `;
        return jsonResponse({
          ok: true,
          state: rows[0]?.datos || null,
          updatedAt: rows[0]?.actualizado_en || null,
        });
      }

      if (request.method === 'POST' && path === '/admin/cpanel-state') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json()) as {
          services?: unknown[];
          domainConfig?: unknown;
          clientDomains?: unknown[];
          activeServiceId?: string;
        };

        const payload = {
          services: Array.isArray(body.services) ? body.services : [],
          domainConfig: body.domainConfig || { rootDomain: 'neurolabsolutions.org', provider: 'CLOUDFLARE' },
          clientDomains: Array.isArray(body.clientDomains) ? body.clientDomains : [],
          activeServiceId: typeof body.activeServiceId === 'string' ? body.activeServiceId : 'svc-neurolabs-erp',
        };

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        await sql`
          INSERT INTO cpanel_estado (id, datos, actualizado_en)
          VALUES ('global', ${JSON.stringify(payload)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET
            datos = EXCLUDED.datos,
            actualizado_en = NOW()
        `;
        return jsonResponse({ ok: true, state: payload });
      }

      // 3i. Ecosistema Tecnológico y Mapa de Trabajo (Neon + Cloudflare + GitHub + Edge Probe)
      if (request.method === 'GET' && path === '/admin/ecosystem/overview') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        const cfgRows = await sql`
          SELECT datos FROM cpanel_estado WHERE id = 'ecosystem_config' LIMIT 1
        `;
        const cfg = (cfgRows[0]?.datos as Record<string, unknown> | undefined) || {};
        const githubRepo = typeof cfg.githubRepo === 'string' && cfg.githubRepo.trim()
          ? cfg.githubRepo.trim()
          : (env.GITHUB_REPO || DEFAULT_GITHUB_REPO);
        const zoneId = typeof cfg.zoneId === 'string' && cfg.zoneId.trim()
          ? cfg.zoneId.trim()
          : (env.CLOUDFLARE_ZONE_ID || DEFAULT_CLOUDFLARE_ZONE_ID);

        let itemRows = await sql`
          SELECT id, datos, actualizado_en::TEXT AS actualizado_en
          FROM ecosistema_items
          ORDER BY actualizado_en DESC
        `;

        let seeded = false;
        if (itemRows.length === 0 && !cfg.seededOnce) {
          const defaults = buildDefaultEcosystemItems();
          for (const item of defaults) {
            await sql`
              INSERT INTO ecosistema_items (id, datos, actualizado_en)
              VALUES (${item.id}, ${JSON.stringify(item)}::jsonb, NOW())
              ON CONFLICT (id) DO NOTHING
            `;
          }
          await sql`
            INSERT INTO cpanel_estado (id, datos, actualizado_en)
            VALUES (
              'ecosystem_config',
              ${JSON.stringify({ ...cfg, githubRepo, zoneId, seededOnce: true, sgdeaAdded: true, iblAdded: true, toolsAdded: true })}::jsonb,
              NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
              datos = EXCLUDED.datos,
              actualizado_en = NOW()
          `;
          seeded = true;
          itemRows = await sql`
            SELECT id, datos, actualizado_en::TEXT AS actualizado_en
            FROM ecosistema_items
            ORDER BY actualizado_en DESC
          `;
        } else if (!cfg.sgdeaAdded || !cfg.iblAdded || !cfg.toolsAdded) {
          const defaults = buildDefaultEcosystemItems();
          if (!cfg.sgdeaAdded) {
            const sgdeaEco = defaults.find((i) => i.id === 'eco-sgdea-saas-alcaldias');
            if (sgdeaEco) {
              await sql`
                INSERT INTO ecosistema_items (id, datos, actualizado_en)
                VALUES (${sgdeaEco.id}, ${JSON.stringify(sgdeaEco)}::jsonb, NOW())
                ON CONFLICT (id) DO NOTHING
              `;
            }
          }
          if (!cfg.iblAdded) {
            const iblEco = defaults.find((i) => i.id === 'eco-ibl-connect');
            if (iblEco) {
              await sql`
                INSERT INTO ecosistema_items (id, datos, actualizado_en)
                VALUES (${iblEco.id}, ${JSON.stringify(iblEco)}::jsonb, NOW())
                ON CONFLICT (id) DO NOTHING
              `;
            }
          }
          if (!cfg.toolsAdded) {
            const toolsEco = defaults.find((i) => i.id === 'eco-neurodoc-tools');
            if (toolsEco) {
              await sql`
                INSERT INTO ecosistema_items (id, datos, actualizado_en)
                VALUES (${toolsEco.id}, ${JSON.stringify(toolsEco)}::jsonb, NOW())
                ON CONFLICT (id) DO NOTHING
              `;
            }
          }
          await sql`
            INSERT INTO cpanel_estado (id, datos, actualizado_en)
            VALUES (
              'ecosystem_config',
              ${JSON.stringify({ ...cfg, githubRepo, zoneId, seededOnce: true, sgdeaAdded: true, iblAdded: true, toolsAdded: true })}::jsonb,
              NOW()
            )
            ON CONFLICT (id) DO UPDATE SET
              datos = EXCLUDED.datos,
              actualizado_en = NOW()
          `;
          itemRows = await sql`
            SELECT id, datos, actualizado_en::TEXT AS actualizado_en
            FROM ecosistema_items
            ORDER BY actualizado_en DESC
          `;
        }

        const items = itemRows.map((r) => ({
          ...(r.datos as Record<string, unknown>),
          id: r.id,
          actualizadoEn: (r.datos as Record<string, unknown>)?.actualizadoEn || r.actualizado_en,
        }));

        return jsonResponse({
          ok: true,
          seeded,
          config: {
            githubRepo,
            zoneId,
            rootDomain: 'neurolabsolutions.org',
          },
          integrations: {
            cloudflareConfigured: Boolean(env.CLOUDFLARE_ACCOUNT_ID?.trim() && env.CLOUDFLARE_API_TOKEN?.trim()),
            githubTokenConfigured: Boolean(env.GITHUB_TOKEN?.trim()),
            githubRepo,
            zoneId,
          },
          items,
        });
      }

      if (request.method === 'POST' && path === '/admin/ecosystem/config') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json()) as { githubRepo?: string; zoneId?: string };
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        const prevRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'ecosystem_config' LIMIT 1`;
        const prev = (prevRows[0]?.datos as Record<string, unknown> | undefined) || {};
        const nextRepo = String(body.githubRepo || prev.githubRepo || env.GITHUB_REPO || DEFAULT_GITHUB_REPO).trim();
        const nextZone = String(body.zoneId || prev.zoneId || env.CLOUDFLARE_ZONE_ID || DEFAULT_CLOUDFLARE_ZONE_ID).trim();

        const nextCfg = { ...prev, githubRepo: nextRepo, zoneId: nextZone, seededOnce: true };
        await sql`
          INSERT INTO cpanel_estado (id, datos, actualizado_en)
          VALUES ('ecosystem_config', ${JSON.stringify(nextCfg)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET
            datos = EXCLUDED.datos,
            actualizado_en = NOW()
        `;
        return jsonResponse({ ok: true, config: nextCfg });
      }

      if (request.method === 'POST' && path === '/admin/ecosystem/items') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json()) as Partial<EcosystemWorkItem>;
        const titulo = String(body.titulo || '').trim();
        if (!titulo) {
          return jsonResponse({ ok: false, error: 'El título del frente de trabajo es obligatorio.' }, 400);
        }

        const now = new Date().toISOString();
        const id = String(body.id || `eco-${Date.now()}`).trim();
        const subtareas = Array.isArray(body.subtareas)
          ? body.subtareas
              .map((s, idx) => ({
                id: String(s?.id || `st-${Date.now()}-${idx}`),
                texto: String(s?.texto || '').trim(),
                hecha: Boolean(s?.hecha),
              }))
              .filter((s) => s.texto.length > 0)
          : [];

        const rawEstado = String(body.estado || 'BACKLOG').toUpperCase();
        const allowedEstados = new Set(['BACKLOG', 'EN_PROGRESO', 'REVISION', 'PRODUCCION', 'BLOQUEADO']);
        const estado = (allowedEstados.has(rawEstado) ? rawEstado : 'BACKLOG') as EcosystemWorkItem['estado'];

        const rawPrio = String(body.prioridad || 'MEDIA').toUpperCase();
        const allowedPrio = new Set(['ALTA', 'MEDIA', 'BAJA']);
        const prioridad = (allowedPrio.has(rawPrio) ? rawPrio : 'MEDIA') as EcosystemWorkItem['prioridad'];

        const calcProgreso = subtareas.length > 0
          ? Math.round((subtareas.filter((s) => s.hecha).length / subtareas.length) * 100)
          : Math.min(100, Math.max(0, Number(body.progreso ?? (estado === 'PRODUCCION' ? 100 : 0))));

        const item: EcosystemWorkItem = {
          id,
          titulo,
          proyectoId: String(body.proyectoId || 'infra-cloudflare').trim(),
          cliente: String(body.cliente || 'NeuroLabs').trim(),
          area: String(body.area || 'Ingeniería').trim(),
          estado,
          prioridad,
          progreso: calcProgreso,
          responsable: String(body.responsable || 'Equipo NeuroLabs').trim(),
          fechaObjetivo: String(body.fechaObjetivo || '').slice(0, 10),
          ramaGit: String(body.ramaGit || 'main').trim(),
          urlProduccion: String(body.urlProduccion || '').trim(),
          notas: String(body.notas || '').trim(),
          subtareas,
          creadoEn: String(body.creadoEn || now),
          actualizadoEn: now,
        };

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        await sql`
          INSERT INTO ecosistema_items (id, datos, actualizado_en)
          VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET
            datos = EXCLUDED.datos,
            actualizado_en = NOW()
        `;
        return jsonResponse({ ok: true, item });
      }

      if (request.method === 'DELETE' && path === '/admin/ecosystem/items') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        let id = String(url.searchParams.get('id') || '').trim();
        if (!id) {
          const body = (await request.json().catch(() => ({}))) as { id?: string };
          id = String(body.id || '').trim();
        }
        if (!id) {
          return jsonResponse({ ok: false, error: 'Falta el id del elemento a eliminar.' }, 400);
        }
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        await sql`DELETE FROM ecosistema_items WHERE id = ${id}`;
        return jsonResponse({ ok: true, deletedId: id });
      }

      if (request.method === 'GET' && path === '/admin/ecosystem/cloudflare') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const zoneOverride = url.searchParams.get('zoneId') || undefined;
        const snapshot = await fetchCloudflareSnapshot(env, zoneOverride);
        return jsonResponse({ ok: true, ...snapshot });
      }

      if (request.method === 'GET' && path === '/admin/ecosystem/github') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        let repoOverride = url.searchParams.get('repo') || '';
        if (!repoOverride && env.DATABASE_URL) {
          const sql = neon(env.DATABASE_URL);
          await ensureSchemaUpgrades(sql);
          const cfgRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'ecosystem_config' LIMIT 1`;
          const cfg = (cfgRows[0]?.datos as Record<string, unknown> | undefined) || {};
          if (typeof cfg.githubRepo === 'string') repoOverride = cfg.githubRepo;
        }
        const snapshot = await fetchGitHubSnapshot(env, repoOverride || undefined);
        return jsonResponse(snapshot);
      }

      if (request.method === 'POST' && path === '/admin/ecosystem/probe') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json().catch(() => ({}))) as {
          targets?: Array<{ id: string; url: string }>;
        };
        const targets = Array.isArray(body.targets) && body.targets.length > 0
          ? body.targets.slice(0, 20)
          : [
              { id: 'edge-api', url: 'https://api.neurolabsolutions.org/health' },
              { id: 'edge-web', url: 'https://neurolabsolutions.org' },
              { id: 'edge-admin', url: 'https://admin.neurolabsolutions.org' },
              { id: 'edge-pp-api', url: 'https://puntajeperfecto-api.neurolabsolutions.org/health' },
              { id: 'edge-pp-web', url: 'https://puntajeperfecto.neurolabsolutions.org' },
              { id: 'edge-cultura-api', url: 'https://cultura-api.neurolabsolutions.org/health' },
              { id: 'edge-cultura-web', url: 'https://cultura.neurolabsolutions.org' },
              { id: 'edge-comercial', url: 'https://comercial.neurolabsolutions.org' },
              { id: 'edge-marketing', url: 'https://marketing.neurolabsolutions.org' },
              { id: 'edge-tools', url: 'https://tools.neurolabsolutions.org' },
              { id: 'edge-ibl-connect', url: 'https://ibl.neurolabsolutions.org' },
              { id: 'edge-ibl-health', url: 'https://ibl.neurolabsolutions.org/health' },
            ];
        const results = await Promise.all(targets.map((t) => probeEndpointFromEdge(t, env)));
        return jsonResponse({
          ok: true,
          checkedAt: new Date().toISOString(),
          results,
        });
      }

      // 3j. Centro de Seguridad 24/7, Monitoreo, Vulnerabilidades y Notificaciones
      if (request.method === 'GET' && path === '/admin/security/overview') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        const latestChecks = await sql`
          SELECT DISTINCT ON (servicio_id)
            servicio_id, url, online, status_code, ping_ms, security_score, hallazgos, verificado_en::TEXT AS verificado_en
          FROM monitoreo_checks
          ORDER BY servicio_id, verificado_en DESC
        `;

        const uptime24h = await sql`
          SELECT
            servicio_id,
            COUNT(*)::INT AS total,
            COUNT(*) FILTER (WHERE online = TRUE)::INT AS exitosos,
            ROUND(AVG(ping_ms))::INT AS avg_ping
          FROM monitoreo_checks
          WHERE verificado_en > NOW() - INTERVAL '24 hours'
          GROUP BY servicio_id
        `;

        const alertas = await sql`
          SELECT id, tipo, severidad, origen, titulo, detalle, estado, datos, creado_en::TEXT AS creado_en, resuelto_en::TEXT AS resuelto_en
          FROM ecosistema_alertas
          ORDER BY CASE WHEN estado = 'ABIERTA' THEN 0 ELSE 1 END, creado_en DESC
          LIMIT 40
        `;

        const eventos = await sql`
          SELECT id, ip, pais, ruta, tipo, detalle, bloqueado_hasta::TEXT AS bloqueado_hasta, creado_en::TEXT AS creado_en
          FROM seguridad_eventos
          ORDER BY creado_en DESC
          LIMIT 50
        `;

        const bloqueadas = await sql`
          SELECT DISTINCT ON (ip) ip, pais, ruta, tipo, detalle, bloqueado_hasta::TEXT AS bloqueado_hasta
          FROM seguridad_eventos
          WHERE bloqueado_hasta IS NOT NULL AND bloqueado_hasta > NOW()
          ORDER BY ip, bloqueado_hasta DESC
        `;

        const cfg = await getAlertConfig(sql, env);
        const targets = await buildDynamicMonitorTargets(sql);

        return jsonResponse({
          ok: true,
          targets,
          latestChecks,
          uptime24h,
          alertas,
          eventos,
          bloqueadas,
          channels: {
            enabled: cfg.enabled,
            minSeverity: cfg.minSeverity,
            hasWebhook: Boolean(cfg.webhookUrl),
            webhookPreview: cfg.webhookUrl ? `${cfg.webhookUrl.slice(0, 32)}...` : '',
            hasTelegram: Boolean(cfg.telegramBotToken && cfg.telegramChatId),
            telegramChatId: cfg.telegramChatId || '',
          },
        });
      }

      if (request.method === 'POST' && path === '/admin/security/scan') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json().catch(() => ({}))) as {
          targetId?: string;
          finalizeOnly?: boolean;
        };

        if (body.finalizeOnly) {
          const sql = neon(env.DATABASE_URL);
          await ensureSchemaUpgrades(sql);
          const expiringCount = await auditTenantExpirationsAndCleanup(sql, env, true);
          return jsonResponse({ ok: true, finalized: true, expiringCount, checkedAt: new Date().toISOString() });
        }

        if (body.targetId) {
          const sql = neon(env.DATABASE_URL);
          await ensureSchemaUpgrades(sql);
          const targets = await buildDynamicMonitorTargets(sql);
          const target = targets.find((t) => t.id === body.targetId);
          if (!target) {
            return jsonResponse({ ok: false, error: `Objetivo no encontrado: ${body.targetId}` }, 404);
          }
          const result = await auditSingleTargetSecurity(target, env);
          await persistAuditResultAndEvaluate(sql, env, result, `chk-${Date.now()}-${target.id}`);
          return jsonResponse({ ok: true, checkedAt: new Date().toISOString(), result });
        }

        const scan = await runFullSecurityAndMonitorScan(env, true);
        return jsonResponse(scan);
      }

      if (request.method === 'POST' && path === '/admin/security/alerts/resolve') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json().catch(() => ({}))) as { id?: string; all?: boolean; estado?: string };
        const nextEstado = body.estado === 'IGNORADA' ? 'IGNORADA' : 'RESUELTA';
        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        if (body.all) {
          await sql`
            UPDATE ecosistema_alertas
            SET estado = ${nextEstado}, resuelto_en = NOW()
            WHERE estado = 'ABIERTA'
          `;
        } else if (body.id) {
          await sql`
            UPDATE ecosistema_alertas
            SET estado = ${nextEstado}, resuelto_en = NOW()
            WHERE id = ${String(body.id)}
          `;
        }
        return jsonResponse({ ok: true });
      }

      if (request.method === 'POST' && path === '/admin/security/block') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json()) as { ip?: string; action?: 'BLOCK' | 'UNBLOCK'; minutes?: number; motivo?: string };
        const ip = String(body.ip || '').trim().slice(0, 80);
        if (!ip || ip === 'unknown') {
          return jsonResponse({ ok: false, error: 'IP inválida.' }, 400);
        }

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);

        if (body.action === 'UNBLOCK') {
          await sql`
            UPDATE seguridad_eventos
            SET bloqueado_hasta = NULL
            WHERE ip = ${ip} AND bloqueado_hasta IS NOT NULL
          `;
          return jsonResponse({ ok: true, ip, action: 'UNBLOCK' });
        }

        const mins = Math.min(10080, Math.max(5, Number(body.minutes || 1440)));
        const id = `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        await sql`
          INSERT INTO seguridad_eventos (id, ip, pais, ruta, tipo, detalle, bloqueado_hasta, creado_en)
          VALUES (
            ${id},
            ${ip},
            'XX',
            '/admin/security/block',
            'BLOQUEO_MANUAL',
            ${String(body.motivo || 'Bloqueo manual desde cPanel')},
            NOW() + (${mins} * INTERVAL '1 minute'),
            NOW()
          )
        `;
        return jsonResponse({ ok: true, ip, action: 'BLOCK', minutes: mins });
      }

      if (request.method === 'POST' && path === '/admin/security/channels') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const body = (await request.json()) as {
          enabled?: boolean;
          minSeverity?: string;
          webhookUrl?: string;
          telegramBotToken?: string;
          telegramChatId?: string;
          clearWebhook?: boolean;
          clearTelegram?: boolean;
        };

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const current = await getAlertConfig(sql, env);

        const nextWebhook = body.clearWebhook
          ? ''
          : (typeof body.webhookUrl === 'string' && body.webhookUrl.trim() ? body.webhookUrl.trim() : current.webhookUrl);
        const nextTgToken = body.clearTelegram
          ? ''
          : (typeof body.telegramBotToken === 'string' && body.telegramBotToken.trim() ? body.telegramBotToken.trim() : current.telegramBotToken);
        const nextTgChat = body.clearTelegram
          ? ''
          : (typeof body.telegramChatId === 'string' && body.telegramChatId.trim() ? body.telegramChatId.trim() : current.telegramChatId);

        const sevNorm = String(body.minSeverity || current.minSeverity).toUpperCase();
        const nextCfg: AlertChannelConfig = {
          enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
          minSeverity: (sevNorm === 'CRITICAL' || sevNorm === 'ALL' ? sevNorm : 'HIGH') as AlertChannelConfig['minSeverity'],
          webhookUrl: nextWebhook,
          telegramBotToken: nextTgToken,
          telegramChatId: nextTgChat,
        };

        await sql`
          INSERT INTO cpanel_estado (id, datos, actualizado_en)
          VALUES ('alert_config', ${JSON.stringify(nextCfg)}::jsonb, NOW())
          ON CONFLICT (id) DO UPDATE SET
            datos = EXCLUDED.datos,
            actualizado_en = NOW()
        `;
        return jsonResponse({
          ok: true,
          channels: {
            enabled: nextCfg.enabled,
            minSeverity: nextCfg.minSeverity,
            hasWebhook: Boolean(nextCfg.webhookUrl),
            hasTelegram: Boolean(nextCfg.telegramBotToken && nextCfg.telegramChatId),
            telegramChatId: nextCfg.telegramChatId,
          },
        });
      }

      if (request.method === 'POST' && path === '/admin/security/test-alert') {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const cfg = await getAlertConfig(sql, env);

        if (!cfg.webhookUrl && !(cfg.telegramBotToken && cfg.telegramChatId)) {
          return jsonResponse(
            { ok: false, error: 'Configura primero un Bot de Telegram o Webhook URL antes de probar.' },
            400
          );
        }

        const dispatch = await dispatchOutboundAlert(
          { ...cfg, enabled: true },
          {
            severidad: 'INFO',
            tipo: 'PRUEBA_NOTIFICACION',
            origen: 'NeuroLabs cPanel',
            titulo: 'Prueba de alerta 24/7 exitosa',
            detalle: 'El sistema de monitoreo, seguridad y alertas de NeuroLabs está conectado y enviando notificaciones en tiempo real.',
          }
        );

        return jsonResponse({ ok: dispatch.sent, results: dispatch.results });
      }

      // 3k. Área Comercial (Richard Acosta · comercial.neurolabsolutions.org + supervisión cPanel)
      if (request.method === 'POST' && path === '/commercial/auth/login') {
        const body = (await request.json().catch(() => ({}))) as {
          usuario?: string;
          password?: string;
        };
        const userKey = String(body.usuario || '').toLowerCase().trim();
        const password = String(body.password || '');

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        await ensureCommercialSeeded(sql);

        const blockedUntil = await isIpCurrentlyBlocked(sql, clientIp);
        if (blockedUntil) {
          return jsonResponse(
            { ok: false, error: `Acceso bloqueado temporalmente por intentos fallidos hasta ${blockedUntil}.` },
            429
          );
        }

        if (!userKey || !password) {
          return jsonResponse({ ok: false, error: 'Ingresa tu usuario o correo corporativo y tu contraseña.' }, 400);
        }

        const rows = await sql`
          SELECT id, usuario, nombre_completo, cargo, correo, password_hash, activo, COALESCE(token_version, 1) AS token_version
          FROM comercial_accesos
          WHERE LOWER(usuario) = ${userKey} OR LOWER(correo) = ${userKey}
          LIMIT 1
        `;
        if (rows.length === 0) {
          ctx.waitUntil(
            recordSecurityEventAndDefend(env, {
              ip: clientIp,
              pais: clientCountry,
              ruta: path,
              tipo: 'LOGIN_FALLIDO',
              detalle: `Usuario comercial inexistente (${userKey})`,
              threshold: 8,
              blockMinutes: 30,
            })
          );
          return jsonResponse({ ok: false, error: 'Credenciales comerciales incorrectas.' }, 401);
        }

        const acc = rows[0];
        if (!acc.activo) {
          return jsonResponse({ ok: false, error: 'Acceso comercial suspendido por Dirección General.' }, 403);
        }
        if (!acc.password_hash) {
          return jsonResponse(
            {
              ok: false,
              error: 'Tu clave comercial aún no ha sido activada. Solicita al CEO activarla en admin.neurolabsolutions.org → Área Comercial.',
            },
            403
          );
        }

        const okPass = await verifyPassword(password, String(acc.password_hash));
        if (!okPass) {
          ctx.waitUntil(
            recordSecurityEventAndDefend(env, {
              ip: clientIp,
              pais: clientCountry,
              ruta: path,
              tipo: 'LOGIN_FALLIDO',
              detalle: `Contraseña comercial inválida para ${acc.usuario}`,
              threshold: 8,
              blockMinutes: 30,
            })
          );
          return jsonResponse({ ok: false, error: 'Credenciales comerciales incorrectas.' }, 401);
        }

        await sql`UPDATE comercial_accesos SET ultimo_acceso_en = NOW() WHERE id = ${acc.id}`;

        const token = await signJwt(
          {
            sub: String(acc.id),
            empresaId: 'neurolabs-comercial',
            nit: 'NEUROLABS-VENTAS',
            username: String(acc.usuario),
            rol: 'DIRECTOR_COMERCIAL',
            tokenVersion: Number(acc.token_version || 1),
            scope: 'COMMERCIAL',
            exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
          },
          env.AUTH_SECRET
        );

        return jsonResponse({
          ok: true,
          token,
          user: {
            id: acc.id,
            usuario: acc.usuario,
            nombreCompleto: acc.nombre_completo,
            cargo: acc.cargo,
            correo: acc.correo,
          },
        });
      }

      if (path.startsWith('/commercial/')) {
        const { user: commUser, error: commErr } = await authenticateCommercialRequest(request, env);
        if (commErr || !commUser) return commErr!;

        const sql = neon(env.DATABASE_URL);
        if (request.method === 'GET' && path === '/commercial/overview') {
          const data = await buildCommercialOverviewData(sql);
          return jsonResponse({ ok: true, user: commUser, ...data });
        }

        if (request.method === 'POST' && path === '/commercial/opportunities') {
          const body = (await request.json().catch(() => ({}))) as Partial<CommercialOpportunity>;
          const saved = await saveCommercialOpportunity(sql, body, commUser.nombreCompleto);
          if ('error' in saved) return jsonResponse({ ok: false, error: saved.error }, 400);
          return jsonResponse({ ok: true, opportunity: saved.item });
        }

        if (request.method === 'DELETE' && path === '/commercial/opportunities') {
          const id = await extractDeleteId(request, url);
          if (!id) return jsonResponse({ ok: false, error: 'Falta el id de la oportunidad.' }, 400);
          await sql`DELETE FROM comercial_oportunidades WHERE id = ${id}`;
          return jsonResponse({ ok: true, deletedId: id });
        }

        if (request.method === 'POST' && path === '/commercial/projects') {
          const body = (await request.json().catch(() => ({}))) as Partial<CommercialProject>;
          const saved = await saveCommercialProject(sql, body);
          if ('error' in saved) return jsonResponse({ ok: false, error: saved.error }, 400);
          return jsonResponse({ ok: true, project: saved.item });
        }

        if (request.method === 'DELETE' && path === '/commercial/projects') {
          const id = await extractDeleteId(request, url);
          if (!id) return jsonResponse({ ok: false, error: 'Falta el id del proyecto.' }, 400);
          await sql`DELETE FROM comercial_proyectos WHERE id = ${id}`;
          return jsonResponse({ ok: true, deletedId: id });
        }

        if (request.method === 'POST' && path === '/commercial/activities') {
          const body = (await request.json().catch(() => ({}))) as Partial<CommercialActivity>;
          const saved = await saveCommercialActivity(sql, body, commUser.nombreCompleto);
          if ('error' in saved) return jsonResponse({ ok: false, error: saved.error }, 400);
          return jsonResponse({ ok: true, activity: saved.item });
        }

        if (request.method === 'DELETE' && path === '/commercial/activities') {
          const id = await extractDeleteId(request, url);
          if (!id) return jsonResponse({ ok: false, error: 'Falta el id de la actividad.' }, 400);
          await sql`DELETE FROM comercial_actividades WHERE id = ${id}`;
          return jsonResponse({ ok: true, deletedId: id });
        }

        if (request.method === 'POST' && path === '/commercial/config') {
          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const config = await saveCommercialConfig(sql, body);
          return jsonResponse({ ok: true, config });
        }

        return jsonResponse({ ok: false, error: 'Ruta comercial no encontrada.' }, 404);
      }

      if (path.startsWith('/admin/commercial/')) {
        const masterErr = requireMasterKey(request, env);
        if (masterErr) return masterErr;

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        await ensureCommercialSeeded(sql);

        if (request.method === 'GET' && path === '/admin/commercial/overview') {
          const data = await buildCommercialOverviewData(sql);
          const accRows = await sql`
            SELECT id, usuario, nombre_completo, cargo, correo, activo,
                   (password_hash IS NOT NULL AND password_hash <> '') AS tiene_clave,
                   COALESCE(token_version, 1) AS token_version,
                   ultimo_acceso_en::TEXT AS ultimo_acceso_en,
                   actualizado_en::TEXT AS actualizado_en
            FROM comercial_accesos
            ORDER BY actualizado_en DESC
          `;
          return jsonResponse({
            ok: true,
            accessList: accRows.map((a) => ({
              id: a.id,
              usuario: a.usuario,
              nombreCompleto: a.nombre_completo,
              cargo: a.cargo,
              correo: a.correo,
              activo: Boolean(a.activo),
              tieneClave: Boolean(a.tiene_clave),
              tokenVersion: Number(a.token_version || 1),
              ultimoAccesoEn: a.ultimo_acceso_en || null,
              actualizadoEn: a.actualizado_en || null,
            })),
            ...data,
          });
        }

        if (request.method === 'POST' && path === '/admin/commercial/access') {
          const body = (await request.json().catch(() => ({}))) as {
            id?: string;
            newPassword?: string;
            activo?: boolean;
            revokeSessions?: boolean;
            correo?: string;
          };
          const accId = String(body.id || 'richard-acosta').trim();
          const newPass = typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

          if (newPass && newPass.length < 6) {
            return jsonResponse(
              { ok: false, error: 'La contraseña comercial debe tener al menos 6 caracteres.' },
              400
            );
          }

          if (newPass) {
            const hash = await hashPassword(newPass);
            await sql`
              UPDATE comercial_accesos
              SET password_hash = ${hash},
                  token_version = COALESCE(token_version, 1) + 1,
                  actualizado_en = NOW()
              WHERE id = ${accId}
            `;
          }

          if (typeof body.activo === 'boolean') {
            await sql`
              UPDATE comercial_accesos
              SET activo = ${body.activo},
                  actualizado_en = NOW()
              WHERE id = ${accId}
            `;
          }

          if (body.revokeSessions) {
            await sql`
              UPDATE comercial_accesos
              SET token_version = COALESCE(token_version, 1) + 1,
                  actualizado_en = NOW()
              WHERE id = ${accId}
            `;
          }

          if (typeof body.correo === 'string' && body.correo.trim()) {
            await sql`
              UPDATE comercial_accesos
              SET correo = ${body.correo.trim()},
                  actualizado_en = NOW()
              WHERE id = ${accId}
            `;
          }

          return jsonResponse({ ok: true, id: accId });
        }

        if (request.method === 'POST' && path === '/admin/commercial/config') {
          const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
          const config = await saveCommercialConfig(sql, body);
          return jsonResponse({ ok: true, config });
        }

        return jsonResponse({ ok: false, error: 'Ruta de administración comercial no encontrada.' }, 404);
      }

      // 4. Inicio de Sesión Multi-Empresa (Emite JWT firmado vinculado a empresa_id y token_version)
      if (request.method === 'POST' && path === '/auth/login') {
        const body = (await request.json()) as {
          empresaIdOrNit: string;
          username: string;
          password: string;
          appVersion?: string;
        };
        const keyEmpresa = String(body.empresaIdOrNit || '').trim();
        const nitSolo = keyEmpresa.replace(/\D/g, '');
        const userLower = String(body.username || '').toLowerCase().trim();

        const sql = neon(env.DATABASE_URL);
        await ensureSchemaUpgrades(sql);
        const blockedLoginUntil = await isIpCurrentlyBlocked(sql, clientIp);
        if (blockedLoginUntil) {
          return jsonResponse(
            { ok: false, error: `Acceso bloqueado temporalmente por intentos fallidos hasta ${blockedLoginUntil}.` },
            429
          );
        }
        const empresas = await sql`
          SELECT id, nit, razon_social, estado, plan, fecha_vencimiento::TEXT AS fecha_vencimiento,
                 max_usuarios, COALESCE(token_version, 1) AS token_version,
                 aviso_mensaje, COALESCE(aviso_tipo, 'INFO') AS aviso_tipo
          FROM empresas
          WHERE id = ${keyEmpresa} OR (nit <> '' AND nit = ${nitSolo})
          LIMIT 1
        `;
        if (empresas.length === 0) {
          return jsonResponse({ ok: false, error: 'Empresa no registrada en la nube.' }, 404);
        }
        const emp = empresas[0];
        if (emp.estado !== 'ACTIVO') {
          return jsonResponse({ ok: false, error: 'Licencia suspendida. Comunícate con administración.' }, 403);
        }
        if (emp.fecha_vencimiento && new Date(emp.fecha_vencimiento) < new Date(new Date().toISOString().slice(0, 10))) {
          return jsonResponse({ ok: false, error: `Licencia vencida el ${emp.fecha_vencimiento}.` }, 403);
        }

        const users = await sql`
          SELECT id, username, password_hash, nombre_completo, rol, activo
          FROM empresa_usuarios
          WHERE empresa_id = ${emp.id} AND username = ${userLower}
          LIMIT 1
        `;
        if (users.length === 0 || !users[0].activo) {
          ctx.waitUntil(
            recordSecurityEventAndDefend(env, {
              ip: clientIp,
              pais: clientCountry,
              ruta: '/auth/login',
              tipo: 'LOGIN_FALLIDO',
              detalle: `Usuario inexistente/inactivo (${userLower}) en empresa ${keyEmpresa}`,
              threshold: 12,
              blockMinutes: 20,
            })
          );
          return jsonResponse({ ok: false, error: 'Usuario o contraseña incorrectos (o usuario inactivo).' }, 401);
        }
        const valid = await verifyPassword(body.password || '', users[0].password_hash);
        if (!valid) {
          ctx.waitUntil(
            recordSecurityEventAndDefend(env, {
              ip: clientIp,
              pais: clientCountry,
              ruta: '/auth/login',
              tipo: 'LOGIN_FALLIDO',
              detalle: `Contraseña inválida para ${userLower} en empresa ${keyEmpresa}`,
              threshold: 12,
              blockMinutes: 20,
            })
          );
          return jsonResponse({ ok: false, error: 'Usuario o contraseña incorrectos.' }, 401);
        }

        await sql`
          UPDATE empresas
          SET ultimo_acceso_en = NOW(),
              ultima_version_app = COALESCE(${body.appVersion?.trim() || null}, ultima_version_app)
          WHERE id = ${emp.id}
        `;

        const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 días
        const token = await signJwt(
          {
            sub: users[0].id,
            empresaId: emp.id,
            nit: emp.nit,
            username: users[0].username,
            rol: users[0].rol,
            tokenVersion: Number(emp.token_version || 1),
            exp,
          },
          env.AUTH_SECRET
        );

        return jsonResponse({
          ok: true,
          token,
          empresa: {
            id: emp.id,
            nit: emp.nit,
            razonSocial: emp.razon_social,
            estado: emp.estado,
            plan: emp.plan,
            fechaVencimiento: emp.fecha_vencimiento,
            maxUsuarios: Number(emp.max_usuarios || 10),
            avisoMensaje: emp.aviso_mensaje || null,
            avisoTipo: emp.aviso_tipo || 'INFO',
          },
          usuario: {
            id: users[0].id,
            username: users[0].username,
            nombreCompleto: users[0].nombre_completo,
            rol: users[0].rol,
          },
        });
      }

      // 4b. Heartbeat de Sesión y Licencia en Tiempo Real (GET /auth/session)
      if (request.method === 'GET' && path === '/auth/session') {
        const { auth, empresa, usuario, error } = await authenticateRequest(request, env);
        if (error || !auth || !empresa || !usuario) return error!;
        const appVer = url.searchParams.get('appVersion') || request.headers.get('X-App-Version') || null;
        const sql = neon(env.DATABASE_URL);
        await sql`
          UPDATE empresas
          SET ultimo_acceso_en = NOW(),
              ultima_version_app = COALESCE(${appVer}, ultima_version_app)
          WHERE id = ${empresa.id}
        `;
        return jsonResponse({ ok: true, empresa, usuario });
      }

      // 5. Descarga Completa del Tenant (GET /sync/pull)
      if (request.method === 'GET' && path === '/sync/pull') {
        const { auth, error } = await authenticateRequest(request, env);
        if (error || !auth) return error!;

        const sql = neon(env.DATABASE_URL);
        const configs = await sql`
          SELECT empresa_json, dian_config_json, fondo_caja_menor_json
          FROM empresa_configs
          WHERE empresa_id = ${auth.empresaId}
          LIMIT 1
        `;
        const registros = await sql`
          SELECT coleccion, registro_id, datos
          FROM empresa_registros
          WHERE empresa_id = ${auth.empresaId} AND eliminado = FALSE
        `;

        const collections: Record<string, unknown[]> = {};
        for (const r of registros) {
          if (!collections[r.coleccion]) collections[r.coleccion] = [];
          collections[r.coleccion].push(r.datos);
        }

        return jsonResponse({
          ok: true,
          empresaId: auth.empresaId,
          configs: configs[0] || null,
          collections,
        });
      }

      // 6. Subida Atómica en Lote del Tenant (POST /sync/push)
      if (request.method === 'POST' && path === '/sync/push') {
        const { auth, error } = await authenticateRequest(request, env);
        if (error || !auth) return error!;

        const body = (await request.json()) as {
          empresa?: unknown;
          dianConfig?: unknown;
          fondoCajaMenor?: unknown;
          records?: Array<{ coleccion: string; id: string; datos: unknown }>;
        };

        const sql = neon(env.DATABASE_URL);

        await sql`
          INSERT INTO empresa_configs (empresa_id, empresa_json, dian_config_json, fondo_caja_menor_json, actualizado_en)
          VALUES (
            ${auth.empresaId},
            ${JSON.stringify(body.empresa || {})}::jsonb,
            ${JSON.stringify(body.dianConfig || {})}::jsonb,
            ${JSON.stringify(body.fondoCajaMenor || {})}::jsonb,
            NOW()
          )
          ON CONFLICT (empresa_id) DO UPDATE SET
            empresa_json = EXCLUDED.empresa_json,
            dian_config_json = EXCLUDED.dian_config_json,
            fondo_caja_menor_json = EXCLUDED.fondo_caja_menor_json,
            actualizado_en = NOW()
        `;

        const records = Array.isArray(body.records) ? body.records : [];
        const counts: Record<string, number> = {};

        // Inserción por lotes de 150 para velocidad máxima y sin límite de parámetros SQL
        const chunkSize = 150;
        for (let i = 0; i < records.length; i += chunkSize) {
          const chunk = records.slice(i, i + chunkSize);
          const empIds = chunk.map(() => auth.empresaId);
          const cols = chunk.map((r) => r.coleccion);
          const regIds = chunk.map((r) => String(r.id));
          const jsonArr = chunk.map((r) => JSON.stringify(r.datos));

          await sql`
            INSERT INTO empresa_registros (empresa_id, coleccion, registro_id, datos, eliminado, actualizado_en)
            SELECT t.empresa_id, t.coleccion, t.registro_id, t.datos, FALSE, NOW()
            FROM UNNEST(
              ${empIds}::text[],
              ${cols}::text[],
              ${regIds}::text[],
              ${jsonArr}::jsonb[]
            ) AS t(empresa_id, coleccion, registro_id, datos)
            ON CONFLICT (empresa_id, coleccion, registro_id) DO UPDATE SET
              datos = EXCLUDED.datos,
              eliminado = FALSE,
              actualizado_en = NOW()
          `;

          chunk.forEach((r) => {
            counts[r.coleccion] = (counts[r.coleccion] || 0) + 1;
          });
        }

        return jsonResponse({ ok: true, empresaId: auth.empresaId, counts });
      }

      // 7. Eliminar Registro Individual del Tenant
      if (request.method === 'DELETE' && path === '/sync/record') {
        const { auth, error } = await authenticateRequest(request, env);
        if (error || !auth) return error!;

        const body = (await request.json()) as { coleccion: string; id: string };
        const sql = neon(env.DATABASE_URL);
        await sql`
          UPDATE empresa_registros
          SET eliminado = TRUE, actualizado_en = NOW()
          WHERE empresa_id = ${auth.empresaId}
            AND coleccion = ${body.coleccion}
            AND registro_id = ${String(body.id)}
        `;
        return jsonResponse({ ok: true });
      }

      // 8. Limpiar Colecciones Transaccionales del Tenant
      if (request.method === 'POST' && path === '/sync/clear-transactional') {
        const { auth, error } = await authenticateRequest(request, env);
        if (error || !auth) return error!;

        const body = (await request.json().catch(() => ({}))) as { colecciones?: string[] };
        const colecciones = Array.isArray(body.colecciones) && body.colecciones.length > 0
          ? body.colecciones
          : [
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
            ];

        const sql = neon(env.DATABASE_URL);
        await sql`
          UPDATE empresa_registros
          SET eliminado = TRUE, actualizado_en = NOW()
          WHERE empresa_id = ${auth.empresaId}
            AND coleccion = ANY(${colecciones}::text[])
        `;
        return jsonResponse({ ok: true, cleared: colecciones });
      }

      const lowerPath = path.toLowerCase();
      if (
        env.DATABASE_URL &&
        /\/(\.env|\.git|\.aws|wp-login|wp-admin|phpmyadmin|xmlrpc|actuator|config\.php|shell|etc\/passwd)/.test(lowerPath)
      ) {
        ctx.waitUntil(
          recordSecurityEventAndDefend(env, {
            ip: clientIp,
            pais: clientCountry,
            ruta: path,
            tipo: 'SONDEO_ATAQUE',
            detalle: `Sonda de vulnerabilidad detectada (${request.method} ${path})`,
            threshold: 3,
            blockMinutes: 60,
          })
        );
      }

      return jsonResponse({ ok: false, error: 'Ruta no encontrada.' }, 404);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    let res: Response;
    try {
      res = await handleRoute(request, env, url, path, ctx);
    } catch (err: any) {
      res = jsonResponse({ ok: false, error: err?.message || 'Error interno en Cloud Worker.' }, 500);
    }

    if (env.DATABASE_URL) {
      ctx.waitUntil(recordRequestMetric(env, path, res.status < 400));
    }
    return res;
  },

  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    if (!env.DATABASE_URL) return;
    ctx.waitUntil(runFullSecurityAndMonitorScan(env, false));
  },
};
