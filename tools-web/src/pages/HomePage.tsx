import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Lock } from 'lucide-react';
import { getToolIcon } from '../data/toolIcons';
import { HOME_PAGE, PARENT_URL, TOOL_PAGES, type ToolCategory } from '../data/toolsCatalog';
import { AdSlot } from '../components/AdSlot';

const TABS: { id: 'all' | ToolCategory; label: string }[] = [
  { id: 'all', label: `Todas (${TOOL_PAGES.length})` },
  { id: 'organize', label: 'Organizar y Optimizar' },
  { id: 'convert', label: 'Convertir e IA' },
  { id: 'edit', label: 'Editar y Firmar' },
  { id: 'colombia', label: 'Documentos Colombia' },
];

export function HomePage() {
  const [tab, setTab] = useState<'all' | ToolCategory>('all');

  const visibleTools = useMemo(() => {
    if (tab === 'all') return TOOL_PAGES;
    return TOOL_PAGES.filter((t) => t.category === tab);
  }, [tab]);

  return (
    <div className="bg-[#F7F7F4]">
      <section className="mx-auto max-w-[1280px] px-4 pt-12 pb-8 text-center sm:px-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F5132]/20 bg-[#EAF4EE] px-3.5 py-1 text-xs font-bold text-[#0F5132]">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          <span>NeuroDoc by NeuroLabs · 100 % local y gratis</span>
        </span>
        <h1 className="mx-auto mt-4 max-w-4xl text-3xl font-extrabold tracking-tight text-[#181A1B] sm:text-[42px] sm:leading-tight">
          {HOME_PAGE.title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[#575B60] sm:text-lg">
          {HOME_PAGE.summary}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[42px] rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === t.id
                  ? 'bg-[#0F5132] text-white'
                  : 'bg-white text-[#575B60] hover:bg-[#EFEFE9] hover:text-[#181A1B]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Catálogo de herramientas NeuroDoc" className="mx-auto max-w-[1280px] px-4 pb-12 sm:px-6">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl bg-[#E4E4DC] shadow-sm sm:grid-cols-2 lg:grid-cols-4">
          {visibleTools.map((tool) => {
            const { Icon, bg, fg } = getToolIcon(tool.slug);
            return (
              <Link
                key={tool.slug}
                to={tool.path}
                className="group bg-white p-6 transition hover:bg-[#FAFBF9]"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${bg} ${fg}`}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#181A1B] group-hover:text-[#0F5132]">
                  {tool.navLabel}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#575B60]">
                  {tool.summary}
                </p>
              </Link>
            );
          })}
        </div>

        <div className="mt-10">
          <AdSlot compact />
        </div>
      </section>

      <section className="border-t border-[#E4E4DC] bg-white px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#181A1B]">{HOME_PAGE.b2bHookTitle}</h2>
            <p className="mt-1 text-sm text-[#575B60]">{HOME_PAGE.b2bHookDescription}</p>
          </div>
          <a
            href={PARENT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#0F5132] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#0B3D26]"
          >
            <span>Explorar NeuroLabs</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
