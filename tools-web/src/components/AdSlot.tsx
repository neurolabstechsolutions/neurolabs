import { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT } from '../data/toolsCatalog';

interface AdSlotProps {
  slotId?: string;
  compact?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Espacio reservado 728x90 para Google AdSense con CLS = 0, limpio y sin ruido visual.
 */
export function AdSlot({ slotId, compact = false }: AdSlotProps) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!slotId || pushedRef.current || typeof window === 'undefined') return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // AdSense pendiente o bloqueado
    }
  }, [slotId]);

  return (
    <aside
      aria-label="Publicidad"
      className={`mx-auto w-full max-w-[728px] ${compact ? 'min-h-[90px]' : 'min-h-[100px]'} flex flex-col items-center justify-center`}
    >
      {slotId ? (
        <ins
          className="adsbygoogle block w-full"
          style={{ display: 'block' }}
          data-ad-client={ADSENSE_CLIENT}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      ) : (
        <div className="flex h-[90px] w-full items-center justify-center rounded-lg border border-[#E6E8EF] bg-white/80 px-4 text-center text-xs text-[#6B7280]">
          <span>Publicidad · Espacio optimizado 728×90 ({ADSENSE_CLIENT})</span>
        </div>
      )}
    </aside>
  );
}
