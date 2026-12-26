import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { ResourceItem } from '../types';

interface ProtectedDocumentViewerProps {
  resource: ResourceItem;
  allowExternalFallback: boolean;
}

type ViewerMode = 'pdf' | 'docx' | 'image' | 'iframe';

function detectMode(rawUrl: string): { mode: ViewerMode; embedUrl: string } {
  const clean = rawUrl.trim();
  const lower = clean.toLowerCase();
  if (lower.startsWith('data:image/') || /\.(png|jpe?g|gif|webp|svg)(\?|#|$)/.test(lower)) {
    return { mode: 'image', embedUrl: clean };
  }
  if (lower.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/.test(lower)) {
    return { mode: 'pdf', embedUrl: clean };
  }
  if (
    lower.startsWith('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document') ||
    /\.docx(\?|#|$)/.test(lower)
  ) {
    return { mode: 'docx', embedUrl: clean };
  }
  if (lower.includes('drive.google.com/file/d/')) {
    const m = clean.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
    if (m?.[1]) {
      return { mode: 'iframe', embedUrl: `https://drive.google.com/file/d/${m[1]}/preview` };
    }
  }
  return { mode: 'iframe', embedUrl: clean };
}

const DOCX_ALLOWED_ELEMENTS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'blockquote',
  'img',
  'a',
  'sup',
  'sub',
];
const DOCX_ALLOWED_ATTRS = ['src', 'alt', 'href', 'colspan', 'rowspan'];

let domPurifyPromise: Promise<typeof import('dompurify')['default']> | null = null;
function loadDOMPurify() {
  domPurifyPromise ??= import('dompurify').then((m) => m.default ?? (m as unknown as typeof import('dompurify')['default']));
  return domPurifyPromise;
}

async function safeSetSanitizedHtml(el: HTMLElement, html: string) {
  if ('setHTML' in Element.prototype) {
    (
      el as HTMLElement & {
        setHTML: (input: string, opts?: { sanitizer?: { elements: string[]; attributes: string[] } }) => void;
      }
    ).setHTML(html, {
      sanitizer: { elements: DOCX_ALLOWED_ELEMENTS, attributes: DOCX_ALLOWED_ATTRS },
    });
  } else {
    const DOMPurify = await loadDOMPurify();
    el.innerHTML = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [...DOCX_ALLOWED_ELEMENTS, '#text'],
      ALLOWED_ATTR: DOCX_ALLOWED_ATTRS,
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false,
    });
  }
}

