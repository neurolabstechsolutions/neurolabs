import { useEffect, useId, useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Trash2 } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { imagesToPdf, triggerBytesDownload, type ImagePagePreset } from '../../lib/pdfTools';

interface QueuedImg {
  id: string;
  file: File;
  previewUrl: string;
}

export function ImageToPdfPage() {
  const meta = findPageByPath('/imagen-a-pdf');
  const progressId = useId();
  const [items, setItems] = useState<QueuedImg[]>([]);
  const [preset, setPreset] = useState<ImagePagePreset>('letter');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    return () => {
      items.forEach((x) => URL.revokeObjectURL(x.previewUrl));
    };
  }, []);

  const addImages = (files: File[]) => {
    setErrorMsg('');
    const valid = files.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
    if (valid.length === 0) {
      setErrorMsg('Selecciona imágenes JPG, PNG o WebP.');
      return;
    }
    setItems((prev) => [
      ...prev,
      ...valid.map((file) => ({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    ]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((x) => x.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const moveItem = (idx: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleConvert = async () => {
    if (items.length === 0) return;
    setBusy(true);
    setProgress(0);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const bytes = await imagesToPdf(items.map((x) => x.file), preset, 28, setProgress);
      triggerBytesDownload(bytes, 'pdfya-imagenes.pdf');
      setStatusMsg(`PDF generado con ${items.length} página(s) (${formatBytes(bytes.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible convertir las imágenes.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OpenUploadStage
      meta={meta}
      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
      multiple
      buttonLabel="Seleccionar imágenes JPG"
      dropHint="o arrastra y suelta tus imágenes JPG, PNG o WebP aquí"
      hasFiles={items.length > 0}
      onFilesSelected={addImages}
      workspace={
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="flex flex-wrap justify-center gap-6 lg:col-span-8 lg:justify-start">
            {items.map((item, idx) => (
              <div key={item.id} className="flex w-44 flex-col items-center">
                <div className="relative">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-56 w-40 rounded-lg border border-[#E5E7EB] bg-white object-contain p-1 shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
                  />
                  <span className="absolute -top-2 -left-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#1F2329] font-mono text-xs font-bold text-white shadow">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Quitar ${item.file.name}`}
                    className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#0F5132] shadow hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-2.5 w-full truncate text-center text-xs font-bold text-[#1F2329]">{item.file.name}</p>
                <p className="font-mono text-[11px] text-[#5B616E]">{formatBytes(item.file.size)}</p>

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
                <h2 className="text-lg font-bold text-[#1F2329]">Opciones de página</h2>
                <button
                  type="button"
                  onClick={() => {
                    items.forEach((x) => URL.revokeObjectURL(x.previewUrl));
                    setItems([]);
                    setStatusMsg('');
                  }}
                  className="text-xs font-semibold text-[#5B616E] hover:text-[#0F5132]"
                >
                  Vaciar
                </button>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-[#1F2329]">Tamaño de hoja</legend>
                {[
                  { id: 'letter' as const, label: 'Carta (Estándar Colombia)' },
                  { id: 'a4' as const, label: 'A4 (Internacional)' },
                  { id: 'fit' as const, label: 'Ajustado a la imagen' },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-medium ${
                      preset === opt.id ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E5E7EB]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="page-preset"
                      checked={preset === opt.id}
                      onChange={() => setPreset(opt.id)}
                      className="accent-[#0F5132]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </fieldset>

              {busy && (
                <div className="space-y-1.5">
                  <label htmlFor={progressId} className="block text-xs font-medium text-[#5B616E]">
                    Convirtiendo ({progress}%)
                  </label>
                  <progress id={progressId} className="nl-progress" value={progress} max={100} />
                </div>
              )}

              {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
              {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{statusMsg}</p>}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleConvert}
              className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
            >
              <Download className="h-5 w-5" aria-hidden="true" />
              <span>{busy ? 'Generando...' : 'Convertir a PDF'}</span>
            </button>
          </aside>
        </div>
      }
    />
  );
}
