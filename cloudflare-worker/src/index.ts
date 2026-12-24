import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

export interface Env {
  DATABASE_URL: string;
  AUTH_SECRET: string;
  MASTER_ADMIN_KEY: string;
  CLOUDFLARE_ACCOUNT_ID?: string;
  CLOUDFLARE_API_TOKEN?: string;
}

interface JwtPayload {
  sub: string;
  empresaId: string;
  nit: string;
  username: string;
  rol: string;
  tokenVersion: number;
  exp: number;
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
  schemaUpgraded = true;
}

function classifyPath(path: string): string {
  if (path === '/health') return 'health';
  if (path.startsWith('/public')) return 'web';
  if (path.startsWith('/auth')) return 'auth';
  if (path.startsWith('/sync')) return 'sync';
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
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
  if (!payload) return { error: jsonResponse({ ok: false, error: 'Sesión expirada o token inválido.' }, 401) };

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

async function callCloudflareRegistrar(
  env: Env,
  endpointPath: string,
  init: RequestInit = {}
): Promise<Record<string, unknown>> {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    throw new Error('Faltan los secrets CLOUDFLARE_ACCOUNT_ID o CLOUDFLARE_API_TOKEN en el Worker.');
  }
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}${endpointPath}`, {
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
  return (data.result as Record<string, unknown>) || {};
}

async function handleRoute(request: Request, env: Env, url: URL, path: string): Promise<Response> {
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
    let body: { siteId?: string; path?: string; ruta?: string; event?: string; evento?: string; referrer?: string } = {};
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
    if (body.referrer && typeof body.referrer === 'string') {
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
          return jsonResponse({ ok: false, error: 'Usuario o contraseña incorrectos (o usuario inactivo).' }, 401);
        }
        const valid = await verifyPassword(body.password || '', users[0].password_hash);
        if (!valid) {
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
      res = await handleRoute(request, env, url, path);
    } catch (err: any) {
      res = jsonResponse({ ok: false, error: err?.message || 'Error interno en Cloud Worker.' }, 500);
    }

    if (env.DATABASE_URL) {
      ctx.waitUntil(recordRequestMetric(env, path, res.status < 400));
    }
    return res;
  },
};