export const ProtectedDocumentViewer: React.FC<ProtectedDocumentViewerProps> = ({
  resource,
  allowExternalFallback,
}) => {
  const { mode, embedUrl } = detectMode(resource.url_recurso);
  const [loading, setLoading] = useState(mode === 'pdf' || mode === 'docx');
  const [errorMsg, setErrorMsg] = useState('');
  const [pdfMeta, setPdfMeta] = useState<{ current: number; total: number } | null>(null);

  const pdfPagesRef = useRef<HTMLDivElement | null>(null);
  const docxHostRef = useRef<HTMLDivElement | null>(null);

  // Renderizar PDF página a página en <canvas> (funciona en móvil y PC sin barra de descarga)
  useEffect(() => {
    if (mode !== 'pdf') return;
    let cancelled = false;

    async function renderPdf() {
      setLoading(true);
      setErrorMsg('');
      setPdfMeta(null);
      if (pdfPagesRef.current) pdfPagesRef.current.innerHTML = '';

      try {
        const [pdfjsLib, workerMod] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        ]);
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;

        const loadingTask = pdfjsLib.getDocument({ url: embedUrl });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        const total = pdf.numPages;
        setPdfMeta({ current: 0, total });

        const containerWidth = Math.max(280, Math.min(820, (pdfPagesRef.current?.clientWidth || 720) - 24));
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        for (let pageNum = 1; pageNum <= total; pageNum++) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = containerWidth / baseViewport.width;
          const viewport = page.getViewport({ scale: fitScale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          canvas.className = 'block mx-auto bg-white shadow-sm rounded border border-slate-200 max-w-full h-auto';

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          if (pdfPagesRef.current) {
            pdfPagesRef.current.appendChild(canvas);
          }

          await page.render({ canvasContext: ctx, viewport, canvas }).promise;
          if (!cancelled) {
            setPdfMeta({ current: pageNum, total });
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar este PDF directamente en el lector.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void renderPdf();
    return () => {
      cancelled = true;
    };
  }, [mode, embedUrl]);

  // Convertir DOCX en el navegador con mammoth y sanitizar antes de insertar
  useEffect(() => {
    if (mode !== 'docx') return;
    let cancelled = false;

    async function renderDocx() {
      setLoading(true);
      setErrorMsg('');
      if (docxHostRef.current) docxHostRef.current.innerHTML = '';

      try {
        const res = await fetch(embedUrl);
        if (!res.ok) throw new Error(`No se pudo descargar el documento (${res.status}).`);
        const arrayBuffer = await res.arrayBuffer();
        if (cancelled) return;

        // Cargar bundle navegador de mammoth para Vite
        const mammothMod = await import('mammoth/mammoth.browser.min.js');
        const mammoth = (mammothMod.default || mammothMod) as {
          convertToHtml: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
        };
        const result = await mammoth.convertToHtml({ arrayBuffer });
        if (cancelled || !docxHostRef.current) return;

        await safeSetSanitizedHtml(docxHostRef.current, result.value || '<p>Documento vacío.</p>');
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'No se pudo abrir este archivo Word en el navegador.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void renderDocx();
    return () => {
      cancelled = true;
    };
  }, [mode, embedUrl]);

  if (mode === 'image') {
    return (
      <div className="p-4 flex items-center justify-center min-h-[55dvh]">
        <img
          src={embedUrl}
          alt={resource.titulo}
          draggable={false}
          className="max-w-full max-h-[75dvh] object-contain rounded-lg shadow"
        />
      </div>
    );
  }

  if (mode === 'pdf') {
    return (
      <div className="p-3 sm:p-5 space-y-3 min-h-[60dvh]">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-4 text-xs font-semibold text-[#0F3D7A]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>
              {pdfMeta && pdfMeta.total > 0
                ? `Cargando documento (${pdfMeta.current} de ${pdfMeta.total} páginas)…`
                : 'Abriendo documento PDF…'}
            </span>
          </div>
        )}
        {errorMsg ? (
          <div className="bg-white border border-[#CFE0F5] rounded-xl p-6 text-center space-y-3 max-w-md mx-auto my-6">
            <p className="text-sm text-[#334155]">
              Este enlace PDF no permitió carga directa en el lector protegido ({errorMsg}).
            </p>
            {allowExternalFallback && (
              <a
                href={resource.url_recurso}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold"
              >
                Abrir documento en nueva pestaña <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : (
          <div ref={pdfPagesRef} className="space-y-4" />
        )}
      </div>
    );
  }

  if (mode === 'docx') {
    return (
      <div className="p-3 sm:p-6 min-h-[60dvh]">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-[#0F3D7A]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Preparando documento Word para lectura segura…</span>
          </div>
        )}
        {errorMsg ? (
          <div className="bg-white border border-[#CFE0F5] rounded-xl p-6 text-center space-y-3 max-w-md mx-auto my-6">
            <p className="text-sm text-[#334155]">{errorMsg}</p>
            {allowExternalFallback && (
              <a
                href={resource.url_recurso}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F3D7A] text-white text-xs font-semibold"
              >
                Descargar archivo Word <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        ) : (
          <div
            ref={docxHostRef}
            className="pp-docx-view max-w-3xl mx-auto bg-white rounded-xl border border-[#DCE7F5] shadow-sm p-5 sm:p-8 text-sm text-[#0F172A] leading-relaxed"
          />
        )}
      </div>
    );
  }

  return (
    <div className="relative min-h-[68dvh] bg-white">
      <iframe
        title={resource.titulo}
        src={embedUrl}
        className="w-full h-[72dvh] border-0"
      />
      {allowExternalFallback && (
        <div className="px-4 py-2 border-t border-[#E6EEF9] bg-[#F4F8FD] flex items-center justify-between gap-2 text-xs text-[#475569]">
          <span>Si el sitio externo bloquea la vista integrada, puedes abrirlo aparte:</span>
          <a
            href={resource.url_recurso}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0F3D7A] hover:underline shrink-0"
          >
            Abrir enlace <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};
