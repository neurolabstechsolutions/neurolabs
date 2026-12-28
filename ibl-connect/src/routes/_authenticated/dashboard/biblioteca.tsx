import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Library, FileText, Video, Link2, ClipboardList,
  BookOpen, Search, ExternalLink, Download, Filter,
  Sparkles
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard/biblioteca")({
  component: BibliotecaPage,
});

type LibraryResource = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  file_url: string | null;
  external_url: string | null;
  resource_type: string;
  created_at: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  biblia: "Biblia",
  teologia: "Teología",
  ministerio: "Ministerio",
  documentos: "Documentos",
  formularios: "Formularios",
  general: "General",
};

const CATEGORY_COLORS: Record<string, string> = {
  biblia: "bg-amber-100 text-amber-800 border-amber-200",
  teologia: "bg-indigo-100 text-indigo-800 border-indigo-200",
  ministerio: "bg-emerald-100 text-emerald-800 border-emerald-200",
  documentos: "bg-blue-100 text-blue-800 border-blue-200",
  formularios: "bg-purple-100 text-purple-800 border-purple-200",
  general: "bg-slate-100 text-slate-700 border-slate-200",
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  documento: FileText,
  video: Video,
  enlace: Link2,
  formulario: ClipboardList,
};

function BibliotecaPage() {
  const [resources, setResources] = useState<LibraryResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("todas");

  async function load() {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("library_resources")
      .select("id, title, description, category, file_url, external_url, resource_type, created_at")
      .eq("is_public", true)
      .order("created_at", { ascending: false });

    if (error) toast.error(error.message);
    setResources(data ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  const categories = ["todas", ...Array.from(new Set(resources.map((r) => r.category)))];

  const filtered = resources.filter((r) => {
    const matchesQ =
      !q.trim() ||
      r.title.toLowerCase().includes(q.toLowerCase()) ||
      (r.description ?? "").toLowerCase().includes(q.toLowerCase());
    const matchesCat = activeCategory === "todas" || r.category === activeCategory;
    return matchesQ && matchesCat;
  });

  function handleOpen(r: LibraryResource) {
    const url = r.file_url || r.external_url;
    if (url) window.open(url, "_blank");
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-blue-900 p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-8 -left-8 h-32 w-32 rounded-full bg-indigo-400/10 blur-2xl" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur border border-white/10 shadow-inner">
            <Library className="h-7 w-7 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-200">Recursos Institucionales</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Biblioteca Digital</h1>
            <p className="text-indigo-200 text-sm mt-1">
              Documentos, formularios y materiales académicos del Instituto Bíblico
            </p>
          </div>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar recursos por nombre o descripción..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-background border-border/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {cat === "todas" ? "Todas" : CATEGORY_LABELS[cat] ?? cat}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex h-[30vh] flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">Cargando biblioteca...</p>
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed border-border/60">
          <CardContent className="py-16 flex flex-col items-center justify-center gap-3 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground/50" />
            <p className="font-semibold text-muted-foreground">
              {q || activeCategory !== "todas" ? "No se encontraron recursos con ese filtro." : "La biblioteca está vacía por ahora."}
            </p>
            <p className="text-sm text-muted-foreground">Pronto se añadirán materiales académicos.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const Icon = TYPE_ICONS[r.resource_type] ?? FileText;
            const hasLink = !!(r.file_url || r.external_url);
            return (
              <Card
                key={r.id}
                className={`border border-border/60 shadow-sm transition-all duration-200 flex flex-col ${
                  hasLink ? "hover:-translate-y-1 hover:shadow-md hover:border-primary/30 cursor-pointer group" : ""
                }`}
                onClick={() => hasLink && handleOpen(r)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      r.resource_type === "video" ? "bg-rose-100 text-rose-600"
                      : r.resource_type === "enlace" ? "bg-sky-100 text-sky-600"
                      : r.resource_type === "formulario" ? "bg-purple-100 text-purple-600"
                      : "bg-blue-100 text-blue-600"
                    }`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge className={`text-[10px] font-semibold border ${CATEGORY_COLORS[r.category] ?? CATEGORY_COLORS.general}`}>
                      {CATEGORY_LABELS[r.category] ?? r.category}
                    </Badge>
                  </div>
                  <CardTitle className="text-sm font-bold leading-snug mt-2 group-hover:text-primary transition-colors">
                    {r.title}
                  </CardTitle>
                  {r.description && (
                    <CardDescription className="text-xs leading-relaxed line-clamp-2">
                      {r.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="pt-0 mt-auto">
                  {hasLink ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full gap-2 text-xs font-semibold group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-all"
                      onClick={(e) => { e.stopPropagation(); handleOpen(r); }}
                    >
                      {r.resource_type === "documento" || r.file_url ? (
                        <><Download className="h-3.5 w-3.5" /> Descargar</>
                      ) : (
                        <><ExternalLink className="h-3.5 w-3.5" /> Abrir enlace</>
                      )}
                    </Button>
                  ) : (
                    <p className="text-[10px] text-muted-foreground text-center italic">Recurso próximamente disponible</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        {filtered.length} recurso{filtered.length !== 1 ? "s" : ""} disponible{filtered.length !== 1 ? "s" : ""}
        {activeCategory !== "todas" && ` en "${CATEGORY_LABELS[activeCategory] ?? activeCategory}"`}
      </p>
    </div>
  );
}
