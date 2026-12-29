import { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import {
  getPdfPageCount,
  removePdfPages,
  renderPdfPagesGridThumbnails,
  triggerBytesDownload,
} from '../../lib/pdfTools';

export function RemovePagesPdfPage() {
  const meta = findPageByPath('/eliminar-paginas-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [thumbs, setThumbs] = useState<{ page: number; dataUrl: string; width: number; height: number }[]>([]);
  const [toDrop, setToDrop] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (!file) {
      setThumbs([]);
      return;
    }
    let alive = true;
    renderPdfPagesGridThumbnails(file, 20, 200)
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
    setFile(picked);
    setToDrop(new Set());
    setErrorMsg('');
    setStatusMsg('');
    try {
      setPageCount(await getPdfPageCount(picked));
    } catch {
      setErrorMsg('No se pudo leer este PDF.');
      setPageCount(0);
    }
  };

  const toggleDrop = (p: number) => {
    setToDrop((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const handleRemove = async () => {
    if (!file || toDrop.size === 0) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const bytes = await removePdfPages(file, Array.from(toDrop));
      triggerBytesDownload(bytes, `${file.name.replace(/\.pdf$/i, '')}-limpio.pdf`);
      setStatusMsg(`Se eliminaron ${toDrop.size} página(s) (${formatBytes(bytes.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible eliminar páginas.');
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
                  {file.name} <span className="font-mono font-normal text-[#575B60]">({pageCount} pág.)</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setToDrop(new Set());
                  }}
                  className="text-xs font-semibold text-[#575B60] underline hover:text-[#0F5132]"
                >
                  Cambiar archivo
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-4 lg:justify-start">
                {thumbs.map((t) => {
                  const marked = toDrop.has(t.page);
                  return (
                    <button
                      key={t.page}
                      type="button"
                      onClick={() => toggleDrop(t.page)}
                      aria-pressed={marked}
                      className={`relative flex w-36 flex-col items-center rounded-xl p-2 transition ${
                        marked ? 'bg-amber-50 opacity-70 ring-2 ring-[#B45309]' : 'bg-white/80 hover:bg-white'
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={t.dataUrl}
                          alt={`Página ${t.page}`}
                          width={t.width}
                          height={t.height}
                          className="h-44 w-32 rounded border border-[#E4E4DC] bg-white object-contain shadow-sm"
                        />
                        {marked && (
                          <span className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#B45309] text-white shadow">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <span className="mt-1.5 font-mono text-xs font-bold text-[#181A1B]">
                        Pág. {t.page} {marked ? '(Eliminar)' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-4">
              <div className="space-y-4">
                <h2 className="border-b border-[#E4E4DC] pb-3 text-lg font-bold text-[#181A1B]">
                  Eliminar páginas
                </h2>
                <p className="text-sm text-[#575B60]">
                  Haz clic sobre las miniaturas de las hojas que deseas quitar. Seleccionadas para borrar:{' '}
                  <strong className="font-mono text-[#181A1B]">{toDrop.size}</strong>.
                </p>

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-[#EAF4EE] px-3 py-2 text-sm font-medium text-[#0F5132]">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy || toDrop.size === 0}
                onClick={handleRemove}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.24)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Eliminando...' : 'Eliminar páginas'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
