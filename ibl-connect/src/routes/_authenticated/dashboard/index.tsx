import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BookOpen, GraduationCap, Wallet, CheckCircle2, Clock, ArrowRight, Video, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: ResumenPage,
});

type Program = { id: string; slug: string; name: string; description: string | null };

// Formateador de Peso Colombiano (COP) sin decimales
const formatCOP = (val: number) => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);
};

function ResumenPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [programId, setProgramId] = useState<string | null>(null);
  const [campusName, setCampusName] = useState<string | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [currentProgram, setCurrentProgram] = useState<Program | null>(null);
  const [stats, setStats] = useState({ total: 0, aprobadas: 0, pendientesPago: 0, deuda: 0 });
  const [saving, setSaving] = useState(false);
  const [upcomingClasses, setUpcomingClasses] = useState<any[]>([]);
  const [activeEvaluations, setActiveEvaluations] = useState<any[]>([]);

  async function load() {
    if (!user) return;
    setLoading(true);
    const [profileRes, programsRes] = await Promise.all([
      supabase.from("profiles").select("program_id, campus_id, campuses(name)").eq("user_id", user.id).maybeSingle(),
      supabase.from("programs").select("id, slug, name, description").order("name"),
    ]);
    setPrograms(programsRes.data ?? []);
    const pid = profileRes.data?.program_id ?? null;
    const campus = (profileRes.data as any)?.campuses?.name ?? null;
    
    setProgramId(pid);
    setCampusName(campus);

    if (pid) {
      const program = programsRes.data?.find((p) => p.id === pid) ?? null;
      setCurrentProgram(program);
      
      const [enrollmentsRes, actsRes, resourcesRes, subsRes, viewsRes, schedRes, evalsRes] = await Promise.all([
        supabase
          .from("enrollments")
          .select("id, academic_status, payment_status, subject:subjects(id, unit_price)")
          .eq("user_id", user.id),
        supabase.from("unit_activities").select("id, subject_units!inner(subject_id)"),
        supabase.from("unit_resources").select("id, subject_units!inner(subject_id)"),
        supabase.from("activity_submissions").select("activity_id").eq("user_id", user.id),
        supabase.from("user_resource_views").select("resource_id").eq("user_id", user.id),
        supabase.from("class_schedules").select("*, subject:subjects(name)").eq("program_id", pid),
        supabase.from("institutional_evaluations").select("*").eq("is_active", true)
      ]);

      const enr = enrollmentsRes.data || [];
      const completedTasks = new Set(subsRes.data?.map((s: any) => s.activity_id) || []);
      const completedViews = new Set(viewsRes.data?.map((v: any) => v.resource_id) || []);

      const subjectProgress: Record<string, { total: number; completed: number }> = {};

      actsRes.data?.forEach((act: any) => {
        const subjId = act.subject_units?.subject_id;
        if (!subjId) return;
        if (!subjectProgress[subjId]) subjectProgress[subjId] = { total: 0, completed: 0 };
        subjectProgress[subjId].total += 1;
        if (completedTasks.has(act.id)) {
          subjectProgress[subjId].completed += 1;
        }
      });

      resourcesRes.data?.forEach((res: any) => {
        const subjId = res.subject_units?.subject_id;
        if (!subjId) return;
        if (!subjectProgress[subjId]) subjectProgress[subjId] = { total: 0, completed: 0 };
        subjectProgress[subjId].total += 1;
        if (completedViews.has(res.id)) {
          subjectProgress[subjId].completed += 1;
        }
      });

      const total = enr.length;
      let aprobadas = 0;
      
      enr.forEach((e: any) => {
        const subjId = e.subject?.id || "";
        const prog = subjectProgress[subjId] || { total: 0, completed: 0 };
        const percent = prog.total > 0 ? Math.min(100, Math.round((prog.completed / prog.total) * 100)) : 0;
        
        let status = e.academic_status;
        if (status === "aprobada" && percent < 100) {
          status = "cursando";
        }
        
        if (status === "aprobada") {
          aprobadas += 1;
        }
      });

      const pendientes = enr.filter((e) => e.payment_status === "pendiente") ?? [];
      const deuda = pendientes.reduce((sum, e: any) => sum + Number(e.subject?.unit_price ?? 0), 0);
      setStats({ total, aprobadas, pendientesPago: pendientes.length, deuda });

      setUpcomingClasses(schedRes.data || []);
      const activeEvals = (evalsRes.data || []).filter((e: any) => new Date(e.end_date + "T23:59:59") >= new Date());
      setActiveEvaluations(activeEvals);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function selectProgram(id: string) {
    if (!user) return;
    setSaving(true);
    // upsert profile (insert if missing)
    const { error } = await supabase
      .from("profiles")
      .upsert({ user_id: user.id, program_id: id }, { onConflict: "user_id" });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Programa asignado. Materias matriculadas.");
    void load();
  }

  const displayName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "Estudiante";

  if (loading) return <p className="text-sm text-muted-foreground animate-pulse">Cargando...</p>;

  if (!programId) {
    return (
      <div className="py-12 animate-in fade-in slide-in-from-bottom-4 duration-500 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center text-center max-w-lg bg-background border border-border/60 rounded-2xl p-10 shadow-lg shadow-gold/5">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-gold/10 text-gold mb-6 ring-1 ring-gold/20 shadow-inner">
            <Clock className="h-10 w-10" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-primary mb-4">
            ¡Hola, {displayName}!
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed mb-8">
            Tu cuenta ha sido creada exitosamente. Actualmente, tu perfil está en proceso de validación por parte de la Dirección Académica.
            <br /><br />
            Pronto serás matriculado en tu programa correspondiente y este panel se habilitará automáticamente con todas tus materias y recursos.
          </p>
          <Button disabled variant="outline" className="w-full bg-muted/50">
            Esperando asignación de programa...
          </Button>
        </div>
      </div>
    );
  }

  const progreso = stats.total ? Math.round((stats.aprobadas / stats.total) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Programa actual</p>
        <h1 className="font-display text-3xl font-bold text-primary">{currentProgram?.name}</h1>
        <p className="mt-2 text-muted-foreground">
          Hola, {displayName}. Este es el estado de tu carrera.
          {campusName && (
            <> · Sede: <span className="font-semibold text-foreground">{campusName}</span></>
          )}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard icon={BookOpen} label="Materias" value={stats.total} />
        <StatCard icon={CheckCircle2} label="Aprobadas" value={stats.aprobadas} />
        <StatCard icon={Clock} label="Pagos pendientes" value={stats.pendientesPago} />
        <StatCard icon={Wallet} label="Saldo por pagar" value={formatCOP(stats.deuda)} />
      </div>

      {activeEvaluations.length > 0 && (
        <div className="space-y-4">
          {activeEvaluations.map(ev => (
            <Card key={ev.id} className="border-rose-200 bg-rose-50 shadow-sm">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-rose-100 text-rose-600 rounded-lg shrink-0">
                    <Target className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-rose-800">{ev.title}</h3>
                    <p className="text-sm text-rose-600/80">{ev.description || "Por favor, completa esta autoevaluación institucional antes de la fecha límite."}</p>
                    <p className="text-xs font-bold text-rose-500 mt-1">Cierra: {ev.end_date}</p>
                  </div>
                </div>
                <Button className="bg-rose-600 hover:bg-rose-700 text-white font-bold shrink-0">
                  Completar Evaluación
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {upcomingClasses.length > 0 && (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Video className="h-5 w-5 text-indigo-500" /> Clases Sincrónicas Programadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingClasses.map(cls => (
                <div key={cls.id} className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/50 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black uppercase tracking-wider text-indigo-600 bg-indigo-100 px-2 py-1 rounded-md">{cls.day_of_week}</span>
                      <span className="text-xs font-bold text-slate-500">{cls.start_time.slice(0,5)} - {cls.end_time.slice(0,5)}</span>
                    </div>
                    <h4 className="font-bold text-slate-800">{cls.subject?.name}</h4>
                  </div>
                  {cls.meeting_url && (
                    <a href={cls.meeting_url} target="_blank" rel="noreferrer" className="mt-4 block w-full text-center py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-colors">
                      Unirse a la Clase
                    </a>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Avance académico</CardTitle>
          <CardDescription>{stats.aprobadas} de {stats.total} materias aprobadas</CardDescription>
        </CardHeader>
        <CardContent>
          <Progress value={progreso} />
          <p className="mt-2 text-sm text-muted-foreground">{progreso}% completado</p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <LinkCard to="/dashboard/materias" icon={BookOpen} title="Mis materias" desc="Consulta y administra tus materias." />
        <LinkCard to="/dashboard/calificaciones" icon={GraduationCap} title="Calificaciones" desc="Revisa tus notas por materia." />
        <LinkCard to="/dashboard/pagos" icon={Wallet} title="Pagos" desc="Realiza pagos y descarga recibos." />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string | number }) {
  return (
    <Card className="border-border/60">
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function LinkCard({ to, icon: Icon, title, desc }: { to: string; icon: any; title: string; desc: string }) {
  return (
    <Link to={to} className="group">
      <Card className="h-full border-border/60 transition-colors group-hover:border-primary/50">
        <CardHeader>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold/15 text-gold">
            <Icon className="h-5 w-5" />
          </div>
          <CardTitle className="mt-3">{title}</CardTitle>
          <CardDescription>{desc}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  );
}
