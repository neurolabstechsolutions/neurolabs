export interface User {
  id: string;
  email?: string;
  user_metadata: Record<string, unknown>;
}

export interface Session {
  access_token: string;
  token_type: string;
  expires_at?: number;
  user: User;
}

type AuthListener = (event: string, session: Session | null) => void;

const SESSION_STORAGE_KEY = "ibl_neon_session_v1";

function readStoredSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.access_token || !parsed?.user?.id) return null;
    if (parsed.expires_at && parsed.expires_at < Math.floor(Date.now() / 1000)) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSession(session: Session | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

function makeError(message: string) {
  return { message, name: "NeonApiError" };
}

interface FilterItem {
  op: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "ilike" | "like" | "is" | "in" | "or";
  col?: string;
  val: unknown;
}

interface QueryResult<T = any> {
  data: T;
  count?: number;
  error: { message: string } | null;
}

class NeonQueryBuilder implements PromiseLike<QueryResult> {
  private table: string;
  private getToken: () => string | null;
  private action: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private selectClause = "*";
  private countMode?: "exact";
  private headMode = false;
  private filters: FilterItem[] = [];
  private orders: Array<{ col: string; ascending: boolean }> = [];
  private limitNum?: number;
  private singleMode = false;
  private maybeSingleMode = false;
  private payload: unknown;
  private onConflictCol?: string;
  private returning = false;

  constructor(table: string, getToken: () => string | null) {
    this.table = table;
    this.getToken = getToken;
  }

  select(columns = "*", opts?: { count?: "exact"; head?: boolean }) {
    this.selectClause = columns;
    if (opts?.count) this.countMode = opts.count;
    if (opts?.head) this.headMode = opts.head;
    if (this.action !== "select") this.returning = true;
    return this;
  }

  insert(values: unknown) {
    this.action = "insert";
    this.payload = values;
    return this;
  }

  update(values: unknown) {
    this.action = "update";
    this.payload = values;
    return this;
  }

  upsert(values: unknown, opts?: { onConflict?: string }) {
    this.action = "upsert";
    this.payload = values;
    this.onConflictCol = opts?.onConflict;
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push({ op: "eq", col, val });
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push({ op: "neq", col, val });
    return this;
  }

  gt(col: string, val: unknown) {
    this.filters.push({ op: "gt", col, val });
    return this;
  }

  gte(col: string, val: unknown) {
    this.filters.push({ op: "gte", col, val });
    return this;
  }

  lt(col: string, val: unknown) {
    this.filters.push({ op: "lt", col, val });
    return this;
  }

  lte(col: string, val: unknown) {
    this.filters.push({ op: "lte", col, val });
    return this;
  }

  ilike(col: string, val: string) {
    this.filters.push({ op: "ilike", col, val });
    return this;
  }

  like(col: string, val: string) {
    this.filters.push({ op: "like", col, val });
    return this;
  }

  is(col: string, val: null | boolean) {
    this.filters.push({ op: "is", col, val });
    return this;
  }

  in(col: string, val: unknown[]) {
    this.filters.push({ op: "in", col, val });
    return this;
  }

  or(expr: string) {
    this.filters.push({ op: "or", val: expr });
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, ascending: opts?.ascending !== false });
    return this;
  }

  limit(n: number) {
    this.limitNum = n;
    return this;
  }

  single() {
    this.singleMode = true;
    return this;
  }

  maybeSingle() {
    this.maybeSingleMode = true;
    return this;
  }

  private async execute(): Promise<QueryResult> {
    if (typeof window === "undefined") {
      return { data: this.singleMode || this.maybeSingleMode ? null : [], error: null };
    }
    try {
      const token = this.getToken();
      const res = await fetch("/api/db", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          table: this.table,
          action: this.action,
          select: this.selectClause,
          count: this.countMode,
          head: this.headMode,
          filters: this.filters,
          orders: this.orders,
          limit: this.limitNum,
          single: this.singleMode,
          maybeSingle: this.maybeSingleMode,
          payload: this.payload,
          onConflict: this.onConflictCol,
          returning: this.returning,
        }),
      });
      const json = (await res.json()) as QueryResult;
      if (!res.ok && !json.error) {
        return { data: null, error: makeError(`HTTP ${res.status}`) };
      }
      return json;
    } catch (err: unknown) {
      return { data: null, error: makeError(err instanceof Error ? err.message : "Error de red") };
    }
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

