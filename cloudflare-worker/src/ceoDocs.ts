import type { NeonQueryFunction } from '@neondatabase/serverless';

export interface CeoAgendaItem {
  id: string;
  titulo: string;
  fecha: string;
  hora: string;
  categoria: 'JUNTA' | 'REUNION' | 'LEGAL' | 'FINANZAS' | 'TECNOLOGIA' | 'COMERCIAL' | 'MARKETING';
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  estado: 'PENDIENTE' | 'EN_CURSO' | 'COMPLETADA';
  lugar: string;
  participantes: string;
  notas: string;
  creadoEn: string;
  actualizadoEn: string;
}

export interface CeoDocumentItem {
  id: string;
  codigo: string;
  titulo: string;
  tipo: 'INFORME_JUNTA' | 'ACTA_ASAMBLEA' | 'DIRECTRIZ' | 'PROPUESTA' | 'MEMORANDO';
  estado: 'BORRADOR' | 'LISTO_JUNTA' | 'APROBADO';
  autor: string;
  fechaDocumento: string;
  contenido: string;
  creadoEn: string;
  actualizadoEn: string;
}

let ceoSchemaReady = false;

function buildDefaultAgenda(): CeoAgendaItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'ag-junta-ene-2027',
      titulo: 'Reunión Ordinaria de Junta Directiva y Asamblea de Accionistas',
      fecha: '2027-01-15',
      hora: '09:00',
      categoria: 'JUNTA',
      prioridad: 'ALTA',
      estado: 'PENDIENTE',
      lugar: 'Sede Principal Sitionuevo / Sala Virtual',
      participantes: 'Jesús David Cantillo (CEO), Richard Acosta (Comercial), Jafet Navarro (Marketing)',
      notas: 'Presentación del Informe Ejecutivo INF-CEO-2027-01, cierre contable 2026 del ERP y ratificación de metas Q1-2027.',
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'ag-cierre-erp-2026',
      titulo: 'Exportar Balance General, P&G y Dictamen 2026 desde NeuroLabs ERP',
      fecha: '2027-01-08',
      hora: '10:00',
      categoria: 'FINANZAS',
      prioridad: 'ALTA',
      estado: 'PENDIENTE',
      lugar: 'NeuroLabs ERP Contable v3.4.1',
      participantes: 'Jesús David Cantillo Parejo',
      notas: 'Emitir dossier oficial con corte al 31 de diciembre de 2026 para anexar a la sesión de Junta.',
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'ag-alcaldias-ley594',
      titulo: 'Mesas técnicas SGDEA Ley 594 y SICP Cultura (Magdalena)',
      fecha: '2027-01-20',
      hora: '14:30',
      categoria: 'COMERCIAL',
      prioridad: 'MEDIA',
      estado: 'PENDIENTE',
      lugar: 'Alcaldías Cat. 6 · Magdalena',
      participantes: 'Jesús Cantillo, Richard Acosta',
      notas: 'Demostración en vivo de radicación BPM, TRD y control patrimonial multi-municipio.',
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'ag-growth-utm',
      titulo: 'Revisión Q1 de campañas UTM, NeuroDoc AdSense y leads',
      fecha: '2027-01-22',
      hora: '16:00',
      categoria: 'MARKETING',
      prioridad: 'MEDIA',
      estado: 'PENDIENTE',
      lugar: 'marketing.neurolabsolutions.org',
      participantes: 'Jesús Cantillo, Jafet Navarro',
      notas: 'Evaluar primeras métricas de conversión de /marketing-digital, impulsos en redes y tráfico de NeuroDoc.',
      creadoEn: now,
      actualizadoEn: now,
    },
  ];
}

