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
      lugar: 'NeuroLabs ERP Contable v3.5.0',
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
3. ACTIVOS TECNOLÓGICOS EN PRODUCCIÓN CONSTRUIDOS EN 2026 (URLs LISTAS)
========================================================================
1) NeuroLabs ERP Contable v3.5.0 (Desktop Windows NSIS/Portable): Arquitectura sin tarjetas, 31 módulos (28 privados PUC/NIIF + 3 Sector Público Alcaldías), Facturación/Nómina/Soporte/RADIAN DIAN XAdES-BES, Caja Menor, 17 PDFs, Dossier 60/40 y Simulador de Inversión.
2) Plano Cloud & cPanel Maestro (https://api.neurolabsolutions.org · https://admin.neurolabsolutions.org): API multi-tenant en Neon PostgreSQL + 14 consolas en el cPanel (Resumen, Informe Oficial 2027, Agenda y Documentos, Mapa Tecnológico GitHub/Cloudflare/Neon, Área Comercial, Área Marketing, Sistemas, Demanda Web, Dominios Registrar, Costos/Cupos, Documentación, Clientes, Usuarios RBAC, Estado API).
3) Web Corporativa & SEO (https://neurolabsolutions.org): 5 landings comerciales (/erp-dian, /agentes-ia, /gestion-documental-ley-594, /desarrollo-web-ecommerce, /marketing-digital), portafolio y formulario directo de leads.
4) Portal Dirección Comercial (https://comercial.neurolabsolutions.org): CRM aislado para Richard Acosta (Resumen, Embudo Kanban/Tabla ponderado, Proyectos/Alianzas y Tarifario/Cotizador 2027). Correos: richard@ / ventas@neurolabsolutions.org.
5) Portal Dirección de Marketing & Growth (https://marketing.neurolabsolutions.org): Centro de Mando aislado para Jafet Navarro (Tráfico en vivo, Redes & Impulsos ROI, Leads con envío 1-clic a Ventas, Campañas UTM Pro + enlaces cortos /r/, Copys & Guiones, Radar SEO/IndexNow y AdSense). Correos: jafet@ / marketing@neurolabsolutions.org.
6) NeuroDoc + Google AdSense (https://tools.neurolabsolutions.org): 14 herramientas PDF 100% en navegador + 4 generadores legales Colombia (Cuenta de Cobro, Certificado Laboral, Derecho de Petición, Liquidación) = 18 utilidades + AdSense (ca-pub-8413991291102968).
7) SICP Secretaría de Cultura (https://cultura.neurolabsolutions.org · https://cultura-api.neurolabsolutions.org): Control patrimonial e inventario público multi-municipio aislado por empresa_id en Neon, con actas PDF y Paz y Salvo QR.
8) IBL Connect (https://ibl.neurolabsolutions.org): LMS + ERP Escolar + Finanzas en TanStack Start SSR + Neon (28 tablas académicas y stored_files).
9) Puntaje Perfecto ICFES (https://puntajeperfecto.neurolabsolutions.org · https://puntajeperfecto-api.neurolabsolutions.org): LMS Saber 11° en Cloudflare Worker + D1 (18 tablas, 25 dominios, 8 guías 2026-A).
10) SGDEA Ley 594 Alcaldías (https://sgdea.neurolabsolutions.org · https://sso.neurolabsolutions.org · https://sgdea-api.neurolabsolutions.org): 9 microservicios (Kong, Keycloak SSO, Flowable BPM, SHA-256, TRD AGN, Elasticsearch) en demo por Cloudflare Tunnel ($0/mes servidor).

========================================================================
4. REALIDADES VERIFICADAS vs. PENDIENTES HONESTOS DE DESPEGUE
========================================================================
• REALIDAD 100% OPERATIVA: 10+ plataformas propias en línea sin licencias de terceros, dominio neurolabsolutions.org activo, 16 registros DNS, 7 reglas Email Routing y arquitectura lista para vender desde el día 1.
• PENDIENTES CONCRETOS Q1 2027: (1) Actualizar el número WhatsApp placeholder (573001234567) por la línea comercial definitiva; (2) Confirmar clic de verificación Gmail de Richard (richardacostaalmarales@gmail.com) y Jafet (jafetnavarro4@gmail.com) en Cloudflare Email Routing; (3) Ejecutar las primeras 10+ demos y cerrar los primeros contratos recurrentes; (4) Activar endpoint backend si se habilita chat IA vivo en neurolabs-web.

========================================================================
5. PORTAFOLIO COMERCIAL, TARIFARIO Y PROYECCIONES 2027
========================================================================
• NeuroLabs ERP Contable v3.5 + DIAN: $1.400.000 setup + $280.000/mes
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
6. COMPROMISOS DEL EQUIPO DIRECTIVO Y PROPOSICIONES DE JUNTA 2027
========================================================================
• Jesús David Cantillo Parejo (CEO/CTO · 56,88%): Estabilidad 99,9% del ecosistema Edge/Neon, entregas técnicas ERP/SGDEA/SICP, acompañamiento a demos de alto ticket y control financiero-contable.
• Richard Nixon Acosta Almarales (Comercial · 37,92%): Gestión diaria del embudo en comercial.neurolabsolutions.org, mínimo 10 demos agendadas/mes con seguimiento <= 48h, meta Q1 de 8 contratos ($12M setup + $4,5M MRR).
• Jafet Asaf Navarro Gómez (Marketing · 5,20%): Ejecución en marketing.neurolabsolutions.org hacia 15.000 visitas/mes y 45 leads calificados/mes, escalamiento de leads a Ventas, UTM Pro y posicionamiento de NeuroDoc + AdSense.

Proposiciones de Junta:
1. Validar el inventario de propiedad intelectual, software y dominios construidos en 2026 a nombre de NEUROLABS TECH SOLUTIONS S.A.S.
2. Revisar y aprobar el Balance General y Estado de Resultados con corte al 31 de diciembre de 2026 exportados desde NeuroLabs ERP Contable (aplicando Reserva Legal 10% y regla estatutaria 60% capitalización / 40% socios según liquidez).
3. Ratificar metas Q1/2027 y compromisos por Dirección (Comercial y Marketing).
4. Autorizar agenda institucional en Magdalena y Atlántico (alcaldías Cat. 6, secretarías, PYMEs y articulación SENA / MinTIC / iNNpulsa / Fondo Emprender).

========================================================================
7. OPCIONES DE FECHA Y HORARIO PARA REUNIÓN DE JUNTA (PRIMERAS SEMANAS ENERO 2027)
========================================================================
• Semana 1 (4 al 9 de enero): Lunes 4, Miércoles 6, Viernes 8 (con cierre ERP listo) o Sábado 9.
• Semana 2 (11 al 16 de enero): Lunes 11 (festivo Reyes · alta disponibilidad), Miércoles 13, Viernes 15 (sugerida) o Sábado 16.
• Franjas horarias disponibles: Mañana (09:00 a.m. – 11:00 a.m.) · Tarde (03:00 p.m. – 05:00 p.m.) · Noche (06:30 p.m. – 08:30 p.m.) | Sábados: 09:30 a.m. o 02:30 p.m.
• Modalidad a aprobar: Presencial (Sede Sitionuevo), Virtual (Google Meet) o Híbrida.`;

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