export function createNeonClient(options?: { persistSession?: boolean }) {
  const persist = options?.persistSession !== false;
  const listeners = new Set<AuthListener>();
  let memorySession: Session | null = null;

  const getSessionSync = (): Session | null => {
    if (persist) return readStoredSession();
    return memorySession;
  };

  const setSession = (event: string, session: Session | null) => {
    if (persist) writeStoredSession(session);
    else memorySession = session;
    for (const cb of listeners) {
      try {
        cb(event, session);
      } catch {
        // ignore listener failure
      }
    }
  };

  const getToken = () => getSessionSync()?.access_token ?? null;

  const auth = {
    onAuthStateChange(callback: AuthListener) {
      listeners.add(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              listeners.delete(callback);
            },
          },
        },
      };
    },

    async getSession(): Promise<{ data: { session: Session | null }; error: null }> {
      const local = getSessionSync();
      if (!local || typeof window === "undefined") {
        return { data: { session: local }, error: null };
      }
      try {
        const res = await fetch("/api/auth/session", {
          headers: { authorization: `Bearer ${local.access_token}` },
        });
        const json = (await res.json()) as { data?: { session?: Session | null } };
        const serverSession = json?.data?.session ?? null;
        if (!serverSession) {
          setSession("SIGNED_OUT", null);
          return { data: { session: null }, error: null };
        }
        const merged: Session = { ...local, ...serverSession, access_token: local.access_token };
        if (persist) writeStoredSession(merged);
        return { data: { session: merged }, error: null };
      } catch {
        return { data: { session: local }, error: null };
      }
    },

    async getUser(): Promise<{ data: { user: User | null }; error: { message: string } | null }> {
      const local = getSessionSync();
      if (!local || typeof window === "undefined") {
        return { data: { user: local?.user ?? null }, error: null };
      }
      try {
        const res = await fetch("/api/auth/user", {
          headers: { authorization: `Bearer ${local.access_token}` },
        });
        const json = (await res.json()) as { data?: { user?: User | null }; error?: { message: string } | null };
        return { data: { user: json?.data?.user ?? null }, error: json?.error ?? null };
      } catch (err: unknown) {
        return { data: { user: null }, error: makeError(err instanceof Error ? err.message : "Error de sesión") };
      }
    },

    async signInWithPassword(creds: { email: string; password: string }) {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(creds),
      });
      const json = (await res.json()) as { data?: { user: User; session: Session }; error?: { message: string } | null };
      if (!res.ok || json.error || !json.data?.session) {
        return { data: { user: null, session: null }, error: json.error || makeError("Credenciales inválidas") };
      }
      setSession("SIGNED_IN", json.data.session);
      return { data: json.data, error: null };
    },

    async signUp(args: { email: string; password: string; options?: { data?: Record<string, unknown>; emailRedirectTo?: string } }) {
      const token = getToken();
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(args),
      });
      const json = (await res.json()) as { data?: { user: User; session: Session }; error?: { message: string } | null };
      if (!res.ok || json.error || !json.data) {
        return { data: { user: null, session: null }, error: json.error || makeError("No se pudo crear la cuenta") };
      }
      if (persist && json.data.session) {
        setSession("SIGNED_IN", json.data.session);
      }
      return { data: json.data, error: null };
    },

    async updateUser(attrs: { password?: string }) {
      const token = getToken();
      const res = await fetch("/api/auth/update-user", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(attrs),
      });
      const json = (await res.json()) as { data?: { user: User }; error?: { message: string } | null };
      return { data: json.data ?? { user: null }, error: json.error ?? null };
    },

    async signOut() {
      try {
        await fetch("/api/auth/signout", { method: "POST" });
      } catch {
        // ignore
      }
      setSession("SIGNED_OUT", null);
      return { error: null };
    },
  };

  const storage = {
    from(bucket: string) {
      return {
        async upload(filePath: string, file: File, _opts?: Record<string, unknown>) {
          const token = getToken();
          const form = new FormData();
          form.append("bucket", bucket);
          form.append("path", filePath);
          form.append("file", file);
          const res = await fetch("/api/storage/upload", {
            method: "POST",
            headers: token ? { authorization: `Bearer ${token}` } : undefined,
            body: form,
          });
          const json = (await res.json()) as { data?: { path: string }; error?: { message: string } | null };
          if (!res.ok || json.error) {
            return { data: null, error: json.error || makeError("Error al subir archivo") };
          }
          return { data: json.data ?? { path: filePath }, error: null };
        },

        getPublicUrl(filePath: string) {
          const origin = typeof window !== "undefined" ? window.location.origin : "";
          const clean = filePath.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
          return {
            data: {
              publicUrl: `${origin}/api/files/${encodeURIComponent(bucket)}/${clean}`,
            },
          };
        },

        async createSignedUrl(filePath: string, expiresIn = 3600) {
          const token = getToken();
          const res = await fetch("/api/storage/signed-url", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              ...(token ? { authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ bucket, path: filePath, expiresIn }),
          });
          const json = (await res.json()) as { data?: { signedUrl: string }; error?: { message: string } | null };
          if (!res.ok || json.error || !json.data) {
            return { data: null, error: json.error || makeError("Error al firmar URL") };
          }
          return { data: json.data, error: null };
        },
      };
    },
  };

  return {
    auth,
    storage,
    from(table: string) {
      return new NeonQueryBuilder(table, getToken);
    },
    async rpc(fn: string, args?: Record<string, unknown>) {
      const token = getToken();
      const res = await fetch("/api/rpc", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ fn, args }),
      });
      const json = (await res.json()) as QueryResult;
      if (!res.ok && !json.error) {
        return { data: null, error: makeError(`HTTP ${res.status}`) };
      }
      return json;
    },
    channel(_name: string) {
      const ch = {
        on(_event: string, _filter: unknown, _cb: () => void) {
          return ch;
        },
        subscribe() {
          return ch;
        },
      };
      return ch;
    },
    async removeChannel(_ch: unknown) {
      return "ok";
    },
  };
}

export const neonClient = createNeonClient({ persistSession: true });
