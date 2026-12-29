import { useEffect, useId, useState } from 'react';
import { Check, Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import {
  extractPdfPages,
  getPdfPageCount,
  parsePageRanges,
  renderPdfPagesGridThumbnails,
  triggerBytesDownload,
} from '../../lib/pdfTools';

export function SplitPdfPage() {
  const meta = findPageByPath('/dividir-pdf');
  const rangeInputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<{ page: number; dataUrl: string; width: number; height: number }[]>([]);
  const [rangeSpec, setRangeSpec] = useState('1');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!file) {
      setThumbs([]);
      return;
    }
    let alive = true;
    renderPdfPagesGridThumbnails(file, 16, 200)
      .then((res) => {
        if (alive) setThumbs(res);
      })
      .catch(() => {
        if (alive) setThumbs([]);
      });
    return () => {
      alive = false;
    };
  }, [file]);

  const handleSelect = async (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setErrorMsg('');
    setStatusMsg('');
    setFile(picked);
    try {
      const count = await getPdfPageCount(picked);
      setPageCount(count);
      setRangeSpec(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setErrorMsg('No se pudo leer este PDF (verifica si tiene contraseña).');
      setPageCount(0);
    }
  };

  let selectedSet = new Set<number>();
  try {
    if (pageCount > 0) {
      selectedSet = new Set(parsePageRanges(rangeSpec, pageCount).map((idx) => idx + 1));
    }
  } catch {
    selectedSet = new Set();
  }

  const togglePage = (p: number) => {
    const next = new Set(selectedSet);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    const sorted = Array.from(next).sort((a, b) => a - b);
    setRangeSpec(sorted.join(', ') || '1');
  };

  const applyPreset = (mode: 'first-half' | 'odd' | 'even') => {
    if (!pageCount) return;
    if (mode === 'first-half') setRangeSpec(`1-${Math.max(1, Math.floor(pageCount / 2))}`);
    else if (mode === 'odd') setRangeSpec(Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => n % 2 === 1).join(', '));
    else setRangeSpec(Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => n % 2 === 0).join(', ') || '1');
  };

  const handleExtract = async () => {
    if (!file || !pageCount) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const indices = parsePageRanges(rangeSpec, pageCount);
      if (indices.length === 0) throw new Error(`Ingresa páginas entre 1 y ${pageCount}.`);
      const bytes = await extractPdfPages(file, indices);
      triggerBytesDownload(bytes, `${file.name.replace(/\.pdf$/i, '')}-extraido.pdf`);
      setStatusMsg(`Listo: ${indices.length} página(s) extraídas (${formatBytes(bytes.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al dividir PDF.');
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
                <span className="font-bold text-[#1F2329]">
                  {file.name} <span className="font-mono font-normal text-[#5B616E]">({pageCount} pág.)</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPageCount(0);
                    setStatusMsg('');
                  }}
                  className="text-xs font-semibold text-[#5B616E] underline hover:text-[#0F5132]"
                >
                  Cambiar archivo
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-4 lg:justify-start">
                {thumbs.map((t) => {
                  const selected = selectedSet.has(t.page);
                  return (
                    <button
                      key={t.page}
                      type="button"
                      onClick={() => togglePage(t.page)}
                      aria-pressed={selected}
                      className={`group relative flex w-36 flex-col items-center rounded-xl p-2 transition ${
                        selected ? 'bg-red-50 ring-2 ring-[#0F5132]' : 'bg-white/70 hover:bg-white'
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={t.dataUrl}
                          alt={`Página ${t.page}`}
                          width={t.width}
                          height={t.height}
                          className="h-44 w-32 rounded border border-[#E5E7EB] bg-white object-contain shadow-sm"
                        />
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0F5132] text-white shadow">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <span className="mt-1.5 font-mono text-xs font-bold text-[#1F2329]">Pág. {t.page}</span>
                    </button>
                  );
                })}
                {pageCount > 16 && (
                  <p className="w-full text-xs text-[#5B616E]">
                    Mostrando vista previa de las primeras 16 páginas. Usa el campo de rangos para seleccionar hasta la página {pageCount}.
                  </p>
                )}
              </div>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-4">
              <div className="space-y-4">
                <h2 className="border-b border-[#E5E7EB] pb-3 text-lg font-bold text-[#1F2329]">
                  Dividir PDF
                </h2>
                <div>
                  <label htmlFor={rangeInputId} className="mb-1.5 block text-sm font-semibold text-[#1F2329]">
                    Páginas seleccionadas (1 a {pageCount})
                  </label>
                  <input
                    id={rangeInputId}
                    type="text"
                    value={rangeSpec}
                    onChange={(e) => setRangeSpec(e.target.value)}
                    placeholder="Ej: 1-3, 5, 8-10"
                    className="nl-input font-mono"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => applyPreset('first-half')} className="rounded-lg bg-[#F5F6FA] px-3 py-1.5 text-xs font-semibold text-[#1F2329]">
                      Primera mitad
                    </button>
                    <button type="button" onClick={() => applyPreset('odd')} className="rounded-lg bg-[#F5F6FA] px-3 py-1.5 text-xs font-semibold text-[#1F2329]">
                      Impares
                    </button>
                    <button type="button" onClick={() => applyPreset('even')} className="rounded-lg bg-[#F5F6FA] px-3 py-1.5 text-xs font-semibold text-[#1F2329]">
                      Pares
                    </button>
                  </div>
                </div>

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy || !pageCount}
                onClick={handleExtract}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Extrayendo...' : 'Dividir PDF'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
