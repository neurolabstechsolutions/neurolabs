import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { Download, Eraser } from 'lucide-react';
import { OpenUploadStage } from '../../components/OpenUploadStage';
import { findPageByPath } from '../../data/toolsCatalog';
import { formatBytes } from '../../lib/numberToWordsEs';
import {
  getPdfPageCount,
  renderPdfPageThumbnail,
  signPdfWithPng,
  triggerBytesDownload,
  type SignaturePosition,
} from '../../lib/pdfTools';

export function SignPdfPage() {
  const meta = findPageByPath('/firmar-pdf');
  const pageInputId = useId();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [targetPage, setTargetPage] = useState(1);
  const [pagePreview, setPagePreview] = useState<{ dataUrl: string; width: number; height: number } | null>(null);
  const [sigPreviewUrl, setSigPreviewUrl] = useState<string>('');
  const [position, setPosition] = useState<SignaturePosition>('bottom-right');
  const [inkColor, setInkColor] = useState('#111827');
  const [hasStroke, setHasStroke] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = inkColor;
  }, [inkColor]);

  useEffect(() => {
    if (!file || !totalPages) {
      setPagePreview(null);
      return;
    }
    let alive = true;
    renderPdfPageThumbnail(file, targetPage, 420)
      .then((res) => {
        if (alive) setPagePreview({ dataUrl: res.dataUrl, width: res.width, height: res.height });
      })
      .catch(() => {
        if (alive) setPagePreview(null);
      });
    return () => {
      alive = false;
    };
  }, [file, targetPage, totalPages]);

  const getCoords = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
    setHasStroke(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    if (canvasRef.current && hasStroke) {
      setSigPreviewUrl(canvasRef.current.toDataURL('image/png'));
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
    setSigPreviewUrl('');
  };

  const handleFile = async (files: File[]) => {
    const picked = files.find((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name));
    if (!picked) return;
    setFile(picked);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const count = await getPdfPageCount(picked);
      setTotalPages(count);
      setTargetPage(count);
    } catch {
      setErrorMsg('No fue posible leer este PDF.');
      setTotalPages(0);
    }
  };

  const handleSign = async () => {
    if (!file || !canvasRef.current || !hasStroke) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const pngUrl = canvasRef.current.toDataURL('image/png');
      const signed = await signPdfWithPng(file, pngUrl, targetPage, position);
      triggerBytesDownload(signed, `${file.name.replace(/\.pdf$/i, '')}-firmado.pdf`);
      setStatusMsg(`Firma estampada en página ${targetPage} (${formatBytes(signed.byteLength)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al firmar el PDF.');
    } finally {
      setBusy(false);
    }
  };

  const overlayPosClass =
    position === 'bottom-left'
      ? 'left-6'
      : position === 'bottom-center'
      ? 'left-1/2 -translate-x-1/2'
      : 'right-6';

  return (
    <OpenUploadStage
      meta={meta}
      accept="application/pdf,.pdf"
      buttonLabel="Seleccionar archivo PDF"
      dropHint="o arrastra y suelta el PDF aquí"
      hasFiles={Boolean(file)}
      onFilesSelected={handleFile}
      workspace={
        file && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="flex flex-col items-center justify-center lg:col-span-7">
              <div className="mb-3 flex w-full max-w-md items-center justify-between text-xs">
                <span className="font-bold text-[#1F2329]">
                  Vista previa en vivo · Página {targetPage} de {totalPages}
                </span>
                <button type="button" onClick={() => setFile(null)} className="font-semibold text-[#5B616E] underline hover:text-[#0F5132]">
                  Cambiar archivo
                </button>
              </div>

              <div className="relative inline-block overflow-hidden rounded-lg border border-[#E5E7EB] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.1)]">
                {pagePreview ? (
                  <img
                    src={pagePreview.dataUrl}
                    alt={`Página ${targetPage} del PDF`}
                    width={pagePreview.width}
                    height={pagePreview.height}
                    className="max-h-[480px] w-auto object-contain"
                  />
                ) : (
                  <div className="aspect-[8.5/11] h-[440px] animate-pulse bg-white" />
                )}

                {sigPreviewUrl && (
                  <img
                    src={sigPreviewUrl}
                    alt="Posición de tu firma"
                    className={`pointer-events-none absolute bottom-5 w-[28%] object-contain ${overlayPosClass}`}
                  />
                )}
              </div>
            </div>

            <aside className="flex flex-col justify-between rounded-xl bg-white p-6 shadow-sm lg:col-span-5">
              <div className="space-y-4">
                <h2 className="border-b border-[#E5E7EB] pb-3 text-lg font-bold text-[#1F2329]">
                  Tu firma
                </h2>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#5B616E]">Dibuja aquí con mouse o dedo</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInkColor('#111827')}
                        className={`rounded px-2 py-1 text-xs font-semibold ${inkColor === '#111827' ? 'bg-[#1F2329] text-white' : 'bg-[#F5F6FA]'}`}
                      >
                        Negra
                      </button>
                      <button
                        type="button"
                        onClick={() => setInkColor('#1D4ED8')}
                        className={`rounded px-2 py-1 text-xs font-semibold ${inkColor === '#1D4ED8' ? 'bg-blue-700 text-white' : 'bg-[#F5F6FA]'}`}
                      >
                        Azul
                      </button>
                      <button
                        type="button"
                        onClick={clearCanvas}
                        className="inline-flex items-center gap-1 rounded bg-[#F5F6FA] px-2 py-1 text-xs font-semibold text-[#5B616E]"
                      >
                        <Eraser className="h-3 w-3" aria-hidden="true" />
                        Borrar
                      </button>
                    </div>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={640}
                    height={200}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    aria-label="Lienzo para trazar tu firma"
                    className="h-36 w-full touch-none rounded-lg border border-[#D1D5DB] bg-[#FAFBFD]"
                  />
                </div>

                <div>
                  <label htmlFor={pageInputId} className="mb-1 block text-sm font-semibold text-[#1F2329]">
                    Página a firmar (1 a {totalPages})
                  </label>
                  <input
                    id={pageInputId}
                    type="text"
                    inputMode="numeric"
                    value={String(targetPage)}
                    onChange={(e) => {
                      const n = Number(e.target.value.replace(/\D/g, ''));
                      setTargetPage(n > 0 ? Math.min(n, Math.max(1, totalPages || 999)) : 1);
                    }}
                    className="nl-input font-mono"
                  />
                </div>

                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold text-[#1F2329]">Posición</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'bottom-left' as const, label: 'Izquierda' },
                      { id: 'bottom-center' as const, label: 'Centro' },
                      { id: 'bottom-right' as const, label: 'Derecha' },
                    ].map((pos) => (
                      <label
                        key={pos.id}
                        className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border text-xs font-semibold ${
                          position === pos.id ? 'border-[#0F5132] bg-[#EAF4EE] text-[#0F5132]' : 'border-[#E5E7EB]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="sig-pos"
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
                {statusMsg && <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{statusMsg}</p>}
              </div>

              <button
                type="button"
                disabled={busy || !hasStroke}
                onClick={handleSign}
                className="mt-6 inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5132] px-6 py-3 text-base font-bold text-white shadow-[0_10px_24px_rgba(15,81,50,0.28)] hover:bg-[#0B3D26] disabled:opacity-50"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                <span>{busy ? 'Firmando...' : 'Firmar PDF'}</span>
              </button>
            </aside>
          </div>
        )
      }
    />
  );
}
