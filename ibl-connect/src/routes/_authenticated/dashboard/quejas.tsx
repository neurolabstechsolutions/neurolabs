import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import {
  MessageSquareWarning, Plus, Clock, CheckCircle2,
  XCircle, Search, AlertCircle, MessageSquare, ChevronDown, ChevronUp, Send
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/dashboard/quejas")({
  component: QuejasPage,
});

type Complaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  academica: "Académica",
  administrativa: "Administrativa",
  financiera: "Financiera",
  convivencia: "Convivencia",
  general: "General",
};

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; cls: string }> = {
  pendiente: { label: "Pendiente", icon: Clock, cls: "bg-amber-100 text-amber-700 border-amber-200" },
  en_revision: { label: "En Revisión", icon: AlertCircle, cls: "bg-blue-100 text-blue-700 border-blue-200" },
  resuelta: { label: "Resuelta", icon: CheckCircle2, cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  cerrada: { label: "Cerrada", icon: XCircle, cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

function QuejasPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("complaints")
      .select("id, title, description, category, status, admin_response, created_at, updated_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) toast.error(error.message);
    setComplaints(data ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, [user?.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      return toast.error("Por favor completa el título y la descripción.");
    }
    setSubmitting(true);
    const { error } = await (supabase as any).from("complaints").insert({
      user_id: user!.id,
      title: title.trim(),
      description: description.trim(),
      category,
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("¡Tu queja o reclamo fue enviado exitosamente!");
    setOpenModal(false);
    setTitle(""); setDescription(""); setCategory("general");
    void load();
  }

  const filtered = complaints.filter((c) =>
    !q.trim() ||
    c.title.toLowerCase().includes(q.toLowerCase()) ||
    c.description.toLowerCase().includes(q.toLowerCase())
  );

  const pendingCount = complaints.filter((c) => c.status === "pendiente").length;
  const resolvedCount = complaints.filter((c) => c.status === "resuelta").length;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-900 via-rose-800 to-orange-900 p-8 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 backdrop-blur border border-white/10">
              <MessageSquareWarning className="h-7 w-7 text-orange-300" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-rose-200">Portal del Estudiante</p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight">Quejas y Reclamos</h1>
              <p className="text-rose-200 text-sm mt-0.5">Tus solicitudes son atendidas por la Secretaría Académica</p>
            </div>
          </div>
          <Button
            onClick={() => setOpenModal(true)}
            className="bg-white text-rose-800 hover:bg-rose-50 font-bold gap-2 shadow-lg shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" /> Nueva Queja / Reclamo
          </Button>
        </div>
        {/* Stats mini */}
        <div className="relative z-10 grid grid-cols-3 gap-3 mt-6">
          {[
            { label: "Total enviadas", value: complaints.length },
            { label: "Pendientes", value: pendingCount },
            { label: "Resueltas", value: resolvedCount },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/10 backdrop-blur rounded-xl p-3 text-center border border-white/10">
              <p className="text-2xl font-black text-white">{value}</p>
              <p className="text-[10px] font-semibold text-rose-200 uppercase tracking-wide">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por título o descripción..." className="pl-9" />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex h-[30vh] flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">Cargando solicitudes...</p>
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed border-border/60">
          <CardContent className="py-16 flex flex-col items-center justify-center gap-3 text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
            <p className="font-semibold text-muted-foreground">
              {q ? "No se encontraron solicitudes con ese término." : "No has enviado quejas o reclamos aún."}
            </p>
            {!q && (
              <Button onClick={() => setOpenModal(true)} variant="outline" className="gap-2 mt-2">
                <Plus className="h-4 w-4" /> Crear primera solicitud
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const statusCfg = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.pendiente;
            const StatusIcon = statusCfg.icon;
            const isExpanded = expandedId === c.id;

            return (
              <Card key={c.id} className="border border-border/60 shadow-sm overflow-hidden">
                <div
                  className="flex items-center justify-between gap-4 p-5 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : c.id)}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${statusCfg.cls}`}>
                      <StatusIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-foreground truncate">{c.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <Badge className={`text-[10px] border ${statusCfg.cls}`}>{statusCfg.label}</Badge>
                        <Badge variant="outline" className="text-[10px]">{CATEGORY_LABELS[c.category] ?? c.category}</Badge>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(c.created_at).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" })}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" /> : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />}
                </div>

                {isExpanded && (
                  <div className="border-t border-border/40 p-5 space-y-4 bg-muted/20">
                    <div>
                      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">Tu solicitud</p>
                      <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{c.description}</p>
                    </div>
                    {c.admin_response && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <p className="text-xs font-bold text-emerald-800 uppercase tracking-wide">Respuesta de Secretaría Académica</p>
                        </div>
                        <p className="text-sm text-emerald-900 leading-relaxed whitespace-pre-wrap">{c.admin_response}</p>
                      </div>
                    )}
                    {!c.admin_response && c.status === "pendiente" && (
                      <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> En espera de revisión por la Secretaría Académica.
                      </p>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal crear queja */}
      <Dialog open={openModal} onOpenChange={setOpenModal}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquareWarning className="h-5 w-5 text-rose-600" />
                Nueva Queja o Reclamo
              </DialogTitle>
              <DialogDescription>
                Tu solicitud será atendida por la Secretaría Académica del Instituto.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Asunto / Título *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej: Inconformidad con calificación del módulo..."
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoría *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="academica">📚 Académica</SelectItem>
                    <SelectItem value="administrativa">🏛️ Administrativa</SelectItem>
                    <SelectItem value="financiera">💳 Financiera</SelectItem>
                    <SelectItem value="convivencia">🤝 Convivencia</SelectItem>
                    <SelectItem value="general">📋 General</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción detallada *</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe la situación de forma clara y respetuosa..."
                  rows={5}
                  required
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancelar</Button>
              <Button type="submit" disabled={submitting} className="bg-rose-600 hover:bg-rose-700 text-white gap-2">
                <Send className="h-4 w-4" />
                {submitting ? "Enviando..." : "Enviar Solicitud"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
