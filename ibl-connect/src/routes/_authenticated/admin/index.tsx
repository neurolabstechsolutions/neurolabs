import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useMemo, useRef } from "react";
import {
  Users, ShieldCheck, BookOpen, Wallet, ArrowRight,
  TrendingUp, AlertTriangle, Landmark,
  RefreshCw, Building2, XCircle, Clock,
  CheckCircle2, Bell,
  BookMarked, Award, Target, BarChart3, Image as ImageIcon, FileText,
  FileSpreadsheet, ScrollText, Activity, Radio, ClipboardList
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRoles";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, BarChart, Bar, Cell, PieChart, Pie, Legend
} from "recharts";

export const Route = createFileRoute("/_authenticated/admin/")(
  { component: AdminOverview }
);

// ─── Helpers ────────────────────────────────────────────────────────────────
const formatCOP = (val: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);

const MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
function getMonthLabel(iso: string) {
  const d = new Date(iso);
  return `${MESES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`;
}
function groupByMonth<T extends { created_at: string }>(rows: T[]): Record<string, T[]> {
  const map: Record<string, T[]> = {};
  for (const r of rows) {
    const key = getMonthLabel(r.created_at);
    if (!map[key]) map[key] = [];
    map[key].push(r);
  }
  return map;
}

// ─── Types ───────────────────────────────────────────────────────────────────
type RawEnrollment = {
  id: string; created_at: string; academic_status: string;
  payment_status: string; grade: number | null;
  user_id: string;
  subject: { id: string; name: string; program_id: string; unit_price: number; tutor_id?: string | null } | null;
};
type RawPayment = { id: string; created_at: string; amount: number; method: string; paid_at: string; user_id: string };
type RawProfile  = { user_id: string; full_name: string | null; campus_id: string | null; program_id: string | null; created_at: string };
type RawCampus   = { id: string; name: string };
type RawProgram  = { id: string; name: string };
type RawSubject  = { id: string; name: string; program_id: string; tutor_id: string | null; unit_price: number };
type RawRole     = { user_id: string; role: string; created_at: string };
type RawTutor    = { user_id: string; full_name: string | null };

type Period = "1m" | "2m" | "6m" | "12m";
const PERIOD_LABELS: Record<Period, string> = {
  "1m": "Mensual", "2m": "Bimestral", "6m": "Semestral", "12m": "Anual"
};
function cutoffDate(period: Period): Date {
  const d = new Date();
  const months = period === "1m" ? 1 : period === "2m" ? 2 : period === "6m" ? 6 : 12;
  d.setMonth(d.getMonth() - months);
  return d;
}

