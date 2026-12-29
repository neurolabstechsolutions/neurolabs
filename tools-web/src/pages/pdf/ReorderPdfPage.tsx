import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowLeftRight, Download, FileText } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import {
  getPdfPageCount,
  renderPdfPagesGridThumbnails,
  reorderPdfPages,
  triggerBytesDownload,
} from '../../lib/pdfTools';

interface PageItem {
  page: number;
  dataUrl?: string;
  width?: number;
  height?: number;
}

export function ReorderPdfPage() {
  const meta = findPageByPath('/ordenar-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!file) {
      setPages([]);
      return;
    }
    let alive = true;
    (async () => {
      try {
        const total = await getPdfPageCount(file);
        if (!alive) return;
        // Inicializar TODAS las páginas desde 1..total para no perder ninguna hoja en PDFs largos
        setPages(Array.from({ length: total }, (_, i) => ({ page: i + 1 })));
        const thumbs = await renderPdfPagesGridThumbnails(file, Math.min(total, 36), 190);
        if (!alive) return;
        const map = new Map(thumbs.map((t) => [t.page, t]));
        setPages((prev) =>
          prev.map((item) => {
            const t = map.get(item.page);
            return t ? { ...item, dataUrl: t.dataUrl, width: t.width, height: t.height } : item;
          }),
        );
      } catch {
        if (alive) setErrorMsg('No fue posible leer las páginas de este PDF.');
      }
    })();
    return () => {
      alive = false;
    };
  }, [file]);

  const handleSelect = (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setFile(picked);
    setErrorMsg('');
    setStatusMsg('');
  };

  const move = (idx: number, delta: number) => {
    setPages((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSave = async () => {
    if (!file || pages.length === 0) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const bytes = await reorderPdfPages(file, pages.map((p) => p.page));
      triggerBytesDownload(bytes, `${file.name.replace(/\.pdf$/i, '')}-ordenado.pdf`);
      setStatusMsg(`Nuevo orden guardado (${pages.length} páginas, ${formatBytes(bytes.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo reordenar el PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OpenUploadStage
      meta={meta}
      accept="application/pdf,.pdf"
      buttonLabel="Seleccionar archivo PDF"
      dropHint="o arrastra y suelta el PDF aquí"
      hasFiles={Boolean(file)}
      onFilesSelected={handleSelect}
      workspace={
        file && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-bold text-[#181A1B]">
                  {file.name} <span className="font-mono font-normal text-[#575B60]">({pages.length} pág.)</span>
                </span>
                <button type="button" onClick={() => setFile(null)} className="text-xs font-semibold text-[#575B60] underline hover:text-[#0F5132]">
                  Cambiar archivo
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-5 lg:justify-start">
                {pages.map((item, idx) => (
                  <div key={`${item.page}-${idx}`} className="flex w-36 flex-col items-center">
                    {item.dataUrl ? (
                      <img
                        src={item.dataUrl}
                        alt={`Página original ${item.page}`}
                        width={item.width}
                        height={item.height}
                        className="h-44 w-32 rounded-lg border border-[#E4E4DC] bg-white object-contain shadow-sm"
                      />
                    ) : (
                      <div className="flex h-44 w-32 flex-col items-center justify-center rounded-lg border border-[#E4E4DC] bg-white text-[#575B60] shadow-sm">
                        <FileText className="h-6 w-6 text-[#0F5132]" aria-hidden="true" />
                        <span className="mt-1 font-mono text-xs font-bold">Pág. {item.page}</span>
                      </div>
                    )}
                    <span className="mt-1.5 font-mono text-xs font-bold text-[#181A1B]">
                      Pág. {item.page}
                    </span>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => move(idx, -1)}
                        aria-label={`Mover página ${item.page} a la izquierda`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#181A1B] shadow-sm disabled:opacity-35"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pages.length - 1}
                        onClick={() => move(idx, 1)}
                        aria-label={`Mover página ${item.page} a la derecha`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#181A1B] shadow-sm disabled:opacity-35"
                      >
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-4">
              <div className="space-y-4">
                <h2 className="border-b border-[#E4E4DC] pb-3 text-lg font-bold text-[#181A1B]">
                  Ordenar páginas
                </h2>
                <button
                  type="button"
                  onClick={() => setPages((prev) => [...prev].reverse())}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CFCFC4] bg-[#F7F7F4] px-4 py-2.5 text-sm font-semibold text-[#181A1B] hover:border-[#0F5132]"
                >
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  <span>Invertir orden completo</span>
                </button>
                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-[#EAF4EE] px-3 py-2 text-sm font-medium text-[#0F5132]">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy || pages.length === 0}
                onClick={handleSave}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.24)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Guardando...' : 'Guardar nuevo orden'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
