import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import { ALL_PAGES, SITE_URL, TOOL_PAGES, findPageByPath } from './data/toolsCatalog';
import { renderSeoHeadTags } from './lib/seo';

export { ALL_PAGES, SITE_URL, TOOL_PAGES };

export function renderRoute(pathname: string) {
  const page = findPageByPath(pathname);
  const appHtml = renderToString(
    <StrictMode>
      <StaticRouter location={pathname}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  const headTags = renderSeoHeadTags(page);
  return { appHtml, headTags, page };
}
