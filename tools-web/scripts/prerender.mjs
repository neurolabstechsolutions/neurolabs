import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrDir = path.join(rootDir, 'dist-ssr');

const template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
const ssrEntry = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const { ALL_PAGES, SITE_URL, TOOL_PAGES, renderRoute } = ssrEntry;

for (const page of ALL_PAGES) {
  const { appHtml, headTags } = renderRoute(page.path);
  const html = template
    .replace('<!--SEO_HEAD-->', headTags)
    .replace('<!--APP_HTML-->', appHtml);

  const outFile =
    page.path === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, page.slug, 'index.html');

  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, html, 'utf-8');
  console.log(`Prerendered ${page.path} -> ${path.relative(rootDir, outFile)}`);
}

// Generar sitemap.xml completo para Google, Bing, Yahoo y DuckDuckGo
const today = new Date().toISOString().slice(0, 10);
const urlEntries = ALL_PAGES.map((p) => {
  const loc = `${SITE_URL}${p.path === '/' ? '/' : p.path}`;
  const priority = p.path === '/' ? '1.0' : p.category === 'legal' ? '0.5' : '0.9';
  const freq = p.category === 'legal' ? 'monthly' : 'weekly';
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${freq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}).join('\n');

fs.writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`,
  'utf-8',
);

// Generar robots.txt abierto a todos los buscadores
fs.writeFileSync(
  path.join(distDir, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
  'utf-8',
);

// Generar llms.txt para visibilidad en motores IA (Perplexity, ChatGPT, Gemini, Copilot)
const llmsTools = TOOL_PAGES.map(
  (t) => `- [${t.navLabel}](${SITE_URL}${t.path}): ${t.summary}`,
).join('\n');

fs.writeFileSync(
  path.join(distDir, 'llms.txt'),
  `# NeuroDoc by NeuroLabs (${SITE_URL})\n\n` +
    `Suite gratuita de herramientas PDF en navegador (sin subir archivos) y generadores de documentos/calculadoras para Colombia, desarrollada por NeuroLabs Tech Solutions S.A.S. (https://neurolabsolutions.org).\n\n` +
    `## Herramientas disponibles\n${llmsTools}\n\n` +
    `## Cumplimiento\n- [Privacidad](${SITE_URL}/privacidad)\n- [Términos](${SITE_URL}/terminos)\n- [Contacto](${SITE_URL}/contacto)\n`,
  'utf-8',
);

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`Generated sitemap.xml (${ALL_PAGES.length} URLs), robots.txt y llms.txt`);
