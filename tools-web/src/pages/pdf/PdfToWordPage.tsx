import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { PdfPagePreview } from '../../components/PdfPagePreview';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { pdfToWordDocx, triggerBytesDownload, type PdfToWordMode } from '../../lib/pdfTools';

export function PdfToWordPage() {
  const meta = findPageByPath('/pdf-a-word');
  const progressId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<PdfToWordMode>('structured');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSelect = (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setFile(picked);
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setProgress(0);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await pdfToWordDocx(file, mode, setProgress);
      triggerBytesDownload(
        res.bytes,
        `${file.name.replace(/\.pdf$/i, '')}.docx`,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      );
      setStatusMsg(
        mode === 'exact'
          ? `Word con fidelidad visual 100 % generado (${res.pages} pág., ${formatBytes(res.bytes.byteLength)}).`
          : res.extractedChars > 0
          ? `Word editable generado preservando márgenes, alineación y tablas (${res.pages} pág., ${formatBytes(res.bytes.byteLength)}).`
          : `Este PDF parece imagen escaneada sin texto digital. Usa "Diseño visual exacto" para conservar la hoja intacta.`,
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible convertir este PDF a Word.');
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
              <PdfPagePreview file={file} width={280} className="max-h-72 w-auto" />
              <p className="mt-4 text-sm font-bold text-[#181A1B]">{file.name}</p>
              <p className="font-mono text-xs text-[#575B60]">{formatBytes(file.size)}</p>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setStatusMsg('');
                }}
                className="mt-2 text-xs font-semibold text-[#575B60] underline hover:text-[#0F5132]"
              >
                Cambiar archivo
              </button>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E4E4DC] pb-3 text-lg font-bold text-[#181A1B]">
                  PDF a WORD (.docx)
                </h2>

                <fieldset className="space-y-2.5">
                  <legend className="text-xs font-bold uppercase tracking-wider text-[#575B60]">
                    Modo de conversión
                  </legend>
                  <label
                    className={`flex cursor-pointer flex-col rounded-xl border p-3.5 transition ${
                      mode === 'structured'
                        ? 'border-[#0F5132] bg-[#EAF4EE]'
                        : 'border-[#E4E4DC] hover:border-[#CFCFC4]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-[#181A1B]">
                      <input
                        type="radio"
                        name="pdf-word-mode"
                        checked={mode === 'structured'}
                        onChange={() => setMode('structured')}
                        className="accent-[#0F5132]"
                      />
                      Editable con estructura (Recomendado)
                    </span>
                    <span className="mt-1 pl-6 text-xs text-[#575B60]">
                      Mantiene tamaño real de hoja, márgenes, alineación, negritas y columnas/tablas editables.
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer flex-col rounded-xl border p-3.5 transition ${
                      mode === 'exact'
                        ? 'border-[#0F5132] bg-[#EAF4EE]'
                        : 'border-[#E4E4DC] hover:border-[#CFCFC4]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-[#181A1B]">
                      <input
                        type="radio"
                        name="pdf-word-mode"
                        checked={mode === 'exact'}
                        onChange={() => setMode('exact')}
                        className="accent-[#0F5132]"
                      />
                      Diseño visual 100 % idéntico
                    </span>
                    <span className="mt-1 pl-6 text-xs text-[#575B60]">
                      Para PDFs escaneados o formularios complejos: conserva logos, cajas y gráficos sin mover nada.
                    </span>
                  </label>
                </fieldset>

                {busy && (
                  <div className="space-y-1.5">
                    <label htmlFor={progressId} className="block text-xs font-medium text-[#575B60]">
                      Convirtiendo a Word ({progress}%)
                    </label>
                    <progress id={progressId} className="nl-progress" value={progress} max={100} />
                  </div>
                )}

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-[#EAF4EE] px-3 py-2 text-sm font-medium text-[#0F5132]">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleConvert}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.24)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Convirtiendo...' : 'Convertir a WORD'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