function buildDefaultDocuments(): CeoDocumentItem[] {
  const now = new Date().toISOString();
  const informeJunta = `NEUROLABS TECH SOLUTIONS S.A.S. (NIT 902.100.749-9)
INFORME EJECUTIVO DE PRESIDENCIA, VISIÓN ESTRATÉGICA Y REPRESENTACIÓN LEGAL
REUNIÓN ORDINARIA DE JUNTA DIRECTIVA Y ASAMBLEA DE ACCIONISTAS — ENERO 2027

Presentado por: Jesús David Cantillo Parejo — CEO, CTO, Visionario y Representante Legal Principal
Dirigido a: Richard Nixon Acosta Almarales (Director Comercial · 37,92%) y Jafet Asaf Navarro Gómez (Director de Marketing · 5,20%)
Domicilio: Calle 5 No. 4-22, Barrio Centro, Sitionuevo, Magdalena, Colombia

========================================================================
1. CARTA DEL CEO Y REPRESENTANTE LEGAL A LA JUNTA
========================================================================
Estimados socios y miembros de la Junta:

Presento el Informe Ejecutivo de Gestión 2026 y la Hoja de Ruta Estratégica 2027. Desde nuestra constitución el 2 de enero de 2026 con un capital suscrito y 100% pagado de $21.097.000 COP (21.097 acciones ordinarias), priorizamos construir activos tecnológicos propios en producción y eliminar dependencias costosas de terceros.

Hoy llegamos a enero de 2027 con un ecosistema completo operando en producción sobre Cloudflare Edge y PostgreSQL en Neon, listo para escalar ingresos recurrentes (MRR) en PYMEs, sector educativo y entidades públicas.

========================================================================
2. COMPOSICIÓN ACCIONARIA Y ESTRUCTURA DE DIRECCIÓN
========================================================================
• Jesús David Cantillo Parejo (C.C. 1.080.022.532) — 12.000 acciones | $12.000.000 | 56,88% | CEO, CTO y Representante Legal Principal
• Richard Nixon Acosta Almarales (C.C. 1.080.671.023) — 8.000 acciones | $8.000.000 | 37,92% | Director Comercial (Head of Sales)
• Jafet Asaf Navarro Gómez (C.C. 1.192.906.318) — 1.097 acciones | $1.097.000 | 5,20% | Director de Marketing (CMO)
• TOTAL CAPITAL SOCIAL: 21.097 acciones | $21.097.000 COP (100% pagado)

========================================================================
3. ACTIVOS TECNOLÓGICOS EN PRODUCCIÓN CONSTRUIDOS EN 2026
========================================================================
1) NeuroLabs ERP Contable v3.4.1 (Desktop Windows + Cloud): Partida doble PUC/NIIF, Facturación/Nómina/Soporte/RADIAN DIAN XAdES-BES, Caja Menor, Dossier Junta 60/40 y Simulador de Inversión.
2) Plano Cloud & cPanel Maestro (api / admin.neurolabsolutions.org): Control multi-empresa en Neon PostgreSQL, monitoreo 24/7, Cloudflare Access, Mapa Tecnológico Vivo y supervisión de Direcciones.
3) Portal Dirección Comercial (comercial.neurolabsolutions.org): CRM aislado, pipeline ponderado y tarifario oficial 2027.
4) Portal Dirección de Marketing (marketing.neurolabsolutions.org): Tráfico real, embudo de leads conectado a Ventas, UTM Pro, Estudio de Copys, Radar SEO/IndexNow y Redes Sociales / Impulsos con enlaces rastreables /r/.
5) Web Corporativa & SEO (neurolabsolutions.org): Landings por intención de búsqueda (/erp-dian, /agentes-ia, /gestion-documental-ley-594, /desarrollo-web-ecommerce, /marketing-digital) y formulario directo de leads.
6) NeuroDoc + Google AdSense (tools.neurolabsolutions.org): 18 herramientas PDF en navegador + documentos legales Colombia + monetización AdSense (ca-pub-8413991291102968).
7) SICP Cultura (cultura.neurolabsolutions.org): Control patrimonial e inventario público multi-municipio aislado por empresa_id en Neon, con actas PDF y Paz y Salvo QR.
8) IBL Connect (ibl.neurolabsolutions.org) y Puntaje Perfecto ICFES (puntajeperfecto.neurolabsolutions.org).
9) SGDEA Ley 594 (9 microservicios + SHA-256) para alcaldías Cat. 6 del Magdalena y Caribe.

========================================================================
4. PORTAFOLIO COMERCIAL, TARIFARIO Y METAS 2027
========================================================================
• NeuroLabs ERP Contable + DIAN: $1.400.000 setup + $280.000/mes
• Agentes Comerciales IA 24/7: $1.800.000 setup + $450.000/mes
• E-Commerce & Portales Edge: $2.500.000 setup + $320.000/mes
• Plataforma LMS Académica: $3.500.000 setup + $650.000/mes
• SICP Control Patrimonial Público: $4.500.000 setup + $850.000/mes
• Gestión Documental Lite: $6.500.000 setup + $1.200.000/mes
• SGDEA Microservicios Ley 594 (Alcaldías Cat. 6): $25M-$40M setup + $40M-$70M/año

Metas Q1 2027 (Enero–Marzo): $12.000.000 COP Setup | $4.500.000 COP/mes MRR | 8 contratos.
Meta Anual Consolidada 2027: $120.000.000 COP.
Metas Mensuales Marketing: 15.000 visitas/mes y 45 leads calificados/mes (pauta referencial $1.200.000/mes).

========================================================================
5. CIERRE CONTABLE 2026 Y PROPOSICIONES PARA APROBACIÓN DE JUNTA
========================================================================
1. Validar el inventario de propiedad intelectual, software y dominios construidos en 2026 a nombre de NEUROLABS TECH SOLUTIONS S.A.S.
2. Revisar y aprobar el Balance General y Estado de Resultados con corte al 31 de diciembre de 2026 exportados desde NeuroLabs ERP Contable (aplicando Reserva Legal 10% y regla estatutaria 60% capitalización / 40% socios según liquidez).
3. Ratificar las metas Q1 y anuales 2027 de Dirección Comercial y Dirección de Marketing.
4. Autorizar la agenda de despliegue en Magdalena y Atlántico (alcaldías, secretarías, PYMEs y articulación con SENA / MinTIC / iNNpulsa / Fondo Emprender).`;

  const actaPlantilla = `ACTA No. 002-2027
REUNIÓN ORDINARIA DE ASAMBLEA GENERAL DE ACCIONISTAS
NEUROLABS TECH SOLUTIONS S.A.S. — NIT 902.100.749-9

En Sitionuevo, Magdalena, a los [__] días del mes de enero de 2027, siendo las [__:__] horas, se reunieron en sesión ordinaria los accionistas que representan el 100% del capital suscrito y pagado (21.097 acciones ordinarias):
1. Jesús David Cantillo Parejo — C.C. 1.080.022.532 (12.000 acciones · 56,88%) — Presidente y Rep. Legal
2. Richard Nixon Acosta Almarales — C.C. 1.080.671.023 (8.000 acciones · 37,92%)
3. Jafet Asaf Navarro Gómez — C.C. 1.192.906.318 (1.097 acciones · 5,20%) — Secretario Ad-Hoc

ORDEN DEL DÍA:
1. Verificación del quórum y aprobación del orden del día.
2. Lectura y análisis del Informe Ejecutivo del CEO y Representante Legal (INF-CEO-2027-01).
3. Presentación y aprobación de Estados Financieros de cierre 2026 (Balance General y P&G del ERP).
4. Aprobación del Plan Comercial y Presupuesto de Marketing Q1–2027.
5. Proposiciones y varios.

DECISIONES ADOPTADAS:
[Registrar aquí las decisiones aprobadas por unanimidad o mayoría en cada punto]`;

  return [
    {
      id: 'doc-informe-ceo-ene-2027',
      codigo: 'INF-CEO-2027-01',
      titulo: 'Informe Ejecutivo del CEO, Visionario y Rep. Legal — Junta Enero 2027',
      tipo: 'INFORME_JUNTA',
      estado: 'LISTO_JUNTA',
      autor: 'Jesús David Cantillo Parejo',
      fechaDocumento: '2027-01-15',
      contenido: informeJunta,
      creadoEn: now,
      actualizadoEn: now,
    },
    {
      id: 'doc-acta-junta-ene-2027',
      codigo: 'ACTA-002-2027',
      titulo: 'Acta Reunión Ordinaria de Asamblea General — Enero 2027 (Plantilla)',
      tipo: 'ACTA_ASAMBLEA',
      estado: 'BORRADOR',
      autor: 'Jesús David Cantillo Parejo',
      fechaDocumento: '2027-01-15',
      contenido: actaPlantilla,
      creadoEn: now,
      actualizadoEn: now,
    },
  ];
}