// ─── Animated KPI Card ────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon: Icon, iconBg, iconColor, to }: {
  label: string; value: string | number; sub: string;
  icon: React.ElementType; iconBg: string; iconColor: string; to?: string;
}) {
  const inner = (
    <Card className="border border-border/60 shadow-sm transition-all duration-300 hover:shadow-elegant hover:-translate-y-1 hover:border-primary/30 group bg-card">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1.5 flex-1 min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
            <p className="text-2xl font-black text-foreground truncate">{value}</p>
            <p className="text-[11px] text-muted-foreground font-medium leading-snug">{sub}</p>
          </div>
          <div className={`p-2.5 rounded-xl ${iconBg} ${iconColor} shrink-0 ml-3`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
  return to ? <Link to={to} className="no-underline">{inner}</Link> : <div>{inner}</div>;
}

// ─── Component ───────────────────────────────────────────────────────────────
function AdminOverview() {
  const { isAdmin, isSecretary, isFinance, isAcademic } = useRoles();
  const [period, setPeriod]           = useState<Period>("6m");
  const [loading, setLoading]         = useState(true);
  const [refreshKey, setRefreshKey]   = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  const [enrollments, setEnrollments] = useState<RawEnrollment[]>([]);
  const [payments,    setPayments]    = useState<RawPayment[]>([]);
  const [profiles,    setProfiles]    = useState<RawProfile[]>([]);
  const [campuses,    setCampuses]    = useState<RawCampus[]>([]);
  const [programs,    setPrograms]    = useState<RawProgram[]>([]);
  const [subjects,    setSubjects]    = useState<RawSubject[]>([]);
  const [roles,       setRoles]       = useState<RawRole[]>([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const sb = supabase as any;
      try {
        const [enrRes, payRes, profRes, campRes, progRes, subjRes, rolesRes, actsRes, resourcesRes, subsRes, viewsRes] = await Promise.all([
          sb.from("enrollments").select("id, created_at, academic_status, payment_status, grade, user_id, subject:subjects(id, name, program_id, unit_price, tutor_id)").order("created_at"),
          sb.from("payments").select("id, created_at, amount, method, paid_at, user_id").order("paid_at"),
          sb.from("profiles").select("user_id, full_name, campus_id, program_id, created_at").order("created_at"),
          sb.from("campuses").select("id, name"),
          sb.from("programs").select("id, name"),
          sb.from("subjects").select("id, name, program_id, tutor_id, unit_price"),
          sb.from("user_roles").select("user_id, role, created_at").order("created_at"),
          sb.from("unit_activities").select("id, subject_units!inner(subject_id)"),
          sb.from("unit_resources").select("id, subject_units!inner(subject_id)"),
          sb.from("activity_submissions").select("activity_id, user_id"),
          sb.from("user_resource_views").select("resource_id, user_id")
        ]);

        const completedTasks: Record<string, Set<string>> = {};
        subsRes.data?.forEach((s: any) => {
          if (!completedTasks[s.user_id]) completedTasks[s.user_id] = new Set();
          completedTasks[s.user_id].add(s.activity_id);
        });

        const completedViews: Record<string, Set<string>> = {};
        viewsRes.data?.forEach((v: any) => {
          if (!completedViews[v.user_id]) completedViews[v.user_id] = new Set();
          completedViews[v.user_id].add(v.resource_id);
        });

        const subjectActivities: Record<string, string[]> = {};
        actsRes.data?.forEach((a: any) => {
          const subjId = a.subject_units?.subject_id;
          if (!subjId) return;
          if (!subjectActivities[subjId]) subjectActivities[subjId] = [];
          subjectActivities[subjId].push(a.id);
        });

        const subjectResources: Record<string, string[]> = {};
        resourcesRes.data?.forEach((r: any) => {
          const subjId = r.subject_units?.subject_id;
          if (!subjId) return;
          if (!subjectResources[subjId]) subjectResources[subjId] = [];
          subjectResources[subjId].push(r.id);
        });

        const rawEnr = (enrRes.data as RawEnrollment[]) ?? [];
        const processedEnr = rawEnr.map(e => {
          const subjId = e.subject?.id || "";
          const userId = e.user_id;
          
          const acts = subjectActivities[subjId] || [];
          const res = subjectResources[subjId] || [];
          const totalItems = acts.length + res.length;
          
          let completedItems = 0;
          const userTasks = completedTasks[userId];
          const userViews = completedViews[userId];
          
          acts.forEach(aid => {
            if (userTasks?.has(aid)) completedItems++;
          });
          res.forEach(rid => {
            if (userViews?.has(rid)) completedItems++;
          });
          
          const progress = totalItems > 0 ? Math.min(100, Math.round((completedItems / totalItems) * 100)) : 0;
          
          let status = e.academic_status;
          if (status === "aprobada" && progress < 100) {
            status = "cursando";
          }
          
          return {
            ...e,
            academic_status: status
          };
        });

        setEnrollments(processedEnr);
        setPayments(payRes.data ?? []);
        setProfiles(profRes.data ?? []);
        setCampuses(campRes.data ?? []);
        setPrograms(progRes.data ?? []);
        setSubjects(subjRes.data ?? []);
        setRoles(rolesRes.data ?? []);
      } catch {
        toast.error("Error cargando datos del panel");
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshKey]);

  const cutoff = useMemo(() => cutoffDate(period), [period]);
  const filteredPayments    = useMemo(() => payments.filter(p => new Date(p.paid_at)     >= cutoff), [payments,    cutoff]);
  const filteredEnrollments = useMemo(() => enrollments.filter(e => new Date(e.created_at) >= cutoff), [enrollments, cutoff]);
  const filteredRoles       = useMemo(() => roles.filter(r => new Date(r.created_at)     >= cutoff), [roles,       cutoff]);

  const kpis = useMemo(() => {
    const studentIds = new Set(roles.filter(r => r.role === "student").map(r => r.user_id));
    const tutorIds   = new Set(roles.filter(r => r.role === "tutor").map(r => r.user_id));
    const totalPagado       = payments.reduce((s, p) => s + Number(p.amount), 0);
    const pendingAmount     = enrollments.filter(e => e.payment_status === "pendiente").reduce((s, e) => s + Number(e.subject?.unit_price ?? 0), 0);
    const pendingCount      = enrollments.filter(e => e.payment_status === "pendiente").length;
    const failingCount      = enrollments.filter(e => e.grade !== null && Number(e.grade) < 3).length;
    const unassignedCount   = subjects.filter(s => !s.tutor_id).length;
    const approvedCount     = enrollments.filter(e => e.academic_status === "aprobada").length;
    const totalGraded       = enrollments.filter(e => e.grade !== null).length;
    const avgGrade          = totalGraded > 0 ? enrollments.filter(e => e.grade !== null).reduce((s, e) => s + Number(e.grade!), 0) / totalGraded : 0;
    const cursandoCount     = enrollments.filter(e => e.academic_status === "cursando").length;
    const reprobadaCount    = enrollments.filter(e => e.academic_status === "reprobada").length;
    return { students: studentIds.size, tutors: tutorIds.size, subjects: subjects.length, totalPagado, pendingAmount, pendingCount, failingCount, unassignedCount, approvedCount, totalGraded, avgGrade, cursandoCount, reprobadaCount };
  }, [roles, payments, enrollments, subjects]);

  // ── Charts ─────────────────────────────────────────────────────────────────
  const growthChart = useMemo(() => {
    const studentRoles = filteredRoles.filter(r => r.role === "student");
    const byMonth = groupByMonth(studentRoles);
    const keys = Object.keys(byMonth).slice(-12);
    let acc = 0;
    return keys.map(mes => {
      acc += byMonth[mes].length;
      return { mes, nuevos: byMonth[mes].length, acumulado: acc };
    });
  }, [filteredRoles]);

  const financeChart = useMemo(() => {
    const byMonth = groupByMonth(filteredPayments);
    return Object.keys(byMonth).slice(-12).map(mes => ({
      mes, recaudo: byMonth[mes].reduce((s, p) => s + Number(p.amount), 0),
    }));
  }, [filteredPayments]);

  const academicStatusChart = useMemo(() => {
    const counts: Record<string, number> = { pendiente: 0, cursando: 0, aprobada: 0, reprobada: 0 };
    for (const e of filteredEnrollments) counts[e.academic_status] = (counts[e.academic_status] ?? 0) + 1;
    return [
      { name: "Aprobadas",  value: counts.aprobada,  color: "#22c55e" },
      { name: "En curso",   value: counts.cursando,  color: "#6366f1" },
      { name: "Pendientes", value: counts.pendiente, color: "#f59e0b" },
      { name: "Reprobadas", value: counts.reprobada, color: "#ef4444" },
    ].filter(d => d.value > 0);
  }, [filteredEnrollments]);

  const campusChart = useMemo(() => {
    const campusMap = Object.fromEntries(campuses.map(c => [c.id, c.name]));
    const counts: Record<string, number> = {};
    for (const p of profiles) {
      if (!p.campus_id) continue;
      const name = campusMap[p.campus_id] ?? "Sin sede";
      counts[name] = (counts[name] ?? 0) + 1;
    }
    return Object.entries(counts).map(([sede, estudiantes]) => ({ sede: sede.replace("Sede ", "").replace(" (Barranquilla)", ""), estudiantes }));
  }, [profiles, campuses]);

  const topFailingSubjects = useMemo(() => {
    const counts: Record<string, { name: string; reprobados: number; aprobados: number }> = {};
    for (const e of enrollments) {
      const sid = e.subject?.id ?? "?";
      const name = e.subject?.name ?? "Desconocida";
      if (!counts[sid]) counts[sid] = { name, reprobados: 0, aprobados: 0 };
      if (e.academic_status === "reprobada") counts[sid].reprobados++;
      if (e.academic_status === "aprobada")  counts[sid].aprobados++;
    }
    return Object.values(counts).filter(d => d.reprobados > 0).sort((a, b) => b.reprobados - a.reprobados).slice(0, 6);
  }, [enrollments]);

  const paymentMethodChart = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of filteredPayments) counts[p.method] = (counts[p.method] ?? 0) + Number(p.amount);
    return Object.entries(counts).map(([method, total]) => ({ method: method.charAt(0).toUpperCase() + method.slice(1), total })).sort((a,b) => b.total - a.total);
  }, [filteredPayments]);

  const failingStudentsList = useMemo(() => {
    const profileMap = Object.fromEntries(profiles.map(p => [p.user_id, p]));
    const programMap = Object.fromEntries(programs.map(p => [p.id, p.name]));
    const seen = new Set<string>();
    const list: { userId: string; name: string; program: string; failCount: number; avgGrade: string }[] = [];
    const byUser: Record<string, RawEnrollment[]> = {};
    for (const e of enrollments) {
      if (!byUser[e.user_id]) byUser[e.user_id] = [];
      byUser[e.user_id].push(e);
    }
    for (const [uid, enrs] of Object.entries(byUser)) {
      const failed = enrs.filter(e => e.academic_status === "reprobada");
      if (failed.length === 0) continue;
      if (seen.has(uid)) continue;
      seen.add(uid);
      const graded = enrs.filter(e => e.grade !== null);
      const avg = graded.length > 0 ? graded.reduce((s, e) => s + Number(e.grade!), 0) / graded.length : null;
      const prof = profileMap[uid];
      list.push({ userId: uid, name: prof?.full_name ?? "Sin nombre", program: programMap[prof?.program_id ?? ""] ?? "—", failCount: failed.length, avgGrade: avg !== null ? avg.toFixed(2) : "—" });
    }
    return list.sort((a, b) => b.failCount - a.failCount).slice(0, 8);
  }, [enrollments, profiles, programs]);

  const topDebtors = useMemo(() => {
    const profileMap = Object.fromEntries(profiles.map(p => [p.user_id, p]));
    const byUser: Record<string, number> = {};
    for (const e of enrollments.filter(e => e.payment_status === "pendiente")) {
      byUser[e.user_id] = (byUser[e.user_id] ?? 0) + Number(e.subject?.unit_price ?? 0);
    }
    return Object.entries(byUser).map(([uid, debt]) => ({ name: profileMap[uid]?.full_name ?? "Sin nombre", debt })).sort((a, b) => b.debt - a.debt).slice(0, 6);
  }, [enrollments, profiles]);

  // ── Módulos sin docente (para Director Académico) ──
  const subjectsWithoutTutor = useMemo(() => {
    return subjects.filter(s => !s.tutor_id);
  }, [subjects]);

  // ── Feed de Actividad en Vivo (Wow Factor) ──
  const activityFeed = useMemo(() => {
    const profileMap = Object.fromEntries(profiles.map(p => [p.user_id, p.full_name]));
    const activities: { id: string; type: "payment" | "enrollment" | "grade"; date: Date; title: string; desc: string; icon: any; color: string }[] = [];
    
    // Add latest payments
    for (const p of payments) {
      activities.push({
        id: `pay-${p.id}`, type: "payment", date: new Date(p.paid_at),
        title: "Nuevo Pago Registrado",
        desc: `${profileMap[p.user_id] || "Estudiante"} pagó ${formatCOP(p.amount)} por ${p.method}`,
        icon: Wallet, color: "text-emerald-600 bg-emerald-100 border-emerald-200"
      });
    }
    
    // Add latest enrollments
    for (const e of enrollments) {
      activities.push({
        id: `enr-${e.id}`, type: "enrollment", date: new Date(e.created_at),
        title: "Nueva Matrícula",
        desc: `${profileMap[e.user_id] || "Estudiante"} se matriculó en ${e.subject?.name || "Módulo"}`,
        icon: BookOpen, color: "text-blue-600 bg-blue-100 border-blue-200"
      });
      
      // Add recent grades if any
      if (e.grade !== null) {
        activities.push({
          id: `grd-${e.id}`, type: "grade", date: new Date(e.created_at), // Using created_at as proxy for grade date
          title: "Calificación Asignada",
          desc: `${profileMap[e.user_id] || "Estudiante"} obtuvo ${e.grade} en ${e.subject?.name || "Módulo"}`,
          icon: Award, color: "text-purple-600 bg-purple-100 border-purple-200"
        });
      }
    }
    
    return activities.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 8);
  }, [payments, enrollments, profiles]);

  // ── Progreso por programa académico ──
  const programProgress = useMemo(() => {
    const progMap = Object.fromEntries(programs.map(p => [p.id, p.name]));
    const data: Record<string, { name: string; total: number; aprobadas: number; cursando: number; reprobadas: number }> = {};
    for (const e of enrollments) {
      const pid = e.subject?.program_id ?? "?";
      const name = progMap[pid] ?? "Sin programa";
      if (!data[pid]) data[pid] = { name, total: 0, aprobadas: 0, cursando: 0, reprobadas: 0 };
      data[pid].total++;
      if (e.academic_status === "aprobada") data[pid].aprobadas++;
      if (e.academic_status === "cursando") data[pid].cursando++;
      if (e.academic_status === "reprobada") data[pid].reprobadas++;
    }
    return Object.values(data).sort((a, b) => b.total - a.total);
  }, [enrollments, programs]);

  const CHART_COLORS = ["#6366f1", "#f59e0b", "#22c55e", "#ef4444", "#06b6d4", "#ec4899"];

  // ── Export functionality (dynamic imports) ──
  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    toast.info("Generando reporte en PDF...");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const { default: jsPDF } = await import("jspdf");
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Reporte_IBL_${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("PDF descargado exitosamente");
    } catch (e) {
      console.error(e);
      toast.error("Error al generar el PDF");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportImage = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);
    toast.info("Generando imagen...");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
      const link = document.createElement("a");
      link.download = `Graficas_IBL_${new Date().toISOString().split("T")[0]}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("Imagen descargada exitosamente");
    } catch (e) {
      console.error(e);
      toast.error("Error al generar la imagen");
    } finally {
      setIsExporting(false);
    }
  };

  const roleLabel = isAdmin ? "Director General / Admin" : isAcademic ? "Coordinación Académica" : isSecretary ? "Secretaría Académica" : isFinance ? "Finanzas y Tesorería" : "Panel";

  const showSecretary = isAdmin || isSecretary;
  const showAcademic  = isAdmin || isAcademic;
  const showFinance   = isAdmin || isFinance;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-10 max-w-7xl mx-auto">
      {/* ── Header ── */}
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 shadow-md border border-primary-deep/20">
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="h-4 w-4 text-white/80" />
              <span className="text-[11px] font-bold uppercase tracking-widest text-white/80">{roleLabel}</span>
              {!loading && (
                <span className="inline-flex items-center gap-1 text-emerald-400 text-[10px] font-medium ml-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> En vivo
                </span>
              )}
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">Panel de Control IBL</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(["1m","2m","6m","12m"] as Period[]).map(p => (
              <Button key={p} size="sm" onClick={() => setPeriod(p)}
                className={`text-xs cursor-pointer h-8 px-3 font-semibold transition-all ${period === p ? "bg-white/20 text-white border-white/30 border shadow-inner" : "bg-white/10 text-white/60 border-white/10 border hover:bg-white/15"}`}>
                {PERIOD_LABELS[p]}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={() => setRefreshKey(k => k + 1)}
              className="border-white/20 text-white/70 bg-white/10 hover:bg-white/20 hover:text-white h-8 cursor-pointer px-2">
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <div className="flex bg-white/10 rounded-md p-1 gap-1">
              <Button size="sm" onClick={handleExportImage} disabled={isExporting}
                className="bg-transparent hover:bg-white/20 text-white/90 h-6 px-2 text-[10px] cursor-pointer">
                <ImageIcon className="h-3 w-3 mr-1" /> JPG
              </Button>
              <Button size="sm" onClick={handleExportPDF} disabled={isExporting}
                className="bg-primary-deep text-white font-bold hover:opacity-95 shadow-sm h-6 px-2 text-[10px] cursor-pointer">
                <FileText className="h-3 w-3 mr-1" /> PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(showSecretary || isAdmin) && (
          <KpiCard label="Estudiantes Activos" value={loading ? "—" : kpis.students}
            sub={`${filteredRoles.filter(r=>r.role==="student").length} nuevos en período`}
            icon={Users} iconBg="bg-blue-50/70" iconColor="text-blue-600" to="/admin/estudiantes" />
        )}
        {(showAcademic || isAdmin) && (
          <KpiCard label="Docentes / Tutores" value={loading ? "—" : kpis.tutors}
            sub={`${kpis.unassignedCount} módulos sin asignar`}
            icon={ShieldCheck} iconBg="bg-violet-50/70" iconColor="text-violet-600" to="/admin/tutores" />
        )}
        {(showAcademic || isAdmin) && (
          <KpiCard label="Módulos Académicos" value={loading ? "—" : kpis.subjects}
            sub={`${programs.length} programas · Prom: ${kpis.avgGrade.toFixed(2)}`}
            icon={BookOpen} iconBg="bg-emerald-50/70" iconColor="text-emerald-600" to="/admin/materias" />
        )}
        {showFinance ? (
          <KpiCard label="Recaudo Total (COP)" value={loading ? "—" : formatCOP(kpis.totalPagado)}
            sub={`Cartera: ${formatCOP(kpis.pendingAmount)}`}
            icon={Wallet} iconBg="bg-amber-50/70" iconColor="text-amber-600" />
        ) : (
          <KpiCard label="Promedio General" value={loading ? "—" : kpis.avgGrade.toFixed(2)}
            sub={`${kpis.approvedCount} aprobados · ${kpis.reprobadaCount} reprobados`}
            icon={Award} iconBg="bg-rose-50/70" iconColor="text-rose-600" />
        )}
      </div>

      <div ref={reportRef} className="bg-background rounded-xl p-1">
        {/* Contenedor central de reportes tabulados */}
        <Tabs defaultValue={isAdmin ? "general" : isAcademic ? "academica" : isSecretary ? "secretaria" : "finanzas"} className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none bg-transparent h-auto p-0 mb-6 flex-wrap">
            {isAdmin && <TabsTrigger value="general" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm text-primary">👑 Dirección General</TabsTrigger>}
            {showAcademic && <TabsTrigger value="academica" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm">Dirección Académica</TabsTrigger>}
            {showSecretary && <TabsTrigger value="secretaria" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm">Secretaría Académica</TabsTrigger>}
            {showFinance && <TabsTrigger value="finanzas" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-4 py-2 font-bold text-sm">Finanzas</TabsTrigger>}
          </TabsList>

          {/* ══════════════════════════════════════════════════════════════════════
              SECCIÓN: DIRECCIÓN GENERAL (WOW FACTOR)
          ══════════════════════════════════════════════════════════════════════ */}
          {isAdmin && (
            <TabsContent value="general" className="space-y-6 mt-0">
              <div className="grid gap-6 lg:grid-cols-[1fr,350px]">
                
                {/* Left Column: Executive Summary & Charts */}
                <div className="space-y-6">
                  {/* Executive Metric Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-border/60 bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-xl shadow-slate-900/10">
                      <CardContent className="p-5">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Crecimiento Anual</p>
                        <p className="text-3xl font-black text-white">+{Math.round((kpis.students / (kpis.students - (growthChart[growthChart.length-1]?.nuevos || 1))) * 100 - 100 || 0)}%</p>
                        <p className="text-xs text-emerald-400 mt-2 font-medium flex items-center"><TrendingUp className="h-3 w-3 mr-1"/> Excelente ritmo</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/60 shadow-sm">
                      <CardContent className="p-5">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Tasa de Aprobación</p>
                        <p className="text-3xl font-black text-emerald-600">{kpis.totalGraded > 0 ? Math.round((kpis.approvedCount / kpis.totalGraded) * 100) : 0}%</p>
                        <p className="text-xs text-muted-foreground mt-2 font-medium">De {kpis.totalGraded} calificados</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/60 shadow-sm">
                      <CardContent className="p-5">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Proyección Ingresos</p>
                        <p className="text-3xl font-black text-primary">{formatCOP(kpis.totalPagado + kpis.pendingAmount)}</p>
                        <p className="text-xs text-muted-foreground mt-2 font-medium">Incluye cartera</p>
                      </CardContent>
                    </Card>
                    <Card className="border-border/60 shadow-sm">
                      <CardContent className="p-5">
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">Módulos Activos</p>
                        <p className="text-3xl font-black text-foreground">{kpis.subjects}</p>
                        <p className="text-xs text-amber-600 mt-2 font-medium">{kpis.unassignedCount} alertas de docencia</p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Combined Chart Area */}
                  <Card className="border-border/60 shadow-sm flex flex-col h-[380px]">
                    <CardHeader className="border-b pb-3 bg-slate-50/50">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Activity className="h-4 w-4 text-primary" /> Rendimiento Global
                          </CardTitle>
                          <CardDescription className="text-xs mt-1">Evolución de matrícula e ingresos</CardDescription>
                        </div>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">Visión Ejecutiva</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="p-6 flex-1">
                      {growthChart.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Sin datos suficientes</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={growthChart} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <defs>
                              <linearGradient id="gGeneral" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0f172a" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#0f172a" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                            <XAxis dataKey="mes" fontSize={11} tickLine={false} axisLine={false} />
                            <YAxis fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                            <Area type="monotone" dataKey="acumulado" stroke="#0f172a" strokeWidth={3} fillOpacity={1} fill="url(#gGeneral)" name="Estudiantes Activos" />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Right Column: Live Activity Feed */}
                <Card className="border-border/60 shadow-sm flex flex-col h-[520px]">
                  <CardHeader className="border-b pb-3 bg-slate-50/50">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Radio className="h-4 w-4 text-rose-500 animate-pulse" /> Flujo de Trabajo en Vivo
                    </CardTitle>
                    <CardDescription className="text-xs mt-1">Monitoreo de departamentos</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 overflow-y-auto flex-1">
                    <div className="divide-y divide-border/40">
                      {activityFeed.length === 0 ? (
                        <div className="p-8 text-center text-sm text-muted-foreground">No hay actividad reciente</div>
                      ) : (
                        activityFeed.map((act) => (
                          <div key={act.id} className="p-4 hover:bg-slate-50 transition-colors flex gap-4">
                            <div className={`mt-0.5 h-8 w-8 rounded-full border flex items-center justify-center shrink-0 ${act.color}`}>
                              <act.icon className="h-4 w-4" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm font-bold text-slate-800 leading-tight">{act.title}</p>
                              <p className="text-xs text-slate-600 line-clamp-2">{act.desc}</p>
                              <p className="text-[10px] font-medium text-slate-400 mt-1 flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {act.date.toLocaleString("es-CO", { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                  <div className="p-3 border-t bg-slate-50 text-center">
                    <Button variant="ghost" size="sm" className="text-xs font-bold text-primary w-full" onClick={() => setRefreshKey(k=>k+1)}>
                      <RefreshCw className="h-3 w-3 mr-2" /> Actualizar Radar
                    </Button>
                  </div>
                </Card>
              </div>
            </TabsContent>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              SECCIÓN: DIRECCIÓN ACADÉMICA
          ══════════════════════════════════════════════════════════════════════ */}
          {showAcademic && (
            <TabsContent value="academica" className="space-y-6 mt-0">
              {/* Indicadores académicos rápidos */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: "En Curso",   value: kpis.cursandoCount,  icon: BookMarked },
                  { label: "Aprobadas",  value: kpis.approvedCount,  icon: CheckCircle2 },
                  { label: "Reprobadas", value: kpis.reprobadaCount, icon: XCircle },
                  { label: "Programas",  value: programs.length,      icon: Target },
                ].map(({ label, value, icon: Icon }) => (
                  <Card key={label} className="border border-slate-200/80 shadow-sm bg-white">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-100 text-slate-500 shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xl font-black text-slate-800">{loading ? "—" : value}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{label}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Gráficos de Estado y Reprobados (Con tamaño restringido para no verse básicos/extensos) */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
                <Card className="border border-slate-200/80 shadow-sm md:col-span-1 lg:col-span-2 flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-slate-400" /> Estado Académico
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center justify-center flex-1 pb-4">
                    <div className="h-[220px] w-full max-w-[280px]">
                      {loading ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground animate-pulse">Cargando...</div>
                      : academicStatusChart.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Sin matrículas en período</div>
                      : (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={academicStatusChart} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={3} dataKey="value">
                              {academicStatusChart.map((e, i) => <Cell key={i} fill={e.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                    <div className="w-full max-w-[280px] mt-4 grid grid-cols-2 gap-2">
                      {academicStatusChart.map(d => (
                        <div key={d.name} className="flex items-center gap-2 text-xs">
                          <span className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
                          <span className="text-muted-foreground">{d.name}</span>
                          <span className="ml-auto font-bold text-foreground">{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-slate-200/80 shadow-sm md:col-span-1 lg:col-span-3 flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-slate-400" /> Índice de Reprobación por Materia
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="h-[280px]">
                    {loading ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground animate-pulse">Cargando...</div>
                    : topFailingSubjects.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground">No hay materias reprobadas</div>
                    : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={topFailingSubjects} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.04)" />
                          <XAxis type="number" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                          <YAxis dataKey="name" type="category" fontSize={11} tickLine={false} axisLine={false} width={120} />
                          <Tooltip contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                          <Bar dataKey="reprobados" fill="#ef4444" radius={[0,4,4,0]} name="Reprobados" barSize={16} />
                          <Bar dataKey="aprobados"  fill="#22c55e" radius={[0,4,4,0]} name="Aprobados" barSize={16} />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: '10px' }} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Accesos Rápidos Dirección */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <Link to="/admin/estudiantes" className="no-underline">
                  <Card className="border border-slate-200/80 shadow-sm hover:-translate-y-1 transition-transform group bg-gradient-to-br from-blue-50 to-white h-full">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-blue-100 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <Users className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Estudiantes</p>
                        <p className="text-xs text-slate-500">Expedientes y control</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <Link to="/admin/horarios" className="no-underline">
                  <Card className="border border-slate-200/80 shadow-sm hover:-translate-y-1 transition-transform group bg-gradient-to-br from-indigo-50 to-white">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                        <Clock className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Horarios de Clase</p>
                        <p className="text-xs text-slate-500">Gestión de clases en vivo</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <Link to="/admin/autoevaluacion" className="no-underline">
                  <Card className="border border-slate-200/80 shadow-sm hover:-translate-y-1 transition-transform group bg-gradient-to-br from-rose-50 to-white h-full">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-rose-100 text-rose-600 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                        <Target className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Autoevaluación</p>
                        <p className="text-xs text-slate-500">Métricas y Formularios</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
                <Link to="/admin/asistencia" className="no-underline">
                  <Card className="border border-slate-200/80 shadow-sm hover:-translate-y-1 transition-transform group bg-gradient-to-br from-amber-50 to-white h-full">
                    <CardContent className="p-5 flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-amber-100 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                        <ClipboardList className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">Control Asistencia</p>
                        <p className="text-xs text-slate-500">Reportes de ausencias</p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>

              {/* Secciones Adicionales Académicas en 2 columnas */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Avance curricular */}
                <Card className="border border-slate-200/80 shadow-sm flex flex-col">
                  <CardHeader className="border-b pb-3">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-slate-400" /> Avance Curricular por Programa
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Progreso de aprobación de materias de todos los estudiantes por programa.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-5 flex-1">
                    {programProgress.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">Sin programas registrados</p>
                    ) : (
                      programProgress.map((prog) => {
                        const pct = prog.total > 0 ? Math.round((prog.aprobadas / prog.total) * 100) : 0;
                        return (
                          <div key={prog.name} className="space-y-2">
                            <div className="flex justify-between items-baseline">
                              <span className="text-sm font-bold text-foreground truncate max-w-[60%]">{prog.name}</span>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span className="text-emerald-600 font-bold" title="Aprobadas">{prog.aprobadas} ✓</span>
                                <span className="text-indigo-600 font-bold" title="En curso">{prog.cursando} ▶</span>
                                <span className="font-black text-foreground ml-2">{pct}%</span>
                              </div>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                              <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>

                {/* Módulos sin Docente */}
                <Card className="border-border/60 shadow-sm border-amber-200 dark:border-amber-900/50 flex flex-col">
                  <CardHeader className="border-b pb-3">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Bell className="h-4 w-4 text-slate-500" /> Módulos sin Docente Asignado
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Hay {subjectsWithoutTutor.length} módulo(s) que requieren tutor.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 flex-1 flex flex-col">
                    <div className="space-y-3 flex-1 max-h-[300px] overflow-y-auto pr-2">
                      {subjectsWithoutTutor.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">Todos los módulos tienen docente asignado</p>
                      ) : (
                        subjectsWithoutTutor.map((s) => (
                          <div key={s.id} className="flex items-center gap-3 border border-border/50 rounded-lg p-3 hover:bg-muted/30 transition-colors">
                            <div className="h-7 w-7 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">{s.name}</p>
                              <p className="text-xs text-muted-foreground font-medium">Sin docente asignado</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {subjectsWithoutTutor.length > 0 && (
                      <div className="pt-4 mt-auto border-t border-border/50">
                        <Link to="/admin/tutores">
                          <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold gap-2 cursor-pointer">
                            <ShieldCheck className="h-4 w-4" /> Asignar Docentes
                          </Button>
                        </Link>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Estudiantes en Riesgo */}
              {failingStudentsList.length > 0 && (
                <Card className="border border-slate-200/80 shadow-sm mt-6">
                  <CardHeader className="border-b pb-3">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-slate-500" /> Estudiantes en Riesgo Académico
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground bg-muted/30">
                            <th className="py-3 px-4 text-left font-bold">Estudiante</th>
                            <th className="py-3 px-4 text-left font-bold">Programa</th>
                            <th className="py-3 px-4 text-center font-bold">Reprobadas</th>
                            <th className="py-3 px-4 text-center font-bold">Promedio</th>
                            <th className="py-3 px-4 text-center font-bold">Estado</th>
                          </tr>
                        </thead>
                        <tbody>
                          {failingStudentsList.map(s => (
                            <tr key={s.userId} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                              <td className="py-3 px-4 font-semibold text-foreground">{s.name}</td>
                              <td className="py-3 px-4 text-muted-foreground text-xs">{s.program}</td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center justify-center h-6 w-6 rounded-full bg-red-100 text-red-700 text-xs font-black">{s.failCount}</span>
                              </td>
                              <td className="py-3 px-4 text-center text-sm font-black" style={{ color: Number(s.avgGrade) < 3 ? "#ef4444" : "#22c55e" }}>
                                {s.avgGrade}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <Badge variant="destructive" className="text-[10px] font-black uppercase">En riesgo</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              SECCIÓN: SECRETARÍA ACADÉMICA
          ══════════════════════════════════════════════════════════════════════ */}
          {showSecretary && (
            <TabsContent value="secretaria" className="space-y-6 mt-0">

              {/* Accesos rápidos de Secretaría */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Link to="/admin/estudiantes" className="no-underline group">
                  <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-primary to-primary-deep p-5 text-white shadow-elegant transition-all hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(69,107,195,0.35)] h-full flex flex-col justify-between">
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <div>
                      <Users className="h-7 w-7 mb-3 text-white/90" />
                      <p className="font-black text-base leading-tight">Gestión Estudiantes</p>
                      <p className="text-xs text-white/70 mt-1">Registros y estados</p>
                    </div>
                    <ArrowRight className="absolute right-4 bottom-4 h-4 w-4 text-white/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
                <Link to="/admin/notas" className="no-underline group">
                  <div className="relative overflow-hidden rounded-xl border border-gold/30 bg-gradient-to-br from-amber-500 to-amber-600 p-5 text-white shadow-elegant transition-all hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(217,119,6,0.35)] h-full flex flex-col justify-between">
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <div>
                      <FileSpreadsheet className="h-7 w-7 mb-3 text-white/90" />
                      <p className="font-black text-base leading-tight">Tabulación de Notas</p>
                      <p className="text-xs text-white/70 mt-1">Calificaciones de estudiantes</p>
                    </div>
                    <ArrowRight className="absolute right-4 bottom-4 h-4 w-4 text-white/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
                <Link to="/admin/certificados" className="no-underline group">
                  <div className="relative overflow-hidden rounded-xl border border-rose-300/30 bg-gradient-to-br from-rose-500 to-rose-600 p-5 text-white shadow-elegant transition-all hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(244,63,94,0.35)] h-full flex flex-col justify-between">
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <div>
                      <ScrollText className="h-7 w-7 mb-3 text-white/90" />
                      <p className="font-black text-base leading-tight">Certificados Oficiales</p>
                      <p className="text-xs text-white/70 mt-1">Notas, Estudios, Convivencia</p>
                    </div>
                    <ArrowRight className="absolute right-4 bottom-4 h-4 w-4 text-white/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
                <Link to="/admin/seguimiento" className="no-underline group">
                  <div className="relative overflow-hidden rounded-xl border border-emerald-300/30 bg-gradient-to-br from-emerald-600 to-emerald-700 p-5 text-white shadow-elegant transition-all hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(5,150,105,0.35)] h-full flex flex-col justify-between">
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <div>
                      <BarChart3 className="h-7 w-7 mb-3 text-white/90" />
                      <p className="font-black text-base leading-tight">Métricas y Rendimiento</p>
                      <p className="text-xs text-white/70 mt-1">Reportes detallados</p>
                    </div>
                    <ArrowRight className="absolute right-4 bottom-4 h-4 w-4 text-white/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
                <Link to="/admin/asistencia" className="no-underline group">
                  <div className="relative overflow-hidden rounded-xl border border-amber-300/30 bg-gradient-to-br from-amber-600 to-amber-700 p-5 text-white shadow-elegant transition-all hover:-translate-y-1 hover:shadow-[0_8px_30px_rgba(217,119,6,0.35)] h-full flex flex-col justify-between">
                    <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/10" />
                    <div>
                      <ClipboardList className="h-7 w-7 mb-3 text-white/90" />
                      <p className="font-black text-base leading-tight">Control Asistencia</p>
                      <p className="text-xs text-white/70 mt-1">Historial por materia</p>
                    </div>
                    <ArrowRight className="absolute right-4 bottom-4 h-4 w-4 text-white/50 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              </div>

              {/* Resumen de estados académicos */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: "Total Estudiantes", value: kpis.students,      color: "bg-primary/10 text-primary",     border: "border-primary/20" },
                  { label: "En Curso",          value: kpis.cursandoCount,  color: "bg-indigo-100 text-indigo-700", border: "border-indigo-200" },
                  { label: "Aprobadas",         value: kpis.approvedCount,  color: "bg-emerald-100 text-emerald-700", border: "border-emerald-200" },
                  { label: "Pagos Pendientes",  value: kpis.pendingCount,   color: "bg-amber-100 text-amber-700",   border: "border-amber-200" },
                ].map(({ label, value, color, border }) => (
                  <div key={label} className={`rounded-xl border ${border} bg-card p-4`}>
                    <p className={`text-2xl font-black ${color.split(" ")[1]}`}>{loading ? "—" : value}</p>
                    <p className="text-xs font-semibold text-muted-foreground mt-1 uppercase tracking-wide">{label}</p>
                  </div>
                ))}
              </div>

              {/* Gráficos */}
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
                <Card className="border border-border/60 shadow-sm md:col-span-1 lg:col-span-3 flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" /> Nuevos Estudiantes por Mes
                    </CardTitle>
                    <CardDescription className="text-xs">Período: <strong>{PERIOD_LABELS[period]}</strong></CardDescription>
                  </CardHeader>
                  <CardContent className="h-[280px] flex-1">
                    {loading ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground animate-pulse">Cargando...</div>
                    : growthChart.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
                        <Users className="h-10 w-10 text-muted-foreground/30" />
                        <div>
                          <p className="text-sm font-semibold text-foreground">Sin registros en este período</p>
                          <p className="text-xs text-muted-foreground mt-1">Cambia el período de tiempo para ver datos</p>
                        </div>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={growthChart} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gStudents" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.35}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                          <XAxis dataKey="mes" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                          <Area type="monotone" dataKey="nuevos"    stroke="#d97706" strokeWidth={2.5} fill="none" name="Nuevos" />
                          <Area type="monotone" dataKey="acumulado" stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#gStudents)" name="Acumulado" />
                          <Legend wrapperStyle={{ fontSize: 12, paddingTop: '8px' }} />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                <Card className="border border-border/60 shadow-sm md:col-span-1 lg:col-span-2 flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" /> Estudiantes por Sede
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="h-[280px] flex-1">
                    {loading ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground animate-pulse">Cargando...</div>
                    : campusChart.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
                        <Building2 className="h-10 w-10 text-muted-foreground/30" />
                        <div>
                          <p className="text-sm font-semibold text-foreground">Sin datos de sede</p>
                          <p className="text-xs text-muted-foreground mt-1">Asigna estudiantes a una sede</p>
                        </div>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={campusChart} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.06)" />
                          <XAxis type="number" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                          <YAxis dataKey="sede" type="category" fontSize={11} tickLine={false} axisLine={false} width={80} />
                          <Tooltip contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                          <Bar dataKey="estudiantes" radius={[0,6,6,0]} name="Alumnos" barSize={26}>
                            {campusChart.map((_,i) => <Cell key={i} fill={["#3b5bdb","#d97706","#16a34a","#dc2626"][i % 4]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          )}

          {/* ══════════════════════════════════════════════════════════════════════
              SECCIÓN: FINANZAS
          ══════════════════════════════════════════════════════════════════════ */}
          {showFinance && (
            <TabsContent value="finanzas" className="space-y-6 mt-0">
              <div className="grid gap-6 lg:grid-cols-3">
                <Card className="border border-slate-200/80 shadow-sm lg:col-span-2 flex flex-col">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Landmark className="h-4 w-4 text-slate-400" /> Recaudo Mensual (COP)
                    </CardTitle>
                    <CardDescription className="text-xs">Ingresos reales: <strong>{PERIOD_LABELS[period]}</strong></CardDescription>
                  </CardHeader>
                  <CardContent className="h-[320px] flex-1">
                    {loading ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground animate-pulse">Cargando...</div>
                    : financeChart.length === 0 ? <div className="h-full flex items-center justify-center text-sm text-muted-foreground">Sin pagos en este período</div>
                    : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={financeChart} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="gPayments" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%"   stopColor="#f59e0b" stopOpacity={1}/>
                              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.6}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                          <XAxis dataKey="mes" fontSize={11} tickLine={false} axisLine={false} />
                          <YAxis fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `$${(v/1000).toFixed(0)}k`} />
                          <Tooltip formatter={(v) => [formatCOP(Number(v)), "Recaudo"]} contentStyle={{ backgroundColor:"#1e293b", color:"#fff", borderRadius:"8px", border:"none", fontSize:12 }} />
                          <Bar dataKey="recaudo" fill="url(#gPayments)" radius={[6,6,0,0]} name="Recaudo" maxBarSize={50} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card className="border border-slate-200/80 shadow-sm">
                    <CardHeader className="border-b pb-3">
                      <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-slate-400" /> Por Método de Pago
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      {loading ? <p className="text-sm text-muted-foreground animate-pulse">Cargando...</p>
                      : paymentMethodChart.length === 0 ? <p className="text-sm text-muted-foreground">Sin datos</p>
                      : paymentMethodChart.map((m, i) => (
                        <div key={m.method} className="flex justify-between items-center text-sm border-b border-border/40 pb-2 last:border-0 last:pb-0">
                          <div className="flex items-center gap-2">
                            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                            <span className="font-medium text-muted-foreground">{m.method}</span>
                          </div>
                          <span className="font-bold text-foreground">{formatCOP(m.total)}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                  
                  <Card className="border border-slate-200/80 shadow-sm">
                    <CardHeader className="border-b pb-3">
                      <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-400" /> Mayores Deudores
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      {loading ? <p className="text-sm text-muted-foreground animate-pulse">Cargando...</p>
                       : topDebtors.length === 0 ? <p className="text-sm text-muted-foreground text-center py-4">Sin cartera pendiente de cobro</p>
                      : topDebtors.map((d, i) => (
                        <div key={i} className="flex items-center gap-3 text-sm">
                          <span className="h-6 w-6 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-black text-xs shrink-0">{i+1}</span>
                          <span className="font-medium text-foreground flex-1 truncate">{d.name}</span>
                          <span className="font-black text-red-600">{formatCOP(d.debt)}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>
          )}
        </Tabs>
      </div>

    </div>
  );
}
