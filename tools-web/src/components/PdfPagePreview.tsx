import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { renderPdfPageThumbnail } from '../lib/pdfTools';

interface PdfPagePreviewProps {
  file: File;
  pageNumber?: number;
  width?: number;
  rotationDeg?: number;
  className?: string;
}

export function PdfPagePreview({
  file,
  pageNumber = 1,
  width = 320,
  rotationDeg = 0,
  className = '',
}: PdfPagePreviewProps) {
  const [thumb, setThumb] = useState<{ dataUrl: string; width: number; height: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setThumb(null);
    setFailed(false);
    renderPdfPageThumbnail(file, pageNumber, width)
      .then((res) => {
        if (alive) setThumb({ dataUrl: res.dataUrl, width: res.width, height: res.height });
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [file, pageNumber, width]);

  if (failed) {
    return (
      <div className={`flex aspect-[8.5/11] w-44 flex-col items-center justify-center rounded-lg bg-white p-4 shadow-md ${className}`}>
        <FileText className="h-10 w-10 text-[#0F5132]" aria-hidden="true" />
        <span className="mt-2 text-xs text-[#6B7280]">Vista previa no disponible</span>
      </div>
    );
  }

  if (!thumb) {
    return (
      <div
        aria-label="Generando vista previa"
        className={`aspect-[8.5/11] w-44 animate-pulse rounded-lg bg-white shadow-md ${className}`}
      />
    );
  }

  return (
    <img
      src={thumb.dataUrl}
      alt={`Vista previa de ${file.name} página ${pageNumber}`}
      width={thumb.width}
      height={thumb.height}
      style={rotationDeg ? { transform: `rotate(${rotationDeg}deg)` } : undefined}
      className={`rounded-lg border border-[#E5E7EB] bg-white object-contain shadow-[0_8px_24px_rgba(0,0,0,0.08)] transition-transform duration-200 ${className}`}
    />
  );
}
