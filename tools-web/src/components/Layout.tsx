import { type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, LayoutGrid, Menu, Share2 } from 'lucide-react';
import { getToolIcon } from '../data/toolIcons';
import { LEGAL_PAGES, PARENT_BRAND, PARENT_URL, SITE_URL, TOOL_PAGES, type PageMeta } from '../data/toolsCatalog';

function ToolMenuLink({ tool, onNavigate }: { tool: PageMeta; onNavigate: () => void }) {
  const { Icon, bg, fg } = getToolIcon(tool.slug);
  return (
    <Link
      to={tool.path}
      onClick={onNavigate}
      className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium text-[#181A1B] transition hover:bg-[#F7F7F4] hover:text-[#0F5132]"
    >
      <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${bg} ${fg}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="truncate">{tool.navLabel}</span>
    </Link>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  const organizeTools = TOOL_PAGES.filter((t) => t.category === 'organize');
  const convertTools = TOOL_PAGES.filter((t) => t.category === 'convert');
  const editTools = TOOL_PAGES.filter((t) => t.category === 'edit');
  const coTools = TOOL_PAGES.filter((t) => t.category === 'colombia');

  const closePopover = (id: string) => {
    const el = document.getElementById(id) as (HTMLElement & { hidePopover?: () => void }) | null;
    el?.hidePopover?.();
  };

  const syncPopoverFallback = (triggerId: string, popoverId: string) => {
    if (typeof window === 'undefined' || CSS.supports?.('position-area', 'block-end')) return;
    const trigger = document.getElementById(triggerId);
    const pop = document.getElementById(popoverId);
    if (!trigger || !pop) return;
    const rect = trigger.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - (popRect.width || 280) - 12));
    pop.style.top = `${rect.bottom + 8}px`;
    pop.style.left = `${left}px`;
    pop.style.right = 'auto';
  };

  const currentUrl = encodeURIComponent(`${SITE_URL}${pathname}`);
  const shareText = encodeURIComponent('Descubre NeuroDoc de NeuroLabs: herramientas PDF gratis y documentos Colombia sin subir archivos.');

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F4] text-[#181A1B]">
      <a
        href="#contenido-principal"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0F5132] focus:px-4 focus:py-2 focus:text-white"
      >
        Ir al contenido principal
      </a>

      <header className="sticky top-0 z-40 border-b border-[#E4E4DC] bg-white">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 lg:gap-8">
            <Link
              to="/"
              aria-current={pathname === '/' ? 'page' : undefined}
              className="flex shrink-0 items-center gap-2.5 text-[#181A1B] no-underline"
            >
              <img
                src="/brand-logo-transparent.png"
                alt="NeuroLabs"
                width={34}
                height={34}
                loading="eager"
                className="h-8 w-8 object-contain"
              />
              <div className="leading-tight">
                <span className="block text-[19px] font-extrabold tracking-tight text-[#181A1B]">
                  Neuro<span className="text-[#0F5132]">Doc</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#575B60]">
                  by NeuroLabs
                </span>
              </div>
            </Link>

            <nav aria-label="Navegación principal" className="hidden items-center gap-1 lg:flex">
              <Link
                to="/unir-pdf"
                aria-current={pathname === '/unir-pdf' ? 'page' : undefined}
                className={`px-3 py-2 text-[13px] font-bold uppercase tracking-wide transition ${
                  pathname === '/unir-pdf' ? 'text-[#0F5132]' : 'text-[#181A1B] hover:text-[#0F5132]'
                }`}
              >
                Unir PDF
              </Link>
              <Link
                to="/comprimir-pdf"
                aria-current={pathname === '/comprimir-pdf' ? 'page' : undefined}
                className={`px-3 py-2 text-[13px] font-bold uppercase tracking-wide transition ${
                  pathname === '/comprimir-pdf' ? 'text-[#0F5132]' : 'text-[#181A1B] hover:text-[#0F5132]'
                }`}
              >
                Comprimir
              </Link>
              <Link
                to="/pdf-a-word"
                aria-current={pathname === '/pdf-a-word' ? 'page' : undefined}
                className={`px-3 py-2 text-[13px] font-bold uppercase tracking-wide transition ${
                  pathname === '/pdf-a-word' ? 'text-[#0F5132]' : 'text-[#181A1B] hover:text-[#0F5132]'
                }`}
              >
                PDF a Word
              </Link>

              <div className="relative">
                <button
                  id="btn-convertir"
                  type="button"
                  popoverTarget="menu-convertir"
                  aria-controls="menu-convertir"
                  onClick={() => window.requestAnimationFrame(() => syncPopoverFallback('btn-convertir', 'menu-convertir'))}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] font-bold uppercase tracking-wide text-[#181A1B] transition hover:text-[#0F5132]"
                >
                  <span>Convertir</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <div
                  id="menu-convertir"
                  popover="auto"
                  className="nl-nav-popover w-64 rounded-xl border border-[#E4E4DC] bg-white p-2 shadow-xl"
                >
                  <ul className="space-y-0.5">
                    {convertTools.map((t) => (
                      <li key={t.path}>
                        <ToolMenuLink tool={t} onNavigate={() => closePopover('menu-convertir')} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="relative">
                <button
                  id="btn-todas"
                  type="button"
                  popoverTarget="menu-todas"
                  aria-controls="menu-todas"
                  onClick={() => window.requestAnimationFrame(() => syncPopoverFallback('btn-todas', 'menu-todas'))}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] font-bold uppercase tracking-wide text-[#0F5132] transition hover:text-[#0B3D26]"
                >
                  <span>Todas las herramientas (18)</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <div
                  id="menu-todas"
                  popover="auto"
                  className="nl-nav-popover w-[820px] max-w-[94vw] rounded-2xl border border-[#E4E4DC] bg-white p-6 shadow-2xl"
                >
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="mb-2.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#575B60]">
                        Organizar y Optimizar
                      </p>
                      <ul className="space-y-1">
                        {organizeTools.map((t) => (
                          <li key={t.path}>
                            <ToolMenuLink tool={t} onNavigate={() => closePopover('menu-todas')} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="mb-2.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#575B60]">
                        Convertir PDF e IA
                      </p>
                      <ul className="space-y-1">
                        {convertTools.map((t) => (
                          <li key={t.path}>
                            <ToolMenuLink tool={t} onNavigate={() => closePopover('menu-todas')} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="mb-2.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#575B60]">
                        Editar y Firmar
                      </p>
                      <ul className="space-y-1">
                        {editTools.map((t) => (
                          <li key={t.path}>
                            <ToolMenuLink tool={t} onNavigate={() => closePopover('menu-todas')} />
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl bg-[#F7F7F4] p-3">
                      <p className="mb-2.5 px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#0F5132]">
                        Documentos Colombia
                      </p>
                      <ul className="space-y-1">
                        {coTools.map((t) => (
                          <li key={t.path}>
                            <ToolMenuLink tool={t} onNavigate={() => closePopover('menu-todas')} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/cuenta-de-cobro-colombia"
              className="hidden text-[13px] font-bold text-[#181A1B] hover:text-[#0F5132] md:inline-block"
            >
              Documentos CO
            </Link>
            <a
              href={PARENT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 rounded-lg bg-[#0F5132] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#0B3D26] sm:inline-flex"
            >
              <span>NeuroLabs.org</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <Link
              to="/"
              aria-label="Ver todas las herramientas"
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-[#575B60] hover:bg-[#F7F7F4] lg:inline-flex"
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              popoverTarget="mobile-nav-popover"
              aria-controls="mobile-nav-popover"
              aria-label="Abrir menú de herramientas"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#181A1B] hover:bg-[#F7F7F4] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <nav
              id="mobile-nav-popover"
              popover="auto"
              aria-label="Menú móvil"
              className="m-0 ml-auto mt-16 max-h-[80dvh] w-[min(90vw,360px)] overflow-auto rounded-2xl border border-[#E4E4DC] bg-white p-5 shadow-2xl"
            >
              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 px-2 text-xs font-bold uppercase tracking-wider text-[#575B60]">Organizar y Editar PDF</p>
                  <ul className="space-y-1">
                    {[...organizeTools, ...editTools].map((t) => (
                      <li key={t.path}>
                        <ToolMenuLink tool={t} onNavigate={() => closePopover('mobile-nav-popover')} />
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 px-2 text-xs font-bold uppercase tracking-wider text-[#575B60]">Convertir PDF e IA</p>
                  <ul className="space-y-1">
                    {convertTools.map((t) => (
                      <li key={t.path}>
                        <ToolMenuLink tool={t} onNavigate={() => closePopover('mobile-nav-popover')} />
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 px-2 text-xs font-bold uppercase tracking-wider text-[#0F5132]">Documentos Colombia</p>
                  <ul className="space-y-1">
                    {coTools.map((t) => (
                      <li key={t.path}>
                        <ToolMenuLink tool={t} onNavigate={() => closePopover('mobile-nav-popover')} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </nav>
          </div>
        </div>
      </header>

      <main id="contenido-principal" className="flex-1 flex flex-col">
        {children}
      </main>

      <footer className="border-t border-[#E4E4DC] bg-white">
        <div className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 border-b border-[#E4E4DC] pb-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-2 text-sm text-[#575B60]">
              <Share2 className="h-4 w-4 text-[#0F5132]" aria-hidden="true" />
              <span>¿Te ayudó <strong className="text-[#181A1B]">NeuroDoc</strong>? Compártelo con tu equipo:</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={`https://wa.me/?text=${shareText}%20${currentUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#E4E4DC] bg-[#F7F7F4] px-3 py-1.5 text-xs font-semibold text-[#181A1B] hover:border-[#0F5132] hover:text-[#0F5132]"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${currentUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#E4E4DC] bg-[#F7F7F4] px-3 py-1.5 text-xs font-semibold text-[#181A1B] hover:border-[#0F5132] hover:text-[#0F5132]"
              >
                LinkedIn
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${shareText}&url=${currentUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#E4E4DC] bg-[#F7F7F4] px-3 py-1.5 text-xs font-semibold text-[#181A1B] hover:border-[#0F5132] hover:text-[#0F5132]"
              >
                X / Twitter
              </a>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 text-xs text-[#575B60] sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="font-semibold text-[#181A1B]">
                © {new Date().getFullYear()} {PARENT_BRAND}
              </span>
              {LEGAL_PAGES.map((p) => (
                <Link key={p.path} to={p.path} className="hover:text-[#181A1B]">
                  {p.navLabel}
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a href={`${PARENT_URL}/erp-dian`} target="_blank" rel="noopener noreferrer" className="hover:text-[#0F5132]">
                ERP DIAN
              </a>
              <a href={`${PARENT_URL}/gestion-documental-ley-594`} target="_blank" rel="noopener noreferrer" className="hover:text-[#0F5132]">
                Ley 594
              </a>
              <a href={PARENT_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0F5132] hover:underline">
                neurolabsolutions.org
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
