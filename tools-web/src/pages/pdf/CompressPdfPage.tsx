import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { PdfPagePreview } from '../../components/PdfPagePreview';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { compressPdfFile, triggerBytesDownload, type CompressionProfile } from '../../lib/pdfTools';

export function CompressPdfPage() {
  const meta = findPageByPath('/comprimir-pdf');
  const progressId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [profile, setProfile] = useState<CompressionProfile>('balanced');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [summary, setSummary] = useState<{ before: number; after: number; usedOriginal: boolean } | null>(null);

  const handleSelect = (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setFile(picked);
    setSummary(null);
    setErrorMsg('');
  };

  const handleCompress = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setErrorMsg('');
    setSummary(null);
    try {
      const res = await compressPdfFile(file, profile, setProgress);
      setSummary({ before: res.originalBytes, after: res.bytes.byteLength, usedOriginal: res.usedOriginal });
      triggerBytesDownload(res.bytes, `${file.name.replace(/\.pdf$/i, '')}-comprimido.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible comprimir este PDF.');
    } finally {
      setBusy(false);
    }
  };

  const savedPct =
    summary && summary.before > 0 ? Math.max(0, Math.round((1 - summary.after / summary.before) * 100)) : 0;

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
              <PdfPagePreview file={file} width={280} className="max-h-72 w-auto" />
              <p className="mt-4 text-sm font-bold text-[#1F2329]">{file.name}</p>
              <p className="font-mono text-xs text-[#5B616E]">Peso original: {formatBytes(file.size)}</p>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setSummary(null);
                }}
                className="mt-2 text-xs font-semibold text-[#5B616E] underline hover:text-[#0F5132]"
              >
                Cambiar archivo
              </button>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E5E7EB] pb-3 text-lg font-bold text-[#1F2329]">
                  Nivel de compresión
                </h2>
                <fieldset className="space-y-2.5">
                  <legend className="visually-hidden">Selecciona el nivel de compresión</legend>
                  {[
                    { id: 'light' as const, title: 'Compresión baja', desc: 'Alta nitidez visual, menor reducción.' },
                    { id: 'balanced' as const, title: 'Compresión recomendada', desc: 'Buena calidad, ideal para trámites.' },
                    { id: 'maximum' as const, title: 'Compresión extrema', desc: 'Menor peso posible para correo.' },
                  ].map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer flex-col rounded-xl border p-3.5 transition ${
                        profile === opt.id
                          ? 'border-[#0F5132] bg-[#EAF4EE]'
                          : 'border-[#E5E7EB] hover:border-[#D1D5DB]'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold text-[#1F2329]">
                        <input
                          type="radio"
                          name="comp-level"
                          checked={profile === opt.id}
                          onChange={() => setProfile(opt.id)}
                          className="accent-[#0F5132]"
                        />
                        {opt.title}
                      </span>
                      <span className="mt-0.5 pl-6 text-xs text-[#5B616E]">{opt.desc}</span>
                    </label>
                  ))}
                </fieldset>

                {busy && (
                  <div className="space-y-1.5">
                    <label htmlFor={progressId} className="block text-xs font-medium text-[#5B616E]">
                      Comprimiendo ({progress}%)
                    </label>
                    <progress id={progressId} className="nl-progress" value={progress} max={100} />
                  </div>
                )}

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {summary && (
                  <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm font-medium text-green-800">
                    {summary.usedOriginal
                      ? `Ya estaba optimizado (${formatBytes(summary.before)}). Se conservó el original.`
                      : `Reducido de ${formatBytes(summary.before)} a ${formatBytes(summary.after)} (-${savedPct}%).`}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleCompress}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Comprimiendo...' : 'Comprimir PDF'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
