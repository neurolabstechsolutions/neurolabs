import type { NeonQueryFunction } from '@neondatabase/serverless';

export interface MarketingUser {
  id: string;
  usuario: string;
  nombreCompleto: string;
  cargo: string;
  correo: string;
}

export interface MarketingCampaign {
  id: string;
  nombre: string;
  producto: string;
  canal: 'GOOGLE_SEO' | 'GOOGLE_ADS' | 'META_ADS' | 'INSTAGRAM' | 'WHATSAPP' | 'LINKEDIN' | 'TIKTOK' | 'NEURODOC';
  estado: 'ACTIVA' | 'PLANEADA' | 'PAUSADA' | 'FINALIZADA';
  urlDestino: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  urlFinal: string;
  presupuestoCop: number;
  metaLeads: number;
  notas: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface MarketingLead {
  id: string;
  nombre: string;
  empresa: string;
  telefono: string;
  correo: string;
  ciudad: string;
  servicio: string;
  canal: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  rutaOrigen: string;
  pais: string;
  estado: 'NUEVO' | 'CONTACTADO' | 'CALIFICADO' | 'ENVIADO_COMERCIAL' | 'GANADO' | 'DESCARTADO';
  valorEstimadoCop: number;
  mensaje: string;
  notas: string;
  oportunidadId?: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface MarketingContent {
  id: string;
  titulo: string;
  canal: 'WHATSAPP' | 'INSTAGRAM' | 'LINKEDIN' | 'FACEBOOK' | 'GOOGLE_ADS' | 'BLOG_SEO';
  producto: string;
  estado: 'BORRADOR' | 'LISTO' | 'PUBLICADO';
  fechaProgramada: string;
  copyTexto: string;
  urlAsociada: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface MarketingSocialPost {
  id: string;
  red: 'INSTAGRAM' | 'FACEBOOK' | 'TIKTOK' | 'LINKEDIN' | 'YOUTUBE' | 'WHATSAPP';
  formato: 'REEL' | 'VIDEO' | 'POST' | 'CARRUSEL' | 'STORY' | 'IMPULSO_PAUTA';
  titulo: string;
  urlPost: string;
  urlDestino: string;
  shortCode: string;
  estado: 'ORGANICO' | 'IMPULSADO' | 'PAUSADO' | 'FINALIZADO';
  alcance: number;
  vistas: number;
  likes: number;
  comentarios: number;
  compartidos: number;
  guardados: number;
  clics: number;
  inversionImpulsoCop: number;
  fechaPublicacion: string;
  notas: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface MarketingConfig {
  metaLeadsMes: number;
  metaVisitasMes: number;
  metaCampanasActivas: number;
  presupuestoPautaCop: number;
  adsensePubId: string;
  whatsappComercial: string;
  notasDireccion: string;
  seededOnce?: boolean;
}

export interface MarketingDeps {
  jsonResponse: (data: unknown, status?: number) => Response;
  hashPassword: (password: string, existingSaltHex?: string) => Promise<string>;
  verifyPassword: (password: string, storedHash: string) => Promise<boolean>;
  signJwt: (payload: any, secret: string) => Promise<string>;
  verifyJwt: (token: string, secret: string) => Promise<any>;
  isIpCurrentlyBlocked: (sql: NeonQueryFunction<false, false>, ip: string) => Promise<string | null>;
  recordSecurityEventAndDefend: (
    env: any,
    opts: {
      ip: string;
      pais: string;
      ruta: string;
      tipo: 'LOGIN_FALLIDO' | 'INTENTO_MASTER_KEY_INVALIDA' | 'SONDEO_ATAQUE' | 'BLOQUEO_MANUAL';
      detalle: string;
      threshold: number;
      blockMinutes: number;
    }
  ) => Promise<any>;
  extractDeleteId: (request: Request, url: URL) => Promise<string>;
}

let marketingSchemaReady = false;

export function buildDefaultMarketingConfig(): MarketingConfig {
  return {
    metaLeadsMes: 45,
    metaVisitasMes: 15000,
    metaCampanasActivas: 6,
    presupuestoPautaCop: 1200000,
    adsensePubId: 'ca-pub-8413991291102968',
    whatsappComercial: '573001234567',
    notasDireccion:
      'Estrategia 2027: 1) Posicionamiento orgánico masivo vía NeuroDoc (tools.neurolabsolutions.org) + AdSense; 2) Captación B2B de ERP DIAN, Agentes IA y SGDEA Ley 594 hacia neurolabsolutions.org/marketing-digital; 3) Escalado automático de leads calificados al equipo comercial.',
    seededOnce: true,
  };
}

function buildUtmLink(baseUrl: string, source: string, medium: string, campaign: string, content: string): string {
  try {
    const u = new URL(baseUrl.startsWith('http') ? baseUrl : `https://neurolabsolutions.org${baseUrl.startsWith('/') ? '' : '/'}${baseUrl}`);
    if (source) u.searchParams.set('utm_source', source);
    if (medium) u.searchParams.set('utm_medium', medium);
    if (campaign) u.searchParams.set('utm_campaign', campaign);
    if (content) u.searchParams.set('utm_content', content);
    return u.toString();
  } catch {
    return baseUrl;
  }
}

function buildDefaultCampaigns(): MarketingCampaign[] {
  const now = new Date().toISOString();
  const defs: Array<Omit<MarketingCampaign, 'urlFinal' | 'creadoEn' | 'actualizadoEn'>> = [
    {
      id: 'mkt-camp-neurodoc-seo',
      nombre: 'NeuroDoc PDF & Documentos CO · Tráfico Orgánico + AdSense',
      producto: 'NEURODOC',
      canal: 'NEURODOC',
      estado: 'ACTIVA',
      urlDestino: 'https://tools.neurolabsolutions.org/unir-pdf',
      utmSource: 'google',
      utmMedium: 'organic',
      utmCampaign: 'neurodoc-seo-2027',
      utmContent: 'unir-pdf-co',
      presupuestoCop: 0,
      metaLeads: 20,
      notas: 'Atracción masiva con 18 herramientas gratuitas y puente hacia software empresarial NeuroLabs.',
    },
    {
      id: 'mkt-camp-erp-dian-search',
      nombre: 'ERP Contable DIAN Colombia · Captación Contadores y PYMEs',
      producto: 'ERP_DIAN',
      canal: 'GOOGLE_SEO',
      estado: 'ACTIVA',
      urlDestino: 'https://neurolabsolutions.org/erp-dian',
      utmSource: 'google',
      utmMedium: 'search',
      utmCampaign: 'erp-dian-colombia-2027',
      utmContent: 'demo-contadores',
      presupuestoCop: 500000,
      metaLeads: 15,
      notas: 'Campaña enfocada en empresas que necesitan facturación UBL 2.1, nómina y partida doble NIIF.',
    },
    {
      id: 'mkt-camp-agentes-whatsapp',
      nombre: 'Agentes Comerciales IA 24/7 · Reels & WhatsApp Directo',
      producto: 'AGENTE_IA',
      canal: 'INSTAGRAM',
      estado: 'ACTIVA',
      urlDestino: 'https://neurolabsolutions.org/agentes-ia',
      utmSource: 'instagram',
      utmMedium: 'social',
      utmCampaign: 'agentes-ia-whatsapp',
      utmContent: 'reel-atencion-24-7',
      presupuestoCop: 400000,
      metaLeads: 12,
      notas: 'Demostración visual de agentes respondiendo clientes reales por WhatsApp en menos de 3 segundos.',
    },
    {
      id: 'mkt-camp-marketing-b2b',
      nombre: 'Agencia Growth, SEO & Branding NeuroLabs',
      producto: 'MARKETING_DIGITAL',
      canal: 'LINKEDIN',
      estado: 'PLANEADA',
      urlDestino: 'https://neurolabsolutions.org/marketing-digital',
      utmSource: 'linkedin',
      utmMedium: 'social',
      utmCampaign: 'neurolabs-growth-2027',
      utmContent: 'diagnostico-marca',
      presupuestoCop: 300000,
      metaLeads: 10,
      notas: 'Oferta combinada de identidad visual, sitio web rápido y pauta orientada a ventas.',
    },
  ];

  return defs.map((c) => ({
    ...c,
    urlFinal: buildUtmLink(c.urlDestino, c.utmSource, c.utmMedium, c.utmCampaign, c.utmContent),
    creadoEn: now,
    actualizadoEn: now,
  }));
}

function buildDefaultContents(): MarketingContent[] {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  return [
    {
      id: 'mkt-cnt-1',
      titulo: 'Guion WhatsApp · Contadores y PYMEs (ERP DIAN)',
      canal: 'WHATSAPP',
      producto: 'ERP_DIAN',
      estado: 'LISTO',
      fechaProgramada: today,
      urlAsociada: 'https://neurolabsolutions.org/erp-dian?utm_source=whatsapp&utm_medium=directo&utm_campaign=erp-dian-colombia',
      copyTexto:
        'Hola! En NeuroLabs ayudamos a empresas y contadores en Colombia a emitir Factura Electrónica DIAN, Nómina y Partida Doble automática sin cobros abusivos por usuario. ¿Te comparto una demo rápida de 15 minutos esta semana?',
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'mkt-cnt-2',
      titulo: 'Post LinkedIn · Autoridad Tecnológica & Confianza',
      canal: 'LINKEDIN',
      producto: 'AGENTE_IA',
      estado: 'LISTO',
      fechaProgramada: today,
      urlAsociada: 'https://neurolabsolutions.org/agentes-ia?utm_source=linkedin&utm_medium=organic&utm_campaign=agentes-ia',
      copyTexto:
        '¿Cuántos clientes se pierden por responder un mensaje 2 horas tarde? En NeuroLabs conectamos Agentes de IA directamente a tu catálogo real para cotizar y calificar prospectos 24/7 por WhatsApp, con escalamiento transparente a tu equipo comercial.',
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'mkt-cnt-3',
      titulo: 'Reel Instagram · NeuroDoc Herramientas PDF Gratis',
      canal: 'INSTAGRAM',
      producto: 'NEURODOC',
      estado: 'PUBLICADO',
      fechaProgramada: today,
      urlAsociada: 'https://tools.neurolabsolutions.org/?utm_source=instagram&utm_medium=reel&utm_campaign=neurodoc-gratis',
      copyTexto:
        'Deja de sufrir con páginas llenas de anuncios invasivos para unir o convertir un PDF. En tools.neurolabsolutions.org procesas tus PDFs y generas documentos legales de Colombia gratis, al instante y sin subir tus archivos privados a terceros.',
      creadoEn: now,
      actualizadoEn: now,
    },
  ];
}

export async function ensureMarketingSchemaAndSeed(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!marketingSchemaReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS marketing_accesos (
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
      CREATE TABLE IF NOT EXISTS marketing_campanas (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS marketing_leads (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS marketing_contenidos (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS marketing_social_posts (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    marketingSchemaReady = true;
  }

  await sql`
    INSERT INTO marketing_accesos (id, usuario, nombre_completo, cargo, correo, activo)
    VALUES (
      'jafet-marketing',
      'jafet',
      'Jafet · Dirección de Marketing',
      'Director de Marketing & Growth',
      'marketing@neurolabsolutions.org',
      TRUE
    )
    ON CONFLICT (id) DO NOTHING
  `;

  const cfgRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'marketing_config' LIMIT 1`;
  const existingCfg = (cfgRows[0]?.datos as MarketingConfig | undefined) || undefined;
  if (!existingCfg || !existingCfg.seededOnce) {
    const defCfg = buildDefaultMarketingConfig();
    await sql`
      INSERT INTO cpanel_estado (id, datos, actualizado_en)
      VALUES ('marketing_config', ${JSON.stringify(defCfg)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;

    const campCount = await sql`SELECT COUNT(*)::INT AS total FROM marketing_campanas`;
    if (Number(campCount[0]?.total || 0) === 0) {
      for (const camp of buildDefaultCampaigns()) {
        await sql`
          INSERT INTO marketing_campanas (id, datos, actualizado_en)
          VALUES (${camp.id}, ${JSON.stringify(camp)}::jsonb, NOW())
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }

    const cntCount = await sql`SELECT COUNT(*)::INT AS total FROM marketing_contenidos`;
    if (Number(cntCount[0]?.total || 0) === 0) {
      for (const cnt of buildDefaultContents()) {
        await sql`
          INSERT INTO marketing_contenidos (id, datos, actualizado_en)
          VALUES (${cnt.id}, ${JSON.stringify(cnt)}::jsonb, NOW())
          ON CONFLICT (id) DO NOTHING
        `;
      }
    }
  }
}

async function authenticateMarketingRequest(
  request: Request,
  env: any,
  sql: NeonQueryFunction<false, false>,
  deps: MarketingDeps
): Promise<{ user?: MarketingUser; error?: Response }> {
  const authHeader = request.headers.get('Authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { error: deps.jsonResponse({ ok: false, error: 'Sesión de Marketing requerida.' }, 401) };
  }

  const payload = await deps.verifyJwt(token, env.AUTH_SECRET);
  if (!payload || payload.scope !== 'MARKETING' || typeof payload.sub !== 'string') {
    return { error: deps.jsonResponse({ ok: false, error: 'Sesión de Marketing inválida o expirada.' }, 401) };
  }

  const rows = await sql`
    SELECT id, usuario, nombre_completo, cargo, correo, activo, COALESCE(token_version, 1) AS token_version
    FROM marketing_accesos
    WHERE id = ${payload.sub}
    LIMIT 1
  `;
  if (rows.length === 0 || !rows[0].activo) {
    return { error: deps.jsonResponse({ ok: false, error: 'Acceso de Marketing desactivado.' }, 403) };
  }
  if (Number(rows[0].token_version || 1) !== Number(payload.tokenVersion || 1)) {
    return { error: deps.jsonResponse({ ok: false, error: 'Tu sesión de Marketing fue cerrada por administración.' }, 401) };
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

async function buildMarketingOverviewData(sql: NeonQueryFunction<false, false>) {
  const [cfgRows, campRows, leadRows, cntRows, socialRows, trafficTotals, topRoutes, topSources, topEvents, dailyRows] = await Promise.all([
    sql`SELECT datos FROM cpanel_estado WHERE id = 'marketing_config' LIMIT 1`,
    sql`SELECT id, datos FROM marketing_campanas ORDER BY actualizado_en DESC`,
    sql`SELECT id, datos FROM marketing_leads ORDER BY actualizado_en DESC LIMIT 200`,
    sql`SELECT id, datos FROM marketing_contenidos ORDER BY actualizado_en DESC LIMIT 120`,
    sql`SELECT id, datos FROM marketing_social_posts ORDER BY actualizado_en DESC LIMIT 200`,
    sql`
      SELECT
        site_id,
        COALESCE(SUM(CASE WHEN evento = 'pageview' THEN visitas ELSE 0 END), 0)::BIGINT AS pageviews,
        COALESCE(SUM(CASE WHEN evento LIKE 'cta:%' OR evento = 'lead:captured' THEN visitas ELSE 0 END), 0)::BIGINT AS conversions
      FROM web_metricas_diarias
      WHERE fecha >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY site_id
      ORDER BY pageviews DESC
    `,
    sql`
      SELECT site_id, ruta, COALESCE(SUM(visitas), 0)::BIGINT AS visitas
      FROM web_metricas_diarias
      WHERE fecha >= CURRENT_DATE - INTERVAL '30 days' AND evento = 'pageview'
      GROUP BY site_id, ruta
      ORDER BY visitas DESC
      LIMIT 12
    `,
    sql`
      SELECT site_id, origen, COALESCE(SUM(visitas), 0)::BIGINT AS visitas
      FROM web_referrers_diarios
      WHERE fecha >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY site_id, origen
      ORDER BY visitas DESC
      LIMIT 12
    `,
    sql`
      SELECT evento, COALESCE(SUM(visitas), 0)::BIGINT AS total
      FROM web_metricas_diarias
      WHERE fecha >= CURRENT_DATE - INTERVAL '30 days' AND evento <> 'pageview'
      GROUP BY evento
      ORDER BY total DESC
      LIMIT 10
    `,
    sql`
      SELECT fecha::TEXT AS fecha, COALESCE(SUM(visitas), 0)::BIGINT AS visitas
      FROM web_metricas_diarias
      WHERE fecha >= CURRENT_DATE - INTERVAL '14 days' AND evento = 'pageview'
      GROUP BY fecha
      ORDER BY fecha ASC
    `,
  ]);

  const rawCfg = (cfgRows[0]?.datos as Partial<MarketingConfig> | undefined) || {};
  const def = buildDefaultMarketingConfig();
  const config: MarketingConfig = {
    metaLeadsMes: Number(rawCfg.metaLeadsMes ?? def.metaLeadsMes),
    metaVisitasMes: Number(rawCfg.metaVisitasMes ?? def.metaVisitasMes),
    metaCampanasActivas: Number(rawCfg.metaCampanasActivas ?? def.metaCampanasActivas),
    presupuestoPautaCop: Number(rawCfg.presupuestoPautaCop ?? def.presupuestoPautaCop),
    adsensePubId: String(rawCfg.adsensePubId ?? def.adsensePubId),
    whatsappComercial: String(rawCfg.whatsappComercial ?? def.whatsappComercial),
    notasDireccion: String(rawCfg.notasDireccion ?? def.notasDireccion),
    seededOnce: true,
  };

  const campaigns = campRows.map((r) => ({ ...(r.datos as MarketingCampaign), id: String(r.id) }));
  const leads = leadRows.map((r) => ({ ...(r.datos as MarketingLead), id: String(r.id) }));
  const contents = cntRows.map((r) => ({ ...(r.datos as MarketingContent), id: String(r.id) }));
  const socialPosts = socialRows.map((r) => ({ ...(r.datos as MarketingSocialPost), id: String(r.id) }));

  const visitas30d = trafficTotals.reduce((acc, row) => acc + Number(row.pageviews || 0), 0);
  const ctas30d = trafficTotals.reduce((acc, row) => acc + Number(row.conversions || 0), 0);

  const alcanceTotal = socialPosts.reduce((s, p) => s + Number(p.alcance || 0), 0);
  const vistasTotal = socialPosts.reduce((s, p) => s + Number(p.vistas || 0), 0);
  const likesTotal = socialPosts.reduce((s, p) => s + Number(p.likes || 0), 0);
  const comentariosTotal = socialPosts.reduce((s, p) => s + Number(p.comentarios || 0), 0);
  const compartidosTotal = socialPosts.reduce((s, p) => s + Number(p.compartidos || 0), 0);
  const guardadosTotal = socialPosts.reduce((s, p) => s + Number(p.guardados || 0), 0);
  const clicsSocialTotal = socialPosts.reduce((s, p) => s + Number(p.clics || 0), 0);
  const inversionImpulsosCop = socialPosts.reduce((s, p) => s + Number(p.inversionImpulsoCop || 0), 0);
  const interaccionesTotal = likesTotal + comentariosTotal + compartidosTotal + guardadosTotal;
  const vistasPromedio = socialPosts.length > 0 ? Math.round(vistasTotal / socialPosts.length) : 0;
  const alcancePromedio = socialPosts.length > 0 ? Math.round(alcanceTotal / socialPosts.length) : 0;
  const engagementRatePct = alcanceTotal > 0 ? Number(((interaccionesTotal / alcanceTotal) * 100).toFixed(2)) : 0;
  const cpmCop = vistasTotal > 0 ? Math.round((inversionImpulsosCop / vistasTotal) * 1000) : 0;
  const cpcCop = clicsSocialTotal > 0 ? Math.round(inversionImpulsosCop / clicsSocialTotal) : 0;

  const netMap = new Map<string, { red: string; posts: number; impulsados: number; alcance: number; vistas: number; likes: number; interacciones: number; clics: number; inversionCop: number }>();
  for (const p of socialPosts) {
    const key = p.red || 'INSTAGRAM';
    const cur = netMap.get(key) || { red: key, posts: 0, impulsados: 0, alcance: 0, vistas: 0, likes: 0, interacciones: 0, clics: 0, inversionCop: 0 };
    cur.posts += 1;
    if (p.estado === 'IMPULSADO' || Number(p.inversionImpulsoCop || 0) > 0) cur.impulsados += 1;
    cur.alcance += Number(p.alcance || 0);
    cur.vistas += Number(p.vistas || 0);
    cur.likes += Number(p.likes || 0);
    cur.interacciones += Number(p.likes || 0) + Number(p.comentarios || 0) + Number(p.compartidos || 0) + Number(p.guardados || 0);
    cur.clics += Number(p.clics || 0);
    cur.inversionCop += Number(p.inversionImpulsoCop || 0);
    netMap.set(key, cur);
  }
  const socialByNetwork = Array.from(netMap.values()).map((n) => ({
    ...n,
    vistasPromedio: n.posts > 0 ? Math.round(n.vistas / n.posts) : 0,
    erPct: n.alcance > 0 ? Number(((n.interacciones / n.alcance) * 100).toFixed(2)) : 0,
  }));

  return {
    config,
    campaigns,
    leads,
    contents,
    socialPosts,
    socialByNetwork,
    socialKpis: {
      totalPosts: socialPosts.length,
      impulsadosCount: socialPosts.filter((p) => p.estado === 'IMPULSADO').length,
      alcanceTotal,
      alcancePromedio,
      vistasTotal,
      vistasPromedio,
      likesTotal,
      comentariosTotal,
      compartidosTotal,
      guardadosTotal,
      clicsSocialTotal,
      interaccionesTotal,
      engagementRatePct,
      inversionImpulsosCop,
      cpmCop,
      cpcCop,
    },
    traffic: {
      sites: trafficTotals.map((r) => ({
        siteId: String(r.site_id),
        pageviews: Number(r.pageviews || 0),
        conversions: Number(r.conversions || 0),
      })),
      topRoutes: topRoutes.map((r) => ({
        siteId: String(r.site_id),
        ruta: String(r.ruta),
        visitas: Number(r.visitas || 0),
      })),
      topSources: topSources.map((r) => ({
        siteId: String(r.site_id),
        origen: String(r.origen),
        visitas: Number(r.visitas || 0),
      })),
      topEvents: topEvents.map((r) => ({
        evento: String(r.evento),
        total: Number(r.total || 0),
      })),
      dailySeries: dailyRows.map((r) => ({
        fecha: String(r.fecha),
        visitas: Number(r.visitas || 0),
      })),
    },
    kpis: {
      visitas30d,
      ctas30d,
      tasaConversionPct: visitas30d > 0 ? Number(((ctas30d / visitas30d) * 100).toFixed(2)) : 0,
      leadsTotal: leads.length,
      leadsNuevos: leads.filter((l) => l.estado === 'NUEVO').length,
      leadsEnviadosComercial: leads.filter((l) => l.estado === 'ENVIADO_COMERCIAL' || l.estado === 'GANADO').length,
      campanasActivas: campaigns.filter((c) => c.estado === 'ACTIVA').length,
      contenidosListos: contents.filter((c) => c.estado === 'LISTO' || c.estado === 'PUBLICADO').length,
    },
  };
}

async function saveMarketingConfig(sql: NeonQueryFunction<false, false>, body: Record<string, unknown>): Promise<MarketingConfig> {
  const prevRows = await sql`SELECT datos FROM cpanel_estado WHERE id = 'marketing_config' LIMIT 1`;
  const def = buildDefaultMarketingConfig();
  const prev = (prevRows[0]?.datos as Partial<MarketingConfig> | undefined) || {};
  const next: MarketingConfig = {
    metaLeadsMes: Math.max(1, Math.round(Number(body.metaLeadsMes ?? prev.metaLeadsMes ?? def.metaLeadsMes))),
    metaVisitasMes: Math.max(100, Math.round(Number(body.metaVisitasMes ?? prev.metaVisitasMes ?? def.metaVisitasMes))),
    metaCampanasActivas: Math.max(1, Math.round(Number(body.metaCampanasActivas ?? prev.metaCampanasActivas ?? def.metaCampanasActivas))),
    presupuestoPautaCop: Math.max(0, Math.round(Number(body.presupuestoPautaCop ?? prev.presupuestoPautaCop ?? def.presupuestoPautaCop))),
    adsensePubId: String(body.adsensePubId ?? prev.adsensePubId ?? def.adsensePubId).trim(),
    whatsappComercial: String(body.whatsappComercial ?? prev.whatsappComercial ?? def.whatsappComercial).replace(/\D/g, '') || def.whatsappComercial,
    notasDireccion: String(body.notasDireccion ?? prev.notasDireccion ?? def.notasDireccion),
    seededOnce: true,
  };
  await sql`
    INSERT INTO cpanel_estado (id, datos, actualizado_en)
    VALUES ('marketing_config', ${JSON.stringify(next)}::jsonb, NOW())
    ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
  `;
  return next;
}

export async function handlePublicMarketingLead(
  request: Request,
  sql: NeonQueryFunction<false, false>,
  clientCountry: string,
  deps: MarketingDeps
): Promise<Response> {
  await ensureMarketingSchemaAndSeed(sql);
  const body = (await request.json().catch(() => ({}))) as Partial<MarketingLead> & { siteId?: string };

  const nombre = String(body.nombre || '').trim().slice(0, 120);
  const telefono = String(body.telefono || '').trim().slice(0, 40);
  const correo = String(body.correo || '').trim().slice(0, 120);
  if (!nombre || (!telefono && !correo)) {
    return deps.jsonResponse({ ok: false, error: 'Nombre y teléfono o correo son obligatorios.' }, 400);
  }

  const now = new Date().toISOString();
  const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const utmSource = String(body.utmSource || '').trim().slice(0, 60);
  const utmMedium = String(body.utmMedium || '').trim().slice(0, 60);
  const utmCampaign = String(body.utmCampaign || '').trim().slice(0, 80);
  const canal = String(body.canal || (utmSource ? utmSource.toUpperCase() : 'WEB_ORGANICO')).trim().slice(0, 40);
  const servicio = String(body.servicio || 'CONSULTORIA_GENERAL').trim().slice(0, 60);
  const rutaOrigen = String(body.rutaOrigen || '/marketing-digital').trim().slice(0, 120);
  const siteId = String(body.siteId || 'neurolabs-web').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 64) || 'neurolabs-web';

  const lead: MarketingLead = {
    id,
    nombre,
    empresa: String(body.empresa || '').trim().slice(0, 120),
    telefono,
    correo,
    ciudad: String(body.ciudad || '').trim().slice(0, 80),
    servicio,
    canal,
    utmSource,
    utmMedium,
    utmCampaign,
    rutaOrigen,
    pais: clientCountry || 'CO',
    estado: 'NUEVO',
    valorEstimadoCop: Math.max(0, Math.round(Number(body.valorEstimadoCop || 0))),
    mensaje: String(body.mensaje || '').trim().slice(0, 1000),
    notas: '',
    creadoEn: now,
    actualizadoEn: now,
  };

  await sql`
    INSERT INTO marketing_leads (id, datos, creado_en, actualizado_en)
    VALUES (${id}, ${JSON.stringify(lead)}::jsonb, NOW(), NOW())
  `;

  await sql`
    INSERT INTO web_metricas_diarias (fecha, site_id, ruta, pais, evento, visitas)
    VALUES (CURRENT_DATE, ${siteId}, ${rutaOrigen}, ${clientCountry || 'XX'}, 'lead:captured', 1)
    ON CONFLICT (fecha, site_id, ruta, pais, evento) DO UPDATE SET
      visitas = web_metricas_diarias.visitas + 1
  `;

  return deps.jsonResponse({ ok: true, leadId: id, message: 'Solicitud recibida por Dirección de Marketing NeuroLabs.' }, 201);
}

export async function handleMarketingRoutes(
  request: Request,
  env: any,
  url: URL,
  path: string,
  sql: NeonQueryFunction<false, false>,
  clientIp: string,
  clientCountry: string,
  deps: MarketingDeps
): Promise<Response | null> {
  if (request.method === 'POST' && path === '/marketing/auth/login') {
    await ensureMarketingSchemaAndSeed(sql);
    const blockedUntil = await deps.isIpCurrentlyBlocked(sql, clientIp);
    if (blockedUntil) {
      return deps.jsonResponse({ ok: false, error: `Acceso bloqueado temporalmente hasta ${blockedUntil}.` }, 429);
    }

    const body = (await request.json().catch(() => ({}))) as { usuario?: string; password?: string };
    const userKey = String(body.usuario || '').toLowerCase().trim();
    const password = String(body.password || '');
    if (!userKey || !password) {
      return deps.jsonResponse({ ok: false, error: 'Ingresa tu usuario o correo y tu contraseña.' }, 400);
    }

    const rows = await sql`
      SELECT id, usuario, nombre_completo, cargo, correo, password_hash, activo, COALESCE(token_version, 1) AS token_version
      FROM marketing_accesos
      WHERE LOWER(usuario) = ${userKey} OR LOWER(correo) = ${userKey}
      LIMIT 1
    `;
    if (rows.length === 0) {
      await deps.recordSecurityEventAndDefend(env, {
        ip: clientIp,
        pais: clientCountry,
        ruta: path,
        tipo: 'LOGIN_FALLIDO',
        detalle: `Usuario marketing inexistente (${userKey})`,
        threshold: 8,
        blockMinutes: 30,
      });
      return deps.jsonResponse({ ok: false, error: 'Credenciales de Marketing incorrectas.' }, 401);
    }

    const acc = rows[0];
    if (!acc.activo) {
      return deps.jsonResponse({ ok: false, error: 'Acceso de Marketing suspendido por Dirección General.' }, 403);
    }
    if (!acc.password_hash) {
      return deps.jsonResponse(
        {
          ok: false,
          error: 'Tu clave de Marketing aún no ha sido activada. Actívala en admin.neurolabsolutions.org → Área de Marketing.',
        },
        403
      );
    }

    const okPass = await deps.verifyPassword(password, String(acc.password_hash));
    if (!okPass) {
      await deps.recordSecurityEventAndDefend(env, {
        ip: clientIp,
        pais: clientCountry,
        ruta: path,
        tipo: 'LOGIN_FALLIDO',
        detalle: `Contraseña marketing inválida para ${acc.usuario}`,
        threshold: 8,
        blockMinutes: 30,
      });
      return deps.jsonResponse({ ok: false, error: 'Credenciales de Marketing incorrectas.' }, 401);
    }

    await sql`UPDATE marketing_accesos SET ultimo_acceso_en = NOW() WHERE id = ${acc.id}`;
    const token = await deps.signJwt(
      {
        sub: String(acc.id),
        empresaId: 'neurolabs-marketing',
        nit: 'NEUROLABS-GROWTH',
        username: String(acc.usuario),
        rol: 'DIRECTOR_MARKETING',
        tokenVersion: Number(acc.token_version || 1),
        scope: 'MARKETING',
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
      },
      env.AUTH_SECRET
    );

    return deps.jsonResponse({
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

  if (!path.startsWith('/marketing/')) return null;

  await ensureMarketingSchemaAndSeed(sql);
  const { user: mktUser, error: mktErr } = await authenticateMarketingRequest(request, env, sql, deps);
  if (mktErr || !mktUser) return mktErr!;

  if (request.method === 'GET' && path === '/marketing/overview') {
    const data = await buildMarketingOverviewData(sql);
    return deps.jsonResponse({ ok: true, user: mktUser, ...data });
  }

  if (request.method === 'POST' && path === '/marketing/campaigns') {
    const body = (await request.json().catch(() => ({}))) as Partial<MarketingCampaign>;
    const nombre = String(body.nombre || '').trim();
    const urlDestino = String(body.urlDestino || 'https://neurolabsolutions.org').trim();
    if (!nombre) return deps.jsonResponse({ ok: false, error: 'El nombre de la campaña es obligatorio.' }, 400);

    const now = new Date().toISOString();
    const id = String(body.id || `mkt-camp-${Date.now()}`).trim();
    const utmSource = String(body.utmSource || 'google').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const utmMedium = String(body.utmMedium || 'cpc').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    const utmCampaign = String(body.utmCampaign || nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)).trim();
    const utmContent = String(body.utmContent || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');

    const item: MarketingCampaign = {
      id,
      nombre,
      producto: String(body.producto || 'ERP_DIAN').trim(),
      canal: (body.canal || 'GOOGLE_SEO') as MarketingCampaign['canal'],
      estado: (body.estado || 'ACTIVA') as MarketingCampaign['estado'],
      urlDestino,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      urlFinal: buildUtmLink(urlDestino, utmSource, utmMedium, utmCampaign, utmContent),
      presupuestoCop: Math.max(0, Math.round(Number(body.presupuestoCop || 0))),
      metaLeads: Math.max(1, Math.round(Number(body.metaLeads || 10))),
      notas: String(body.notas || '').trim(),
      creadoEn: String(body.creadoEn || now),
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO marketing_campanas (id, datos, actualizado_en)
      VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return deps.jsonResponse({ ok: true, campaign: item });
  }

  if (request.method === 'DELETE' && path === '/marketing/campaigns') {
    const id = await deps.extractDeleteId(request, url);
    if (!id) return deps.jsonResponse({ ok: false, error: 'Falta el id de campaña.' }, 400);
    await sql`DELETE FROM marketing_campanas WHERE id = ${id}`;
    return deps.jsonResponse({ ok: true, deletedId: id });
  }

  if (request.method === 'POST' && path === '/marketing/leads') {
    const body = (await request.json().catch(() => ({}))) as Partial<MarketingLead>;
    const nombre = String(body.nombre || '').trim();
    if (!nombre) return deps.jsonResponse({ ok: false, error: 'El nombre del prospecto es obligatorio.' }, 400);

    const now = new Date().toISOString();
    const id = String(body.id || `lead-${Date.now()}`).trim();
    const prevRows = await sql`SELECT datos FROM marketing_leads WHERE id = ${id} LIMIT 1`;
    const prev = (prevRows[0]?.datos as Partial<MarketingLead> | undefined) || {};

    const item: MarketingLead = {
      id,
      nombre,
      empresa: String(body.empresa ?? prev.empresa ?? '').trim(),
      telefono: String(body.telefono ?? prev.telefono ?? '').trim(),
      correo: String(body.correo ?? prev.correo ?? '').trim(),
      ciudad: String(body.ciudad ?? prev.ciudad ?? '').trim(),
      servicio: String(body.servicio ?? prev.servicio ?? 'ERP_DIAN').trim(),
      canal: String(body.canal ?? prev.canal ?? 'MANUAL').trim(),
      utmSource: String(body.utmSource ?? prev.utmSource ?? '').trim(),
      utmMedium: String(body.utmMedium ?? prev.utmMedium ?? '').trim(),
      utmCampaign: String(body.utmCampaign ?? prev.utmCampaign ?? '').trim(),
      rutaOrigen: String(body.rutaOrigen ?? prev.rutaOrigen ?? '/').trim(),
      pais: String(body.pais ?? prev.pais ?? 'CO').trim(),
      estado: (body.estado || prev.estado || 'NUEVO') as MarketingLead['estado'],
      valorEstimadoCop: Math.max(0, Math.round(Number(body.valorEstimadoCop ?? prev.valorEstimadoCop ?? 0))),
      mensaje: String(body.mensaje ?? prev.mensaje ?? '').trim(),
      notas: String(body.notas ?? prev.notas ?? '').trim(),
      oportunidadId: body.oportunidadId ?? prev.oportunidadId,
      creadoEn: String(prev.creadoEn || body.creadoEn || now),
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO marketing_leads (id, datos, creado_en, actualizado_en)
      VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return deps.jsonResponse({ ok: true, lead: item });
  }

  if (request.method === 'DELETE' && path === '/marketing/leads') {
    const id = await deps.extractDeleteId(request, url);
    if (!id) return deps.jsonResponse({ ok: false, error: 'Falta el id del lead.' }, 400);
    await sql`DELETE FROM marketing_leads WHERE id = ${id}`;
    return deps.jsonResponse({ ok: true, deletedId: id });
  }

  // Escalar lead calificado directo al CRM del Área Comercial (Richard)
  if (request.method === 'POST' && path === '/marketing/leads/escalate') {
    const body = (await request.json().catch(() => ({}))) as { leadId?: string };
    const leadId = String(body.leadId || '').trim();
    if (!leadId) return deps.jsonResponse({ ok: false, error: 'Falta leadId.' }, 400);

    const rows = await sql`SELECT datos FROM marketing_leads WHERE id = ${leadId} LIMIT 1`;
    if (rows.length === 0) return deps.jsonResponse({ ok: false, error: 'Lead no encontrado.' }, 404);
    const lead = rows[0].datos as MarketingLead;
    const oppId = lead.oportunidadId || `opp-mkt-${Date.now()}`;
    const now = new Date().toISOString();

    const prodMap: Record<string, string> = {
      ERP_DIAN: 'ERP_DIAN',
      AGENTE_IA: 'AGENTE_IA',
      SGDEA_ALCALDIAS: 'SGDEA_ALCALDIAS',
      SICP_PATRIMONIO: 'SICP_PATRIMONIO',
      LMS_EDUCATIVO: 'LMS_EDUCATIVO',
      ECOMMERCE: 'ECOMMERCE',
      MARKETING_DIGITAL: 'A_MEDIDA',
    };
    const opp = {
      id: oppId,
      empresa: lead.empresa || lead.nombre,
      contacto: lead.nombre,
      telefono: lead.telefono,
      correo: lead.correo,
      ciudad: lead.ciudad,
      sector: lead.servicio === 'SGDEA_ALCALDIAS' || lead.servicio === 'SICP_PATRIMONIO' ? 'PUBLICO' : 'PYME',
      producto: prodMap[lead.servicio] || 'A_MEDIDA',
      etapa: 'PROSPECTO',
      valorSetupCop: lead.valorEstimadoCop || 1800000,
      valorMensualCop: 320000,
      probabilidad: 25,
      proximoPaso: `Contactar prospecto captado por Marketing (${lead.canal})`,
      fechaSeguimiento: now.slice(0, 10),
      origen: lead.canal.includes('WHATSAPP') ? 'WHATSAPP' : 'WEB',
      notas: `[Lead Marketing · ${lead.utmCampaign || lead.rutaOrigen}] ${lead.mensaje || lead.notas}`.trim(),
      responsable: 'Richard Acosta (vía Marketing)',
      creadoEn: now,
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO comercial_oportunidades (id, datos, actualizado_en)
      VALUES (${oppId}, ${JSON.stringify(opp)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;

    const updatedLead: MarketingLead = {
      ...lead,
      estado: 'ENVIADO_COMERCIAL',
      oportunidadId: oppId,
      actualizadoEn: now,
    };
    await sql`
      UPDATE marketing_leads SET datos = ${JSON.stringify(updatedLead)}::jsonb, actualizado_en = NOW()
      WHERE id = ${leadId}
    `;

    return deps.jsonResponse({ ok: true, lead: updatedLead, opportunityId: oppId });
  }

  if (request.method === 'POST' && path === '/marketing/contents') {
    const body = (await request.json().catch(() => ({}))) as Partial<MarketingContent>;
    const titulo = String(body.titulo || '').trim();
    if (!titulo) return deps.jsonResponse({ ok: false, error: 'El título del contenido es obligatorio.' }, 400);
    const now = new Date().toISOString();
    const id = String(body.id || `mkt-cnt-${Date.now()}`).trim();
    const item: MarketingContent = {
      id,
      titulo,
      canal: (body.canal || 'WHATSAPP') as MarketingContent['canal'],
      producto: String(body.producto || 'ERP_DIAN').trim(),
      estado: (body.estado || 'LISTO') as MarketingContent['estado'],
      fechaProgramada: String(body.fechaProgramada || now.slice(0, 10)).slice(0, 10),
      copyTexto: String(body.copyTexto || '').trim(),
      urlAsociada: String(body.urlAsociada || 'https://neurolabsolutions.org').trim(),
      creadoEn: String(body.creadoEn || now),
      actualizadoEn: now,
    };
    await sql`
      INSERT INTO marketing_contenidos (id, datos, actualizado_en)
      VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return deps.jsonResponse({ ok: true, content: item });
  }

  if (request.method === 'DELETE' && path === '/marketing/contents') {
    const id = await deps.extractDeleteId(request, url);
    if (!id) return deps.jsonResponse({ ok: false, error: 'Falta el id del contenido.' }, 400);
    await sql`DELETE FROM marketing_contenidos WHERE id = ${id}`;
    return deps.jsonResponse({ ok: true, deletedId: id });
  }

  if (request.method === 'POST' && path === '/marketing/social') {
    const body = (await request.json().catch(() => ({}))) as Partial<MarketingSocialPost>;
    const titulo = String(body.titulo || '').trim();
    if (!titulo) return deps.jsonResponse({ ok: false, error: 'El título de la publicación o impulso es obligatorio.' }, 400);

    const now = new Date().toISOString();
    const id = String(body.id || `soc-${Date.now()}`).trim();
    const prevRows = await sql`SELECT datos FROM marketing_social_posts WHERE id = ${id} LIMIT 1`;
    const prev = (prevRows[0]?.datos as Partial<MarketingSocialPost> | undefined) || {};

    const red = String(body.red || prev.red || 'INSTAGRAM').toUpperCase() as MarketingSocialPost['red'];
    const rawCode = String(body.shortCode ?? prev.shortCode ?? `${red.toLowerCase().slice(0, 2)}-${Date.now().toString(36).slice(-5)}`)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 40);
    const urlDestino = String(body.urlDestino ?? prev.urlDestino ?? 'https://neurolabsolutions.org/marketing-digital').trim();

    const item: MarketingSocialPost = {
      id,
      red,
      formato: String(body.formato || prev.formato || 'REEL').toUpperCase() as MarketingSocialPost['formato'],
      titulo,
      urlPost: String(body.urlPost ?? prev.urlPost ?? '').trim(),
      urlDestino,
      shortCode: rawCode,
      estado: String(body.estado || prev.estado || 'ORGANICO').toUpperCase() as MarketingSocialPost['estado'],
      alcance: Math.max(0, Math.round(Number(body.alcance ?? prev.alcance ?? 0))),
      vistas: Math.max(0, Math.round(Number(body.vistas ?? prev.vistas ?? 0))),
      likes: Math.max(0, Math.round(Number(body.likes ?? prev.likes ?? 0))),
      comentarios: Math.max(0, Math.round(Number(body.comentarios ?? prev.comentarios ?? 0))),
      compartidos: Math.max(0, Math.round(Number(body.compartidos ?? prev.compartidos ?? 0))),
      guardados: Math.max(0, Math.round(Number(body.guardados ?? prev.guardados ?? 0))),
      clics: Math.max(0, Math.round(Number(body.clics ?? prev.clics ?? 0))),
      inversionImpulsoCop: Math.max(0, Math.round(Number(body.inversionImpulsoCop ?? prev.inversionImpulsoCop ?? 0))),
      fechaPublicacion: String(body.fechaPublicacion ?? prev.fechaPublicacion ?? now.slice(0, 10)).slice(0, 10),
      notas: String(body.notas ?? prev.notas ?? '').trim(),
      creadoEn: String(prev.creadoEn || now),
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO marketing_social_posts (id, datos, actualizado_en)
      VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return deps.jsonResponse({ ok: true, post: item });
  }

  if (request.method === 'DELETE' && path === '/marketing/social') {
    const id = await deps.extractDeleteId(request, url);
    if (!id) return deps.jsonResponse({ ok: false, error: 'Falta el id de la publicación.' }, 400);
    await sql`DELETE FROM marketing_social_posts WHERE id = ${id}`;
    return deps.jsonResponse({ ok: true, deletedId: id });
  }

  if (request.method === 'POST' && path === '/marketing/indexnow') {
    const body = (await request.json().catch(() => ({}))) as { host?: string; urls?: string[] };
    const host = body.host === 'tools.neurolabsolutions.org' ? 'tools.neurolabsolutions.org' : 'neurolabsolutions.org';
    const key = host === 'tools.neurolabsolutions.org' ? 'neurolabs-tools-indexnow-2026' : 'neurolabs-indexnow-2026';
    const urlList = Array.isArray(body.urls) && body.urls.length > 0
      ? body.urls.slice(0, 30)
      : host === 'tools.neurolabsolutions.org'
        ? [
            'https://tools.neurolabsolutions.org/',
            'https://tools.neurolabsolutions.org/unir-pdf',
            'https://tools.neurolabsolutions.org/comprimir-pdf',
            'https://tools.neurolabsolutions.org/pdf-a-word',
            'https://tools.neurolabsolutions.org/cuenta-de-cobro',
            'https://tools.neurolabsolutions.org/derecho-de-peticion',
          ]
        : [
            'https://neurolabsolutions.org/',
            'https://neurolabsolutions.org/soluciones',
            'https://neurolabsolutions.org/marketing-digital',
            'https://neurolabsolutions.org/erp-dian',
            'https://neurolabsolutions.org/agentes-ia',
            'https://neurolabsolutions.org/gestion-documental-ley-594',
            'https://neurolabsolutions.org/portfolio',
          ];

    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `https://${host}/${key}.txt`,
        urlList,
      }),
    });
    return deps.jsonResponse({ ok: res.ok || res.status === 202, status: res.status, host, count: urlList.length });
  }

  if (request.method === 'POST' && path === '/marketing/config') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const config = await saveMarketingConfig(sql, body);
    return deps.jsonResponse({ ok: true, config });
  }

  return deps.jsonResponse({ ok: false, error: 'Ruta de Marketing no encontrada.' }, 404);
}

export async function handleAdminMarketingRoutes(
  request: Request,
  sql: NeonQueryFunction<false, false>,
  path: string,
  deps: MarketingDeps
): Promise<Response | null> {
  if (!path.startsWith('/admin/marketing/')) return null;
  await ensureMarketingSchemaAndSeed(sql);

  if (request.method === 'GET' && path === '/admin/marketing/overview') {
    const [data, accRows] = await Promise.all([
      buildMarketingOverviewData(sql),
      sql`
        SELECT id, usuario, nombre_completo, cargo, correo, activo,
               (password_hash IS NOT NULL AND password_hash <> '') AS tiene_clave,
               COALESCE(token_version, 1) AS token_version,
               ultimo_acceso_en::TEXT AS ultimo_acceso_en,
               actualizado_en::TEXT AS actualizado_en
        FROM marketing_accesos
        ORDER BY actualizado_en DESC
      `,
    ]);
    return deps.jsonResponse({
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

  if (request.method === 'POST' && path === '/admin/marketing/access') {
    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      usuario?: string;
      nombreCompleto?: string;
      cargo?: string;
      correo?: string;
      newPassword?: string;
      activo?: boolean;
      revokeSessions?: boolean;
    };
    const accId = String(body.id || 'jafet-marketing').trim();
    const newPass = typeof body.newPassword === 'string' ? body.newPassword.trim() : '';

    if (newPass && newPass.length < 6) {
      return deps.jsonResponse({ ok: false, error: 'La contraseña de Marketing debe tener al menos 6 caracteres.' }, 400);
    }

    const existing = await sql`SELECT id FROM marketing_accesos WHERE id = ${accId} LIMIT 1`;
    if (existing.length === 0) {
      const usuario = String(body.usuario || accId).toLowerCase().trim();
      const nombre = String(body.nombreCompleto || 'Equipo Marketing NeuroLabs').trim();
      const cargo = String(body.cargo || 'Especialista de Marketing').trim();
      const correo = String(body.correo || `${usuario}@neurolabsolutions.org`).trim();
      const hash = newPass ? await deps.hashPassword(newPass) : null;
      await sql`
        INSERT INTO marketing_accesos (id, usuario, nombre_completo, cargo, correo, password_hash, activo)
        VALUES (${accId}, ${usuario}, ${nombre}, ${cargo}, ${correo}, ${hash}, ${body.activo !== false})
      `;
      return deps.jsonResponse({ ok: true, id: accId });
    }

    if (newPass) {
      const hash = await deps.hashPassword(newPass);
      await sql`
        UPDATE marketing_accesos
        SET password_hash = ${hash},
            token_version = COALESCE(token_version, 1) + 1,
            actualizado_en = NOW()
        WHERE id = ${accId}
      `;
    }
    if (typeof body.activo === 'boolean') {
      await sql`
        UPDATE marketing_accesos SET activo = ${body.activo}, actualizado_en = NOW() WHERE id = ${accId}
      `;
    }
    if (body.revokeSessions) {
      await sql`
        UPDATE marketing_accesos SET token_version = COALESCE(token_version, 1) + 1, actualizado_en = NOW() WHERE id = ${accId}
      `;
    }
    if (typeof body.correo === 'string' && body.correo.trim()) {
      await sql`
        UPDATE marketing_accesos SET correo = ${body.correo.trim()}, actualizado_en = NOW() WHERE id = ${accId}
      `;
    }
    return deps.jsonResponse({ ok: true, id: accId });
  }

  if (request.method === 'POST' && path === '/admin/marketing/config') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const config = await saveMarketingConfig(sql, body);
    return deps.jsonResponse({ ok: true, config });
  }

  return deps.jsonResponse({ ok: false, error: 'Ruta de administración de Marketing no encontrada.' }, 404);
}

export async function handlePublicSocialRedirect(
  sql: NeonQueryFunction<false, false>,
  code: string,
  country: string
): Promise<Response> {
  await ensureMarketingSchemaAndSeed(sql);
  const cleanCode = code.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40);
  if (!cleanCode) return Response.redirect('https://neurolabsolutions.org/', 302);

  const postRows = await sql`
    SELECT id, datos FROM marketing_social_posts
    WHERE LOWER(COALESCE(datos->>'shortCode', '')) = ${cleanCode}
    LIMIT 1
  `;
  if (postRows.length > 0) {
    const post = postRows[0].datos as MarketingSocialPost;
    const updated: MarketingSocialPost = {
      ...post,
      clics: Number(post.clics || 0) + 1,
      actualizadoEn: new Date().toISOString(),
    };
    await sql`
      UPDATE marketing_social_posts
      SET datos = ${JSON.stringify(updated)}::jsonb, actualizado_en = NOW()
      WHERE id = ${String(postRows[0].id)}
    `;
    const dest = buildUtmLink(
      post.urlDestino || 'https://neurolabsolutions.org/',
      (post.red || 'social').toLowerCase(),
      post.estado === 'IMPULSADO' ? 'paid_social' : 'organic_social',
      cleanCode,
      (post.formato || 'post').toLowerCase()
    );
    await sql`
      INSERT INTO web_referrers_diarios (fecha, site_id, origen, visitas)
      VALUES (CURRENT_DATE, 'neurolabs-social', ${`social:${(post.red || 'red').toLowerCase()}/${cleanCode}`}, 1)
      ON CONFLICT (fecha, site_id, origen) DO UPDATE SET visitas = web_referrers_diarios.visitas + 1
    `;
    await sql`
      INSERT INTO web_metricas_diarias (fecha, site_id, ruta, pais, evento, visitas)
      VALUES (CURRENT_DATE, 'neurolabs-social', ${`/r/${cleanCode}`}, ${country || 'XX'}, 'social:click', 1)
      ON CONFLICT (fecha, site_id, ruta, pais, evento) DO UPDATE SET visitas = web_metricas_diarias.visitas + 1
    `;
    return Response.redirect(dest, 302);
  }

  return Response.redirect(`https://neurolabsolutions.org/?utm_source=social&utm_campaign=${encodeURIComponent(cleanCode)}`, 302);
}
