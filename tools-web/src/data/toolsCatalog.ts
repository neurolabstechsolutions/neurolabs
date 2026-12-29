export const SITE_URL = 'https://tools.neurolabsolutions.org';
export const BRAND_NAME = 'NeuroDoc';
export const PARENT_BRAND = 'NeuroLabs Tech Solutions S.A.S.';
export const PARENT_URL = 'https://neurolabsolutions.org';
export const ADSENSE_CLIENT = 'ca-pub-8413991291102968';

export type ToolCategory = 'organize' | 'convert' | 'edit' | 'colombia' | 'legal';

export interface FaqItem {
  question: string;
  answer: string;
}

export interface HowToStep {
  name: string;
  text: string;
}

export interface PageMeta {
  slug: string;
  path: string;
  category: ToolCategory | 'home';
  navLabel: string;
  badge: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  summary: string;
  editorialIntro: string;
  steps: HowToStep[];
  benefits: string[];
  faqs: FaqItem[];
  b2bHookTitle: string;
  b2bHookDescription: string;
  b2bHookPath: string;
  b2bHookLabel: string;
}

export const TOOL_PAGES: PageMeta[] = [
  // ── ORGANIZAR Y OPTIMIZAR PDF ──
  {
    slug: 'unir-pdf',
    path: '/unir-pdf',
    category: 'organize',
    navLabel: 'Unir PDF',
    badge: 'Organizar PDF',
    title: 'Unir archivos PDF',
    seoTitle: 'Unir PDF Online Gratis en Colombia — Seguro y Sin Límites | NeuroDoc by NeuroLabs',
    seoDescription:
      'Une PDFs y ponlos en el orden que prefieras directamente desde tu navegador, sin marcas de agua, sin registro y con privacidad total.',
    keywords: 'unir pdf, combinar pdf gratis, juntar pdf online sin subir archivos, unir pdf colombia',
    summary: 'Une PDFs y ordénalos como prefieras al instante, 100 % en tu navegador.',
    editorialIntro:
      'Reúne hojas de vida, anexos contractuales, soportes contables o expedientes en un único PDF limpio procesado localmente en tu dispositivo sin exponer datos confidenciales.',
    steps: [
      { name: 'Selecciona tus archivos PDF', text: 'Pulsa el botón o arrastra dos o más documentos PDF.' },
      { name: 'Ordena la secuencia', text: 'Visualiza la portada de cada archivo y ajusta su posición.' },
      { name: 'Descarga el PDF unido', text: 'Obtén el archivo final sin marcas de agua.' },
    ],
    benefits: [
      'Procesamiento 100 % local en tu navegador sin subir archivos.',
      'Sin marcas de agua ni límites artificiales.',
    ],
    faqs: [
      {
        question: '¿Mis PDF se suben a algún servidor al unirlos?',
        answer: 'No. Todo el procesamiento ocurre dentro de tu navegador sin enviar archivos por internet.',
      },
      {
        question: '¿Tiene límite de tamaño o marcas de agua?',
        answer: 'No agregamos marcas de agua ni cobramos por descargar.',
      },
    ],
    b2bHookTitle: '¿Organizas expedientes bajo la Ley 594?',
    b2bHookDescription: 'NeuroLabs diseña plataformas institucionales de Gestión Documental y TRD en Colombia.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Conocer Gestión Documental Ley 594',
  },
  {
    slug: 'dividir-pdf',
    path: '/dividir-pdf',
    category: 'organize',
    navLabel: 'Dividir / Extraer',
    badge: 'Organizar PDF',
    title: 'Dividir y extraer páginas PDF',
    seoTitle: 'Dividir PDF Online Gratis — Extraer Páginas Específicas | NeuroDoc by NeuroLabs',
    seoDescription:
      'Extrae páginas específicas o rangos (ej. 1-3, 5, 8) de cualquier archivo PDF gratis, rápido y sin subir tus documentos privados.',
    keywords: 'dividir pdf, extraer paginas pdf, separar pdf gratis, cortar pdf online',
    summary: 'Extrae páginas puntuales de tu PDF visualmente o por rangos (ej. 1-3, 5, 8).',
    editorialIntro:
      'Inspecciona las miniaturas de cada página en segundos y genera un nuevo PDF únicamente con los folios que necesitas radicar.',
    steps: [
      { name: 'Carga tu PDF', text: 'Mostramos miniaturas reales de las páginas.' },
      { name: 'Haz clic o indica rangos', text: 'Toca las hojas o escribe rangos como 1-3, 5.' },
      { name: 'Descarga el nuevo PDF', text: 'Conserva la resolución vectorial original.' },
    ],
    benefits: [
      'Selección visual haciendo clic en cada página.',
      'Conserva exactamente la nitidez original sin recomprimir.',
    ],
    faqs: [
      {
        question: '¿Cómo escribo varios rangos de páginas?',
        answer: 'Separa con comas los rangos o páginas sueltas. Ejemplo: "1-3, 5, 9-12".',
      },
    ],
    b2bHookTitle: '¿Necesitas foliado y digitalización automática?',
    b2bHookDescription: 'Automatiza ventanilla única y archivo digital certificado con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Explorar soluciones NeuroLabs',
  },
  {
    slug: 'eliminar-paginas-pdf',
    path: '/eliminar-paginas-pdf',
    category: 'organize',
    navLabel: 'Eliminar páginas',
    badge: 'Organizar PDF',
    title: 'Eliminar páginas de un PDF',
    seoTitle: 'Eliminar Páginas de un PDF Gratis Online | NeuroDoc by NeuroLabs',
    seoDescription:
      'Borra páginas sobrantes o en blanco de cualquier PDF haciendo clic sobre sus miniaturas, gratis y sin subir documentos a internet.',
    keywords: 'eliminar paginas pdf, quitar hojas de un pdf gratis, borrar paginas pdf online',
    summary: 'Marca las páginas en blanco o sobrantes y bórralas de tu PDF en un clic.',
    editorialIntro:
      'Cuando un escáner añade hojas en blanco o anexos innecesarios, selecciona visualmente las páginas que deseas descartar y descarga tu PDF limpio.',
    steps: [
      { name: 'Carga el PDF', text: 'Visualiza las páginas reales de tu documento.' },
      { name: 'Marca páginas a eliminar', text: 'Haz clic sobre las hojas que quieres quitar.' },
      { name: 'Descarga el PDF depurado', text: 'Conservamos intacto el resto del documento.' },
    ],
    benefits: [
      'Eliminación visual instantánea con vista previa por página.',
      'Cero subida de documentos privados a la nube.',
    ],
    faqs: [
      {
        question: '¿Puedo eliminar páginas salteadas?',
        answer: 'Sí, selecciona tantas hojas como necesites (excepto dejar 0 páginas) antes de descargar.',
      },
    ],
    b2bHookTitle: '¿Depuras grandes lotes documentales?',
    b2bHookDescription: 'Conoce la automatización documental inteligente de NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Gestión Documental',
  },
  {
    slug: 'ordenar-pdf',
    path: '/ordenar-pdf',
    category: 'organize',
    navLabel: 'Ordenar PDF',
    badge: 'Organizar PDF',
    title: 'Ordenar páginas de un PDF',
    seoTitle: 'Ordenar Páginas PDF Online Gratis — Reorganizar Hojas | NeuroDoc by NeuroLabs',
    seoDescription:
      'Cambia el orden de las páginas de un PDF o invierte su secuencia visualmente en tu navegador, gratis y sin marcas de agua.',
    keywords: 'ordenar pdf, reorganizar paginas pdf gratis, invertir orden pdf',
    summary: 'Reorganiza la secuencia exacta de tus hojas o invierte el orden del PDF fácilmente.',
    editorialIntro:
      'Ideal para corregir documentos escaneados en orden inverso o acomodar anexos antes de radicar.',
    steps: [
      { name: 'Abre tu PDF', text: 'Generamos la grilla visual de páginas.' },
      { name: 'Mueve o invierte páginas', text: 'Ajusta izquierda/derecha o invierte todo en un clic.' },
      { name: 'Guarda el nuevo orden', text: 'Descarga el PDF reorganizado al instante.' },
    ],
    benefits: [
      'Botón directo para invertir el orden completo de un PDF escaneado al revés.',
      'Procesamiento local instantáneo.',
    ],
    faqs: [
      {
        question: '¿Cambia la calidad de mi archivo al reordenar?',
        answer: 'No. Las páginas originales se copian íntegras en la nueva secuencia.',
      },
    ],
    b2bHookTitle: '¿Necesitas organizar expedientes bajo Ley 594?',
    b2bHookDescription: 'Digitalización y ordenación documental automática con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Ley 594',
  },
  {
    slug: 'comprimir-pdf',
    path: '/comprimir-pdf',
    category: 'organize',
    navLabel: 'Comprimir PDF',
    badge: 'Optimizar PDF',
    title: 'Comprimir archivo PDF',
    seoTitle: 'Comprimir PDF Gratis Online — Reducir Tamaño para Trámites | NeuroDoc by NeuroLabs',
    seoDescription:
      'Reduce el peso en MB de archivos PDF escaneados manteniendo nitidez para portales estatales, SECOP, DIAN y correo.',
    keywords: 'comprimir pdf, reducir peso pdf gratis, bajar tamaño pdf para portal estatal, optimizar pdf',
    summary: 'Reduce el peso de tu PDF para portales SECOP, DIAN y correos sin perder lectura.',
    editorialIntro:
      'Ajusta la densidad gráfica página por página dentro de tu dispositivo para cumplir límites de 2 MB o 5 MB.',
    steps: [
      { name: 'Elige tu PDF pesado', text: 'Visualiza el peso original en MB.' },
      { name: 'Escoge nivel', text: 'Baja, Recomendada o Extrema.' },
      { name: 'Descarga optimizado', text: 'Compara el ahorro exacto al instante.' },
    ],
    benefits: [
      'Tres niveles calibrados para cédulas, contratos y pólizas.',
      'Sin cola de espera ni exposición en servidores.',
    ],
    faqs: [
      {
        question: '¿Qué nivel recomiendan para trámites bancarios o SECOP?',
        answer: 'El perfil Recomendado ofrece el mejor balance entre peso y nitidez de sellos.',
      },
    ],
    b2bHookTitle: '¿Radicas documentos y facturas ante la DIAN?',
    b2bHookDescription: 'ERP Contable NeuroLabs con Facturación Electrónica UBL 2.1.',
    b2bHookPath: `${PARENT_URL}/erp-dian`,
    b2bHookLabel: 'Ver ERP Contable DIAN',
  },

  // ── CONVERTIR PDF E IA ──
  {
    slug: 'pdf-a-word',
    path: '/pdf-a-word',
    category: 'convert',
    navLabel: 'PDF a Word',
    badge: 'Convertir PDF',
    title: 'Convertir PDF a WORD',
    seoTitle: 'Convertir PDF a Word (.docx) Gratis Online | NeuroDoc by NeuroLabs',
    seoDescription:
      'Convierte tus PDF a documentos Word (.docx) editables directamente en tu navegador, gratis, rápido y sin subir tus archivos.',
    keywords: 'pdf a word, convertir pdf a word gratis, pasar pdf a docx, editar pdf en word colombia',
    summary: 'Pasa archivos PDF con texto a documentos WORD (.docx) editables al instante.',
    editorialIntro:
      'Extrae títulos, párrafos y saltos de página de PDFs digitales para editarlos cómodamente en Microsoft Word o Google Docs sin ceder datos privados.',
    steps: [
      { name: 'Selecciona tu PDF', text: 'Mostramos vista previa de la primera hoja.' },
      { name: 'Conversión local', text: 'Agrupamos líneas y encabezados automáticamente.' },
      { name: 'Descarga tu .docx', text: 'Listo para editar en Word.' },
    ],
    benefits: [
      'Genera archivo Word .docx real compatible con Office 365 y Google Docs.',
      'Sin límites diarios ni registros.',
    ],
    faqs: [
      {
        question: '¿Funciona con cualquier archivo PDF?',
        answer: 'Extrae el texto de todo PDF digital. Si el PDF es una foto escaneada sin OCR, indica qué páginas son imágenes.',
      },
    ],
    b2bHookTitle: '¿Necesitas extraer datos masivos de contratos con IA?',
    b2bHookDescription: 'Nuestros Agentes IA leen documentos con OCR y los conectan a tu ERP.',
    b2bHookPath: `${PARENT_URL}/agentes-ia`,
    b2bHookLabel: 'Ver Agentes IA NeuroLabs',
  },
  {
    slug: 'word-a-pdf',
    path: '/word-a-pdf',
    category: 'convert',
    navLabel: 'Word a PDF',
    badge: 'Convertir PDF',
    title: 'Convertir WORD a PDF',
    seoTitle: 'Convertir Word (.docx) a PDF Gratis Online | NeuroDoc by NeuroLabs',
    seoDescription:
      'Transforma documentos Microsoft Word (.docx) en archivos PDF tamaño Carta limpios y listos para enviar o imprimir en segundos.',
    keywords: 'word a pdf, convertir docx a pdf gratis, pasar word a pdf sin programas',
    summary: 'Convierte tus documentos WORD (.docx) a PDF tamaño Carta en un clic.',
    editorialIntro:
      'Evita que tu hoja de vida o contrato se descuadre al abrirse en otro equipo convirtiendo el .docx a PDF estándar Carta localmente.',
    steps: [
      { name: 'Elige tu .docx', text: 'Carga tu archivo de Word.' },
      { name: 'Maquetación Carta', text: 'Estructuramos párrafos con márgenes limpios.' },
      { name: 'Descarga tu PDF', text: 'Sin marcas de agua.' },
    ],
    benefits: [
      'Tamaño Carta listo para imprimir y radicar en Colombia.',
      'Privacidad absoluta en hojas de vida y contratos.',
    ],
    faqs: [
      {
        question: '¿Qué formatos de Word acepta?',
        answer: 'Archivos modernos .docx de Word, Google Docs o LibreOffice.',
      },
    ],
    b2bHookTitle: '¿Generas certificados masivos?',
    b2bHookDescription: 'Automatiza plantillas documentales PDF con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/soluciones`,
    b2bHookLabel: 'Explorar NeuroLabs',
  },
  {
    slug: 'pdf-a-jpg',
    path: '/pdf-a-jpg',
    category: 'convert',
    navLabel: 'PDF a JPG',
    badge: 'Convertir PDF',
    title: 'Convertir PDF a JPG',
    seoTitle: 'Convertir PDF a JPG Gratis Online — Extraer Imágenes | NeuroDoc by NeuroLabs',
    seoDescription:
      'Convierte cada página de tu PDF en imágenes JPG de alta nitidez (descarga directa o en ZIP), gratis y sin subir archivos.',
    keywords: 'pdf a jpg, convertir pdf a imagen gratis, pasar pdf a jpg alta calidad',
    summary: 'Exporta páginas de tu PDF como imágenes JPG de alta nitidez o en ZIP.',
    editorialIntro:
      'Comparte hojas específicas por WhatsApp o insértalas en presentaciones convirtiendo tu PDF en imágenes limpias.',
    steps: [
      { name: 'Carga tu PDF', text: 'Detectamos todas las páginas.' },
      { name: 'Renderizado nítido', text: 'Cada hoja sobre fondo blanco limpio.' },
      { name: 'Descarga JPG o ZIP', text: 'Imagen directa o paquete ordenado.' },
    ],
    benefits: [
      'Alta nitidez para lectura en celular.',
      'Empaquetado automático en ZIP para documentos largos.',
    ],
    faqs: [
      {
        question: '¿Cómo se descargan si el PDF tiene varias páginas?',
        answer: 'Se empaquetan numeradas en un único archivo .zip.',
      },
    ],
    b2bHookTitle: '¿Digitalizas archivos institucionales?',
    b2bHookDescription: 'Gestiona folios bajo estándares Ley 594 con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Gestión Documental',
  },
  {
    slug: 'imagen-a-pdf',
    path: '/imagen-a-pdf',
    category: 'convert',
    navLabel: 'JPG a PDF',
    badge: 'Convertir PDF',
    title: 'Convertir imágenes JPG a PDF',
    seoTitle: 'Convertir Imagen JPG / PNG a PDF Gratis Online | NeuroDoc by NeuroLabs',
    seoDescription:
      'Convierte fotos de celular, cédulas, recibos o escaneos JPG y PNG en un solo PDF tamaño Carta o A4, gratis y privado.',
    keywords: 'imagen a pdf, jpg a pdf gratis, png a pdf, convertir fotos a pdf colombia',
    summary: 'Convierte tus imágenes JPG, PNG o WebP en un PDF tamaño Carta o A4 ordenado.',
    editorialIntro:
      'Agrupa fotos de recibos, cédulas o documentos escaneados en un único PDF listo para radicar o enviar por correo.',
    steps: [
      { name: 'Agrega tus imágenes', text: 'Soporta JPG, PNG y WebP.' },
      { name: 'Ordena y elige hoja', text: 'Carta Colombia, A4 o ajustado.' },
      { name: 'Descarga tu PDF', text: 'Listo al instante.' },
    ],
    benefits: [
      'Miniaturas reales para ordenar fotos antes de convertir.',
      'Formato Carta listo para imprimir en Colombia.',
    ],
    faqs: [
      {
        question: '¿Puedo mezclar JPG y PNG?',
        answer: 'Sí, ambas se integran en orden en el mismo PDF.',
      },
    ],
    b2bHookTitle: '¿Recibes soportes y facturas por WhatsApp?',
    b2bHookDescription: 'Nuestros Agentes de IA leen comprobantes al instante.',
    b2bHookPath: `${PARENT_URL}/agentes-ia`,
    b2bHookLabel: 'Ver Agentes IA NeuroLabs',
  },
  {
    slug: 'pdf-a-markdown',
    path: '/pdf-a-markdown',
    category: 'convert',
    navLabel: 'PDF a Markdown (IA)',
    badge: 'PDF Intelligence',
    title: 'Convertir PDF a Markdown para IA',
    seoTitle: 'Convertir PDF a Markdown (.md) Gratis para IA | NeuroDoc by NeuroLabs',
    seoDescription:
      'Extrae texto estructurado de un PDF en formato Markdown limpio para pegarlo en ChatGPT, Gemini, Claude o NotebookLM sin subir tu archivo.',
    keywords: 'pdf a markdown, convertir pdf a md gratis, extraer texto pdf para ia, pdf para chatgpt',
    summary: 'Convierte un PDF en Markdown estructurado listo para copiar a Gemini, ChatGPT o Notion.',
    editorialIntro:
      'Los modelos de Inteligencia Artificial entienden mucho mejor el texto estructurado con títulos en Markdown que copias desordenadas. Extrae todo tu PDF localmente, consulta el conteo de palabras y cópialo o descárgalo en `.md`.',
    steps: [
      { name: 'Carga tu PDF', text: 'Analizamos encabezados y párrafos en memoria local.' },
      { name: 'Revisa vista previa Markdown', text: 'Ve el resultado limpio con conteo de palabras.' },
      { name: 'Copia o descarga .md', text: 'Pégalo directo en tu prompt o guarda el archivo.' },
    ],
    benefits: [
      'Formato óptimo para prompts de IA, Notion, Obsidian y documentación.',
      '100 % privado: ideal antes de decidir qué fragmentos compartir.',
    ],
    faqs: [
      {
        question: '¿Para qué sirve convertir PDF a Markdown?',
        answer: 'Permite llevar contratos, leyes o manuales a herramientas de IA o bases de conocimiento manteniendo encabezados y separación por páginas.',
      },
    ],
    b2bHookTitle: '¿Quieres asistentes IA entrenados con los documentos de tu empresa?',
    b2bHookDescription: 'Desplegamos Agentes de IA privados sobre tus contratos, manuales y ERP.',
    b2bHookPath: `${PARENT_URL}/agentes-ia`,
    b2bHookLabel: 'Conocer Agentes IA NeuroLabs',
  },

  // ── EDITAR PDF ──
  {
    slug: 'rotar-pdf',
    path: '/rotar-pdf',
    category: 'edit',
    navLabel: 'Rotar PDF',
    badge: 'Editar PDF',
    title: 'Rotar archivo PDF',
    seoTitle: 'Rotar PDF Online Gratis — Girar Páginas 90° o 180° | NeuroDoc by NeuroLabs',
    seoDescription:
      'Gira documentos PDF escaneados de lado o al revés (90°, 180°, 270°) gratis, rápido y sin perder calidad ni subir archivos.',
    keywords: 'rotar pdf, girar pdf gratis, enderezar pdf escaneado, rotar paginas pdf',
    summary: 'Endereza páginas escaneadas de lado o al revés viendo el giro en vivo.',
    editorialIntro:
      'Corrige la orientación de hojas escaneadas de costado o invertidas guardando la rotación permanente en el PDF.',
    steps: [
      { name: 'Selecciona el PDF', text: 'Mostramos la primera página al instante.' },
      { name: 'Elige el ángulo', text: 'Ve rotar la vista previa 90°, 180° o 270°.' },
      { name: 'Descarga el PDF corregido', text: 'Orientación guardada definitivamente.' },
    ],
    benefits: [
      'Rotación vectorial sin pérdida de nitidez.',
      'Vista previa interactiva inmediata.',
    ],
    faqs: [
      {
        question: '¿La rotación se guarda al abrirlo en otro dispositivo?',
        answer: 'Sí, actualizamos la orientación interna de cada página.',
      },
    ],
    b2bHookTitle: '¿Manejas grandes volúmenes documentales?',
    b2bHookDescription: 'Conoce nuestro sistema empresarial de Gestión Documental.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Gestión Documental',
  },
  {
    slug: 'numerar-paginas-pdf',
    path: '/numerar-paginas-pdf',
    category: 'edit',
    navLabel: 'Numerar páginas',
    badge: 'Editar PDF',
    title: 'Insertar números de página en PDF',
    seoTitle: 'Numerar Páginas PDF Online Gratis (Foliado) | NeuroDoc by NeuroLabs',
    seoDescription:
      'Agrega numeración "Página X de Y" en la parte inferior de todas las hojas de tu PDF para contratos, tesis o expedientes Ley 594.',
    keywords: 'numerar paginas pdf, foliar pdf gratis, poner numero de pagina a pdf online',
    summary: 'Agrega "Página 1 de N" automáticamente para expedientes, tesis o contratos.',
    editorialIntro:
      'Indispensable para foliado de expedientes, licitaciones, anexos jurídicos y entregas académicas en Colombia.',
    steps: [
      { name: 'Selecciona tu PDF', text: 'Detectamos todas las páginas del archivo.' },
      { name: 'Elige posición y prefijo', text: 'Inferior centro, derecha o izquierda.' },
      { name: 'Descarga el PDF numerado', text: 'Listo con paginación uniforme.' },
    ],
    benefits: [
      'Tipografía limpia legible sobre contratos y expedientes.',
      'Sin marcas de agua.',
    ],
    faqs: [
      {
        question: '¿Puedo cambiar el texto "Página" por "Folio"?',
        answer: 'Sí, puedes personalizar el prefijo antes de generar el PDF.',
      },
    ],
    b2bHookTitle: '¿Necesitas foliado electrónico certificado Ley 594?',
    b2bHookDescription: 'Implementamos expedientes electrónicos con índice y TRD.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Ley 594 NeuroLabs',
  },
  {
    slug: 'marca-de-agua-pdf',
    path: '/marca-de-agua-pdf',
    category: 'edit',
    navLabel: 'Marca de agua',
    badge: 'Editar PDF',
    title: 'Insertar marca de agua en PDF',
    seoTitle: 'Poner Marca de Agua a PDF Online Gratis | NeuroDoc by NeuroLabs',
    seoDescription:
      'Estampa marcas de agua diagonales ("CONFIDENCIAL", "BORRADOR", "COPIA CONTROLADA") en todas las páginas de un PDF gratis y privado.',
    keywords: 'marca de agua pdf, poner texto confidencial en pdf gratis, watermark pdf online',
    summary: 'Estampa textos como "CONFIDENCIAL" o "BORRADOR" en diagonal sobre tus páginas.',
    editorialIntro:
      'Protege propuestas comerciales, borradores contractuales y copias de documentos indicando claramente su carácter antes de enviarlos.',
    steps: [
      { name: 'Carga tu PDF', text: 'Previsualiza tu documento.' },
      { name: 'Escribe el texto y opacidad', text: 'Ej. CONFIDENCIAL, BORRADOR o solo lectura.' },
      { name: 'Descarga el PDF marcado', text: 'Aplicado de forma uniforme en cada página.' },
    ],
    benefits: [
      'Control de transparencia para no impedir la lectura del texto original.',
      'Ideal para propuestas comerciales y documentos de uso interno.',
    ],
    faqs: [
      {
        question: '¿Se aplica a todas las páginas automáticamente?',
        answer: 'Sí, la marca diagonal centrada se estampa sobre cada hoja del documento.',
      },
    ],
    b2bHookTitle: '¿Proteges propiedad intelectual y contratos corporativos?',
    b2bHookDescription: 'Conoce la plataforma documental de NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Ver Gestión Documental',
  },
  {
    slug: 'firmar-pdf',
    path: '/firmar-pdf',
    category: 'edit',
    navLabel: 'Firmar PDF',
    badge: 'Editar PDF',
    title: 'Firmar PDF online',
    seoTitle: 'Firmar PDF Online Gratis Sin Registro — Vista Previa Real | NeuroDoc by NeuroLabs',
    seoDescription:
      'Dibuja tu firma manuscrita, previsualízala sobre la página exacta de tu PDF y descárgalo firmado gratis y 100 % privado.',
    keywords: 'firmar pdf gratis, colocar firma en pdf, firmar documento pdf online colombia',
    summary: 'Dibuja tu firma y mírala en vivo sobre la hoja real de tu PDF antes de descargar.',
    editorialIntro:
      'Traza tu rúbrica con mouse o pantalla táctil, verifica exactamente dónde queda sobre la página elegida y descarga al instante.',
    steps: [
      { name: 'Selecciona tu PDF', text: 'Cargamos la vista previa de tu página.' },
      { name: 'Traza tu firma', text: 'Dibuja en tinta negra o azul.' },
      { name: 'Ubica y descarga', text: 'Comprueba la posición en vivo y guarda.' },
    ],
    benefits: [
      'Vista previa WYSIWYG sobre la hoja real del documento.',
      'Sin marcas de agua ni cuentas obligatorias.',
    ],
    faqs: [
      {
        question: '¿Puedo elegir firmar solo la última página?',
        answer: 'Sí, por defecto preseleccionamos la última página pero puedes elegir cualquiera.',
      },
    ],
    b2bHookTitle: '¿Necesitas firma electrónica XML y Facturación DIAN?',
    b2bHookDescription: 'NeuroLabs implementa firma .p12 XAdES-EPES y ERP DIAN en Colombia.',
    b2bHookPath: `${PARENT_URL}/erp-dian`,
    b2bHookLabel: 'Conocer NeuroLabs ERP DIAN',
  },

  // ── DOCUMENTOS COLOMBIA (EXCLUSIVO NEUROLABS) ──
  {
    slug: 'cuenta-de-cobro-colombia',
    path: '/cuenta-de-cobro-colombia',
    category: 'colombia',
    navLabel: 'Cuenta de Cobro',
    badge: 'Documentos Colombia',
    title: 'Generador de Cuenta de Cobro Colombia',
    seoTitle: 'Hacer Cuenta de Cobro Colombia Gratis en PDF (Formato 2026) | NeuroDoc by NeuroLabs',
    seoDescription:
      'Crea gratis tu Cuenta de Cobro profesional en PDF para Colombia con valor en letras automático, Nequi/banco y constancia Art. 383 E.T.',
    keywords: 'cuenta de cobro colombia, formato cuenta de cobro pdf gratis, modelo cuenta de cobro 2026',
    summary: 'Crea cuentas de cobro en PDF con conversión automática a letras y Art. 383 E.T.',
    editorialIntro:
      'Formato limpio tamaño Carta para contratistas e independientes no obligados a facturar electrónicamente en Colombia.',
    steps: [
      { name: 'Completa pagador y prestador', text: 'Ingresa nombres y NIT/cédula.' },
      { name: 'Indica valor en COP', text: 'Convertimos el monto a letras automáticamente.' },
      { name: 'Descarga PDF', text: 'Revisa la hoja en vivo y exporta.' },
    ],
    benefits: [
      'Conversión automática de pesos colombianos a letras legales.',
      'Incluye cláusula opcional Art. 383 E.T. y no responsable de IVA.',
    ],
    faqs: [
      {
        question: '¿Una cuenta de cobro reemplaza el Documento Soporte DIAN?',
        answer: 'El contratista entrega la cuenta de cobro y la empresa obligada emite el Documento Soporte ante la DIAN.',
      },
    ],
    b2bHookTitle: '¿Emites Documentos Soporte y Facturas DIAN?',
    b2bHookDescription: 'Automatiza ERP contable y facturación electrónica con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/erp-dian`,
    b2bHookLabel: 'Automatizar con ERP DIAN',
  },
  {
    slug: 'certificado-laboral-colombia',
    path: '/certificado-laboral-colombia',
    category: 'colombia',
    navLabel: 'Certificado Laboral',
    badge: 'Documentos Colombia',
    title: 'Generador de Certificado Laboral Colombia',
    seoTitle: 'Generador de Certificado Laboral Colombia Gratis en PDF | NeuroDoc by NeuroLabs',
    seoDescription:
      'Redacta y descarga gratis un Certificado Laboral válido para bancos, arrendamientos y trámites en Colombia (Art. 57 CST).',
    keywords: 'certificado laboral colombia, formato constancia laboral pdf, carta laboral gratis',
    summary: 'Redacta constancias laborales formales (Art. 57 CST) listas en hoja Carta PDF.',
    editorialIntro:
      'Genera certificaciones laborales vigentes o de contratos finalizados para bancos, inmobiliarias y trámites en Colombia.',
    steps: [
      { name: 'Datos de empresa y colaborador', text: 'Razón social, NIT, cédula y cargo.' },
      { name: 'Vigencia y salario', text: 'Elige si incluyes salario devengado.' },
      { name: 'Descarga PDF', text: 'Listo para firma de Talento Humano.' },
    ],
    benefits: [
      'Alineado con requisitos bancarios e inmobiliarios en Colombia.',
      'Vista previa en vivo tamaño Carta.',
    ],
    faqs: [
      {
        question: '¿Es obligatorio incluir el salario?',
        answer: 'Solo cuando el trabajador lo solicita; puedes activarlo o desactivarlo con un clic.',
      },
    ],
    b2bHookTitle: '¿Gestionas nómina y contratos de un equipo?',
    b2bHookDescription: 'Centraliza RRHH y nómina electrónica en la nube con NeuroLabs.',
    b2bHookPath: `${PARENT_URL}/soluciones`,
    b2bHookLabel: 'Ver soluciones empresariales',
  },
  {
    slug: 'derecho-de-peticion-colombia',
    path: '/derecho-de-peticion-colombia',
    category: 'colombia',
    navLabel: 'Derecho de Petición',
    badge: 'Documentos Colombia',
    title: 'Generador de Derecho de Petición (Art. 23 C.P.)',
    seoTitle: 'Formato Derecho de Petición Colombia Gratis en PDF (Ley 1755) | NeuroDoc by NeuroLabs',
    seoDescription:
      'Redacta y descarga gratis tu Derecho de Petición en PDF fundamentado en el Art. 23 de la Constitución Política y Ley 1755 de 2015.',
    keywords: 'derecho de peticion colombia, formato derecho de peticion pdf gratis, ley 1755 de 2015',
    summary: 'Redacta derechos de petición formales ante EPS, bancos o entidades (Ley 1755).',
    editorialIntro:
      'Estructura clara con Referencia, Hechos, Peticiones, Fundamentos de Derecho (Art. 23 C.P. y Ley 1755 de 2015), Anexos y Notificaciones.',
    steps: [
      { name: 'Indica destinatario', text: 'Entidad pública, EPS, banco o empresa.' },
      { name: 'Redacta hechos y peticiones', text: 'Describe tu solicitud concreta.' },
      { name: 'Descarga PDF', text: 'Listo para radicar por correo o ventanilla.' },
    ],
    benefits: [
      'Citación exacta del Art. 23 Constitucional y Ley 1755 de 2015.',
      'No requiere abogado para radicarse en Colombia.',
    ],
    faqs: [
      {
        question: '¿Cuál es el plazo legal de respuesta?',
        answer: 'Por regla general 15 días hábiles (10 días hábiles para documentos e información, 30 días para consultas).',
      },
    ],
    b2bHookTitle: '¿Tu entidad gestiona múltiples PQRS?',
    b2bHookDescription: 'Implementa Ventanilla Única PQRS con alertas Ley 1755 y Ley 594.',
    b2bHookPath: `${PARENT_URL}/gestion-documental-ley-594`,
    b2bHookLabel: 'Conocer Ventanilla Única',
  },
  {
    slug: 'calculadora-liquidacion-colombia',
    path: '/calculadora-liquidacion-colombia',
    category: 'colombia',
    navLabel: 'Liquidación Laboral',
    badge: 'Documentos Colombia',
    title: 'Calculadora de Liquidación Laboral Colombia',
    seoTitle: 'Calculadora de Liquidación Laboral Colombia Gratis + Resumen PDF | NeuroDoc by NeuroLabs',
    seoDescription:
      'Calcula gratis cesantías, intereses (12%), prima de servicios, vacaciones e indemnización Art. 64 CST en Colombia y descarga el PDF.',
    keywords: 'calculadora liquidacion laboral colombia, calcular cesantias prima vacaciones',
    summary: 'Calcula cesantías, intereses (12%), prima, vacaciones e indemnización base 360 días.',
    editorialIntro:
      'Verifica fácilmente el valor proporcional de prestaciones sociales en Colombia según salario, auxilio de transporte y motivo de terminación.',
    steps: [
      { name: 'Ingresa salario y auxilio', text: 'Base salarial para prestaciones y vacaciones.' },
      { name: 'Fechas y causal', text: 'Calculamos días comerciales base 360.' },
      { name: 'Exporta resumen PDF', text: 'Descarga el desglose prestacional.' },
    ],
    benefits: [
      'Fórmulas del Código Sustantivo del Trabajo base 360 días.',
      'Incluye estimación orientativa Art. 64 CST.',
    ],
    faqs: [
      {
        question: '¿El auxilio de transporte entra en las vacaciones?',
        answer: 'No. Se incluye en prima y cesantías, pero se excluye del cálculo de vacaciones.',
      },
    ],
    b2bHookTitle: '¿Liquidas nómina para toda tu empresa?',
    b2bHookDescription: 'Conoce NeuroLabs ERP Contable con nómina y seguridad social.',
    b2bHookPath: `${PARENT_URL}/erp-dian`,
    b2bHookLabel: 'Ver ERP Contable y Nómina',
  },
];

