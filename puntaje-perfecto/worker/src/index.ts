export interface Env {
  DB: D1Database;
  AUTH_SECRET: string;
}

type Role = 'admin' | 'tutor' | 'estudiante';

interface AuthUser {
  id: number;
  nombre_completo: string;
  documento: string;
  email: string;
  telefono: string;
  colegio: string;
  grado: string;
  especialidad: string;
  rol: Role;
  estado: 'activo' | 'inactivo';
  foto_url: string;
  token_version: number;
}

interface JwtPayload {
  sub: number;
  email: string;
  rol: Role;
  tv: number;
  exp: number;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Master-Key',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...CORS_HEADERS,
    },
  });
}

function errJson(error: string, status = 400): Response {
  return json({ ok: false, error }, status);
}

// ---------- Crypto (PBKDF2-SHA256 + JWT HS256) ----------
function toBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 },
    key,
    256
  );
  return `pbkdf2$100000$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    expected.length * 8
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

async function signJwt(payload: JwtPayload, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const header = toBase64Url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = toBase64Url(enc.encode(JSON.stringify(payload)));
  const data = `${header}.${body}`;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return `${data}.${toBase64Url(sig)}`;
}

async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const enc = new TextEncoder();
    const data = `${parts[0]}.${parts[1]}`;
    const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(parts[2]), enc.encode(data));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1]))) as JwtPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function requireAuth(request: Request, env: Env): Promise<{ user: AuthUser } | Response> {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return errJson('Sesión requerida.', 401);

  const payload = await verifyJwt(token, env.AUTH_SECRET);
  if (!payload) return errJson('Sesión expirada o inválida.', 401);

  const row = await env.DB.prepare(
    'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, rol, estado, foto_url, token_version FROM users WHERE id = ?'
  )
    .bind(payload.sub)
    .first<AuthUser>();

  if (!row) return errJson('Usuario no encontrado.', 401);
  if (row.estado !== 'activo') return errJson('Tu acceso se encuentra suspendido por dirección académica.', 403);
  if (row.token_version !== payload.tv) return errJson('Tu sesión fue cerrada. Inicia sesión nuevamente.', 401);
  return { user: row };
}

function requireRole(user: AuthUser, roles: Role[]): Response | null {
  if (!roles.includes(user.rol)) {
    return errJson('No tienes permisos para esta operación.', 403);
  }
  return null;
}

async function parseBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    return {} as T;
  }
}

const ICFES_WEIGHTS: Record<string, number> = {
  lectura: 3,
  matematicas: 3,
  matematica: 3,
  sociales: 3,
  ciencias: 3,
  ingles: 1,
  general: 3,
};

function sanitizeModule(mod: string | undefined): string {
  const clean = String(mod || 'general').toLowerCase().trim();
  const allowed = ['matematicas', 'lectura', 'ciencias', 'sociales', 'ingles', 'general'];
  return allowed.includes(clean) ? clean : 'general';
}

function recordApiMetric(env: Env, path: string) {
  const cat =
    path === '/health'
      ? 'health'
      : path.startsWith('/public')
        ? 'public'
        : path.startsWith('/auth')
          ? 'auth'
          : path.startsWith('/quizzes') || path.startsWith('/results')
            ? 'quizzes'
            : path.startsWith('/live')
              ? 'live'
              : 'core';
  return env.DB.prepare(
    `INSERT INTO api_metricas_diarias (fecha, categoria, peticiones)
     VALUES (date('now'), ?, 1)
     ON CONFLICT(fecha, categoria) DO UPDATE SET peticiones = peticiones + 1`
  )
    .bind(cat)
    .run()
    .catch(() => {});
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    ctx.waitUntil(recordApiMetric(env, path));

    try {
      // 1. Health check
      if (request.method === 'GET' && path === '/health') {
        const t0 = Date.now();
        await env.DB.prepare('SELECT 1 AS ok').first();
        return json({
          ok: true,
          status: 'UP',
          service: 'puntajeperfecto-api',
          database: 'cloudflare-d1',
          pingMs: Date.now() - t0,
          timestamp: new Date().toISOString(),
        });
      }

      // 2. Public summary (landing stats + first-time setup check + active tutors showcase)
      if (request.method === 'GET' && path === '/public/summary') {
        const [est, tut, qz, rec, adm, live, cfg, tutorsRes] = await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE rol = 'estudiante' AND estado = 'activo'").first<{ c: number }>(),
          env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE rol = 'tutor' AND estado = 'activo'").first<{ c: number }>(),
          env.DB.prepare('SELECT COUNT(*) AS c FROM quizzes WHERE activo = 1').first<{ c: number }>(),
          env.DB.prepare('SELECT COUNT(*) AS c FROM recursos').first<{ c: number }>(),
          env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE rol = 'admin'").first<{ c: number }>(),
          env.DB.prepare("SELECT id, titulo, materia, tipo_stream FROM clases_vivo WHERE estado = 'activo' ORDER BY id DESC LIMIT 1").first(),
          env.DB.prepare("SELECT valor FROM app_config WHERE clave = 'acerca_de'").first<{ valor: string }>(),
          env.DB.prepare(
            "SELECT id, nombre_completo, especialidad, foto_url FROM users WHERE rol = 'tutor' AND estado = 'activo' ORDER BY especialidad ASC, nombre_completo ASC LIMIT 16"
          ).all(),
        ]);
        return json({
          ok: true,
          totalEstudiantes: Number(est?.c || 0),
          totalTutores: Number(tut?.c || 0),
          totalQuizzes: Number(qz?.c || 0),
          totalRecursos: Number(rec?.c || 0),
          hasAdmin: Number(adm?.c || 0) > 0,
          activeLiveClass: live || null,
          acercaDe: cfg?.valor || '',
          tutors: tutorsRes.results || [],
        });
      }

      // 3. One-time Director setup (only allowed when 0 admins exist in DB)
      if (request.method === 'POST' && path === '/auth/bootstrap-director') {
        const existingAdmin = await env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE rol = 'admin'").first<{ c: number }>();
        if (Number(existingAdmin?.c || 0) > 0) {
          return errJson('Ya existe un Director registrado. Inicia sesión con tus credenciales.', 403);
        }
        const body = await parseBody<{ nombre?: string; email?: string; password?: string; telefono?: string }>(request);
        const nombre = String(body.nombre || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (nombre.length < 3 || !email.includes('@') || password.length < 6) {
          return errJson('Ingresa nombre completo, correo válido y contraseña de al menos 6 caracteres.');
        }

        const hash = await hashPassword(password);
        const res = await env.DB.prepare(
          `INSERT INTO users (nombre_completo, email, telefono, password_hash, rol, estado, especialidad)
           VALUES (?, ?, ?, ?, 'admin', 'activo', 'Dirección Académica')`
        )
          .bind(nombre, email, String(body.telefono || '').trim(), hash)
          .run();

        const newId = Number(res.meta.last_row_id);
        const user = await env.DB.prepare(
          'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, rol, estado, foto_url, token_version FROM users WHERE id = ?'
        )
          .bind(newId)
          .first<AuthUser>();

        const token = await signJwt(
          { sub: newId, email, rol: 'admin', tv: 1, exp: Math.floor(Date.now() / 1000) + 7 * 86400 },
          env.AUTH_SECRET
        );
        return json({ ok: true, token, user });
      }

      // 4. Login
      if (request.method === 'POST' && path === '/auth/login') {
        const body = await parseBody<{ email?: string; password?: string }>(request);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !password) return errJson('Ingresa correo y contraseña.');

        const row = await env.DB.prepare(
          'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, password_hash, rol, estado, foto_url, token_version FROM users WHERE lower(email) = ?'
        )
          .bind(email)
          .first<AuthUser & { password_hash: string }>();

        if (!row) return errJson('Correo o contraseña incorrectos.', 401);
        const valid = await verifyPassword(password, row.password_hash);
        if (!valid) return errJson('Correo o contraseña incorrectos.', 401);
        if (row.estado !== 'activo') {
          return errJson('Tu cuenta se encuentra inactiva. Contacta a Dirección Académica.', 403);
        }

        const { password_hash: _ph, ...user } = row;
        const token = await signJwt(
          { sub: user.id, email: user.email, rol: user.rol, tv: user.token_version, exp: Math.floor(Date.now() / 1000) + 7 * 86400 },
          env.AUTH_SECRET
        );
        return json({ ok: true, token, user });
      }

      // ----- All routes below require authenticated JWT -----
      const authRes = await requireAuth(request, env);
      if (authRes instanceof Response) return authRes;
      const { user } = authRes;

      // 5. Current session & profile update
      if (request.method === 'GET' && path === '/auth/me') {
        const cfg = await env.DB.prepare("SELECT valor FROM app_config WHERE clave = 'acerca_de'").first<{ valor: string }>();
        return json({ ok: true, user, acercaDe: cfg?.valor || '' });
      }

      if (request.method === 'PUT' && path === '/auth/me') {
        const body = await parseBody<{
          nombre_completo?: string;
          telefono?: string;
          colegio?: string;
          grado?: string;
          especialidad?: string;
          foto_url?: string;
          nueva_password?: string;
        }>(request);

        const nombre = String(body.nombre_completo || user.nombre_completo).trim();
        if (nombre.length < 2) return errJson('Nombre inválido.');
        const foto = typeof body.foto_url === 'string' && body.foto_url.length <= 220000 ? body.foto_url : user.foto_url;

        if (body.nueva_password && body.nueva_password.trim().length > 0) {
          if (body.nueva_password.trim().length < 6) return errJson('La contraseña debe tener al menos 6 caracteres.');
          const hash = await hashPassword(body.nueva_password.trim());
          await env.DB.prepare(
            `UPDATE users SET nombre_completo=?, telefono=?, colegio=?, grado=?, especialidad=?, foto_url=?, password_hash=? WHERE id=?`
          )
            .bind(
              nombre,
              String(body.telefono ?? user.telefono).trim(),
              String(body.colegio ?? user.colegio).trim(),
              String(body.grado ?? user.grado).trim(),
              String(body.especialidad ?? user.especialidad).trim(),
              foto,
              hash,
              user.id
            )
            .run();
        } else {
          await env.DB.prepare(
            `UPDATE users SET nombre_completo=?, telefono=?, colegio=?, grado=?, especialidad=?, foto_url=? WHERE id=?`
          )
            .bind(
              nombre,
              String(body.telefono ?? user.telefono).trim(),
              String(body.colegio ?? user.colegio).trim(),
              String(body.grado ?? user.grado).trim(),
              String(body.especialidad ?? user.especialidad).trim(),
              foto,
              user.id
            )
            .run();
        }
        const updated = await env.DB.prepare(
          'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, rol, estado, foto_url, token_version FROM users WHERE id = ?'
        )
          .bind(user.id)
          .first<AuthUser>();
        return json({ ok: true, user: updated });
      }

      // 6. Active time ping (user_ping.php)
      if (request.method === 'POST' && path === '/telemetry/ping') {
        const existing = await env.DB.prepare(
          `SELECT segundos, CAST((julianday('now') - julianday(ultimo_ping)) * 86400 AS INTEGER) AS diff
           FROM tiempo_activo WHERE usuario_id = ? AND fecha = date('now')`
        )
          .bind(user.id)
          .first<{ segundos: number; diff: number }>();

        if (existing) {
          const inc = existing.diff > 0 && existing.diff < 300 ? existing.diff : 30;
          await env.DB.prepare(
            `UPDATE tiempo_activo SET segundos = segundos + ?, ultimo_ping = datetime('now') WHERE usuario_id = ? AND fecha = date('now')`
          )
            .bind(inc, user.id)
            .run();
        } else {
          await env.DB.prepare(
            `INSERT INTO tiempo_activo (usuario_id, fecha, segundos, ultimo_ping) VALUES (?, date('now'), 30, datetime('now'))`
          )
            .bind(user.id)
            .run();
        }
        return json({ ok: true });
      }

      // 7. Users Management (Students, Tutors, Admins)
      if (request.method === 'GET' && path === '/users') {
        const rolFilter = url.searchParams.get('rol') || '';
        if (user.rol === 'estudiante' && rolFilter !== 'tutores_activos') {
          return errJson('Acceso restringido.', 403);
        }
        if (rolFilter === 'tutores_activos') {
          const rows = await env.DB.prepare(
            "SELECT id, nombre_completo, especialidad, foto_url, rol FROM users WHERE rol IN ('tutor','admin') AND estado = 'activo' ORDER BY especialidad ASC, nombre_completo ASC"
          ).all();
          return json({ ok: true, users: rows.results });
        }
        let sql =
          'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, rol, estado, foto_url, fecha_registro FROM users';
        const params: string[] = [];
        if (user.rol === 'tutor') {
          sql += " WHERE rol = 'estudiante'";
        } else if (rolFilter && ['admin', 'tutor', 'estudiante'].includes(rolFilter)) {
          sql += ' WHERE rol = ?';
          params.push(rolFilter);
        }
        sql += ' ORDER BY id DESC';
        const stmt = env.DB.prepare(sql);
        const rows = params.length ? await stmt.bind(...params).all() : await stmt.all();
        return json({ ok: true, users: rows.results });
      }

      if (request.method === 'POST' && path === '/users') {
        const roleErr = requireRole(user, ['admin']);
        if (roleErr) return roleErr;

        const body = await parseBody<{
          nombre_completo?: string;
          documento?: string;
          email?: string;
          telefono?: string;
          colegio?: string;
          grado?: string;
          especialidad?: string;
          foto_url?: string;
          password?: string;
          rol?: Role;
        }>(request);

        const nombre = String(body.nombre_completo || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const documento = String(body.documento || '').trim();
        const password = String(body.password || '');
        const rol: Role = body.rol === 'admin' || body.rol === 'tutor' ? body.rol : 'estudiante';

        if (!nombre || !email.includes('@') || password.length < 6) {
          return errJson('Nombre, correo válido y contraseña (mín. 6 caracteres) son obligatorios.');
        }

        const dup = await env.DB.prepare(
          'SELECT id FROM users WHERE lower(email) = ? OR (? != "" AND documento = ?)'
        )
          .bind(email, documento, documento)
          .first();
        if (dup) return errJson('Ya existe un usuario con ese correo o documento.', 409);

        const hash = await hashPassword(password);
        const ins = await env.DB.prepare(
          `INSERT INTO users (nombre_completo, documento, email, telefono, colegio, grado, especialidad, foto_url, password_hash, rol, estado)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'activo')`
        )
          .bind(
            nombre,
            documento,
            email,
            String(body.telefono || '').trim(),
            String(body.colegio || '').trim(),
            String(body.grado || '11°').trim(),
            String(body.especialidad || '').trim(),
            String(body.foto_url || '').trim(),
            hash,
            rol
          )
          .run();

        const created = await env.DB.prepare(
          'SELECT id, nombre_completo, documento, email, telefono, colegio, grado, especialidad, foto_url, rol, estado, fecha_registro FROM users WHERE id = ?'
        )
          .bind(Number(ins.meta.last_row_id))
          .first();
        return json({ ok: true, user: created }, 201);
      }

      if (request.method === 'POST' && path === '/users/reset-season') {
        const roleErr = requireRole(user, ['admin']);
        if (roleErr) return roleErr;
        const body = await parseBody<{ confirmacion?: string }>(request);
        if (String(body.confirmacion || '').trim() !== 'ELIMINAR TODOS') {
          return errJson('Debes confirmar exactamente escribiendo ELIMINAR TODOS.', 400);
        }
        const countRow = await env.DB.prepare("SELECT COUNT(*) AS c FROM users WHERE rol = 'estudiante'").first<{ c: number }>();
        await env.DB.batch([
          env.DB.prepare("DELETE FROM resultados_quizzes WHERE estudiante_id IN (SELECT id FROM users WHERE rol = 'estudiante')"),
          env.DB.prepare("DELETE FROM video_vistas WHERE usuario_id IN (SELECT id FROM users WHERE rol = 'estudiante')"),
          env.DB.prepare("DELETE FROM recursos_ocultos WHERE estudiante_id IN (SELECT id FROM users WHERE rol = 'estudiante')"),
          env.DB.prepare("DELETE FROM buzon WHERE estudiante_id IN (SELECT id FROM users WHERE rol = 'estudiante')"),
          env.DB.prepare("DELETE FROM tiempo_activo WHERE usuario_id IN (SELECT id FROM users WHERE rol = 'estudiante')"),
          env.DB.prepare("DELETE FROM users WHERE rol = 'estudiante'"),
        ]);
        return json({ ok: true, deleted: Number(countRow?.c || 0) });
      }

      const userMatch = path.match(/^\/users\/(\d+)$/);
      if (userMatch) {
        const roleErr = requireRole(user, ['admin']);
        if (roleErr) return roleErr;
        const targetId = Number(userMatch[1]);

        if (request.method === 'PUT') {
          const existing = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first<AuthUser>();
          if (!existing) return errJson('Usuario no encontrado.', 404);
          const body = await parseBody<{
            nombre_completo?: string;
            documento?: string;
            email?: string;
            telefono?: string;
            colegio?: string;
            grado?: string;
            especialidad?: string;
            foto_url?: string;
            rol?: Role;
            estado?: 'activo' | 'inactivo';
            nueva_password?: string;
          }>(request);

          const nextEstado = body.estado === 'inactivo' ? 'inactivo' : body.estado === 'activo' ? 'activo' : existing.estado;
          const nextRol: Role =
            body.rol && ['admin', 'tutor', 'estudiante'].includes(body.rol) ? body.rol : existing.rol;
          if (targetId === user.id && nextEstado === 'inactivo') {
            return errJson('No puedes desactivar tu propia cuenta en sesión.');
          }
          const bumpTv = nextEstado === 'inactivo' || Boolean(body.nueva_password?.trim()) ? existing.token_version + 1 : existing.token_version;

          if (body.nueva_password && body.nueva_password.trim().length > 0) {
            if (body.nueva_password.trim().length < 6) return errJson('La nueva contraseña debe tener al menos 6 caracteres.');
            const hash = await hashPassword(body.nueva_password.trim());
            await env.DB.prepare(
              `UPDATE users SET nombre_completo=?, documento=?, email=?, telefono=?, colegio=?, grado=?, especialidad=?, foto_url=?, rol=?, estado=?, password_hash=?, token_version=? WHERE id=?`
            )
              .bind(
                String(body.nombre_completo ?? existing.nombre_completo).trim(),
                String(body.documento ?? existing.documento).trim(),
                String(body.email ?? existing.email).trim().toLowerCase(),
                String(body.telefono ?? existing.telefono).trim(),
                String(body.colegio ?? existing.colegio).trim(),
                String(body.grado ?? existing.grado).trim(),
                String(body.especialidad ?? existing.especialidad).trim(),
                String(body.foto_url ?? existing.foto_url ?? '').trim(),
                nextRol,
                nextEstado,
                hash,
                bumpTv,
                targetId
              )
              .run();
          } else {
            await env.DB.prepare(
              `UPDATE users SET nombre_completo=?, documento=?, email=?, telefono=?, colegio=?, grado=?, especialidad=?, foto_url=?, rol=?, estado=?, token_version=? WHERE id=?`
            )
              .bind(
                String(body.nombre_completo ?? existing.nombre_completo).trim(),
                String(body.documento ?? existing.documento).trim(),
                String(body.email ?? existing.email).trim().toLowerCase(),
                String(body.telefono ?? existing.telefono).trim(),
                String(body.colegio ?? existing.colegio).trim(),
                String(body.grado ?? existing.grado).trim(),
                String(body.especialidad ?? existing.especialidad).trim(),
                String(body.foto_url ?? existing.foto_url ?? '').trim(),
                nextRol,
                nextEstado,
                bumpTv,
                targetId
              )
              .run();
          }
          return json({ ok: true });
        }

        if (request.method === 'DELETE') {
          if (targetId === user.id) return errJson('No puedes eliminar tu propio usuario.');
          await env.DB.batch([
            env.DB.prepare('DELETE FROM resultados_quizzes WHERE estudiante_id = ?').bind(targetId),
            env.DB.prepare('DELETE FROM video_vistas WHERE usuario_id = ?').bind(targetId),
            env.DB.prepare('DELETE FROM recursos_ocultos WHERE estudiante_id = ?').bind(targetId),
            env.DB.prepare('DELETE FROM buzon WHERE estudiante_id = ? OR tutor_id = ?').bind(targetId, targetId),
            env.DB.prepare('DELETE FROM tiempo_activo WHERE usuario_id = ?').bind(targetId),
            env.DB.prepare('DELETE FROM users WHERE id = ?').bind(targetId),
          ]);
          return json({ ok: true });
        }
      }

      // 8. Domains & Academic Resources
      if (request.method === 'GET' && path === '/domains') {
        const modulo = url.searchParams.get('modulo');
        const rows = modulo
          ? await env.DB.prepare('SELECT * FROM dominios WHERE modulo_id = ? ORDER BY numero_dominio ASC')
              .bind(sanitizeModule(modulo))
              .all()
          : await env.DB.prepare('SELECT * FROM dominios ORDER BY modulo_id ASC, numero_dominio ASC').all();
        return json({ ok: true, domains: rows.results });
      }

      const domMatch = path.match(/^\/domains\/([a-z]+)\/([1-5])$/);
      if (request.method === 'PUT' && domMatch) {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const modulo = sanitizeModule(domMatch[1]);
        const num = Number(domMatch[2]);
        const body = await parseBody<{ titulo?: string; descripcion?: string; tags?: string }>(request);
        const titulo = String(body.titulo || '').trim();
        if (!titulo) return errJson('El título del dominio es obligatorio.');
        await env.DB.prepare(
          `INSERT INTO dominios (modulo_id, numero_dominio, titulo, descripcion, tags, actualizado_por, fecha_actualizacion)
           VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
           ON CONFLICT(modulo_id, numero_dominio) DO UPDATE SET
             titulo = excluded.titulo,
             descripcion = excluded.descripcion,
             tags = excluded.tags,
             actualizado_por = excluded.actualizado_por,
             fecha_actualizacion = datetime('now')`
        )
          .bind(modulo, num, titulo, String(body.descripcion || '').trim(), String(body.tags || '').trim(), user.id)
          .run();
        return json({ ok: true });
      }

      if (request.method === 'GET' && path === '/resources') {
        const modulo = url.searchParams.get('modulo');
        const dom = Number(url.searchParams.get('dominio') || 0);
        let sql = `SELECT r.*, u.nombre_completo AS autor_nombre,
                   (SELECT COUNT(*) FROM recursos_ocultos ro WHERE ro.recurso_id = r.id AND ro.estudiante_id = 0) AS oculto_todos,
                   (SELECT COUNT(*) FROM recursos_ocultos ro WHERE ro.recurso_id = r.id AND ro.estudiante_id > 0) AS ocultos_count
                   FROM recursos r LEFT JOIN users u ON r.subido_por = u.id WHERE 1=1`;
        const binds: unknown[] = [];
        if (modulo) {
          sql += ' AND r.modulo_id = ?';
          binds.push(sanitizeModule(modulo));
        }
        if (dom > 0) {
          sql += ' AND r.dominio_num = ?';
          binds.push(dom);
        }
        if (user.rol === 'estudiante') {
          sql += ' AND r.id NOT IN (SELECT recurso_id FROM recursos_ocultos WHERE estudiante_id IN (?, 0))';
          binds.push(user.id);
        }
        sql += ' ORDER BY r.id DESC';
        const res = await env.DB.prepare(sql).bind(...binds).all();
        return json({ ok: true, resources: res.results });
      }

      if (request.method === 'POST' && path === '/resources') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const body = await parseBody<{
          titulo?: string;
          tipo?: 'archivo' | 'enlace';
          url_recurso?: string;
          modulo_id?: string;
          dominio_num?: number;
          unidad?: string;
          descargable?: boolean;
          oculto_todos?: boolean;
          estudiantes_ocultos?: number[];
        }>(request);

        const titulo = String(body.titulo || '').trim();
        const urlRes = String(body.url_recurso || '').trim();
        if (!titulo || !urlRes) return errJson('Título y URL/archivo son obligatorios.');
        if (urlRes.length > 1800000) return errJson('Archivo demasiado grande para subida directa; usa enlace externo o PDF ligero.');

        const ins = await env.DB.prepare(
          `INSERT INTO recursos (titulo, tipo, url_recurso, modulo_id, dominio_num, unidad, descargable, subido_por)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(
            titulo,
            body.tipo === 'enlace' ? 'enlace' : 'archivo',
            urlRes,
            sanitizeModule(body.modulo_id),
            Math.max(0, Math.min(5, Number(body.dominio_num || 0))),
            String(body.unidad || 'General').trim(),
            body.descargable === false ? 0 : 1,
            user.id
          )
          .run();
        const newId = Number(ins.meta.last_row_id);
        if (body.oculto_todos) {
          await env.DB.prepare('INSERT OR IGNORE INTO recursos_ocultos (recurso_id, estudiante_id) VALUES (?, 0)').bind(newId).run();
        } else if (Array.isArray(body.estudiantes_ocultos) && body.estudiantes_ocultos.length > 0) {
          const stmts = body.estudiantes_ocultos
            .map((sid) => Number(sid))
            .filter((sid) => sid > 0)
            .map((sid) => env.DB.prepare('INSERT OR IGNORE INTO recursos_ocultos (recurso_id, estudiante_id) VALUES (?, ?)').bind(newId, sid));
          if (stmts.length > 0) await env.DB.batch(stmts);
        }
        return json({ ok: true, id: newId }, 201);
      }

      const resActionMatch = path.match(/^\/resources\/(\d+)(?:\/(visibility))?$/);
      if (resActionMatch) {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const rid = Number(resActionMatch[1]);
        const sub = resActionMatch[2];

        if (!sub && request.method === 'PUT') {
          const existing = await env.DB.prepare('SELECT * FROM recursos WHERE id = ?').bind(rid).first<Record<string, unknown>>();
          if (!existing) return errJson('Material no encontrado.', 404);
          const body = await parseBody<{
            titulo?: string;
            unidad?: string;
            descargable?: boolean;
            modulo_id?: string;
            dominio_num?: number;
          }>(request);
          await env.DB.prepare(
            `UPDATE recursos SET titulo=?, unidad=?, descargable=?, modulo_id=?, dominio_num=? WHERE id=?`
          )
            .bind(
              String(body.titulo ?? existing.titulo).trim(),
              String(body.unidad ?? existing.unidad).trim(),
              body.descargable === undefined ? Number(existing.descargable) : body.descargable ? 1 : 0,
              body.modulo_id ? sanitizeModule(body.modulo_id) : String(existing.modulo_id),
              body.dominio_num !== undefined ? Math.max(0, Math.min(5, Number(body.dominio_num))) : Number(existing.dominio_num || 0),
              rid
            )
            .run();
          return json({ ok: true });
        }

        if (sub === 'visibility' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT estudiante_id FROM recursos_ocultos WHERE recurso_id = ?').bind(rid).all();
          const ids = (rows.results as Array<{ estudiante_id: number }>).map((x) => Number(x.estudiante_id));
          return json({
            ok: true,
            oculto_todos: ids.includes(0),
            estudiantes_ocultos: ids.filter((id) => id > 0),
          });
        }

        if (sub === 'visibility' && request.method === 'PUT') {
          const body = await parseBody<{ oculto_todos?: boolean; estudiantes_ocultos?: number[] }>(request);
          const stmts: D1PreparedStatement[] = [
            env.DB.prepare('DELETE FROM recursos_ocultos WHERE recurso_id = ?').bind(rid),
          ];
          if (body.oculto_todos) {
            stmts.push(env.DB.prepare('INSERT OR IGNORE INTO recursos_ocultos (recurso_id, estudiante_id) VALUES (?, 0)').bind(rid));
          } else if (Array.isArray(body.estudiantes_ocultos)) {
            for (const rawId of body.estudiantes_ocultos) {
              const sid = Number(rawId);
              if (sid > 0) {
                stmts.push(env.DB.prepare('INSERT OR IGNORE INTO recursos_ocultos (recurso_id, estudiante_id) VALUES (?, ?)').bind(rid, sid));
              }
            }
          }
          await env.DB.batch(stmts);
          return json({ ok: true });
        }

        if (!sub && request.method === 'DELETE') {
          await env.DB.batch([
            env.DB.prepare('DELETE FROM recursos_ocultos WHERE recurso_id = ?').bind(rid),
            env.DB.prepare('DELETE FROM recursos WHERE id = ?').bind(rid),
          ]);
          return json({ ok: true });
        }
      }

      // 9. Videos & Watch Tracking
      if (request.method === 'GET' && path === '/videos') {
        const modulo = url.searchParams.get('modulo');
        const whereMod = modulo ? 'WHERE v.modulo = ?' : '';
        const stmt = env.DB.prepare(
          `SELECT v.*, u.nombre_completo AS tutor_nombre,
                  vv.cantidad_vistas, vv.tiempo_navegacion, vv.completado, vv.ultima_vista
           FROM videos v
           LEFT JOIN users u ON v.subido_por = u.id
           LEFT JOIN video_vistas vv ON vv.video_id = v.id AND vv.usuario_id = ?
           ${whereMod}
           ORDER BY v.orden ASC, v.id DESC`
        );
        const rows = modulo ? await stmt.bind(user.id, sanitizeModule(modulo)).all() : await stmt.bind(user.id).all();
        const weekRules = await env.DB.prepare('SELECT * FROM video_accesos').all();
        const ruleMap = new Map<string, { acceso: string; estudiantes_permitidos_json: string }>();
        for (const r of weekRules.results as Array<{ modulo: string; semana: string; acceso: string; estudiantes_permitidos_json: string }>) {
          ruleMap.set(`${r.modulo}::${r.semana}`, r);
        }

        const filtered = (rows.results as Array<Record<string, unknown>>).filter((v) => {
          if (user.rol !== 'estudiante') return true;
          if (v.estado !== 'activo') return false;
          const wk = ruleMap.get(`${String(v.modulo)}::${String(v.semana)}`);
          if (wk && wk.acceso === 'restringido') {
            try {
              const allowed = JSON.parse(wk.estudiantes_permitidos_json || '[]') as number[];
              if (!allowed.includes(user.id)) return false;
            } catch {
              return false;
            }
          }
          if (v.acceso === 'restringido') {
            try {
              const allowedV = JSON.parse(String(v.estudiantes_permitidos_json || '[]')) as number[];
              if (!allowedV.includes(user.id)) return false;
            } catch {
              return false;
            }
          }
          return true;
        });

        return json({ ok: true, videos: filtered, weekAccess: weekRules.results });
      }

      if (request.method === 'POST' && path === '/videos') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const body = await parseBody<{
          titulo?: string;
          modulo?: string;
          semana?: string;
          tipo_video?: 'youtube' | 'vimeo' | 'directo';
          url_archivo?: string;
          duracion_estimada?: number;
          acceso?: 'todos' | 'restringido';
          estudiantes_permitidos?: number[];
        }>(request);

        const titulo = String(body.titulo || '').trim();
        const urlArchivo = String(body.url_archivo || '').trim();
        if (!titulo || !urlArchivo) return errJson('Título y URL del video son obligatorios.');

        const ins = await env.DB.prepare(
          `INSERT INTO videos (titulo, modulo, semana, tipo_video, url_archivo, estado, subido_por, duracion_estimada, acceso, estudiantes_permitidos_json)
           VALUES (?, ?, ?, ?, ?, 'activo', ?, ?, ?, ?)`
        )
          .bind(
            titulo,
            sanitizeModule(body.modulo),
            String(body.semana || 'Semana 1').trim(),
            body.tipo_video === 'vimeo' || body.tipo_video === 'directo' ? body.tipo_video : 'youtube',
            urlArchivo,
            user.id,
            Math.max(0, Number(body.duracion_estimada || 0)),
            body.acceso === 'restringido' ? 'restringido' : 'todos',
            JSON.stringify(Array.isArray(body.estudiantes_permitidos) ? body.estudiantes_permitidos : [])
          )
          .run();
        return json({ ok: true, id: Number(ins.meta.last_row_id) }, 201);
      }

      if (request.method === 'PUT' && path === '/videos/week-access') {
        const roleErr = requireRole(user, ['admin']);
        if (roleErr) return roleErr;
        const body = await parseBody<{
          modulo?: string;
          semana?: string;
          acceso?: 'todos' | 'restringido';
          estudiantes_permitidos?: number[];
        }>(request);
        const mod = sanitizeModule(body.modulo);
        const sem = String(body.semana || '').trim();
        if (!sem) return errJson('Semana requerida.');
        await env.DB.prepare(
          `INSERT INTO video_accesos (modulo, semana, acceso, estudiantes_permitidos_json)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(modulo, semana) DO UPDATE SET
             acceso = excluded.acceso,
             estudiantes_permitidos_json = excluded.estudiantes_permitidos_json`
        )
          .bind(
            mod,
            sem,
            body.acceso === 'restringido' ? 'restringido' : 'todos',
            JSON.stringify(Array.isArray(body.estudiantes_permitidos) ? body.estudiantes_permitidos : [])
          )
          .run();
        return json({ ok: true });
      }

      const vidActionMatch = path.match(/^\/videos\/(\d+)(?:\/(view|ping|tracking))?$/);
      if (vidActionMatch) {
        const videoId = Number(vidActionMatch[1]);
        const sub = vidActionMatch[2];

        if (!sub && request.method === 'PUT') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          const existing = await env.DB.prepare('SELECT * FROM videos WHERE id = ?').bind(videoId).first<Record<string, unknown>>();
          if (!existing) return errJson('Videoclase no encontrada.', 404);
          const body = await parseBody<{
            titulo?: string;
            modulo?: string;
            semana?: string;
            tipo_video?: 'youtube' | 'vimeo' | 'directo';
            url_archivo?: string;
            estado?: 'activo' | 'inactivo';
            orden?: number;
            duracion_estimada?: number;
            acceso?: 'todos' | 'restringido';
            estudiantes_permitidos?: number[];
          }>(request);

          const nextEstado = body.estado === 'inactivo' ? 'inactivo' : body.estado === 'activo' ? 'activo' : String(existing.estado || 'activo');
          const nextAcceso = body.acceso === 'restringido' ? 'restringido' : body.acceso === 'todos' ? 'todos' : String(existing.acceso || 'todos');
          const nextAllowed = Array.isArray(body.estudiantes_permitidos)
            ? JSON.stringify(body.estudiantes_permitidos)
            : String(existing.estudiantes_permitidos_json || '[]');

          await env.DB.prepare(
            `UPDATE videos SET titulo=?, modulo=?, semana=?, tipo_video=?, url_archivo=?, estado=?, orden=?, duracion_estimada=?, acceso=?, estudiantes_permitidos_json=? WHERE id=?`
          )
            .bind(
              String(body.titulo ?? existing.titulo).trim(),
              body.modulo ? sanitizeModule(body.modulo) : String(existing.modulo),
              String(body.semana ?? existing.semana).trim(),
              body.tipo_video === 'vimeo' || body.tipo_video === 'directo' || body.tipo_video === 'youtube'
                ? body.tipo_video
                : String(existing.tipo_video),
              String(body.url_archivo ?? existing.url_archivo).trim(),
              nextEstado,
              body.orden !== undefined ? Math.max(0, Number(body.orden)) : Number(existing.orden || 0),
              body.duracion_estimada !== undefined ? Math.max(0, Number(body.duracion_estimada)) : Number(existing.duracion_estimada || 0),
              nextAcceso,
              nextAllowed,
              videoId
            )
            .run();
          return json({ ok: true });
        }

        if (!sub && request.method === 'DELETE') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          await env.DB.batch([
            env.DB.prepare('DELETE FROM video_vistas WHERE video_id = ?').bind(videoId),
            env.DB.prepare('DELETE FROM videos WHERE id = ?').bind(videoId),
          ]);
          return json({ ok: true });
        }

        if (sub === 'view' && request.method === 'POST') {
          await env.DB.prepare(
            `INSERT INTO video_vistas (video_id, usuario_id, primera_vista, ultima_vista, cantidad_vistas)
             VALUES (?, ?, datetime('now'), datetime('now'), 1)
             ON CONFLICT(video_id, usuario_id) DO UPDATE SET
               ultima_vista = datetime('now'),
               cantidad_vistas = cantidad_vistas + 1`
          )
            .bind(videoId, user.id)
            .run();
          return json({ ok: true });
        }

        if (sub === 'ping' && request.method === 'POST') {
          const body = await parseBody<{ segundos?: number; completado?: boolean }>(request);
          const inc = Math.max(0, Math.min(120, Number(body.segundos || 15)));
          const videoRow = await env.DB.prepare('SELECT duracion_estimada FROM videos WHERE id = ?')
            .bind(videoId)
            .first<{ duracion_estimada: number }>();
          const minSec = Number(videoRow?.duracion_estimada || 0) * 60;

          await env.DB.prepare(
            `INSERT INTO video_vistas (video_id, usuario_id, tiempo_navegacion, completado)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(video_id, usuario_id) DO UPDATE SET
               ultima_vista = datetime('now'),
               tiempo_navegacion = tiempo_navegacion + excluded.tiempo_navegacion,
               completado = CASE
                 WHEN excluded.completado = 1 THEN 1
                 WHEN ? > 0 AND (tiempo_navegacion + excluded.tiempo_navegacion) >= (? * 0.7) THEN 1
                 ELSE completado
               END`
          )
            .bind(videoId, user.id, inc, body.completado ? 1 : 0, minSec, minSec)
            .run();
          return json({ ok: true });
        }

        if (sub === 'tracking' && request.method === 'GET') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          const rows = await env.DB.prepare(
            `SELECT vv.*, u.nombre_completo, u.email, u.colegio
             FROM video_vistas vv
             JOIN users u ON u.id = vv.usuario_id
             WHERE vv.video_id = ?
             ORDER BY vv.ultima_vista DESC`
          )
            .bind(videoId)
            .all();
          return json({ ok: true, views: rows.results });
        }
      }

      // 10. Quizzes / Simulacros ICFES
      if (request.method === 'GET' && path === '/quizzes') {
        const rows = await env.DB.prepare(
          `SELECT q.*, u.nombre_completo AS autor_nombre,
                  (SELECT COUNT(*) FROM preguntas p WHERE p.quiz_id = q.id) AS total_preguntas,
                  (SELECT COUNT(*) FROM resultados_quizzes r WHERE r.quiz_id = q.id AND r.estudiante_id = ?) AS mis_intentos,
                  (SELECT MAX(puntaje) FROM resultados_quizzes r WHERE r.quiz_id = q.id AND r.estudiante_id = ?) AS mi_mejor_puntaje
           FROM quizzes q
           LEFT JOIN users u ON u.id = q.creado_por
           WHERE q.activo = 1
           ORDER BY q.id DESC`
        )
          .bind(user.id, user.id)
          .all();
        return json({ ok: true, quizzes: rows.results });
      }

      if (request.method === 'POST' && path === '/quizzes') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const body = await parseBody<{
          titulo?: string;
          modulo?: string;
          tiempo_limite?: number;
          max_intentos?: number;
          preguntas?: Array<{
            pregunta: string;
            opcion_a: string;
            opcion_b: string;
            opcion_c: string;
            opcion_d: string;
            respuesta_correcta: 'A' | 'B' | 'C' | 'D';
            valor_pregunta?: number;
            imagen_url?: string;
          }>;
        }>(request);

        const titulo = String(body.titulo || '').trim();
        const preguntas = Array.isArray(body.preguntas) ? body.preguntas : [];
        if (!titulo || preguntas.length === 0) {
          return errJson('Título y al menos una pregunta son obligatorios.');
        }

        const ins = await env.DB.prepare(
          `INSERT INTO quizzes (titulo, modulo, tiempo_limite, max_intentos, creado_por) VALUES (?, ?, ?, ?, ?)`
        )
          .bind(
            titulo,
            sanitizeModule(body.modulo),
            Math.max(5, Math.min(300, Number(body.tiempo_limite || 60))),
            Math.max(1, Math.min(10, Number(body.max_intentos || 3))),
            user.id
          )
          .run();
        const quizId = Number(ins.meta.last_row_id);

        const stmts = preguntas.map((p, idx) =>
          env.DB.prepare(
            `INSERT INTO preguntas (quiz_id, pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, valor_pregunta, imagen_url, orden)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          ).bind(
            quizId,
            String(p.pregunta || '').trim(),
            String(p.opcion_a || '').trim(),
            String(p.opcion_b || '').trim(),
            String(p.opcion_c || '').trim(),
            String(p.opcion_d || '').trim(),
            ['A', 'B', 'C', 'D'].includes(p.respuesta_correcta) ? p.respuesta_correcta : 'A',
            Number(p.valor_pregunta || 2.0),
            String(p.imagen_url || '').slice(0, 300000),
            idx + 1
          )
        );
        await env.DB.batch(stmts);
        return json({ ok: true, id: quizId }, 201);
      }

      const quizMatch = path.match(/^\/quizzes\/(\d+)(?:\/(submit|results))?$/);
      if (quizMatch) {
        const quizId = Number(quizMatch[1]);
        const sub = quizMatch[2];

        if (!sub && request.method === 'GET') {
          const quiz = await env.DB.prepare('SELECT * FROM quizzes WHERE id = ? AND activo = 1').bind(quizId).first();
          if (!quiz) return errJson('Simulacro no encontrado.', 404);
          const cols =
            user.rol === 'estudiante'
              ? 'id, quiz_id, pregunta, opcion_a, opcion_b, opcion_c, opcion_d, valor_pregunta, imagen_url, orden'
              : 'id, quiz_id, pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, valor_pregunta, imagen_url, orden';
          const qRows = await env.DB.prepare(`SELECT ${cols} FROM preguntas WHERE quiz_id = ? ORDER BY orden ASC, id ASC`)
            .bind(quizId)
            .all();
          const attempts = await env.DB.prepare(
            'SELECT COUNT(*) AS cnt, MAX(puntaje) AS mejor FROM resultados_quizzes WHERE estudiante_id = ? AND quiz_id = ?'
          )
            .bind(user.id, quizId)
            .first<{ cnt: number; mejor: number }>();
          return json({
            ok: true,
            quiz,
            preguntas: qRows.results,
            misIntentos: Number(attempts?.cnt || 0),
            miMejorPuntaje: Number(attempts?.mejor || 0),
          });
        }

        if (!sub && request.method === 'PUT') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          const body = await parseBody<{
            titulo?: string;
            modulo?: string;
            tiempo_limite?: number;
            max_intentos?: number;
            preguntas?: Array<{
              pregunta: string;
              opcion_a: string;
              opcion_b: string;
              opcion_c: string;
              opcion_d: string;
              respuesta_correcta: 'A' | 'B' | 'C' | 'D';
              valor_pregunta?: number;
              imagen_url?: string;
            }>;
          }>(request);

          await env.DB.prepare('UPDATE quizzes SET titulo=?, modulo=?, tiempo_limite=?, max_intentos=? WHERE id=?')
            .bind(
              String(body.titulo || '').trim(),
              sanitizeModule(body.modulo),
              Math.max(5, Math.min(300, Number(body.tiempo_limite || 60))),
              Math.max(1, Math.min(10, Number(body.max_intentos || 3))),
              quizId
            )
            .run();

          if (Array.isArray(body.preguntas) && body.preguntas.length > 0) {
            await env.DB.prepare('DELETE FROM preguntas WHERE quiz_id = ?').bind(quizId).run();
            const stmts = body.preguntas.map((p, idx) =>
              env.DB.prepare(
                `INSERT INTO preguntas (quiz_id, pregunta, opcion_a, opcion_b, opcion_c, opcion_d, respuesta_correcta, valor_pregunta, imagen_url, orden)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              ).bind(
                quizId,
                String(p.pregunta || '').trim(),
                String(p.opcion_a || '').trim(),
                String(p.opcion_b || '').trim(),
                String(p.opcion_c || '').trim(),
                String(p.opcion_d || '').trim(),
                ['A', 'B', 'C', 'D'].includes(p.respuesta_correcta) ? p.respuesta_correcta : 'A',
                Number(p.valor_pregunta || 2.0),
                String(p.imagen_url || '').slice(0, 300000),
                idx + 1
              )
            );
            await env.DB.batch(stmts);
          }
          return json({ ok: true });
        }

        if (!sub && request.method === 'DELETE') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          await env.DB.batch([
            env.DB.prepare('DELETE FROM preguntas WHERE quiz_id = ?').bind(quizId),
            env.DB.prepare('DELETE FROM resultados_quizzes WHERE quiz_id = ?').bind(quizId),
            env.DB.prepare('DELETE FROM quizzes WHERE id = ?').bind(quizId),
          ]);
          return json({ ok: true });
        }

        if (sub === 'submit' && request.method === 'POST') {
          const quiz = await env.DB.prepare('SELECT * FROM quizzes WHERE id = ? AND activo = 1')
            .bind(quizId)
            .first<{ id: number; titulo: string; modulo: string; max_intentos: number }>();
          if (!quiz) return errJson('Simulacro no encontrado.', 404);

          const prev = await env.DB.prepare(
            'SELECT COUNT(*) AS cnt, MAX(puntaje) AS mejor FROM resultados_quizzes WHERE estudiante_id = ? AND quiz_id = ?'
          )
            .bind(user.id, quizId)
            .first<{ cnt: number; mejor: number }>();

          const intentoNum = Number(prev?.cnt || 0) + 1;
          const maxIntentos = Number(quiz.max_intentos || 3);
          if (intentoNum > maxIntentos) {
            return errJson(`Has agotado los ${maxIntentos} intentos permitidos para este simulacro.`, 403);
          }

          const body = await parseBody<{ respuestas?: Record<string, string>; tiempo_empleado?: string }>(request);
          const respuestas = body.respuestas || {};
          const qRows = await env.DB.prepare(
            'SELECT id, pregunta, respuesta_correcta, valor_pregunta FROM preguntas WHERE quiz_id = ? ORDER BY orden ASC, id ASC'
          )
            .bind(quizId)
            .all<{ id: number; pregunta: string; respuesta_correcta: string; valor_pregunta: number }>();

          if (qRows.results.length === 0) return errJson('Este simulacro no tiene preguntas configuradas.');

          let puntosObtenidos = 0;
          let puntosTotales = 0;
          let aciertos = 0;
          const incorrectas: Array<{ pregunta: string; tu_respuesta: string; correcta: string }> = [];

          for (const p of qRows.results) {
            const val = Number(p.valor_pregunta || 2.0);
            puntosTotales += val;
            const dada = String(respuestas[String(p.id)] || 'No respondió').toUpperCase();
            if (dada === p.respuesta_correcta) {
              puntosObtenidos += val;
              aciertos++;
            } else {
              incorrectas.push({
                pregunta: p.pregunta,
                tu_respuesta: respuestas[String(p.id)] || 'Sin responder',
                correcta: p.respuesta_correcta,
              });
            }
          }

          const puntajeFinal = puntosTotales > 0 ? Math.round((puntosObtenidos / puntosTotales) * 10000) / 100 : 0;
          const pesoMod = ICFES_WEIGHTS[quiz.modulo.toLowerCase()] ?? 3;
          const puntajeNorm = (puntajeFinal / 100) * 5;
          const puntajeIcfes = Math.round(puntajeNorm * pesoMod * 100) / 100;

          await env.DB.prepare(
            `INSERT INTO resultados_quizzes (estudiante_id, quiz_id, puntaje, puntaje_icfes, aciertos, total_preguntas, tiempo_empleado, respuestas_json, intento_num)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              user.id,
              quizId,
              puntajeFinal,
              puntajeIcfes,
              aciertos,
              qRows.results.length,
              String(body.tiempo_empleado || '00:00').slice(0, 20),
              JSON.stringify(incorrectas),
              intentoNum
            )
            .run();

          return json({
            ok: true,
            resultado: {
              quiz_titulo: quiz.titulo,
              modulo: quiz.modulo,
              puntaje: puntajeFinal,
              puntaje_icfes: puntajeIcfes,
              peso_mod: pesoMod,
              aciertos,
              total_preguntas: qRows.results.length,
              intento_num: intentoNum,
              max_intentos: maxIntentos,
              mejor_historico: Math.max(puntajeFinal, Number(prev?.mejor || 0)),
              tiempo_empleado: body.tiempo_empleado || '00:00',
              incorrectas,
            },
          });
        }

        if (sub === 'results' && request.method === 'GET') {
          const roleErr = requireRole(user, ['admin', 'tutor']);
          if (roleErr) return roleErr;
          const rows = await env.DB.prepare(
            `SELECT r.*, u.nombre_completo, u.email, u.colegio, u.documento
             FROM resultados_quizzes r
             JOIN users u ON u.id = r.estudiante_id
             WHERE r.quiz_id = ?
             ORDER BY r.puntaje DESC, r.fecha_realizacion DESC`
          )
            .bind(quizId)
            .all();
          return json({ ok: true, results: rows.results });
        }
      }

      // 11. My Results & Hall of Fame Ranking
      if (request.method === 'GET' && path === '/results/my') {
        const rows = await env.DB.prepare(
          `SELECT r.*, q.titulo AS quiz_titulo, q.modulo
           FROM resultados_quizzes r
           JOIN quizzes q ON q.id = r.quiz_id
           WHERE r.estudiante_id = ?
           ORDER BY r.fecha_realizacion ASC`
        )
          .bind(user.id)
          .all();
        return json({ ok: true, results: rows.results });
      }

      if (request.method === 'GET' && path === '/ranking') {
        const rows = await env.DB.prepare(
          `SELECT u.id, u.nombre_completo, u.colegio, u.foto_url,
                  ROUND(AVG(best_scores.mejor_puntaje), 1) AS promedio,
                  ROUND(SUM(best_scores.mejor_icfes), 1) AS icfes_acumulado,
                  COUNT(best_scores.quiz_id) AS simulacros_completados
           FROM users u
           JOIN (
             SELECT estudiante_id, quiz_id, MAX(puntaje) AS mejor_puntaje, MAX(puntaje_icfes) AS mejor_icfes
             FROM resultados_quizzes
             GROUP BY estudiante_id, quiz_id
           ) best_scores ON best_scores.estudiante_id = u.id
           WHERE u.rol = 'estudiante' AND u.estado = 'activo'
           GROUP BY u.id
           ORDER BY promedio DESC, simulacros_completados DESC
           LIMIT 50`
        ).all();
        return json({ ok: true, ranking: rows.results });
      }

      // 12. Live Classes + Real-time Polling Chat & Presence
      if (request.method === 'GET' && path === '/live/state') {
        const active = await env.DB.prepare(
          `SELECT c.*, u.nombre_completo AS tutor_nombre
           FROM clases_vivo c
           LEFT JOIN users u ON u.id = c.tutor_id
           WHERE c.estado = 'activo'
           ORDER BY c.id DESC LIMIT 1`
        ).first<{ id: number }>();

        const history = await env.DB.prepare(
          `SELECT c.*, u.nombre_completo AS tutor_nombre
           FROM clases_vivo c
           LEFT JOIN users u ON u.id = c.tutor_id
           ORDER BY c.id DESC LIMIT 20`
        ).all();

        if (!active) {
          return json({ ok: true, activeClass: null, conectados: 0, messages: [], reactions: [], history: history.results });
        }

        const [connCount, msgs, reacts] = await Promise.all([
          env.DB.prepare(
            "SELECT COUNT(*) AS c FROM presencia_vivo WHERE clase_id = ? AND ultimo_ping >= datetime('now', '-45 seconds')"
          )
            .bind(active.id)
            .first<{ c: number }>(),
          env.DB.prepare('SELECT * FROM chat_vivo WHERE clase_id = ? ORDER BY id DESC LIMIT 60')
            .bind(active.id)
            .all(),
          env.DB.prepare(
            "SELECT emoji, COUNT(*) AS total FROM clase_reacciones WHERE clase_id = ? AND created_at >= datetime('now', '-5 minutes') GROUP BY emoji"
          )
            .bind(active.id)
            .all(),
        ]);

        return json({
          ok: true,
          activeClass: active,
          conectados: Number(connCount?.c || 0),
          messages: [...msgs.results].reverse(),
          reactions: reacts.results,
          history: history.results,
        });
      }

      if (request.method === 'POST' && path === '/live/start') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const body = await parseBody<{
          titulo?: string;
          materia?: string;
          descripcion?: string;
          link_stream?: string;
          tipo_stream?: 'youtube' | 'jitsi' | 'meet' | 'zoom' | 'otro';
        }>(request);

        const titulo = String(body.titulo || '').trim();
        const link = String(body.link_stream || '').trim();
        if (!titulo || !link) return errJson('Título y enlace de la clase son obligatorios.');

        await env.DB.prepare("UPDATE clases_vivo SET estado = 'inactivo' WHERE estado = 'activo'").run();
        const ins = await env.DB.prepare(
          `INSERT INTO clases_vivo (titulo, materia, descripcion, link_stream, tipo_stream, estado, tutor_id)
           VALUES (?, ?, ?, ?, ?, 'activo', ?)`
        )
          .bind(
            titulo,
            String(body.materia || 'General').trim(),
            String(body.descripcion || '').trim(),
            link,
            body.tipo_stream && ['youtube', 'jitsi', 'meet', 'zoom', 'otro'].includes(body.tipo_stream)
              ? body.tipo_stream
              : 'youtube',
            user.id
          )
          .run();
        return json({ ok: true, id: Number(ins.meta.last_row_id) }, 201);
      }

      if (request.method === 'POST' && path === '/live/stop') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        await env.DB.prepare("UPDATE clases_vivo SET estado = 'inactivo' WHERE estado = 'activo'").run();
        return json({ ok: true });
      }

      if (request.method === 'POST' && path === '/live/ping') {
        const body = await parseBody<{ clase_id?: number }>(request);
        const cid = Number(body.clase_id || 0);
        if (cid > 0) {
          await env.DB.prepare(
            `INSERT INTO presencia_vivo (clase_id, usuario_id, ultimo_ping) VALUES (?, ?, datetime('now'))
             ON CONFLICT(clase_id, usuario_id) DO UPDATE SET ultimo_ping = datetime('now')`
          )
            .bind(cid, user.id)
            .run();
        }
        return json({ ok: true });
      }

      if (request.method === 'POST' && path === '/live/chat') {
        const body = await parseBody<{ clase_id?: number; mensaje?: string }>(request);
        const cid = Number(body.clase_id || 0);
        const msg = String(body.mensaje || '').trim();
        if (cid <= 0 || !msg) return errJson('Mensaje vacío.');
        await env.DB.prepare(
          `INSERT INTO chat_vivo (clase_id, usuario_id, nombre_usuario, rol_usuario, mensaje) VALUES (?, ?, ?, ?, ?)`
        )
          .bind(cid, user.id, user.nombre_completo, user.rol, msg.slice(0, 600))
          .run();
        return json({ ok: true }, 201);
      }

      if (request.method === 'POST' && path === '/live/react') {
        const body = await parseBody<{ clase_id?: number; emoji?: string }>(request);
        const cid = Number(body.clase_id || 0);
        const allowed = ['👏', '🔥', '💡', '❤️', '👍'];
        const emoji = allowed.includes(String(body.emoji)) ? String(body.emoji) : '👍';
        if (cid > 0) {
          await env.DB.prepare(`INSERT INTO clase_reacciones (clase_id, usuario_id, emoji) VALUES (?, ?, ?)`)
            .bind(cid, user.id, emoji)
            .run();
        }
        return json({ ok: true });
      }

      // 13. Buzón Estudiante <-> Tutor
      if (request.method === 'GET' && path === '/buzon') {
        let rows;
        if (user.rol === 'estudiante') {
          rows = await env.DB.prepare(
            `SELECT b.*, t.nombre_completo AS tutor_nombre, t.especialidad
             FROM buzon b JOIN users t ON t.id = b.tutor_id
             WHERE b.estudiante_id = ? ORDER BY b.id DESC`
          )
            .bind(user.id)
            .all();
        } else if (user.rol === 'tutor') {
          rows = await env.DB.prepare(
            `SELECT b.*, e.nombre_completo AS estudiante_nombre, e.colegio
             FROM buzon b JOIN users e ON e.id = b.estudiante_id
             WHERE b.tutor_id = ? ORDER BY b.estado ASC, b.id DESC`
          )
            .bind(user.id)
            .all();
        } else {
          rows = await env.DB.prepare(
            `SELECT b.*, e.nombre_completo AS estudiante_nombre, t.nombre_completo AS tutor_nombre
             FROM buzon b JOIN users e ON e.id = b.estudiante_id JOIN users t ON t.id = b.tutor_id
             ORDER BY b.id DESC LIMIT 100`
          ).all();
        }
        return json({ ok: true, messages: rows.results });
      }

      if (request.method === 'POST' && path === '/buzon') {
        const body = await parseBody<{ tutor_id?: number; asunto?: string; mensaje?: string }>(request);
        const tutorId = Number(body.tutor_id || 0);
        const asunto = String(body.asunto || '').trim();
        const mensaje = String(body.mensaje || '').trim();
        if (tutorId <= 0 || !asunto || !mensaje) return errJson('Selecciona tutor, asunto y mensaje.');
        await env.DB.prepare(`INSERT INTO buzon (estudiante_id, tutor_id, asunto, mensaje) VALUES (?, ?, ?, ?)`)
          .bind(user.id, tutorId, asunto, mensaje)
          .run();
        return json({ ok: true }, 201);
      }

      const buzonReplyMatch = path.match(/^\/buzon\/(\d+)\/reply$/);
      if (request.method === 'POST' && buzonReplyMatch) {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const mid = Number(buzonReplyMatch[1]);
        const body = await parseBody<{ respuesta?: string }>(request);
        const resp = String(body.respuesta || '').trim();
        if (!resp) return errJson('Escribe una respuesta.');
        await env.DB.prepare(
          `UPDATE buzon SET respuesta = ?, estado = 'respondido', fecha_respuesta = datetime('now') WHERE id = ?`
        )
          .bind(resp, mid)
          .run();
        return json({ ok: true });
      }

      // 14. Institutional Config & Analytics
      if (request.method === 'PUT' && path === '/config/acerca') {
        const roleErr = requireRole(user, ['admin']);
        if (roleErr) return roleErr;
        const body = await parseBody<{ valor?: string }>(request);
        await env.DB.prepare(
          `INSERT INTO app_config (clave, valor, updated_at) VALUES ('acerca_de', ?, datetime('now'))
           ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, updated_at = datetime('now')`
        )
          .bind(String(body.valor || '').trim())
          .run();
        return json({ ok: true });
      }

      if (request.method === 'GET' && path === '/analytics/summary') {
        const roleErr = requireRole(user, ['admin', 'tutor']);
        if (roleErr) return roleErr;
        const [counts, avgRow, timeBoard, recentAttempts, perStudent] = await Promise.all([
          env.DB.prepare(
            `SELECT
              (SELECT COUNT(*) FROM users WHERE rol = 'estudiante' AND estado = 'activo') AS estudiantes_activos,
              (SELECT COUNT(*) FROM users WHERE rol = 'estudiante') AS estudiantes_totales,
              (SELECT COUNT(*) FROM users WHERE rol = 'tutor') AS tutores_totales,
              (SELECT COUNT(*) FROM quizzes WHERE activo = 1) AS quizzes_totales,
              (SELECT COUNT(*) FROM resultados_quizzes) AS intentos_totales`
          ).first(),
          env.DB.prepare('SELECT ROUND(AVG(puntaje), 1) AS prom FROM resultados_quizzes').first<{ prom: number }>(),
          env.DB.prepare(
            `SELECT u.id, u.nombre_completo, u.colegio, COALESCE(SUM(t.segundos), 0) AS total_segundos
             FROM users u
             LEFT JOIN tiempo_activo t ON t.usuario_id = u.id
             WHERE u.rol = 'estudiante'
             GROUP BY u.id
             ORDER BY total_segundos DESC LIMIT 20`
          ).all(),
          env.DB.prepare(
            `SELECT r.id, r.puntaje, r.puntaje_icfes, r.intento_num, r.tiempo_empleado, r.fecha_realizacion,
                    u.nombre_completo, q.titulo AS quiz_titulo, q.modulo
             FROM resultados_quizzes r
             JOIN users u ON u.id = r.estudiante_id
             JOIN quizzes q ON q.id = r.quiz_id
             ORDER BY r.id DESC LIMIT 30`
          ).all(),
          env.DB.prepare(
            `SELECT u.id, u.nombre_completo, u.documento, u.email, u.colegio, u.grado, u.estado,
                    COUNT(DISTINCT r.quiz_id) AS quizzes_hechos,
                    ROUND(COALESCE(AVG(r.puntaje), 0), 1) AS promedio_puntaje
             FROM users u
             LEFT JOIN resultados_quizzes r ON r.estudiante_id = u.id
             WHERE u.rol = 'estudiante'
             GROUP BY u.id
             ORDER BY u.nombre_completo ASC`
          ).all(),
        ]);

        return json({
          ok: true,
          summary: { ...(counts || {}), promedio_global: Number(avgRow?.prom || 0) },
          timeLeaderboard: timeBoard.results,
          recentAttempts: recentAttempts.results,
          studentMetrics: perStudent.results,
        });
      }

      return errJson('Ruta no encontrada.', 404);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno del servidor.';
      return errJson(msg, 500);
    }
  },
};
