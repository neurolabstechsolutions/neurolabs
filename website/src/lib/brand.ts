/**
 * Constantes institucionales centralizadas para NeuroLabs Tech Solutions S.A.S.
 * Actualiza WHATSAPP_NUMBER aquí para reflejarlo en toda la landing page.
 */
export const BRAND = {
  name: "NeuroLabs Tech",
  legalName: "NeuroLabs Tech Solutions S.A.S.",
  tagline: "Solutions SAS",
  location: "Sitionuevo, Magdalena · Colombia",
  email: "contacto@neurolabsolutions.org",
  whatsappNumber: "573001234567",
} as const;

export function getWhatsAppUrl(message: string): string {
  return `https://wa.me/${BRAND.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function trackLandingEvent(
  eventName: string,
  category: string,
  label: string
): void {
  if (typeof window === "undefined") return;
  const w = window as Window & { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === "function") {
    w.gtag("event", eventName, {
      event_category: category,
      event_label: label,
      value: 1,
    });
  }
}
