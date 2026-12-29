import { useId, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Trash2 } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { PdfPagePreview } from '../../components/PdfPagePreview';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { getPdfPageCount, mergePdfFiles, triggerBytesDownload } from '../../lib/pdfTools';

interface QueuedPdf {
  id: string;
  file: File;
  pages: number | null;
}

export function MergePdfPage() {
  const meta = findPageByPath('/unir-pdf');
  const progressId = useId();
  const [items, setItems] = useState<QueuedPdf[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const addFiles = async (files: File[]) => {
    setErrorMsg('');
    const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (pdfs.length === 0) {
      setErrorMsg('Selecciona archivos con extensión .pdf.');
      return;
    }
    const created: QueuedPdf[] = pdfs.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      file,
      pages: null,
    }));
    setItems((prev) => [...prev, ...created]);
    for (const item of created) {
      try {
        const count = await getPdfPageCount(item.file);
        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, pages: count } : x)));
      } catch {
        // Ignorar conteo si está encriptado
      }
    }
  };

  const moveItem = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setErrorMsg('Agrega al menos 2 archivos PDF para combinar.');
      return;
    }
    setBusy(true);
    setProgress(0);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const bytes = await mergePdfFiles(items.map((x) => x.file), setProgress);
      triggerBytesDownload(bytes, 'pdfya-unido.pdf');
      setStatusMsg(`Listo: PDF unido (${formatBytes(bytes.byteLength)}) descargado.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible unir los archivos PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OpenUploadStage
      meta={meta}
      accept="application/pdf,.pdf"
      multiple
      buttonLabel="Seleccionar archivos PDF"
      dropHint="o arrastra y suelta tus PDF aquí"
      hasFiles={items.length > 0}
      onFilesSelected={addFiles}
      workspace={
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="flex flex-wrap justify-center gap-6 lg:col-span-8 lg:justify-start">
            {items.map((item, idx) => (
              <div key={item.id} className="group flex w-44 flex-col items-center">
                <div className="relative">
                  <PdfPagePreview file={item.file} width={220} className="h-56 w-40" />
                  <span className="absolute -top-2 -left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1F2329] font-mono text-xs font-bold text-white shadow">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label={`Quitar ${item.file.name}`}
                    className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0F5132] shadow hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2.5 w-full truncate text-center text-xs font-bold text-[#1F2329]">
                  {item.file.name}
                </p>
                <p className="font-mono text-[11px] text-[#5B616E]">
                  {formatBytes(item.file.size)}
                  {item.pages !== null ? ` · ${item.pages} pág.` : ''}
                </p>

                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label={`Mover antes ${item.file.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#1F2329] shadow-sm disabled:opacity-35"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label={`Mover después ${item.file.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#1F2329] shadow-sm disabled:opacity-35"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
                <h2 className="text-lg font-bold text-[#1F2329]">Unir PDF</h2>
                <button
                  type="button"
                  onClick={() => {
                    setItems([]);
                    setStatusMsg('');
                    setErrorMsg('');
                  }}
                  className="text-xs font-semibold text-[#5B616E] hover:text-[#0F5132]"
                >
                  Vaciar lista
                </button>
              </div>
              <p className="text-sm text-[#5B616E]">
                Verifica visualmente la portada de cada documento y ajusta el orden con las flechas antes de unir.
              </p>

              {busy && (
                <div className="space-y-1.5">
                  <label htmlFor={progressId} className="block text-xs font-medium text-[#5B616E]">
                    Combinando ({progress}%)
                  </label>
                  <progress id={progressId} className="nl-progress" value={progress} max={100} />
                </div>
              )}

              {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{errorMsg}</p>}
              {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-800">{statusMsg}</p>}
            </div>

            <button
              type="button"
              disabled={busy || items.length < 2}
              onClick={handleMerge}
              className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] transition hover:bg-[#0B3D26] disabled:opacity-50"
            >
              <Download className="h-5 w-5" aria-hidden="true" />
              <span>{busy ? 'Uniendo...' : 'Unir PDF'}</span>
            </button>
          </aside>
        </div>
      }
    />
  );
}