export const LEGAL_PAGES: PageMeta[] = [
  {
    slug: 'privacidad',
    path: '/privacidad',
    category: 'legal',
    navLabel: 'Privacidad',
    badge: 'Cumplimiento',
    title: 'Política de Privacidad y Tratamiento de Datos',
    seoTitle: 'Política de Privacidad | NeuroDoc by NeuroLabs',
    seoDescription:
      'Política de privacidad, procesamiento local de archivos PDF sin almacenamiento en servidores y Google AdSense en NeuroDoc.',
    keywords: 'politica de privacidad neurodoc neurolabs, tratamiento datos colombia ley 1581',
    summary: 'Privacidad por defecto: tus archivos no salen de tu navegador.',
    editorialIntro: 'En NeuroLabs Tech Solutions S.A.S. protegemos tus archivos y datos.',
    steps: [],
    benefits: [],
    faqs: [],
    b2bHookTitle: 'NeuroLabs Tech Solutions S.A.S.',
    b2bHookDescription: 'Soluciones de software empresarial en Colombia.',
    b2bHookPath: `${PARENT_URL}/nosotros`,
    b2bHookLabel: 'Conocer NeuroLabs',
  },
  {
    slug: 'terminos',
    path: '/terminos',
    category: 'legal',
    navLabel: 'Términos',
    badge: 'Uso del Servicio',
    title: 'Términos y Condiciones de Uso',
    seoTitle: 'Términos y Condiciones de Uso | NeuroDoc by NeuroLabs',
    seoDescription:
      'Condiciones de uso de las herramientas gratuitas PDF y generadores documentales para Colombia operados por NeuroLabs Tech Solutions S.A.S.',
    keywords: 'terminos de uso neurodoc neurolabs, descargo responsabilidad documentos colombia',
    summary: 'Reglas claras de uso gratuito y alcance informativo de plantillas y calculadoras.',
    editorialIntro: 'El acceso a tools.neurolabsolutions.org es gratuito.',
    steps: [],
    benefits: [],
    faqs: [],
    b2bHookTitle: 'Software empresarial bajo contrato',
    b2bHookDescription: 'Cotiza ERP DIAN, Gestión Documental o Agentes IA.',
    b2bHookPath: `${PARENT_URL}/soluciones`,
    b2bHookLabel: 'Ir a NeuroLabs Empresarial',
  },
  {
    slug: 'contacto',
    path: '/contacto',
    category: 'legal',
    navLabel: 'Contacto',
    badge: 'Sobre Nosotros',
    title: 'Acerca de NeuroDoc (NeuroLabs) y Contacto',
    seoTitle: 'Acerca de Nosotros y Contacto | NeuroDoc by NeuroLabs',
    seoDescription:
      'Información institucional de NeuroLabs Tech Solutions S.A.S., creadores de NeuroDoc en tools.neurolabsolutions.org.',
    keywords: 'contacto neurodoc neurolabs, neurolabs tech solutions colombia',
    summary: 'Conoce a NeuroLabs Tech Solutions S.A.S., el equipo detrás de NeuroDoc.',
    editorialIntro: 'Iniciativa gratuita operada por NeuroLabs Tech Solutions S.A.S.',
    steps: [],
    benefits: [],
    faqs: [],
    b2bHookTitle: '¿Quieres una solución corporativa?',
    b2bHookDescription: 'Visita nuestro portal principal para agendar demostración.',
    b2bHookPath: `${PARENT_URL}/`,
    b2bHookLabel: 'Ir a neurolabsolutions.org',
  },
];

