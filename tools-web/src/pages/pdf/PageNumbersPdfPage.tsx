import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { PdfPagePreview } from '../../components/PdfPagePreview';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { addPageNumbersToPdf, triggerBytesDownload } from '../../lib/pdfTools';

export function PageNumbersPdfPage() {
  const meta = findPageByPath('/numerar-paginas-pdf');
  const prefixId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left'>('bottom-center');
  const [prefix, setPrefix] = useState('Página ');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSelect = (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setFile(picked);
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleApply = async () => {
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const out = await addPageNumbersToPdf(file, position, prefix);
      triggerBytesDownload(out, `${file.name.replace(/\.pdf$/i, '')}-numerado.pdf`);
      setStatusMsg(`Numeración aplicada (${formatBytes(out.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al numerar el PDF.');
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
            <div className="flex flex-col items-center justify-center py-6 lg:col-span-7">
              <div className="relative inline-block">
                <PdfPagePreview file={file} width={300} className="max-h-80 w-auto" />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-2 text-[11px] font-semibold text-[#181A1B] ${
                    position === 'bottom-left'
                      ? 'left-4'
                      : position === 'bottom-right'
                      ? 'right-4'
                      : 'left-1/2 -translate-x-1/2'
                  }`}
                >
                  {prefix}1 de N
                </span>
              </div>
              <p className="mt-4 text-sm font-bold text-[#181A1B]">{file.name}</p>
              <button type="button" onClick={() => setFile(null)} className="mt-1 text-xs font-semibold text-[#575B60] underline hover:text-[#0F5132]">
                Cambiar archivo
              </button>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E4E4DC] pb-3 text-lg font-bold text-[#181A1B]">
                  Numerar páginas
                </h2>
                <div>
                  <label htmlFor={prefixId} className="mb-1 block text-sm font-semibold text-[#181A1B]">
                    Texto inicial (ej. Página o Folio)
                  </label>
                  <input
                    id={prefixId}
                    type="text"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    className="nl-input"
                  />
                </div>

                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold text-[#181A1B]">Ubicación inferior</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'bottom-left' as const, label: 'Izquierda' },
                      { id: 'bottom-center' as const, label: 'Centro' },
                      { id: 'bottom-right' as const, label: 'Derecha' },
                    ].map((pos) => (
                      <label
                        key={pos.id}
                        className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold ${
                          position === pos.id ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E4E4DC]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="num-pos"
                          checked={position === pos.id}
                          onChange={() => setPosition(pos.id)}
                          className="visually-hidden"
                        />
                        {pos.label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-[#EAF4EE] px-3 py-2 text-sm font-medium text-[#0F5132]">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleApply}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.24)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Numerando...' : 'Insertar números de página'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
