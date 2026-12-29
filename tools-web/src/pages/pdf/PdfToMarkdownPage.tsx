import { useEffect, useId, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { pdfToMarkdownText, triggerBytesDownload } from '../../lib/pdfTools';

export function PdfToMarkdownPage() {
  const meta = findPageByPath('/pdf-a-markdown');
  const progressId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [markdown, setMarkdown] = useState('');
  const [stats, setStats] = useState<{ pages: number; words: number } | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!file) {
      setMarkdown('');
      setStats(null);
      return;
    }
    let alive = true;
    setBusy(true);
    setProgress(0);
    setErrorMsg('');
    pdfToMarkdownText(file, (p) => alive && setProgress(p))
      .then((res) => {
        if (!alive) return;
        setMarkdown(res.markdown);
        setStats({ pages: res.pages, words: res.words });
      })
      .catch((err) => {
        if (alive) setErrorMsg(err instanceof Error ? err.message : 'No fue posible extraer Markdown.');
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [file]);

  const handleCopy = async () => {
    if (!markdown) return;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!file || !markdown) return;
    const bytes = new TextEncoder().encode(markdown);
    triggerBytesDownload(bytes, `${file.name.replace(/\.pdf$/i, '')}.md`, 'text/markdown;charset=utf-8');
  };

  return (
    <OpenUploadStage
      meta={meta}
      accept="application/pdf,.pdf"
      buttonLabel="Seleccionar archivo PDF"
      dropHint="o arrastra y suelta el PDF aquí"
      hasFiles={Boolean(file)}
      onFilesSelected={(files) => {
        const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
        if (picked) setFile(picked);
      }}
      workspace={
        file && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#181A1B]">
                  {file.name} {stats ? `· ${stats.pages} pág. · ${stats.words} palabras` : ''}
                </span>
                <button type="button" onClick={() => setFile(null)} className="font-semibold text-[#575B60] underline hover:text-[#0F5132]">
                  Cambiar archivo
                </button>
              </div>

              {busy && (
                <div className="space-y-1.5">
                  <label htmlFor={progressId} className="block text-xs font-medium text-[#575B60]">
                    Extrayendo Markdown ({progress}%)
                  </label>
                  <progress id={progressId} className="nl-progress" value={progress} max={100} />
                </div>
              )}

              <textarea
                aria-label="Resultado en Markdown"
                readOnly
                value={markdown}
                rows={16}
                className="nl-textarea font-mono text-xs leading-relaxed"
              />
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-4">
              <div className="space-y-4">
                <h2 className="border-b border-[#E4E4DC] pb-3 text-lg font-bold text-[#181A1B]">
                  PDF a Markdown
                </h2>
                <p className="text-sm text-[#575B60]">
                  Texto limpio y estructurado por páginas, listo para pegar en ChatGPT, Gemini, Claude o Notion sin subir tu PDF a internet.
                </p>
                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  disabled={busy || !markdown}
                  onClick={handleCopy}
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[#0F5132] bg-[#EAF4EE] px-4 py-2.5 text-sm font-bold text-[#0F5132] hover:bg-[#dceee3] disabled:opacity-50"
                >
                  {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  <span>{copied ? 'Copiado al portapapeles' : 'Copiar Markdown para IA'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy || !markdown}
                  onClick={handleDownload}
                  className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.24)] hover:bg-[#0B3D26] disabled:opacity-50"
                >
                  <Download className="h-5 w-5" aria-hidden="true" />
                  <span>Descargar archivo .md</span>
                </button>
              </div>
            </aside>
          </div>
        )
      }
    />
  );
}
