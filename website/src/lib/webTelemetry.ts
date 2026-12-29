import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const TELEMETRY_ENDPOINT =
  import.meta.env.VITE_TELEMETRY_URL ||
  "https://api.neurolabsolutions.org/public/web-hit";

const SITE_ID = "neurolabs-web";

export function getCapturedUtms(): { utmSource: string; utmMedium: string; utmCampaign: string } {
  if (typeof window === "undefined") return { utmSource: "", utmMedium: "", utmCampaign: "" };
  try {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("utm_source") || "";
    const m = params.get("utm_medium") || "";
    const c = params.get("utm_campaign") || "";
    if (s || m || c) {
      const payload = { utmSource: s, utmMedium: m, utmCampaign: c };
      sessionStorage.setItem("nl_utm", JSON.stringify(payload));
      return payload;
    }
    const saved = sessionStorage.getItem("nl_utm");
    if (saved) return JSON.parse(saved);
  } catch {
    // ignorar errores de storage
  }
  return { utmSource: "", utmMedium: "", utmCampaign: "" };
}

function shouldTrackHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host !== "localhost" && host !== "127.0.0.1";
}

/**
 * Envía un evento ligero y no bloqueante hacia Cloudflare Worker para medir
 * visitas y señales de demanda comercial en el cPanel SaaS.
 */
export function sendWebTelemetry(
  evento: string,
  ruta?: string
): void {
  if (!shouldTrackHost()) return;

  const utms = getCapturedUtms();
  const payload = JSON.stringify({
    siteId: SITE_ID,
    ruta: ruta || window.location.pathname || "/",
    evento,
    referrer: document.referrer || "",
    ...utms,
  });

  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
      if (navigator.sendBeacon(TELEMETRY_ENDPOINT, blob)) return;
    }
    fetch(TELEMETRY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: payload,
      keepalive: true,
      mode: "cors",
    }).catch(() => {});
  } catch {
    // La telemetría nunca debe afectar la experiencia del visitante
  }
}

function classifyClickTarget(el: HTMLElement | null): string | null {
  if (!el) return null;
  const interactive = el.closest("a, button") as HTMLElement | null;
  if (!interactive) return null;

  const explicit = interactive.getAttribute("data-track");
  if (explicit) return explicit;

  const href = (interactive.getAttribute("href") || "").toLowerCase();
  const id = (interactive.id || "").toLowerCase();
  const text = (interactive.textContent || "").trim().toLowerCase();

  if (href.includes("wa.me") || href.includes("whatsapp") || text.includes("whatsapp")) {
    return "cta:whatsapp";
  }
  if (href.startsWith("mailto:") || href.startsWith("tel:")) {
    return "cta:contacto_directo";
  }
  if (id.includes("hero-cta") || text.includes("ver nuestros agentes")) {
    return "cta:ver_agentes";
  }
  if (
    text.includes("demo") ||
    text.includes("cotiz") ||
    text.includes("agendar") ||
    text.includes("solicitar") ||
    text.includes("empezar") ||
    text.includes("contratar") ||
    text.includes("hablar")
  ) {
    return "cta:solicitar_demo";
  }
  if (href.includes("/portfolio") || text.includes("portafolio")) {
    return "cta:portafolio";
  }
  if (interactive.getAttribute("aria-label")?.toLowerCase().includes("chat") || text.includes("asistente")) {
    return "cta:chat_ia";
  }

  return null;
}

export function WebDemandTracker() {
  const location = useLocation();
  const lastViewRef = useRef<{ path: string; ts: number }>({ path: "", ts: 0 });

  useEffect(() => {
    const path = location.pathname || "/";
    const now = Date.now();
    if (lastViewRef.current.path === path && now - lastViewRef.current.ts < 1500) {
      return;
    }
    lastViewRef.current = { path, ts: now };
    sendWebTelemetry("pageview", path);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      const eventName = classifyClickTarget(target);
      if (eventName) {
        sendWebTelemetry(eventName, window.location.pathname || "/");
      }
    };
    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
