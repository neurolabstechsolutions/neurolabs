import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { SITE_ORIGIN, resolveSeoForPath } from "@/lib/seoRoutes";

function upsertMeta(attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export const RouteSeoSync = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = resolveSeoForPath(pathname);
    const canonicalUrl = `${SITE_ORIGIN}${meta.path === "/" ? "/" : meta.path}`;

    document.title = meta.title;
    upsertMeta("name", "description", meta.description);
    upsertMeta("name", "robots", meta.noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    if (meta.keywords) {
      upsertMeta("name", "keywords", meta.keywords);
    }

    upsertCanonical(canonicalUrl);
    upsertMeta("property", "og:title", meta.title);
    upsertMeta("property", "og:description", meta.description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("name", "twitter:title", meta.title);
    upsertMeta("name", "twitter:description", meta.description);
  }, [pathname]);

  return null;
};
