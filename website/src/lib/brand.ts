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
  emails: {
    general: "contacto@neurolabsolutions.org",
    sales: "ventas@neurolabsolutions.org",
    marketing: "marketing@neurolabsolutions.org",
    support: "soporte@neurolabsolutions.org",
    admin: "admin@neurolabsolutions.org",
    richard: "richard@neurolabsolutions.org",
    jafet: "jafet@neurolabsolutions.org",
  },
  whatsappNumber: "573001234567",
  urls: {
    contabilidad: "https://contabilidad.neurolabsolutions.org/",
    sgdea: "https://sgdea.neurolabsolutions.org/",
    cultura: "https://cultura.neurolabsolutions.org/",
    ibl: "https://ibl.neurolabsolutions.org/",
    puntajePerfecto: "https://puntajeperfecto.neurolabsolutions.org/",
    tools: "https://tools.neurolabsolutions.org/",
  },
} as const;

export function getMailtoUrl(email: string, subject?: string, body?: string): string {
  const parts: string[] = [];
  if (subject) parts.push(`subject=${encodeURIComponent(subject)}`);
  if (body) parts.push(`body=${encodeURIComponent(body)}`);
  return parts.length > 0 ? `mailto:${email}?${parts.join("&")}` : `mailto:${email}`;
}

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
