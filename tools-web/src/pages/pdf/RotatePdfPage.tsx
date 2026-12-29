import { useState } from 'react';
import { Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { PdfPagePreview } from '../../components/PdfPagePreview';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { rotatePdfFile, triggerBytesDownload } from '../../lib/pdfTools';

export function RotatePdfPage() {
  const meta = findPageByPath('/rotar-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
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

  const handleRotate = async () => {
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const rotated = await rotatePdfFile(file, angle);
      triggerBytesDownload(rotated, `${file.name.replace(/\.pdf$/i, '')}-rotado.pdf`);
      setStatusMsg(`PDF rotado ${angle}° (${formatBytes(rotated.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible rotar este PDF.');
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
              <PdfPagePreview file={file} width={300} rotationDeg={angle} className="max-h-80 w-auto" />
              <p className="mt-5 text-sm font-bold text-[#1F2329]">{file.name}</p>
              <p className="font-mono text-xs text-[#5B616E]">{formatBytes(file.size)}</p>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setStatusMsg('');
                }}
                className="mt-2 text-xs font-semibold text-[#5B616E] underline hover:text-[#0F5132]"
              >
                Cambiar archivo
              </button>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E5E7EB] pb-3 text-lg font-bold text-[#1F2329]">
                  Ángulo de rotación
                </h2>
                <fieldset className="space-y-2.5">
                  <legend className="visually-hidden">Selecciona el ángulo</legend>
                  {[
                    { deg: 90 as const, label: '90° a la derecha' },
                    { deg: 180 as const, label: '180° (dar vuelta completa)' },
                    { deg: 270 as const, label: '90° a la izquierda (270°)' },
                  ].map((opt) => (
                    <label
                      key={opt.deg}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold ${
                        angle === opt.deg ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E5E7EB]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rot-angle"
                        checked={angle === opt.deg}
                        onChange={() => setAngle(opt.deg)}
                        className="accent-[#0F5132]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </fieldset>

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleRotate}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Rotando...' : 'Rotar PDF'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