export const HOME_PAGE: PageMeta = {
  slug: '',
  path: '/',
  category: 'home',
  navLabel: 'Inicio',
  badge: 'Suite NeuroDoc',
  title: 'Suite completa para PDF y Documentos Colombia',
  seoTitle: 'NeuroDoc by NeuroLabs — Herramientas PDF Gratis y Documentos Colombia',
  seoDescription:
    'Organiza, comprime, numera, firma y convierte PDF a Word, JPG o Markdown gratis en tu navegador. Genera Cuentas de Cobro, Certificados y Liquidación Colombia.',
  keywords:
    'neurodoc, neurolabs pdf, herramientas pdf gratis, unir pdf, eliminar paginas pdf, numerar paginas pdf, pdf a word, pdf a markdown, cuenta de cobro colombia pdf',
  summary:
    'Todas las utilidades para editar PDFs y redactar documentos legales de Colombia en un solo lugar, gratis y con privacidad local de NeuroLabs.',
  editorialIntro:
    'Resuelve trámites documentales diarios sin instalar programas ni ceder tus archivos a servidores externos.',
  steps: [
    { name: 'Elige una herramienta', text: 'Organizar, convertir, editar o formato Colombia.' },
    { name: 'Procesa localmente', text: 'Todo ocurre dentro de tu dispositivo.' },
    { name: 'Descarga tu archivo', text: 'Gratis y sin marcas de agua.' },
  ],
  benefits: [
    'Privacidad total: tus archivos permanecen siempre en tu dispositivo.',
    'Formatos adaptados a Colombia listos en tamaño Carta.',
  ],
  faqs: [
    {
      question: '¿Por qué es gratis NeuroDoc de NeuroLabs?',
      answer: 'Financiamos la plataforma con anuncios responsables y conectando empresas con el software corporativo de NeuroLabs Tech Solutions S.A.S.',
    },
    {
      question: '¿Se guardan copias de mis PDF o cédulas?',
      answer: 'Nunca. Todo corre en memoria local del navegador.',
    },
  ],
  b2bHookTitle: '¿Tu empresa necesita software contable DIAN, Ley 594 o Agentes IA?',
  b2bHookDescription:
    'NeuroLabs Tech Solutions S.A.S. construye plataformas empresariales a medida en Colombia.',
  b2bHookPath: `${PARENT_URL}/soluciones`,
  b2bHookLabel: 'Explorar soluciones NeuroLabs',
};

export const ALL_PAGES: PageMeta[] = [HOME_PAGE, ...TOOL_PAGES, ...LEGAL_PAGES];

export function findPageByPath(pathname: string): PageMeta {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return ALL_PAGES.find((p) => p.path === normalized) ?? HOME_PAGE;
}
