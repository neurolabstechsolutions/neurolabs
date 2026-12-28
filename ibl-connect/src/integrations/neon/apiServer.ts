import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export interface NeonWorkerEnv {
  DATABASE_URL?: string;
  AUTH_SECRET?: string;
  STAFF_ACCESS_CODE?: string;
  MASTER_ADMIN_KEY?: string;
}

type AppRole = "admin" | "tutor" | "student" | "director" | "secretary" | "finance" | "academic";

interface AuthUser {
  id: string;
  email: string;
  roles: AppRole[];
  user_metadata: Record<string, unknown>;
}

interface JwtPayload {
  sub: string;
  email: string;
  tv: number;
  exp: number;
}

interface RelationMeta {
  targetTable: string;
  type: "many_to_one" | "one_to_many";
  localCol: string;
  foreignCol: string;
}

interface TableDef {
  columns: Set<string>;
  relations: Record<string, RelationMeta>;
  ownerCol?: string;
}

function cols(list: string[]): Set<string> {
  return new Set(list);
}

const TABLE_DEFS: Record<string, TableDef> = {
  campuses: {
    columns: cols(["id", "name", "city", "address", "sede_type", "created_at"]),
    relations: {},
  },
  programs: {
    columns: cols(["id", "slug", "name", "description", "price", "schedule_type", "created_at"]),
    relations: {},
  },
  scholarships: {
    columns: cols(["id", "name", "discount_percentage", "discount_fixed", "created_at"]),
    relations: {},
  },
  subjects: {
    columns: cols([
      "id", "program_id", "code", "name", "unit_price", "sort_order", "description",
      "objectives", "credits", "weekly_hours", "tutor_id", "module_month",
      "duration_months", "max_absences", "banner_url", "announcement", "announcement_date", "created_at",
    ]),
    relations: {
      programs: { targetTable: "programs", type: "many_to_one", localCol: "program_id", foreignCol: "id" },
    },
  },
  user_roles: {
    columns: cols(["id", "user_id", "role", "created_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  profiles: {
    columns: cols([
      "id", "user_id", "full_name", "program_id", "campus_id", "scholarship_id",
      "phone", "address", "verification_status", "has_cedula", "has_foto", "has_diploma",
      "has_carta_pastoral", "doc_cedula_url", "doc_foto_url", "doc_diploma_url", "doc_carta_url",
      "avatar_url", "signature_base64", "created_at", "updated_at",
    ]),
    relations: {
      scholarships: { targetTable: "scholarships", type: "many_to_one", localCol: "scholarship_id", foreignCol: "id" },
      programs: { targetTable: "programs", type: "many_to_one", localCol: "program_id", foreignCol: "id" },
      campuses: { targetTable: "campuses", type: "many_to_one", localCol: "campus_id", foreignCol: "id" },
    },
    ownerCol: "user_id",
  },
  enrollments: {
    columns: cols([
      "id", "user_id", "subject_id", "academic_status", "payment_status",
      "grade", "last_accessed_at", "access_count", "created_at", "updated_at",
    ]),
    relations: {
      subjects: { targetTable: "subjects", type: "many_to_one", localCol: "subject_id", foreignCol: "id" },
      student_absences: { targetTable: "student_absences", type: "one_to_many", localCol: "id", foreignCol: "enrollment_id" },
    },
    ownerCol: "user_id",
  },
  payments: {
    columns: cols(["id", "user_id", "subject_id", "concept", "amount", "method", "reference", "status", "paid_at", "created_at"]),
    relations: {
      subjects: { targetTable: "subjects", type: "many_to_one", localCol: "subject_id", foreignCol: "id" },
    },
    ownerCol: "user_id",
  },
  subject_units: {
    columns: cols(["id", "subject_id", "sort_order", "title", "description", "created_at"]),
    relations: {
      subjects: { targetTable: "subjects", type: "many_to_one", localCol: "subject_id", foreignCol: "id" },
    },
  },
  unit_resources: {
    columns: cols(["id", "unit_id", "title", "description", "resource_type", "url", "created_at"]),
    relations: {
      subject_units: { targetTable: "subject_units", type: "many_to_one", localCol: "unit_id", foreignCol: "id" },
    },
  },
  unit_activities: {
    columns: cols(["id", "unit_id", "title", "description", "max_score", "due_date", "starts_at", "ends_at", "created_at"]),
    relations: {
      subject_units: { targetTable: "subject_units", type: "many_to_one", localCol: "unit_id", foreignCol: "id" },
    },
  },
  activity_submissions: {
    columns: cols(["id", "activity_id", "user_id", "content", "file_url", "score", "feedback", "submitted_at", "graded_at", "graded_by"]),
    relations: {},
    ownerCol: "user_id",
  },
  user_resource_views: {
    columns: cols(["id", "user_id", "resource_id", "viewed_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  live_sessions: {
    columns: cols(["id", "subject_id", "tutor_id", "title", "room_name", "scheduled_at", "is_active", "created_at"]),
    relations: {},
  },
  class_schedules: {
    columns: cols(["id", "subject_id", "program_id", "day_of_week", "start_time", "end_time", "meeting_url", "recording_url", "created_at"]),
    relations: {
      programs: { targetTable: "programs", type: "many_to_one", localCol: "program_id", foreignCol: "id" },
      subjects: { targetTable: "subjects", type: "many_to_one", localCol: "subject_id", foreignCol: "id" },
    },
  },
  student_absences: {
    columns: cols(["id", "user_id", "subject_id", "enrollment_id", "recorded_by", "reason", "notes", "absence_date", "created_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  attendance_sessions: {
    columns: cols(["id", "subject_id", "live_session_id", "session_date", "title", "created_by", "created_at"]),
    relations: {},
  },
  attendance_records: {
    columns: cols(["id", "session_id", "user_id", "subject_id", "status", "notes", "recorded_by", "created_at"]),
    relations: {
      attendance_sessions: { targetTable: "attendance_sessions", type: "many_to_one", localCol: "session_id", foreignCol: "id" },
    },
    ownerCol: "user_id",
  },
  pei_documents: {
    columns: cols(["id", "title", "description", "version", "file_url", "uploaded_by", "is_active", "created_at"]),
    relations: {},
  },
  institutional_evaluations: {
    columns: cols(["id", "title", "description", "start_date", "end_date", "is_active", "created_by", "created_at"]),
    relations: {},
  },
  evaluation_responses: {
    columns: cols(["id", "evaluation_id", "user_id", "responses", "comments", "submitted_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  complaints: {
    columns: cols(["id", "user_id", "title", "description", "category", "status", "admin_response", "responded_by", "responded_at", "created_at", "updated_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  library_resources: {
    columns: cols(["id", "title", "description", "category", "file_url", "external_url", "resource_type", "program_id", "is_public", "created_by", "created_at", "updated_at"]),
    relations: {},
  },
  certificate_requests: {
    columns: cols([
      "id", "student_id", "requested_by", "type", "status", "academic_signature_id",
      "director_signature_id", "verification_code", "file_url", "created_at", "updated_at",
    ]),
    relations: {
      profiles: { targetTable: "profiles", type: "many_to_one", localCol: "student_id", foreignCol: "user_id" },
    },
    ownerCol: "student_id",
  },
  subject_messages: {
    columns: cols(["id", "subject_id", "user_id", "message", "created_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  study_groups: {
    columns: cols(["id", "subject_id", "name", "description", "created_by", "created_at"]),
    relations: {},
  },
  study_group_members: {
    columns: cols(["group_id", "user_id", "joined_at"]),
    relations: {},
    ownerCol: "user_id",
  },
  group_messages: {
    columns: cols(["id", "group_id", "user_id", "message", "created_at"]),
    relations: {},
    ownerCol: "user_id",
  },
};

const PUBLIC_READ_TABLES = new Set(["campuses", "programs", "scholarships"]);
const CATALOG_READ_TABLES = new Set([
  "campuses", "programs", "scholarships", "subjects", "subject_units", "unit_resources",
  "unit_activities", "class_schedules", "pei_documents", "institutional_evaluations",
  "library_resources", "live_sessions", "study_groups", "study_group_members",
  "subject_messages", "group_messages",
]);
const STAFF_ROLES = new Set<AppRole>(["admin", "director", "secretary", "finance", "academic"]);

let schemaUpgraded = false;

async function ensureSchemaUpgrades(sql: NeonQueryFunction<false, false>) {
  if (schemaUpgraded) return;
  await sql`
    ALTER TABLE public.subjects
      ADD COLUMN IF NOT EXISTS banner_url TEXT,
      ADD COLUMN IF NOT EXISTS announcement TEXT,
      ADD COLUMN IF NOT EXISTS announcement_date TIMESTAMPTZ
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS public.stored_files (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      bucket TEXT NOT NULL,
      path TEXT NOT NULL,
      content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      data_base64 TEXT NOT NULL,
      created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE(bucket, path)
    )
  `;
  schemaUpgraded = true;
}

function getEnvSecret(env: NeonWorkerEnv, key: "DATABASE_URL" | "AUTH_SECRET" | "STAFF_ACCESS_CODE" | "MASTER_ADMIN_KEY"): string {
  const fromEnv = env?.[key];
  if (typeof fromEnv === "string" && fromEnv.trim()) return fromEnv.trim();
  const fromProc = typeof process !== "undefined" ? process.env?.[key] : undefined;
  if (typeof fromProc === "string" && fromProc.trim()) return fromProc.trim();
  return "";
}

function jsonRes(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function errRes(message: string, status = 400): Response {
  return jsonRes({ data: null, error: { message } }, status);
}

// ---------- Web Crypto helpers (PBKDF2-SHA256 + JWT HS256) ----------
function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(""));
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 },
    key,
    256,
  );
  return `pbkdf2$100000$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10000) return false;
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt.buffer as ArrayBuffer, iterations },
    key,
    expected.length * 8,
  );
  const actual = new Uint8Array(bits);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

async function hmacSign(data: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return toBase64Url(new Uint8Array(sig));
}

async function hmacVerify(data: string, sig: string, secret: string): Promise<boolean> {
  const expected = await hmacSign(data, secret);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}

async function signJwt(payload: JwtPayload, secret: string): Promise<string> {
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await hmacSign(`${header}.${body}`, secret);
  return `${header}.${body}.${sig}`;
}

async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const ok = await hmacVerify(`${parts[0]}.${parts[1]}`, parts[2], secret);
  if (!ok) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[1]))) as JwtPayload;
    if (!payload?.sub || !payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

async function loadAuthUser(
  request: Request,
  sql: NeonQueryFunction<false, false>,
  authSecret: string,
): Promise<AuthUser | null> {
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  const payload = await verifyJwt(token, authSecret);
  if (!payload) return null;

  const userRows = (await sql.query(
    `SELECT u.id, u.email, u.token_version, u.is_active, p.full_name, p.program_id, p.campus_id
     FROM public.users u
     LEFT JOIN public.profiles p ON p.user_id = u.id
     WHERE u.id = $1 LIMIT 1`,
    [payload.sub],
  )) as Array<Record<string, unknown>>;

  const u = userRows[0];
  if (!u || u.is_active === false || Number(u.token_version ?? 1) !== payload.tv) return null;

  const roleRows = (await sql.query(
    "SELECT role FROM public.user_roles WHERE user_id = $1",
    [payload.sub],
  )) as Array<{ role: AppRole }>;

  return {
    id: String(u.id),
    email: String(u.email),
    roles: roleRows.map((r) => r.role),
    user_metadata: {
      full_name: u.full_name ?? null,
      program_id: u.program_id ?? null,
      campus_id: u.campus_id ?? null,
    },
  };
}

// ---------- Select parser & filter compiler ----------
interface ParsedRelation {
  alias: string;
  targetName: string;
  inner: boolean;
  cols: string[];
}

function splitTopLevel(input: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === "(") depth++;
    else if (ch === ")" && depth > 0) depth--;
    if (ch === "," && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function parseSelectClause(table: string, selectStr?: string): { columns: string[]; relations: ParsedRelation[] } {
  const def = TABLE_DEFS[table];
  const raw = (selectStr || "*").trim();
  const tokens = splitTopLevel(raw);
  const columns: string[] = [];
  const relations: ParsedRelation[] = [];

  for (const token of tokens) {
    const relMatch = token.match(/^([a-zA-Z0-9_]+)(?::([a-zA-Z0-9_]+))?(!inner)?\(([\s\S]*)\)$/);
    if (relMatch) {
      const alias = relMatch[1];
      const hintOrTable = relMatch[2] || alias;
      const inner = Boolean(relMatch[3]);
      const innerCols = splitTopLevel(relMatch[4]).map((c) => c.trim()).filter(Boolean);
      const relKey = def.relations[alias]
        ? alias
        : def.relations[hintOrTable]
          ? hintOrTable
          : Object.keys(def.relations).find((k) => def.relations[k].localCol === hintOrTable) || "";
      if (relKey && def.relations[relKey]) {
        relations.push({ alias, targetName: relKey, inner, cols: innerCols.length ? innerCols : ["*"] });
      }
      continue;
    }
    if (token === "*") {
      for (const col of def.columns) columns.push(col);
    } else if (def.columns.has(token)) {
      columns.push(token);
    } else {
      throw new Error(`Columna no permitida en ${table}: ${token}`);
    }
  }

  for (const rel of relations) {
    const meta = def.relations[rel.targetName];
    if (meta.type === "many_to_one" && !columns.includes(meta.localCol)) {
      columns.push(meta.localCol);
    }
    if (meta.type === "one_to_many" && !columns.includes(meta.localCol)) {
      columns.push(meta.localCol);
    }
  }

  if (columns.length === 0) {
    for (const col of def.columns) columns.push(col);
  }

  return { columns: Array.from(new Set(columns)), relations };
}

interface QueryFilter {
  op: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "ilike" | "like" | "is" | "in" | "or";
  col?: string;
  val: unknown;
}

function parseOrToken(table: string, expr: string, params: unknown[]): string {
  const def = TABLE_DEFS[table];
  const parts = splitTopLevel(expr);
  const clauses: string[] = [];
  for (const p of parts) {
    const m = p.match(/^([a-zA-Z0-9_]+)\.(eq|neq|gt|gte|lt|lte|ilike|like|is)\.([\s\S]+)$/);
    if (!m) throw new Error(`Expresión OR inválida: ${p}`);
    const [, col, op, rawVal] = m;
    if (!def.columns.has(col)) throw new Error(`Columna OR inválida en ${table}: ${col}`);
    if (op === "is") {
      if (rawVal === "null") clauses.push(`"${col}" IS NULL`);
      else if (rawVal === "true") clauses.push(`"${col}" IS TRUE`);
      else if (rawVal === "false") clauses.push(`"${col}" IS FALSE`);
      else throw new Error(`Valor IS inválido: ${rawVal}`);
    } else {
      params.push(rawVal);
      const sqlOp =
        op === "eq" ? "=" :
        op === "neq" ? "!=" :
        op === "gt" ? ">" :
        op === "gte" ? ">=" :
        op === "lt" ? "<" :
        op === "lte" ? "<=" :
        op === "ilike" ? "ILIKE" : "LIKE";
      clauses.push(`"${col}" ${sqlOp} $${params.length}`);
    }
  }
  return `(${clauses.join(" OR ")})`;
}

function buildWhereClause(table: string, filters: QueryFilter[], params: unknown[]): string {
  const def = TABLE_DEFS[table];
  const clauses: string[] = [];
  for (const f of filters) {
    if (f.op === "or") {
      clauses.push(parseOrToken(table, String(f.val || ""), params));
      continue;
    }
    const col = String(f.col || "");
    if (!def.columns.has(col)) throw new Error(`Columna de filtro inválida en ${table}: ${col}`);
    if (f.op === "is") {
      if (f.val === null) clauses.push(`"${col}" IS NULL`);
      else if (f.val === true) clauses.push(`"${col}" IS TRUE`);
      else if (f.val === false) clauses.push(`"${col}" IS FALSE`);
      else throw new Error(`Valor IS inválido en ${table}.${col}`);
    } else if (f.op === "in") {
      const arr = Array.isArray(f.val) ? f.val : [];
      if (arr.length === 0) {
        clauses.push("FALSE");
      } else {
        params.push(arr);
        clauses.push(`"${col}" = ANY($${params.length})`);
      }
    } else {
      params.push(f.val);
      const sqlOp =
        f.op === "eq" ? "=" :
        f.op === "neq" ? "!=" :
        f.op === "gt" ? ">" :
        f.op === "gte" ? ">=" :
        f.op === "lt" ? "<" :
        f.op === "lte" ? "<=" :
        f.op === "ilike" ? "ILIKE" : "LIKE";
      clauses.push(`"${col}" ${sqlOp} $${params.length}`);
    }
  }
  return clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : "";
}

function hasAnyRole(user: AuthUser | null, allowed: AppRole[]): boolean {
  return Boolean(user && user.roles.some((r) => allowed.includes(r)));
}

function isStaffOrAdmin(user: AuthUser | null): boolean {
  return Boolean(user && user.roles.some((r) => STAFF_ROLES.has(r)));
}

function authorizeAction(
  table: string,
  action: "select" | "insert" | "update" | "upsert" | "delete",
  user: AuthUser | null,
  filters: QueryFilter[],
  payload: unknown,
): string | null {
  if (!user) {
    if (action === "select" && PUBLIC_READ_TABLES.has(table)) return null;
    return "Sesión requerida.";
  }

  if (hasAnyRole(user, ["admin", "director"])) return null;

  if (action === "select") {
    if (CATALOG_READ_TABLES.has(table)) return null;
    if (isStaffOrAdmin(user)) return null;
    if (hasAnyRole(user, ["tutor"])) return null;

    // Student reads
    if (table === "profiles") return null; // needed for tutor display names & own profile
    if (table === "user_roles" || table === "enrollments" || table === "payments" ||
        table === "activity_submissions" || table === "user_resource_views" ||
        table === "evaluation_responses" || table === "complaints" ||
        table === "attendance_records" || table === "attendance_sessions" ||
        table === "student_absences") {
      return null;
    }
    if (table === "certificate_requests") {
      const hasOwnFilter = filters.some((f) => f.op === "eq" && f.col === "student_id" && f.val === user.id);
      return hasOwnFilter ? null : "Solo puedes consultar tus propios certificados.";
    }
    return "Permiso insuficiente.";
  }

  // Write operations
  if (hasAnyRole(user, ["secretary"])) {
    if (["profiles", "user_roles", "enrollments", "student_absences", "campuses", "programs",
         "subjects", "certificate_requests", "library_resources", "complaints",
         "attendance_records", "attendance_sessions", "payments"].includes(table)) {
      return null;
    }
  }
  if (hasAnyRole(user, ["finance"])) {
    if (["payments", "enrollments", "profiles", "scholarships", "subjects", "complaints"].includes(table)) {
      return null;
    }
  }
  if (hasAnyRole(user, ["academic"])) {
    if (["programs", "subjects", "subject_units", "unit_resources", "unit_activities",
         "class_schedules", "pei_documents", "institutional_evaluations",
         "certificate_requests", "complaints", "enrollments"].includes(table)) {
      return null;
    }
  }
  if (hasAnyRole(user, ["tutor"])) {
    if (["subjects", "subject_units", "unit_resources", "unit_activities",
         "activity_submissions", "enrollments", "attendance_sessions",
         "attendance_records", "live_sessions", "subject_messages",
         "study_groups", "study_group_members", "group_messages", "profiles"].includes(table)) {
      return null;
    }
  }

  // Student self-scoped writes
  const def = TABLE_DEFS[table];
  if (table === "study_groups" && action === "insert") {
    const row = Array.isArray(payload) ? payload[0] : payload;
    if (row && (row as Record<string, unknown>).created_by === user.id) return null;
  }
  if (def.ownerCol && ["profiles", "enrollments", "payments", "activity_submissions",
      "user_resource_views", "evaluation_responses", "complaints",
      "subject_messages", "study_group_members", "group_messages"].includes(table)) {
    const ownerCol = def.ownerCol;
    if (action === "insert" || action === "upsert") {
      const rows = Array.isArray(payload) ? payload : [payload];
      const allOwned = rows.every((r) => r && (r as Record<string, unknown>)[ownerCol] === user.id);
      if (allOwned) return null;
    } else {
      const hasOwnFilter = filters.some((f) => f.op === "eq" && f.col === ownerCol && f.val === user.id);
      if (hasOwnFilter) return null;
    }
  }

  return "No tienes permisos para modificar este recurso.";
}

async function hydrateRelations(
  sql: NeonQueryFunction<false, false>,
  table: string,
  rows: Array<Record<string, unknown>>,
  relations: ParsedRelation[],
): Promise<Array<Record<string, unknown>>> {
  if (rows.length === 0 || relations.length === 0) return rows;
  const def = TABLE_DEFS[table];

  let currentRows = rows;

  for (const rel of relations) {
    const meta = def.relations[rel.targetName];
    const targetDef = TABLE_DEFS[meta.targetTable];
    const targetCols = rel.cols.includes("*")
      ? Array.from(targetDef.columns)
      : rel.cols.filter((c) => targetDef.columns.has(c));
    if (!targetCols.includes(meta.foreignCol)) targetCols.push(meta.foreignCol);

    const colSql = targetCols.map((c) => `"${c}"`).join(", ");

    if (meta.type === "many_to_one") {
      const ids = Array.from(new Set(currentRows.map((r) => r[meta.localCol]).filter(Boolean)));
      if (ids.length === 0) {
        for (const r of currentRows) r[rel.alias] = null;
        if (rel.inner) currentRows = [];
        continue;
      }
      const relRows = (await sql.query(
        `SELECT ${colSql} FROM public."${meta.targetTable}" WHERE "${meta.foreignCol}" = ANY($1)`,
        [ids],
      )) as Array<Record<string, unknown>>;
      const byId = new Map<unknown, Record<string, unknown>>();
      for (const rr of relRows) byId.set(rr[meta.foreignCol], rr);

      for (const r of currentRows) {
        const hit = byId.get(r[meta.localCol]) ?? null;
        r[rel.alias] = hit;
      }
      if (rel.inner) {
        currentRows = currentRows.filter((r) => r[rel.alias] !== null);
      }
    } else {
      const ids = Array.from(new Set(currentRows.map((r) => r[meta.localCol]).filter(Boolean)));
      if (ids.length === 0) {
        for (const r of currentRows) r[rel.alias] = [];
        continue;
      }
      const relRows = (await sql.query(
        `SELECT ${colSql} FROM public."${meta.targetTable}" WHERE "${meta.foreignCol}" = ANY($1)`,
        [ids],
      )) as Array<Record<string, unknown>>;
      const grouped = new Map<unknown, Array<Record<string, unknown>>>();
      for (const rr of relRows) {
        const k = rr[meta.foreignCol];
        const list = grouped.get(k) || [];
        list.push(rr);
        grouped.set(k, list);
      }
      for (const r of currentRows) {
        r[rel.alias] = grouped.get(r[meta.localCol]) || [];
      }
    }
  }

  return currentRows;
}

// ---------- Auth Route Handlers ----------
async function handleAuthRequest(
  request: Request,
  pathname: string,
  sql: NeonQueryFunction<false, false>,
  authSecret: string,
  env: NeonWorkerEnv,
): Promise<Response> {
  if (request.method === "POST" && pathname === "/api/auth/signup") {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
      options?: { data?: Record<string, unknown> };
    };
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const meta = body.options?.data || {};
    if (!email || !email.includes("@")) return errRes("Correo electrónico inválido.", 400);
    if (password.length < 6) return errRes("La contraseña debe tener al menos 6 caracteres.", 400);

    const requestedRole = typeof meta.role === "string" && meta.role.trim() ? meta.role.trim() as AppRole : "student";
    const allowedRoles: AppRole[] = ["admin", "tutor", "student", "director", "secretary", "finance", "academic"];
    const finalRole: AppRole = allowedRoles.includes(requestedRole) ? requestedRole : "student";

    if (finalRole !== "student") {
      const caller = await loadAuthUser(request, sql, authSecret);
      const isStaffCaller = hasAnyRole(caller, ["admin", "director", "secretary"]);
      const expectedCode = getEnvSecret(env, "STAFF_ACCESS_CODE") || "IBL2025STAFF";
      const providedCode = typeof meta.accessCode === "string" ? meta.accessCode.trim() : "";
      if (!isStaffCaller && providedCode !== expectedCode) {
        return errRes("Código de acceso institucional requerido para registrar personal.", 403);
      }
    }

    const existing = (await sql.query("SELECT id FROM public.users WHERE lower(email) = $1 LIMIT 1", [email])) as Array<{ id: string }>;
    if (existing.length > 0) {
      return errRes("Ya existe una cuenta registrada con este correo.", 409);
    }

    const passwordHash = await hashPassword(password);
    const createdUsers = (await sql.query(
      "INSERT INTO public.users (email, password_hash) VALUES ($1, $2) RETURNING id, email, token_version",
      [email, passwordHash],
    )) as Array<{ id: string; email: string; token_version: number }>;

    const userRow = createdUsers[0];
    const fullName = typeof meta.full_name === "string" && meta.full_name.trim() ? meta.full_name.trim() : email;
    const programId = typeof meta.program_id === "string" && meta.program_id.trim() ? meta.program_id.trim() : null;
    const campusId = typeof meta.campus_id === "string" && meta.campus_id.trim() ? meta.campus_id.trim() : null;
    const phone = typeof meta.phone === "string" && meta.phone.trim() ? meta.phone.trim() : null;
    const address = typeof meta.address === "string" && meta.address.trim() ? meta.address.trim() : null;
    const verificationStatus =
      meta.verification_status === "aprobado" || meta.verification_status === "rechazado"
        ? meta.verification_status
        : "pendiente";

    await sql.query(
      `INSERT INTO public.profiles (
        user_id, full_name, program_id, campus_id, phone, address, verification_status,
        has_cedula, has_foto, has_diploma, has_carta_pastoral
      ) VALUES ($1, $2, $3, $4, $5, $6, $7::public.verification_status, $8, $9, $10, $11)`,
      [
        userRow.id, fullName, programId, campusId, phone, address, verificationStatus,
        Boolean(meta.has_cedula), Boolean(meta.has_foto), Boolean(meta.has_diploma), Boolean(meta.has_carta_pastoral),
      ],
    );

    await sql.query(
      "INSERT INTO public.user_roles (user_id, role) VALUES ($1, $2::public.app_role) ON CONFLICT (user_id, role) DO NOTHING",
      [userRow.id, finalRole],
    );

    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
    const token = await signJwt({ sub: userRow.id, email: userRow.email, tv: userRow.token_version, exp }, authSecret);
    const userObj = {
      id: userRow.id,
      email: userRow.email,
      user_metadata: { full_name: fullName, program_id: programId, campus_id: campusId },
    };

    return jsonRes({
      data: { user: userObj, session: { access_token: token, token_type: "bearer", expires_at: exp, user: userObj } },
      error: null,
    });
  }

  if (request.method === "POST" && pathname === "/api/auth/signin") {
    const body = (await request.json().catch(() => ({}))) as { email?: string; password?: string };
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return errRes("Correo y contraseña requeridos.", 400);

    const rows = (await sql.query(
      `SELECT u.id, u.email, u.password_hash, u.token_version, u.is_active, p.full_name, p.program_id, p.campus_id
       FROM public.users u
       LEFT JOIN public.profiles p ON p.user_id = u.id
       WHERE lower(u.email) = $1 LIMIT 1`,
      [email],
    )) as Array<Record<string, unknown>>;

    const u = rows[0];
    if (!u || !(await verifyPassword(password, String(u.password_hash || "")))) {
      return errRes("Invalid login credentials", 401);
    }
    if (u.is_active === false) {
      return errRes("Cuenta deshabilitada.", 403);
    }

    const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
    const token = await signJwt(
      { sub: String(u.id), email: String(u.email), tv: Number(u.token_version ?? 1), exp },
      authSecret,
    );
    const userObj = {
      id: String(u.id),
      email: String(u.email),
      user_metadata: {
        full_name: u.full_name ?? null,
        program_id: u.program_id ?? null,
        campus_id: u.campus_id ?? null,
      },
    };

    return jsonRes({
      data: { user: userObj, session: { access_token: token, token_type: "bearer", expires_at: exp, user: userObj } },
      error: null,
    });
  }

  if (request.method === "GET" && (pathname === "/api/auth/user" || pathname === "/api/auth/session")) {
    const authUser = await loadAuthUser(request, sql, authSecret);
    if (!authUser) {
      return jsonRes({ data: { user: null, session: null }, error: null });
    }
    const token = (request.headers.get("authorization") || "").slice(7).trim();
    const userObj = { id: authUser.id, email: authUser.email, user_metadata: authUser.user_metadata };
    return jsonRes({
      data: {
        user: userObj,
        session: { access_token: token, token_type: "bearer", user: userObj },
      },
      error: null,
    });
  }

  if (request.method === "POST" && pathname === "/api/auth/update-user") {
    const authUser = await loadAuthUser(request, sql, authSecret);
    if (!authUser) return errRes("No autenticado.", 401);
    const body = (await request.json().catch(() => ({}))) as { password?: string };
    if (body.password) {
      if (body.password.length < 6) return errRes("Mínimo 6 caracteres.", 400);
      const hash = await hashPassword(body.password);
      await sql.query("UPDATE public.users SET password_hash = $1 WHERE id = $2", [hash, authUser.id]);
    }
    return jsonRes({ data: { user: { id: authUser.id, email: authUser.email, user_metadata: authUser.user_metadata } }, error: null });
  }

  if (request.method === "POST" && pathname === "/api/auth/signout") {
    return jsonRes({ error: null });
  }

  return errRes("Ruta auth no encontrada.", 404);
}

// ---------- DB Query Handler ----------
async function handleDbRequest(
  request: Request,
  sql: NeonQueryFunction<false, false>,
  authSecret: string,
): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as {
    table?: string;
    action?: "select" | "insert" | "update" | "upsert" | "delete";
    select?: string;
    count?: "exact";
    head?: boolean;
    filters?: QueryFilter[];
    orders?: Array<{ col: string; ascending?: boolean }>;
    limit?: number;
    single?: boolean;
    maybeSingle?: boolean;
    payload?: unknown;
    onConflict?: string;
    returning?: boolean;
  };

  const table = String(body.table || "");
  if (!TABLE_DEFS[table]) return errRes(`Tabla inválida: ${table}`, 400);
  const def = TABLE_DEFS[table];
  const action = body.action || "select";
  const filters = Array.isArray(body.filters) ? body.filters : [];

  const authUser = await loadAuthUser(request, sql, authSecret);
  const authErr = authorizeAction(table, action, authUser, filters, body.payload);
  if (authErr) return errRes(authErr, authUser ? 403 : 401);

  try {
    if (action === "select") {
      if (body.head && body.count === "exact") {
        const params: unknown[] = [];
        const whereSql = buildWhereClause(table, filters, params);
        const rows = (await sql.query(`SELECT COUNT(*)::int AS total FROM public."${table}" ${whereSql}`, params)) as Array<{ total: number }>;
        return jsonRes({ data: null, count: rows[0]?.total ?? 0, error: null });
      }

      const { columns, relations } = parseSelectClause(table, body.select);
      const colSql = columns.map((c) => `"${c}"`).join(", ");
      const params: unknown[] = [];
      const whereSql = buildWhereClause(table, filters, params);

      const orderClauses: string[] = [];
      for (const ord of body.orders || []) {
        if (def.columns.has(ord.col)) {
          orderClauses.push(`"${ord.col}" ${ord.ascending === false ? "DESC" : "ASC"}`);
        }
      }
      const orderSql = orderClauses.length ? `ORDER BY ${orderClauses.join(", ")}` : "";
      const limitSql =
        typeof body.limit === "number" && body.limit > 0 && body.limit <= 1000
          ? `LIMIT ${Math.floor(body.limit)}`
          : "";

      const baseRows = (await sql.query(
        `SELECT ${colSql} FROM public."${table}" ${whereSql} ${orderSql} ${limitSql}`,
        params,
      )) as Array<Record<string, unknown>>;

      const hydrated = await hydrateRelations(sql, table, baseRows, relations);

      if (body.single) {
        if (hydrated.length !== 1) return errRes("No se encontró exactamente 1 registro.", 406);
        return jsonRes({ data: hydrated[0], error: null });
      }
      if (body.maybeSingle) {
        return jsonRes({ data: hydrated[0] ?? null, error: null });
      }
      return jsonRes({ data: hydrated, count: body.count === "exact" ? hydrated.length : undefined, error: null });
    }

    if (action === "insert" || action === "upsert") {
      const items = (Array.isArray(body.payload) ? body.payload : [body.payload]).filter(Boolean) as Array<Record<string, unknown>>;
      if (items.length === 0) return errRes("Payload vacío.", 400);

      const allCols = Array.from(
        new Set(items.flatMap((it) => Object.keys(it).filter((k) => def.columns.has(k)))),
      );
      if (allCols.length === 0) return errRes("Sin columnas válidas para insertar.", 400);

      const params: unknown[] = [];
      const rowTuples = items.map((it) => {
        const placeholders = allCols.map((col) => {
          const val = it[col];
          params.push(val === undefined ? null : val);
          return `$${params.length}`;
        });
        return `(${placeholders.join(", ")})`;
      });

      const colsSql = allCols.map((c) => `"${c}"`).join(", ");
      let conflictSql = "";
      if (action === "upsert" && body.onConflict) {
        const conflictCols = body.onConflict
          .split(",")
          .map((c) => c.trim())
          .filter((c) => def.columns.has(c));
        if (conflictCols.length > 0) {
          const updates = allCols
            .filter((c) => !conflictCols.includes(c))
            .map((c) => `"${c}" = EXCLUDED."${c}"`);
          conflictSql = updates.length
            ? `ON CONFLICT (${conflictCols.map((c) => `"${c}"`).join(", ")}) DO UPDATE SET ${updates.join(", ")}`
            : `ON CONFLICT (${conflictCols.map((c) => `"${c}"`).join(", ")}) DO NOTHING`;
        }
      }

      const retSql = body.returning ? "RETURNING *" : "";
      const rows = (await sql.query(
        `INSERT INTO public."${table}" (${colsSql}) VALUES ${rowTuples.join(", ")} ${conflictSql} ${retSql}`,
        params,
      )) as Array<Record<string, unknown>>;

      if (!body.returning) return jsonRes({ data: null, error: null });
      if (body.single) return jsonRes({ data: rows[0] ?? null, error: null });
      if (body.maybeSingle) return jsonRes({ data: rows[0] ?? null, error: null });
      return jsonRes({ data: rows, error: null });
    }

    if (action === "update") {
      const patch = (body.payload || {}) as Record<string, unknown>;
      const patchCols = Object.keys(patch).filter((k) => def.columns.has(k));
      if (patchCols.length === 0) return errRes("Sin columnas válidas para actualizar.", 400);

      const params: unknown[] = [];
      const sets = patchCols.map((col) => {
        params.push(patch[col] === undefined ? null : patch[col]);
        return `"${col}" = $${params.length}`;
      });
      const whereSql = buildWhereClause(table, filters, params);
      if (!whereSql) return errRes("UPDATE requiere al menos un filtro.", 400);

      const retSql = body.returning ? "RETURNING *" : "";
      const rows = (await sql.query(
        `UPDATE public."${table}" SET ${sets.join(", ")} ${whereSql} ${retSql}`,
        params,
      )) as Array<Record<string, unknown>>;

      if (!body.returning) return jsonRes({ data: null, error: null });
      if (body.single || body.maybeSingle) return jsonRes({ data: rows[0] ?? null, error: null });
      return jsonRes({ data: rows, error: null });
    }

    if (action === "delete") {
      const params: unknown[] = [];
      const whereSql = buildWhereClause(table, filters, params);
      if (!whereSql) return errRes("DELETE requiere al menos un filtro.", 400);
      await sql.query(`DELETE FROM public."${table}" ${whereSql}`, params);
      return jsonRes({ data: null, error: null });
    }

    return errRes("Acción inválida.", 400);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error de base de datos.";
    return errRes(msg, 400);
  }
}

// ---------- RPC Handler ----------
async function handleRpcRequest(
  request: Request,
  sql: NeonQueryFunction<false, false>,
  authSecret: string,
): Promise<Response> {
  const authUser = await loadAuthUser(request, sql, authSecret);
  if (!authUser) return errRes("No autenticado.", 401);

  const body = (await request.json().catch(() => ({}))) as {
    fn?: string;
    args?: Record<string, unknown>;
  };

  if (body.fn === "setup_new_student") {
    if (!hasAnyRole(authUser, ["admin", "director", "secretary"])) {
      return errRes("Acceso denegado: requiere rol administrativo o secretaría.", 403);
    }
    const args = body.args || {};
    const userId = String(args.p_user_id || "");
    const programId = String(args.p_program_id || "");
    if (!userId || !programId) return errRes("Faltan p_user_id o p_program_id.", 400);

    await sql.query(
      "INSERT INTO public.user_roles (user_id, role) VALUES ($1, 'student'::public.app_role) ON CONFLICT (user_id, role) DO NOTHING",
      [userId],
    );
    await sql.query(
      `UPDATE public.profiles
       SET verification_status = 'aprobado'::public.verification_status,
           has_cedula = $2,
           has_foto = $3,
           has_diploma = $4,
           has_carta_pastoral = $5
       WHERE user_id = $1`,
      [
        userId,
        Boolean(args.p_has_cedula),
        Boolean(args.p_has_foto),
        Boolean(args.p_has_diploma),
        Boolean(args.p_has_carta_pastoral),
      ],
    );
    await sql.query(
      `INSERT INTO public.enrollments (user_id, subject_id, academic_status, payment_status)
       SELECT $1, id, 'pendiente'::public.academic_status, 'pendiente'::public.payment_status
       FROM public.subjects
       WHERE program_id = $2
       ON CONFLICT (user_id, subject_id) DO NOTHING`,
      [userId, programId],
    );
    return jsonRes({ data: null, error: null });
  }

  if (body.fn === "get_student_email") {
    if (!hasAnyRole(authUser, ["admin", "director", "secretary"])) {
      return errRes("Acceso denegado: se requiere rol de administrador o secretaría.", 403);
    }
    const targetId = String(body.args?._user_id || "");
    if (!targetId) return errRes("Falta _user_id.", 400);
    const rows = (await sql.query("SELECT email FROM public.users WHERE id = $1 LIMIT 1", [targetId])) as Array<{ email: string }>;
    return jsonRes({ data: rows[0]?.email ?? null, error: null });
  }

  return errRes(`RPC no soportada: ${String(body.fn || "")}`, 404);
}

// ---------- Storage Handler (Neon stored_files) ----------
async function handleStorageRequest(
  request: Request,
  pathname: string,
  sql: NeonQueryFunction<false, false>,
  authSecret: string,
): Promise<Response> {
  if (request.method === "POST" && pathname === "/api/storage/upload") {
    const authUser = await loadAuthUser(request, sql, authSecret);
    if (!authUser) return errRes("Sesión requerida para subir archivos.", 401);

    const form = await request.formData();
    const bucket = String(form.get("bucket") || "").trim();
    const filePath = String(form.get("path") || "").trim().replace(/^\/+/, "");
    const file = form.get("file");
    if (!bucket || !filePath || !(file instanceof File)) {
      return errRes("Faltan bucket, path o file.", 400);
    }
    if (file.size > 4 * 1024 * 1024) {
      return errRes("El archivo supera el límite de 4 MB permitido por el servidor.", 413);
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const dataBase64 = bytesToBase64(bytes);
    const contentType = file.type || "application/octet-stream";

    await sql.query(
      `INSERT INTO public.stored_files (bucket, path, content_type, size_bytes, data_base64, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (bucket, path) DO UPDATE
         SET content_type = EXCLUDED.content_type,
             size_bytes = EXCLUDED.size_bytes,
             data_base64 = EXCLUDED.data_base64,
             created_by = EXCLUDED.created_by`,
      [bucket, filePath, contentType, file.size, dataBase64, authUser.id],
    );

    return jsonRes({ data: { path: filePath }, error: null });
  }

  if (request.method === "POST" && pathname === "/api/storage/signed-url") {
    const authUser = await loadAuthUser(request, sql, authSecret);
    if (!authUser) return errRes("No autenticado.", 401);

    const body = (await request.json().catch(() => ({}))) as {
      bucket?: string;
      path?: string;
      expiresIn?: number;
    };
    const bucket = String(body.bucket || "").trim();
    const filePath = String(body.path || "").trim().replace(/^\/+/, "");
    if (!bucket || !filePath) return errRes("Faltan bucket o path.", 400);

    const ttl = Math.min(Number(body.expiresIn || 3600), 315360000);
    const exp = Math.floor(Date.now() / 1000) + ttl;
    const sig = await hmacSign(`${bucket}/${filePath}:${exp}`, authSecret);
    const origin = new URL(request.url).origin;
    const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
    const signedUrl = `${origin}/api/files/${encodeURIComponent(bucket)}/${encodedPath}?exp=${exp}&sig=${encodeURIComponent(sig)}`;
    return jsonRes({ data: { signedUrl }, error: null });
  }

  if (request.method === "GET" && pathname.startsWith("/api/files/")) {
    const rest = pathname.slice("/api/files/".length);
    const slashIdx = rest.indexOf("/");
    if (slashIdx <= 0) return new Response("Not found", { status: 404 });
    const bucket = decodeURIComponent(rest.slice(0, slashIdx));
    const filePath = rest
      .slice(slashIdx + 1)
      .split("/")
      .map(decodeURIComponent)
      .join("/");

    if (bucket === "student-docs") {
      const url = new URL(request.url);
      const exp = Number(url.searchParams.get("exp") || 0);
      const sig = url.searchParams.get("sig") || "";
      const validSig = exp > Math.floor(Date.now() / 1000) && (await hmacVerify(`${bucket}/${filePath}:${exp}`, sig, authSecret));
      if (!validSig) {
        const authUser = await loadAuthUser(request, sql, authSecret);
        if (!authUser) return new Response("Unauthorized", { status: 401 });
      }
    }

    const rows = (await sql.query(
      "SELECT content_type, data_base64 FROM public.stored_files WHERE bucket = $1 AND path = $2 LIMIT 1",
      [bucket, filePath],
    )) as Array<{ content_type: string; data_base64: string }>;

    if (!rows[0]) return new Response("Archivo no encontrado", { status: 404 });
    const bytes = base64ToBytes(rows[0].data_base64);
    return new Response(bytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        "content-type": rows[0].content_type || "application/octet-stream",
        "cache-control": bucket === "student-docs" ? "private, max-age=3600" : "public, max-age=86400",
      },
    });
  }

  return errRes("Ruta de storage no encontrada.", 404);
}

// ---------- NeuroLabs cPanel Admin API (X-Master-Key) ----------
const CPANEL_ALLOWED_ROLES: AppRole[] = [
  "director",
  "admin",
  "academic",
  "finance",
  "secretary",
  "tutor",
  "student",
];

function getCpanelCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") || "";
  const allowed =
    /^https:\/\/([a-z0-9-]+\.)?neurolabsolutions\.org$/i.test(origin) ||
    /^https:\/\/([a-z0-9-]+\.)?neurolabs-saas-admin\.pages\.dev$/i.test(origin) ||
    /^http:\/\/localhost(:\d+)?$/i.test(origin);
  return {
    "access-control-allow-origin": allowed ? origin : "https://admin.neurolabsolutions.org",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Content-Type, X-Master-Key",
    "access-control-max-age": "86400",
    vary: "Origin",
  };
}

function cpanelJson(request: Request, payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...getCpanelCorsHeaders(request),
    },
  });
}

function constantTimeEqual(a: string, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function verifyMasterAdminKey(request: Request, env: NeonWorkerEnv): Promise<boolean> {
  const provided = (request.headers.get("x-master-key") || "").trim();
  if (!provided) return false;
  const localMaster = getEnvSecret(env, "MASTER_ADMIN_KEY");
  if (localMaster) {
    return constantTimeEqual(provided, localMaster);
  }
  // Fallback seguro: validar X-Master-Key contra el gateway maestro de NeuroLabs
  try {
    const check = await fetch("https://api.neurolabsolutions.org/admin/tenants", {
      method: "GET",
      headers: { "x-master-key": provided },
    });
    return check.ok;
  } catch {
    return false;
  }
}

async function handleCpanelRequest(
  request: Request,
  pathname: string,
  sql: NeonQueryFunction<false, false>,
  env: NeonWorkerEnv,
): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: getCpanelCorsHeaders(request) });
  }

  const authorized = await verifyMasterAdminKey(request, env);
  if (!authorized) {
    return cpanelJson(request, { ok: false, error: "X-Master-Key inválida o requerida." }, 401);
  }

  if (request.method === "GET" && pathname === "/api/cpanel/users") {
    const [userRows, campusRows, programRows] = await Promise.all([
      sql.query(
        `SELECT
           u.id,
           u.email,
           u.is_active,
           u.created_at,
           p.full_name,
           p.phone,
           p.campus_id,
           p.program_id,
           p.verification_status,
           c.name AS campus_name,
           pr.name AS program_name,
           COALESCE(
             ARRAY_AGG(ur.role::text ORDER BY ur.created_at) FILTER (WHERE ur.role IS NOT NULL),
             ARRAY[]::text[]
           ) AS roles
         FROM public.users u
         LEFT JOIN public.profiles p ON p.user_id = u.id
         LEFT JOIN public.campuses c ON c.id = p.campus_id
         LEFT JOIN public.programs pr ON pr.id = p.program_id
         LEFT JOIN public.user_roles ur ON ur.user_id = u.id
         GROUP BY u.id, u.email, u.is_active, u.created_at, p.full_name, p.phone, p.campus_id, p.program_id, p.verification_status, c.name, pr.name
         ORDER BY u.created_at DESC`,
      ),
      sql.query("SELECT id, name, city FROM public.campuses ORDER BY name"),
      sql.query("SELECT id, name, slug FROM public.programs ORDER BY name"),
    ]);

    return cpanelJson(request, {
      ok: true,
      users: userRows,
      campuses: campusRows,
      programs: programRows,
    });
  }

  if (request.method === "POST" && pathname === "/api/cpanel/users") {
    const body = (await request.json().catch(() => ({}))) as {
      email?: string;
      password?: string;
      fullName?: string;
      role?: AppRole;
      roles?: AppRole[];
      campusId?: string | null;
      programId?: string | null;
      phone?: string | null;
    };

    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.fullName || "").trim();
    const requestedRoles = Array.isArray(body.roles) && body.roles.length > 0
      ? body.roles
      : [body.role || "secretary"];
    const validRoles = Array.from(new Set(requestedRoles.filter((r) => CPANEL_ALLOWED_ROLES.includes(r))));

    if (!email || !email.includes("@")) {
      return cpanelJson(request, { ok: false, error: "Correo electrónico inválido." }, 400);
    }
    if (!fullName) {
      return cpanelJson(request, { ok: false, error: "Nombre completo requerido." }, 400);
    }
    if (password.length < 6) {
      return cpanelJson(request, { ok: false, error: "La contraseña debe tener al menos 6 caracteres." }, 400);
    }
    if (validRoles.length === 0) {
      return cpanelJson(request, { ok: false, error: "Rol inválido." }, 400);
    }

    const existing = (await sql.query("SELECT id FROM public.users WHERE lower(email) = $1 LIMIT 1", [email])) as Array<{ id: string }>;
    if (existing.length > 0) {
      return cpanelJson(request, { ok: false, error: "Ya existe un usuario registrado con ese correo." }, 409);
    }

    const passwordHash = await hashPassword(password);
    const created = (await sql.query(
      "INSERT INTO public.users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email, passwordHash],
    )) as Array<{ id: string; email: string }>;

    const userId = created[0].id;
    const campusId = body.campusId && String(body.campusId).trim() ? String(body.campusId).trim() : null;
    const programId = body.programId && String(body.programId).trim() ? String(body.programId).trim() : null;
    const phone = body.phone && String(body.phone).trim() ? String(body.phone).trim() : null;

    await sql.query(
      `INSERT INTO public.profiles (user_id, full_name, campus_id, program_id, phone, verification_status)
       VALUES ($1, $2, $3, $4, $5, 'aprobado'::public.verification_status)`,
      [userId, fullName, campusId, programId, phone],
    );

    for (const r of validRoles) {
      await sql.query(
        "INSERT INTO public.user_roles (user_id, role) VALUES ($1, $2::public.app_role) ON CONFLICT (user_id, role) DO NOTHING",
        [userId, r],
      );
    }

    return cpanelJson(request, { ok: true, id: userId, email, roles: validRoles });
  }

  if (request.method === "POST" && pathname === "/api/cpanel/users/role") {
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      role?: AppRole;
      roles?: AppRole[];
    };
    const userId = String(body.userId || "").trim();
    const list = Array.isArray(body.roles) && body.roles.length > 0
      ? body.roles
      : (body.role ? [body.role] : []);
    const validRoles = Array.from(new Set(list.filter((r) => CPANEL_ALLOWED_ROLES.includes(r))));
    if (!userId || validRoles.length === 0) {
      return cpanelJson(request, { ok: false, error: "Se requiere userId y al menos un rol válido." }, 400);
    }

    await sql.query("DELETE FROM public.user_roles WHERE user_id = $1", [userId]);
    for (const r of validRoles) {
      await sql.query(
        "INSERT INTO public.user_roles (user_id, role) VALUES ($1, $2::public.app_role) ON CONFLICT (user_id, role) DO NOTHING",
        [userId, r],
      );
    }
    await sql.query("UPDATE public.users SET token_version = token_version + 1 WHERE id = $1", [userId]);
    return cpanelJson(request, { ok: true, userId, roles: validRoles });
  }

  if (request.method === "POST" && pathname === "/api/cpanel/users/toggle") {
    const body = (await request.json().catch(() => ({}))) as { userId?: string; isActive?: boolean };
    const userId = String(body.userId || "").trim();
    if (!userId || typeof body.isActive !== "boolean") {
      return cpanelJson(request, { ok: false, error: "Se requiere userId e isActive." }, 400);
    }
    await sql.query(
      "UPDATE public.users SET is_active = $2, token_version = token_version + 1 WHERE id = $1",
      [userId, body.isActive],
    );
    return cpanelJson(request, { ok: true, userId, isActive: body.isActive });
  }

  if (request.method === "POST" && pathname === "/api/cpanel/users/password") {
    const body = (await request.json().catch(() => ({}))) as { userId?: string; newPassword?: string };
    const userId = String(body.userId || "").trim();
    const newPassword = String(body.newPassword || "");
    if (!userId || newPassword.length < 6) {
      return cpanelJson(request, { ok: false, error: "Contraseña mínima de 6 caracteres." }, 400);
    }
    const hash = await hashPassword(newPassword);
    await sql.query(
      "UPDATE public.users SET password_hash = $2, token_version = token_version + 1 WHERE id = $1",
      [userId, hash],
    );
    return cpanelJson(request, { ok: true, userId });
  }

  return cpanelJson(request, { ok: false, error: "Ruta cPanel no encontrada." }, 404);
}

// ---------- Main API Router ----------
export async function handleIblApiRequest(request: Request, env: NeonWorkerEnv): Promise<Response | null> {
  const url = new URL(request.url);
  const { pathname } = url;
  if (!pathname.startsWith("/api/")) return null;

  const databaseUrl = getEnvSecret(env, "DATABASE_URL");
  const authSecret = getEnvSecret(env, "AUTH_SECRET");
  if (!databaseUrl) return errRes("Falta el secret DATABASE_URL de Neon en Cloudflare Workers.", 500);
  if (!authSecret) return errRes("Falta el secret AUTH_SECRET en Cloudflare Workers.", 500);

  const sql = neon(databaseUrl);
  await ensureSchemaUpgrades(sql);

  if (pathname.startsWith("/api/cpanel/")) {
    return handleCpanelRequest(request, pathname, sql, env);
  }
  if (pathname.startsWith("/api/auth/")) {
    return handleAuthRequest(request, pathname, sql, authSecret, env);
  }
  if (pathname === "/api/db" && request.method === "POST") {
    return handleDbRequest(request, sql, authSecret);
  }
  if (pathname === "/api/rpc" && request.method === "POST") {
    return handleRpcRequest(request, sql, authSecret);
  }
  if (pathname.startsWith("/api/storage/") || pathname.startsWith("/api/files/")) {
    return handleStorageRequest(request, pathname, sql, authSecret);
  }

  return errRes("Endpoint API no encontrado.", 404);
}
