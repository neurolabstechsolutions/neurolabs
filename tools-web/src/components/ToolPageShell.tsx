import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { getToolIcon } from '../data/toolIcons';
import { PageMeta } from '../data/toolsCatalog';
import { AdSlot } from './AdSlot';

interface ToolPageShellProps {
  meta: PageMeta;
  children: ReactNode;
}

/**
 * Shell limpio para formularios y calculadoras de Colombia (sin bordes anidados ni ruido).
 */
export function ToolPageShell({ meta, children }: ToolPageShellProps) {
  const { Icon, bg, fg } = getToolIcon(meta.slug);
  return (
    <>
      <div className="bg-[#F5F6FA] px-4 py-8 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-[1200px]">
          <nav aria-label="Ruta de navegación" className="mb-4 text-xs text-[#6B7280]">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link to="/" className="hover:text-[#2D2F36]">
                  Inicio
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-semibold text-[#2D2F36]">
                {meta.navLabel}
              </li>
            </ol>
          </nav>

          <header className="mb-7 text-center">
            <div className={`mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${bg} ${fg}`}>
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#2D2F36] sm:text-4xl">
              {meta.title}
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-base text-[#5B5E6A]">{meta.summary}</p>
          </header>

          {children}

          <div className="mt-8">
            <AdSlot compact />
          </div>
        </div>
      </div>

      <section className="below-fold-section border-t border-[#E6E8EF] bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-10">
          <div>
            <h2 className="text-xl font-bold text-[#2D2F36]">Cómo usar este formato</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5B5E6A]">{meta.editorialIntro}</p>
            <ol className="mt-6 grid gap-6 sm:grid-cols-3">
              {meta.steps.map((s, idx) => (
                <li key={s.name} className="space-y-1">
                  <span className="inline-block font-mono text-xs font-bold text-emerald-deep">
                    PASO 0{idx + 1}
                  </span>
                  <h3 className="text-sm font-bold text-[#2D2F36]">{s.name}</h3>
                  <p className="text-sm text-[#5B5E6A]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          {meta.faqs.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#2D2F36]">Preguntas frecuentes</h2>
              <div className="mt-3 divide-y divide-[#E6E8EF] border-y border-[#E6E8EF]">
                {meta.faqs.map((faq) => (
                  <details key={faq.question} name="tool-faq" className="nl-faq group py-4">
                    <summary className="flex items-center justify-between gap-4 text-sm font-semibold text-[#2D2F36]">
                      <span>{faq.question}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-[#6B7280] transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5B5E6A]">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E6E8EF] pt-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#2D2F36]">{meta.b2bHookTitle}</p>
              <p className="text-xs text-[#5B5E6A]">{meta.b2bHookDescription}</p>
            </div>
            <a
              href={meta.b2bHookPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-emerald-deep hover:underline"
            >
              <span>{meta.b2bHookLabel}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