export async function ensureCeoWorkspaceSeeded(sql: NeonQueryFunction<false, false>): Promise<void> {
  if (!ceoSchemaReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS ceo_agenda (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS ceo_documentos (
        id TEXT PRIMARY KEY,
        datos JSONB NOT NULL,
        actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    ceoSchemaReady = true;
  }

  const agCount = await sql`SELECT COUNT(*)::INT AS total FROM ceo_agenda`;
  if (Number(agCount[0]?.total || 0) === 0) {
    for (const item of buildDefaultAgenda()) {
      await sql`
        INSERT INTO ceo_agenda (id, datos, actualizado_en)
        VALUES (${item.id}, ${JSON.stringify(item)}::jsonb, NOW())
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  const docCount = await sql`SELECT COUNT(*)::INT AS total FROM ceo_documentos`;
  if (Number(docCount[0]?.total || 0) === 0) {
    for (const d of buildDefaultDocuments()) {
      await sql`
        INSERT INTO ceo_documentos (id, datos, actualizado_en)
        VALUES (${d.id}, ${JSON.stringify(d)}::jsonb, NOW())
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }
}

export async function handleAdminCeoRoutes(
  request: Request,
  url: URL,
  sql: NeonQueryFunction<false, false>,
  path: string,
  jsonResponse: (data: unknown, status?: number) => Response,
  extractDeleteId: (request: Request, url: URL) => Promise<string>
): Promise<Response | null> {
  if (!path.startsWith('/admin/ceo/')) return null;
  await ensureCeoWorkspaceSeeded(sql);

  if (request.method === 'GET' && path === '/admin/ceo/overview') {
    const [agRows, docRows] = await Promise.all([
      sql`SELECT id, datos FROM ceo_agenda ORDER BY COALESCE(datos->>'fecha', '9999-99-99') ASC, actualizado_en DESC`,
      sql`SELECT id, datos FROM ceo_documentos ORDER BY actualizado_en DESC`,
    ]);
    return jsonResponse({
      ok: true,
      agenda: agRows.map((r) => ({ ...(r.datos as CeoAgendaItem), id: String(r.id) })),
      documents: docRows.map((r) => ({ ...(r.datos as CeoDocumentItem), id: String(r.id) })),
    });
  }

  if (request.method === 'POST' && path === '/admin/ceo/agenda') {
    const body = (await request.json().catch(() => ({}))) as Partial<CeoAgendaItem>;
    const titulo = String(body.titulo || '').trim();
    if (!titulo) return jsonResponse({ ok: false, error: 'El título de la actividad es obligatorio.' }, 400);

    const now = new Date().toISOString();
    const id = String(body.id || `ag-${Date.now()}`).trim();
    const prevRows = await sql`SELECT datos FROM ceo_agenda WHERE id = ${id} LIMIT 1`;
    const prev = (prevRows[0]?.datos as Partial<CeoAgendaItem> | undefined) || {};

    const item: CeoAgendaItem = {
      id,
      titulo,
      fecha: String(body.fecha ?? prev.fecha ?? now.slice(0, 10)).slice(0, 10),
      hora: String(body.hora ?? prev.hora ?? '09:00').slice(0, 10),
      categoria: (body.categoria || prev.categoria || 'JUNTA') as CeoAgendaItem['categoria'],
      prioridad: (body.prioridad || prev.prioridad || 'MEDIA') as CeoAgendaItem['prioridad'],
      estado: (body.estado || prev.estado || 'PENDIENTE') as CeoAgendaItem['estado'],
      lugar: String(body.lugar ?? prev.lugar ?? '').trim(),
      participantes: String(body.participantes ?? prev.participantes ?? '').trim(),
      notas: String(body.notas ?? prev.notas ?? '').trim(),
      creadoEn: String(prev.creadoEn || now),
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO ceo_agenda (id, datos, actualizado_en)
      VALUES (${id}, ${JSON.stringify(item)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return jsonResponse({ ok: true, item });
  }

  if (request.method === 'DELETE' && path === '/admin/ceo/agenda') {
    const id = await extractDeleteId(request, url);
    if (!id) return jsonResponse({ ok: false, error: 'Falta id de agenda.' }, 400);
    await sql`DELETE FROM ceo_agenda WHERE id = ${id}`;
    return jsonResponse({ ok: true, deletedId: id });
  }

  if (request.method === 'POST' && path === '/admin/ceo/documents') {
    const body = (await request.json().catch(() => ({}))) as Partial<CeoDocumentItem>;
    const titulo = String(body.titulo || '').trim();
    if (!titulo) return jsonResponse({ ok: false, error: 'El título del documento es obligatorio.' }, 400);

    const now = new Date().toISOString();
    const id = String(body.id || `doc-${Date.now()}`).trim();
    const prevRows = await sql`SELECT datos FROM ceo_documentos WHERE id = ${id} LIMIT 1`;
    const prev = (prevRows[0]?.datos as Partial<CeoDocumentItem> | undefined) || {};

    const docItem: CeoDocumentItem = {
      id,
      codigo: String(body.codigo ?? prev.codigo ?? `DOC-${new Date().getFullYear()}`).trim(),
      titulo,
      tipo: (body.tipo || prev.tipo || 'INFORME_JUNTA') as CeoDocumentItem['tipo'],
      estado: (body.estado || prev.estado || 'BORRADOR') as CeoDocumentItem['estado'],
      autor: String(body.autor ?? prev.autor ?? 'Jesús David Cantillo Parejo').trim(),
      fechaDocumento: String(body.fechaDocumento ?? prev.fechaDocumento ?? now.slice(0, 10)).slice(0, 10),
      contenido: String(body.contenido ?? prev.contenido ?? ''),
      creadoEn: String(prev.creadoEn || now),
      actualizadoEn: now,
    };

    await sql`
      INSERT INTO ceo_documentos (id, datos, actualizado_en)
      VALUES (${id}, ${JSON.stringify(docItem)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET datos = EXCLUDED.datos, actualizado_en = NOW()
    `;
    return jsonResponse({ ok: true, document: docItem });
  }

  if (request.method === 'DELETE' && path === '/admin/ceo/documents') {
    const id = await extractDeleteId(request, url);
    if (!id) return jsonResponse({ ok: false, error: 'Falta id de documento.' }, 400);
    await sql`DELETE FROM ceo_documentos WHERE id = ${id}`;
    return jsonResponse({ ok: true, deletedId: id });
  }

  return jsonResponse({ ok: false, error: 'Ruta CEO no encontrada.' }, 404);
}
