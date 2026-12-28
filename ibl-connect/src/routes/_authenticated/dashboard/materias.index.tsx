import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { 
  BookOpen, CheckCircle2, Clock, AlertCircle, XCircle, Search, 
  ChevronRight, ChevronLeft, LayoutGrid, List, Sparkles, Trophy, CalendarDays, GraduationCap, Lock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/dashboard/materias/")({
  component: MateriasPage,
});

type Row = {
  id: string;
  academic_status: "pendiente" | "cursando" | "aprobada" | "reprobada";
  display_status?: "pendiente" | "cursando" | "aprobada" | "reprobada";
  progress?: number;
  payment_status: "pendiente" | "pagado";
  grade: number | null;
  subject: {
    id: string;
    code: string;
    name: string;
    unit_price: number;
    sort_order: number;
    credits: number | null;
    weekly_hours: number | null;
  } | null;
  pending_tasks?: number;
};

const academicLabel: Record<Row["academic_status"], string> = {
  pendiente: "Pendiente",
  cursando: "En curso",
  aprobada: "Aprobada",
  reprobada: "Reprobada",
};

const semesterNames = ["", "Semestre I", "Semestre II", "Semestre III", "Semestre IV", "Semestre V", "Semestre VI"];

function StatusPill({ status }: { status: Row["academic_status"] }) {
  const map = {
    pendiente: { icon: Clock, cls: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800" },
    cursando: { icon: AlertCircle, cls: "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-900" },
    aprobada: { icon: CheckCircle2, cls: "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900" },
    reprobada: { icon: XCircle, cls: "bg-red-50 text-red-600 border-red-100 dark:bg-red-950 dark:text-red-300 dark:border-red-900" },
  } as const;
  const { icon: Icon, cls } = map[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide transition-all ${cls}`}>
      <Icon className="h-3 w-3" /> {academicLabel[status]}
    </span>
  );
}

export function getSubjectSemester(sortOrder: number, slug?: string): number {
  if (slug === "teologia-basica") {
    // 18 subjects: 3 semesters, 6 subjects each
    return Math.ceil(sortOrder / 6);
  } else if (slug === "ministerial") {
    // 16 subjects: 4 semesters, 4 subjects each
    return Math.ceil(sortOrder / 4);
  } else if (slug === "profundizacion") {
    // 14 subjects: 4 semesters
    if (sortOrder <= 4) return 1;
    else if (sortOrder <= 8) return 2;
    else if (sortOrder <= 11) return 3;
    return 4;
  } else {
    // Default fallback: 4 subjects per semester
    return Math.ceil(sortOrder / 4);
  }
}

function MateriasPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProgram, setHasProgram] = useState(true);
  const [programInfo, setProgramInfo] = useState<{ slug: string; name: string } | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("todas");
  const [viewMode, setViewMode] = useState<"malla" | "plana">("malla");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(3);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data: profile } = await supabase
      .from("profiles")
      .select("program_id, programs(slug, name)")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!profile?.program_id) {
      setHasProgram(false);
      setLoading(false);
      return;
    }

    setHasProgram(true);
    const prog = profile.programs as unknown as { slug: string; name: string } | null;
    setProgramInfo(prog);

    const [enrollmentsRes, actsRes, resourcesRes, subsRes, viewsRes] = await Promise.all([
      supabase
        .from("enrollments")
        .select("id, academic_status, payment_status, grade, subject:subjects(id, code, name, unit_price, sort_order, credits, weekly_hours)")
        .eq("user_id", user.id),
      supabase.from("unit_activities" as any).select("id, subject_units!inner(subject_id)"),
      supabase.from("unit_resources" as any).select("id, subject_units!inner(subject_id)"),
      supabase.from("activity_submissions" as any).select("activity_id").eq("user_id", user.id),
      supabase.from("user_resource_views" as any).select("resource_id").eq("user_id", user.id)
    ]);

    if (enrollmentsRes.error) toast.error(enrollmentsRes.error.message);

    const completedTasks = new Set(subsRes.data?.map((s: any) => s.activity_id) || []);
    const completedViews = new Set(viewsRes.data?.map((v: any) => v.resource_id) || []);

    const subjectProgress: Record<string, { total: number; completed: number }> = {};
    const subjectTasks: Record<string, number> = {};

    actsRes.data?.forEach((act: any) => {
      const subjId = act.subject_units?.subject_id;
      if (!subjId) return;
      if (!subjectProgress[subjId]) subjectProgress[subjId] = { total: 0, completed: 0 };
      
      subjectProgress[subjId].total += 1;
      if (completedTasks.has(act.id)) {
        subjectProgress[subjId].completed += 1;
      } else {
        subjectTasks[subjId] = (subjectTasks[subjId] || 0) + 1;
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

    const sorted = (enrollmentsRes.data as unknown as Row[] ?? []).sort((a, b) => (a.subject?.sort_order ?? 0) - (b.subject?.sort_order ?? 0));
    const sortedWithTasks = sorted.map(row => {
      const subjId = row.subject?.id || "";
      const prog = subjectProgress[subjId] || { total: 0, completed: 0 };
      const percent = prog.total > 0 ? Math.min(100, Math.round((prog.completed / prog.total) * 100)) : 0;
      
      let status = row.academic_status;
      if (status === "aprobada" && percent < 100) {
        status = "cursando";
      }

      return {
        ...row,
        progress: percent,
        display_status: status,
        pending_tasks: row.subject ? (subjectTasks[row.subject.id] || 0) : 0
      };
    });

    setRows(sortedWithTasks);
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Reset pagination to page 1 on filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [q, tab]);

  // Filter rows to only display Semestre I subjects for verification
  const firstSemesterRows = useMemo(() => {
    if (!programInfo) return rows;
    const slug = programInfo.slug;
    return rows.filter((r) => {
      if (!r.subject) return false;
      return getSubjectSemester(r.subject.sort_order, slug) === 1;
    });
  }, [rows, programInfo]);

  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase();
    let base = firstSemesterRows;
    if (tab !== "todas") base = firstSemesterRows.filter((r) => (r.display_status || r.academic_status) === tab);
    if (!text) return base;
    return base.filter((r) =>
      r.subject?.name.toLowerCase().includes(text) || r.subject?.code.toLowerCase().includes(text),
    );
  }, [firstSemesterRows, q, tab]);

  // Paginated subset of subjects
  const paginatedFiltered = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filtered.slice(startIndex, startIndex + itemsPerPage);
  }, [filtered, currentPage, itemsPerPage]);

  const counts = useMemo(() => ({
    todas: firstSemesterRows.length,
    pendiente: firstSemesterRows.filter((r) => (r.display_status || r.academic_status) === "pendiente").length,
    cursando: firstSemesterRows.filter((r) => (r.display_status || r.academic_status) === "cursando").length,
    aprobada: firstSemesterRows.filter((r) => (r.display_status || r.academic_status) === "aprobada").length,
    reprobada: firstSemesterRows.filter((r) => (r.display_status || r.academic_status) === "reprobada").length,
  }), [firstSemesterRows]);

  const totalCredits = useMemo(() => {
    return firstSemesterRows.reduce((sum, r) => sum + (r.subject?.credits ?? 3), 0);
  }, [firstSemesterRows]);

  const completedCredits = useMemo(() => {
    return firstSemesterRows
      .filter((r) => (r.display_status || r.academic_status) === "aprobada")
      .reduce((sum, r) => sum + (r.subject?.credits ?? 3), 0);
  }, [firstSemesterRows]);

  const progreso = firstSemesterRows.length ? Math.round((counts.aprobada / firstSemesterRows.length) * 100) : 0;

  // Group active paginated subjects by Semester programmatically (only Semester 1 will be included)
  const semestersData = useMemo(() => {
    if (!programInfo) return {};
    const slug = programInfo.slug;
    const semesters: Record<number, Row[]> = {};

    paginatedFiltered.forEach((r) => {
      if (!r.subject) return;
      const sortOrder = r.subject.sort_order;
      const semester = getSubjectSemester(sortOrder, slug);

      if (!semesters[semester]) {
        semesters[semester] = [];
      }
      semesters[semester].push(r);
    });

    return semesters;
  }, [paginatedFiltered, programInfo]);

  // Calculate statistics per semester for visual markers using firstSemesterRows
  const semestersStats = useMemo(() => {
    const stats: Record<number, { total: number; aprobadas: number; progreso: number }> = {};
    if (!programInfo) return stats;
    
    const slug = programInfo.slug;
    const allSemesters: Record<number, Row[]> = {};
    
    firstSemesterRows.forEach((r) => {
      if (!r.subject) return;
      const sortOrder = r.subject.sort_order;
      const semester = getSubjectSemester(sortOrder, slug);

      if (!allSemesters[semester]) allSemesters[semester] = [];
      allSemesters[semester].push(r);
    });

    Object.keys(allSemesters).forEach((semStr) => {
      const sem = Number(semStr);
      const items = allSemesters[sem];
      const total = items.length;
      const aprobadas = items.filter((r) => (r.display_status || r.academic_status) === "aprobada").length;
      stats[sem] = {
        total,
        aprobadas,
        progreso: total ? Math.round((aprobadas / total) * 100) : 0,
      };
    });

    return stats;
  }, [firstSemesterRows, programInfo]);

  if (loading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground animate-pulse">Cargando malla curricular...</p>
      </div>
    );
  }

  if (!hasProgram) {
    return (
      <Card className="border-border/60 max-w-lg mx-auto mt-8 shadow-lg">
        <CardHeader className="text-center">
          <GraduationCap className="h-12 w-12 text-gold mx-auto mb-2 animate-bounce" />
          <CardTitle className="font-display text-xl text-primary">Aún no has seleccionado un programa</CardTitle>
          <CardDescription>Para ver tu plan de estudios y tu malla curricular en semestres, primero selecciona un programa de estudios.</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pb-8">
          <Button asChild className="bg-gold-gradient text-gold-foreground shadow-gold">
            <Link to="/dashboard">Ir al inicio a elegir programa</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Header Area */}
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between bg-card border border-border/40 p-6 rounded-2xl shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-gold">
            <Sparkles className="h-4 w-4 fill-gold/20" />
            <p className="text-xs uppercase tracking-[0.18em] font-semibold text-gold">Plan de estudios oficial</p>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-primary tracking-tight">
            Malla Curricular
          </h1>
          <p className="text-sm text-muted-foreground">
            Programa: <span className="font-semibold text-foreground">{programInfo?.name}</span>
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-6 shrink-0 bg-background/50 p-4 rounded-xl border border-border/40">
          <div className="w-full sm:w-48 space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-muted-foreground">Progreso general</span>
              <span className="text-primary">{progreso}%</span>
            </div>
            <Progress value={progreso} className="h-2" />
            <p className="text-[10px] text-muted-foreground text-right">
              {counts.aprobada} de {rows.length} materias aprobadas
            </p>
          </div>
          <div className="h-px w-full sm:h-8 sm:w-px bg-border/80" />
          <div className="text-center sm:text-left space-y-0.5">
            <p className="text-xs text-muted-foreground font-medium">Créditos aprobados</p>
            <p className="text-2xl font-extrabold text-foreground flex items-baseline justify-center sm:justify-start gap-1">
              {completedCredits} <span className="text-xs text-muted-foreground font-normal">/ {totalCredits}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Control Actions (Search, Filters, View Modes) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between bg-background border border-border/20 p-4 rounded-xl">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-2xl">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              value={q} 
              onChange={(e) => setQ(e.target.value)} 
              placeholder="Buscar materia por nombre o código..." 
              className="pl-9 bg-card" 
            />
          </div>
          <Tabs value={tab} onValueChange={setTab} className="w-full sm:w-auto">
            <TabsList className="bg-muted/80 w-full sm:w-auto grid grid-cols-5 sm:flex">
              <TabsTrigger value="todas" className="text-xs px-3">Todas</TabsTrigger>
              <TabsTrigger value="cursando" className="text-xs px-3">Cursando</TabsTrigger>
              <TabsTrigger value="pendiente" className="text-xs px-3">Pendientes</TabsTrigger>
              <TabsTrigger value="aprobada" className="text-xs px-3">Aprobadas</TabsTrigger>
              <TabsTrigger value="reprobada" className="text-xs px-3 text-red-500 data-[state=active]:bg-red-500 data-[state=active]:text-white">Fallas</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="mt-0" />
          </Tabs>
        </div>

        <div className="flex items-center justify-end gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 border-border/60">
          <span className="text-xs font-semibold text-muted-foreground mr-1">Visualización:</span>
          <Button 
            variant={viewMode === "malla" ? "default" : "outline"} 
            size="sm" 
            onClick={() => setViewMode("malla")}
            className="gap-1.5 text-xs font-medium cursor-pointer"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Malla Curricular
          </Button>
          <Button 
            variant={viewMode === "plana" ? "default" : "outline"} 
            size="sm" 
            onClick={() => setViewMode("plana")}
            className="gap-1.5 text-xs font-medium cursor-pointer"
          >
            <List className="h-3.5 w-3.5" />
            Lista Plana
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === "malla" ? (
        /* SEMESTER GRID VIEW (MALLA CURRICULAR) */
        <div className="space-y-12">
          {Object.keys(semestersData).length === 0 ? (
            <Card className="border-dashed border-border/60">
              <CardContent className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                <LayoutGrid className="h-8 w-8 text-muted-foreground/60" />
                No se encontraron materias que coincidan con la búsqueda o el filtro seleccionado en ningún semestre.
              </CardContent>
            </Card>
          ) : (
            Object.keys(semestersData).sort().map((semStr) => {
              const sem = Number(semStr);
              const subjectsInSem = semestersData[sem] ?? [];
              const stats = semestersStats[sem] || { total: 0, aprobadas: 0, progreso: 0 };
              
              return (
                <div key={sem} className="space-y-4 animate-in fade-in duration-300">
                  
                  {/* Semester Header Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold/15 text-gold border border-gold/20 shadow-inner">
                        <CalendarDays className="h-4 w-4" />
                      </div>
                      <div>
                        <h2 className="font-display text-xl font-bold text-primary tracking-tight">
                          {semesterNames[sem] || `Semestre ${sem}`}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          Materia secuencial {stats.total} módulos académicos
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Completado</p>
                        <p className="text-xs font-bold text-foreground">
                          {stats.aprobadas} de {stats.total} aprobadas ({stats.progreso}%)
                        </p>
                      </div>
                      <div className="w-24 shrink-0">
                        <Progress value={stats.progreso} className="h-1.5 bg-muted" />
                      </div>
                    </div>
                  </div>

                  {/* Semester Subject Cards Grid */}
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {subjectsInSem.map((r) => {
                      const currentStatus = r.display_status || r.academic_status;
                      const isActive = currentStatus === "cursando";
                      const isApproved = currentStatus === "aprobada";
                      const isLocked = !isActive && !isApproved;

                      const cardContent = (
                        <Card className={`h-full border transition-all duration-300 ${
                          isActive
                            ? "bg-gradient-to-br from-card to-blue-50/15 border-blue-300/60 ring-2 ring-blue-500/20 shadow-blue-100/50 shadow-md hover:-translate-y-1 hover:shadow-elegant cursor-pointer"
                            : isApproved
                            ? "bg-gradient-to-br from-card to-emerald-50/10 border-emerald-200/50"
                            : "bg-muted/30 border-border/40 opacity-60 saturate-0"
                        }`}>
                          <CardContent className="flex h-full flex-col gap-4 p-5">
                            <div className="flex items-start justify-between gap-3">
                              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                {r.subject?.code}
                              </span>
                              <div className="flex items-center gap-1.5">
                                {isLocked && (
                                  <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-400 border-slate-200">
                                    <Lock className="h-2.5 w-2.5" /> Bloqueado
                                  </span>
                                )}
                                {!isLocked && <StatusPill status={currentStatus} />}
                              </div>
                            </div>
                            <div className="flex-1">
                              <h3 className={`font-display text-base font-bold leading-snug transition-colors flex items-center gap-2 ${
                                isActive ? "text-blue-700 group-hover:text-blue-800" 
                                : isApproved ? "text-emerald-700"
                                : "text-muted-foreground"
                              }`}>
                                {r.subject?.name}
                                {r.pending_tasks ? <Badge className="bg-amber-500 hover:bg-amber-600 text-[9px] px-1.5 py-0 leading-tight">+{r.pending_tasks} Tareas</Badge> : null}
                              </h3>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground pt-1">
                              <span className="bg-muted/60 px-2 py-0.5 rounded font-medium">{r.subject?.credits ?? 3} créditos</span>
                              <span className="bg-muted/60 px-2 py-0.5 rounded font-medium">{r.subject?.weekly_hours ?? 4} h/sem</span>
                              {r.grade !== null && (
                                <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-bold text-primary">
                                  <Trophy className="h-3 w-3" /> Nota {Number(r.grade).toFixed(1)}
                                </span>
                              )}
                              {isActive && r.progress !== undefined && (
                                <div className="w-full mt-2.5 space-y-1">
                                  <div className="flex justify-between text-[10px] font-bold text-slate-500">
                                    <span>Progreso</span>
                                    <span>{r.progress}%</span>
                                  </div>
                                  <Progress value={r.progress} className="h-1 bg-slate-100" />
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between border-t border-border/40 pt-3 mt-1">
                              {isActive ? (
                                <Badge className="text-[9px] uppercase tracking-wider font-bold bg-blue-600 text-white border-0 animate-pulse">
                                  📖 Módulo del Mes
                                </Badge>
                              ) : isApproved ? (
                                <Badge className="text-[9px] uppercase tracking-wider font-semibold bg-emerald-100 text-emerald-700 border-emerald-200">
                                  ✓ Completado
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[9px] uppercase tracking-wider text-slate-400 border-dashed border-slate-300">
                                  Próximamente
                                </Badge>
                              )}
                              {isActive && (
                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-blue-600 opacity-0 transition-all duration-300 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0">
                                  Acceder <ChevronRight className="h-3.5 w-3.5" />
                                </span>
                              )}
                              {isApproved && (
                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-600 opacity-0 transition-all duration-300 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0">
                                  Ver <ChevronRight className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );

                      return (
                        <Link
                          key={r.id}
                          to="/materias/$subjectId"
                          params={{ subjectId: r.subject?.id ?? "" }}
                          className="group relative"
                        >
                          {cardContent}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* REDESIGNED FLAT LIST VIEW */
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedFiltered.map((r) => {
            const currentStatus = r.display_status || r.academic_status;
            const isActive = currentStatus === "cursando";
            const isApproved = currentStatus === "aprobada";
            const isLocked = !isActive && !isApproved;
            const flatCard = (
              <Card className={`h-full border transition-all duration-300 ${
                isActive
                  ? "border-blue-300/60 ring-2 ring-blue-500/20 shadow-md hover:-translate-y-1 hover:shadow-elegant"
                  : isApproved
                  ? "border-emerald-200/50 hover:-translate-y-1 hover:shadow-elegant"
                  : "border-border/40 opacity-60 saturate-0"
              }`}>
                <CardContent className="flex h-full flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isActive ? "bg-blue-100 text-blue-600" : isApproved ? "bg-emerald-100 text-emerald-600" : "bg-muted text-muted-foreground"
                    }`}>
                      {isLocked ? <Lock className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
                    </div>
                    {isActive || isApproved ? <StatusPill status={currentStatus} /> : (
                      <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-400 border-slate-200">
                        <Lock className="h-2.5 w-2.5" /> Bloqueado
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{r.subject?.code}</p>
                    <h3 className={`mt-1 font-display text-base font-bold leading-snug transition-colors flex items-center gap-2 ${
                      isActive ? "text-blue-700" : isApproved ? "text-emerald-700" : "text-muted-foreground"
                    }`}>
                      {r.subject?.name}
                      {r.pending_tasks ? <Badge className="bg-amber-500 hover:bg-amber-600 text-[9px] px-1.5 py-0 leading-tight">+{r.pending_tasks} Tareas</Badge> : null}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="bg-muted px-2 py-0.5 rounded font-medium">{r.subject?.credits ?? 3} créditos</span>
                    <span className="bg-muted px-2 py-0.5 rounded font-medium">{r.subject?.weekly_hours ?? 4} h/sem</span>
                    {r.grade !== null && (
                      <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 font-bold text-primary">
                        <Trophy className="h-3 w-3" /> Nota {Number(r.grade).toFixed(1)}
                      </span>
                    )}
                    {isActive && r.progress !== undefined && (
                      <div className="w-full mt-2.5 space-y-1">
                        <div className="flex justify-between text-[10px] font-bold text-slate-500">
                          <span>Progreso</span>
                          <span>{r.progress}%</span>
                        </div>
                        <Progress value={r.progress} className="h-1 bg-slate-100" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-border/40 pt-3 mt-1">
                    {isActive ? (
                      <Badge className="text-[9px] uppercase font-bold bg-blue-600 text-white border-0 animate-pulse">📖 Módulo Activo</Badge>
                    ) : isApproved ? (
                      <Badge className="text-[9px] bg-emerald-100 text-emerald-700 border-emerald-200">✓ Completado</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[9px] text-slate-400 border-dashed">Próximamente</Badge>
                    )}
                    {(isActive || isApproved) && (
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary opacity-0 transition-all duration-300 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0">
                        Ver <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
            return (
              <Link key={r.id} to="/materias/$subjectId" params={{ subjectId: r.subject?.id ?? "" }} className="group relative">
                {flatCard}
              </Link>
            );
          })}
          {filtered.length === 0 && (
            <Card className="border-dashed border-border/60 md:col-span-2 lg:col-span-3">
              <CardContent className="py-12 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                <LayoutGrid className="h-8 w-8 text-muted-foreground/60" />
                No se encontraron materias con los filtros seleccionados.
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Controles de Paginación */}
      {filtered.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border border-border/40 p-4 rounded-xl shadow-sm mt-6 animate-in fade-in duration-300">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Mostrar</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-background border border-border/60 rounded px-2.5 py-1 text-xs font-semibold text-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer hover:border-border transition-colors"
            >
              <option value={2}>2 por página</option>
              <option value={3}>3 por página</option>
              <option value={4}>4 por página</option>
              <option value={6}>6 por página</option>
            </select>
            <span>
              de <span className="font-bold text-foreground">{filtered.length}</span> materias
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="h-8 text-xs font-semibold gap-1 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </Button>
            
            {Array.from({ length: Math.ceil(filtered.length / itemsPerPage) }).map((_, idx) => {
              const pageNum = idx + 1;
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`h-8 w-8 text-xs font-bold p-0 transition-all cursor-pointer ${
                    currentPage === pageNum 
                      ? "bg-gold-gradient text-gold-foreground shadow-gold scale-105" 
                      : "hover:bg-muted"
                  }`}
                >
                  {pageNum}
                </Button>
              );
            })}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(Math.ceil(filtered.length / itemsPerPage), p + 1))}
              disabled={currentPage === Math.ceil(filtered.length / itemsPerPage)}
              className="h-8 text-xs font-semibold gap-1 cursor-pointer"
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
