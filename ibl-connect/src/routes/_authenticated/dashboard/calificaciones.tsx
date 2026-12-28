import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { GraduationCap, Save, TrendingUp, Award, Target, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/dashboard/calificaciones")({
  component: CalificacionesPage,
});

type Row = {
  id: string;
  academic_status: "pendiente" | "cursando" | "aprobada" | "reprobada";
  grade: number | null;
  subject: { id: string; code: string; name: string; sort_order: number; credits: number | null } | null;
};

function gradeColor(g: number | null) {
  if (g === null) return "text-muted-foreground";
  if (g === 5.0) return "text-amber-500 dark:text-amber-400";
  if (g >= 4.0) return "text-emerald-600 dark:text-emerald-400";
  if (g >= 3.0) return "text-yellow-600 dark:text-yellow-500";
  return "text-destructive";
}

function gradeLabel(g: number | null) {
  if (g === null) return "Sin calificar";
  if (g === 5.0) return "⭐ Excelente";
  if (g >= 4.0) return "✅ Bueno";
  if (g >= 3.0) return "🟡 Aceptable";
  return "❌ Insuficiente";
}

function CalificacionesPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProgram, setHasProgram] = useState(true);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data: profile } = await supabase.from("profiles").select("program_id").eq("user_id", user.id).maybeSingle();
    if (!profile?.program_id) { setHasProgram(false); setLoading(false); return; }
    setHasProgram(true);
    const { data, error } = await supabase
      .from("enrollments")
      .select("id, academic_status, grade, subject:subjects(id, code, name, sort_order, credits)")
      .eq("user_id", user.id);
    if (error) toast.error(error.message);
    const sorted = (data as unknown as Row[] ?? []).sort((a, b) => (a.subject?.sort_order ?? 0) - (b.subject?.sort_order ?? 0));
    setRows(sorted);
    setLoading(false);
  }

  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const stats = useMemo(() => {
    const graded = rows.filter((r) => r.grade !== null);
    const aprobadas = graded.filter((r) => Number(r.grade) >= 3).length;
    
    let totalCredits = 0;
    let sumWeightedGrades = 0;
    graded.forEach(r => {
      const cred = r.subject?.credits || 3;
      totalCredits += cred;
      sumWeightedGrades += Number(r.grade) * cred;
    });
    
    const promedio = totalCredits > 0 ? sumWeightedGrades / totalCredits : null;
    const mejor = graded.length ? Math.max(...graded.map((r) => Number(r.grade))) : null;
    return { total: rows.length, graded: graded.length, aprobadas, promedio, mejor };
  }, [rows]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter((r) =>
      r.subject?.name.toLowerCase().includes(t) || r.subject?.code.toLowerCase().includes(t),
    );
  }, [rows, q]);

  function openEdit(r: Row) {
    setEditing(r);
    setDraft(r.grade !== null ? String(r.grade) : "");
  }

  async function save() {
    if (!editing) return;
    const n = Number(draft);
    if (Number.isNaN(n) || n < 0 || n > 5) return toast.error("Nota debe estar entre 0 y 5");
    const academic_status = n >= 3 ? "aprobada" : "reprobada";
    setBusy(true);
    const { error } = await supabase.from("enrollments").update({ grade: n, academic_status }).eq("id", editing.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Nota guardada");
    setRows((r) => r.map((x) => (x.id === editing.id ? { ...x, grade: n, academic_status } : x)));
    setEditing(null);
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando calificaciones...</p>;
  if (!hasProgram) {
    return (
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Aún no has elegido un programa</CardTitle>
          <CardDescription>Selecciona un programa en el resumen.</CardDescription>
        </CardHeader>
        <CardContent><Button asChild><Link to="/dashboard">Ir al resumen</Link></Button></CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Boletín académico</p>
        <h1 className="font-display text-3xl font-bold text-primary">Calificaciones</h1>
        <p className="mt-1 text-sm text-muted-foreground">Escala 0.0 — 5.0 · Aprueba con nota ≥ 3.0</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <KPI icon={TrendingUp} label="Promedio ponderado" value={stats.promedio !== null ? stats.promedio.toFixed(2) : "—"} accent />
        <KPI icon={Award} label="Mejor nota" value={stats.mejor !== null ? stats.mejor.toFixed(1) : "—"} />
        <KPI icon={Target} label="Aprobadas" value={`${stats.aprobadas} / ${stats.total}`} />
        <KPI icon={GraduationCap} label="Calificadas" value={`${stats.graded} / ${stats.total}`} />
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Detalle por materia</CardTitle>
            <CardDescription>Haz clic en una materia para registrar o editar su nota.</CardDescription>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar materia..." className="pl-9" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {filtered.map((r) => {
            const g = r.grade !== null ? Number(r.grade) : null;
            const pct = g !== null ? (g / 5) * 100 : 0;
            return (
              <button
                key={r.id}
                onClick={() => openEdit(r)}
                className="group flex w-full items-center gap-4 rounded-lg border border-border/60 p-4 text-left transition-all hover:border-primary/50 hover:bg-muted/30"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-display text-sm font-bold text-primary">
                  {r.subject?.code.slice(-3)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground group-hover:text-primary">{r.subject?.name}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono">{r.subject?.code}</span>
                    <span>·</span>
                    <span>{r.subject?.credits ?? 3} créditos</span>
                    <span>·</span>
                    <span className="capitalize">{r.academic_status}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full transition-all ${g === null ? "bg-muted" : g >= 3 ? "bg-primary" : "bg-destructive"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-display text-3xl font-bold ${gradeColor(g)}`}>
                    {g !== null ? g.toFixed(1) : "—"}
                  </p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{gradeLabel(g)}</p>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Sin resultados.</p>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-gold" /> Registrar nota</DialogTitle>
            <DialogDescription>{editing?.subject?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Nota actual</p>
              <p className={`font-display text-4xl font-bold ${gradeColor(editing?.grade ?? null)}`}>
                {editing?.grade !== null && editing?.grade !== undefined ? Number(editing.grade).toFixed(1) : "—"}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="g">Nueva nota (0.0 — 5.0)</Label>
              <Input id="g" type="number" min={0} max={5} step="0.1" value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
              {draft && !Number.isNaN(Number(draft)) && (
                <p className="text-xs text-muted-foreground">
                  {Number(draft) >= 3 ? "✓ Aprobará la materia" : "✗ Reprobará la materia"} · {gradeLabel(Number(draft))}
                </p>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[1.5, 2.5, 3.0, 4.0, 5.0].map((v) => (
                <Button key={v} variant="outline" size="sm" onClick={() => setDraft(String(v))}>{v.toFixed(1)}</Button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button onClick={save} disabled={busy} className="bg-gold-gradient text-gold-foreground hover:opacity-95">
              <Save className="h-4 w-4" /> Guardar nota
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KPI({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; accent?: boolean }) {
  return (
    <Card className={accent ? "border-primary/30 bg-primary/5" : "border-border/60"}>
      <CardContent className="flex items-center gap-3 p-5">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${accent ? "bg-primary text-primary-foreground" : "bg-muted text-primary"}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="font-display text-2xl font-semibold text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

declare global {
  // local placeholder so TS doesn't complain about Icon prop type unions
}
