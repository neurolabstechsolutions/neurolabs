import { useId, useRef, useState, type ChangeEvent, type DragEvent, type ReactNode } from 'react';
import { ChevronDown, ArrowUpRight, Lock } from 'lucide-react';
import { getToolIcon } from '../data/toolIcons';
import { PageMeta } from '../data/toolsCatalog';
import { AdSlot } from './AdSlot';

interface OpenUploadStageProps {
  meta: PageMeta;
  accept: string;
  multiple?: boolean;
  buttonLabel: string;
  dropHint: string;
  hasFiles: boolean;
  onFilesSelected: (files: File[]) => void;
  workspace: ReactNode;
}

/**
 * Escenario abierto NeuroDoc by NeuroLabs: limpio, sin recuadros innecesarios,
 * identidad esmeralda institucional y vista de trabajo fluida al seleccionar archivos.
 */
export function OpenUploadStage({
  meta,
  accept,
  multiple = false,
  buttonLabel,
  dropHint,
  hasFiles,
  onFilesSelected,
  workspace,
}: OpenUploadStageProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { Icon, bg, fg } = getToolIcon(meta.slug);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files || []);
    if (list.length > 0) onFilesSelected(list);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const list = Array.from(e.dataTransfer.files || []);
    if (list.length > 0) onFilesSelected(list);
  };

  return (
    <>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="visually-hidden"
      />

      {!hasFiles ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex min-h-[calc(100vh-140px)] flex-col items-center justify-between px-4 pt-12 pb-8 text-center transition-colors ${
            dragging ? 'bg-[#EAF4EE]' : 'bg-[#F7F7F4]'
          }`}
        >
          <div className="my-auto flex max-w-2xl flex-col items-center">
            <div className={`mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ${bg} ${fg}`}>
              <Icon className="h-7 w-7" aria-hidden="true" />
            </div>
            <span className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#0F5132]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>NeuroDoc · Procesamiento local privado</span>
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#181A1B] sm:text-[42px] sm:leading-tight">
              {meta.title}
            </h1>
            <p className="mt-3 max-w-xl text-base text-[#575B60] sm:text-lg">
              {meta.summary}
            </p>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-8 inline-flex min-h-[70px] min-w-[290px] sm:min-w-[340px] items-center justify-center rounded-xl bg-[#0F5132] px-10 py-4 text-xl font-bold text-white shadow-[0_12px_30px_rgba(15,81,50,0.24)] transition hover:bg-[#0B3D26] active:scale-[0.99]"
            >
              {buttonLabel}
            </button>

            <p className="mt-3.5 text-sm text-[#575B60]">{dropHint}</p>
          </div>

          <div className="w-full pt-8">
            <AdSlot compact />
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`min-h-[calc(100vh-140px)] transition-colors ${
            dragging ? 'bg-[#EAF4EE]' : 'bg-[#F7F7F4]'
          }`}
        >
          <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#181A1B]">{meta.title}</h1>
                <p className="text-sm text-[#575B60]">Procesamiento 100 % local en tu navegador</p>
              </div>
              {multiple && (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F5132] px-4 py-2 text-sm font-bold text-white hover:bg-[#0B3D26]"
                >
                  + Añadir más archivos
                </button>
              )}
            </div>

            {workspace}

            <div className="mt-8">
              <AdSlot compact />
            </div>
          </div>
        </div>
      )}

      <section className="below-fold-section border-t border-[#E4E4DC] bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-10">
          <div>
            <h2 className="text-xl font-bold text-[#181A1B]">Cómo funciona</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#575B60]">{meta.editorialIntro}</p>
            <ol className="mt-6 grid gap-6 sm:grid-cols-3">
              {meta.steps.map((s, idx) => (
                <li key={s.name} className="space-y-1">
                  <span className="inline-block font-mono text-xs font-bold text-[#0F5132]">
                    PASO 0{idx + 1}
                  </span>
                  <h3 className="text-sm font-bold text-[#181A1B]">{s.name}</h3>
                  <p className="text-sm text-[#575B60]">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          {meta.faqs.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-[#181A1B]">Preguntas frecuentes</h2>
              <div className="mt-3 divide-y divide-[#E4E4DC] border-y border-[#E4E4DC]">
                {meta.faqs.map((faq) => (
                  <details key={faq.question} name="tool-faq" className="nl-faq group py-4">
                    <summary className="flex items-center justify-between gap-4 text-sm font-semibold text-[#181A1B]">
                      <span>{faq.question}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-[#575B60] transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#575B60]">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E4E4DC] pt-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#181A1B]">{meta.b2bHookTitle}</p>
              <p className="text-xs text-[#575B60]">{meta.b2bHookDescription}</p>
            </div>
            <a
              href={meta.b2bHookPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-[#0F5132] hover:underline"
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
