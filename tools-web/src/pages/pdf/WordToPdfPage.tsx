import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import { triggerBytesDownload, wordDocxToPdf } from '../../lib/pdfTools';

export function WordToPdfPage() {
  const meta = findPageByPath('/word-a-pdf');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const handleSelect = (files: File[]) => {
    const picked = files.find((f) => /\.docx$/i.test(f.name) || f.type.includes('wordprocessingml'));
    if (!picked) {
      setErrorMsg('Selecciona un archivo Word moderno con extensión .docx.');
      return;
    }
    setFile(picked);
    setErrorMsg('');
    setStatusMsg('');
  };

  const handleConvert = async () => {
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const pdfBytes = await wordDocxToPdf(file);
      triggerBytesDownload(pdfBytes, `${file.name.replace(/\.docx$/i, '')}.pdf`);
      setStatusMsg(`PDF generado (${formatBytes(pdfBytes.byteLength)}) en formato Carta.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No fue posible convertir este archivo .docx.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <OpenUploadStage
      meta={meta}
      accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      buttonLabel="Seleccionar archivo WORD (.docx)"
      dropHint="o arrastra y suelta tu documento .docx aquí"
      hasFiles={Boolean(file)}
      onFilesSelected={handleSelect}
      workspace={
        file && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-xl bg-white p-10 text-center shadow-sm lg:col-span-7">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E0E7FF] text-[#4338CA]">
                <FileSpreadsheet className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-bold text-[#2D2F36]">{file.name}</p>
              <p className="mt-1 font-mono text-sm text-[#6B7280]">{formatBytes(file.size)}</p>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setStatusMsg('');
                }}
                className="mt-4 text-xs font-semibold text-[#6B7280] underline hover:text-[#2D2F36]"
              >
                Cambiar archivo
              </button>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E6E8EF] pb-3 text-lg font-bold text-[#2D2F36]">
                  WORD a PDF
                </h2>
                <p className="text-sm leading-relaxed text-[#5B5E6A]">
                  Convertimos tu archivo Word (.docx) en un PDF limpio tamaño Carta sin subir tu documento a la nube.
                </p>

                {errorMsg && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{errorMsg}</p>}
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-emerald-soft px-3 py-2 text-sm font-medium text-emerald-deep">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleConvert}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Convirtiendo...' : 'Convertir a PDF'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
