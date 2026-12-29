import { PARENT_BRAND, PARENT_URL, PageMeta, SITE_URL } from '../data/toolsCatalog';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function buildStructuredData(page: PageMeta): Record<string, unknown> {
  const canonicalUrl = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${PARENT_URL}/#organization`,
      name: 'NeuroLabs',
      legalName: PARENT_BRAND,
      url: `${PARENT_URL}/`,
      logo: `${SITE_URL}/logo.png`,
      email: 'contacto@neurolabsolutions.org',
      areaServed: { '@type': 'Country', name: 'Colombia' },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'NeuroDoc by NeuroLabs',
      inLanguage: 'es-CO',
      publisher: { '@id': `${PARENT_URL}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Inicio',
          item: `${SITE_URL}/`,
        },
        ...(page.path !== '/'
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: page.navLabel,
                item: canonicalUrl,
              },
            ]
          : []),
      ],
    },
  ];

  if (page.category !== 'legal') {
    graph.push({
      '@type': 'WebApplication',
      name: page.title,
      url: canonicalUrl,
      applicationCategory: page.category === 'colombia' ? 'BusinessApplication' : 'UtilitiesApplication',
      operatingSystem: 'Web, Windows, macOS, Android, iOS',
      inLanguage: 'es-CO',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'COP',
      },
      description: page.seoDescription,
      publisher: { '@id': `${PARENT_URL}/#organization` },
    });
  }

  if (page.steps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name: page.title,
      description: page.summary,
      inLanguage: 'es-CO',
      step: page.steps.map((s, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: s.name,
        text: s.text,
      })),
    });
  }

  if (page.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: page.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function renderSeoHeadTags(page: PageMeta): string {
  const canonicalUrl = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
  const jsonLd = JSON.stringify(buildStructuredData(page)).replace(/</g, '\\u003c');
  return [
    `<title>${escapeHtmlAttr(page.seoTitle)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(page.seoDescription)}" />`,
    `<meta name="keywords" content="${escapeHtmlAttr(page.keywords)}" />`,
    `<meta name="author" content="${escapeHtmlAttr(PARENT_BRAND)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />`,
    `<meta name="geo.region" content="CO" />`,
    `<meta name="geo.country" content="Colombia" />`,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="es-CO" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="es_CO" />`,
    `<meta property="og:site_name" content="NeuroDoc · NeuroLabs" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(page.seoTitle)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(page.seoDescription)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `<meta property="og:image" content="${SITE_URL}/logo.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(page.seoTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(page.seoDescription)}" />`,
    `<meta name="twitter:image" content="${SITE_URL}/logo.png" />`,
    `<script type="application/ld+json">${jsonLd}</script>`,
  ].join('\n    ');
}

/** Sincroniza meta etiquetas en navegaciones SPA del lado del cliente. */
export function syncClientSeo(page: PageMeta): void {
  if (typeof document === 'undefined') return;
  const canonicalUrl = `${SITE_URL}${page.path === '/' ? '/' : page.path}`;
  document.title = page.seoTitle;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', 'name', 'description', page.seoDescription);
  setMeta('meta[name="keywords"]', 'name', 'keywords', page.keywords);
  setMeta('meta[property="og:title"]', 'property', 'og:title', page.seoTitle);
  setMeta('meta[property="og:description"]', 'property', 'og:description', page.seoDescription);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', page.seoTitle);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', page.seoDescription);

  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = canonicalUrl;
}
