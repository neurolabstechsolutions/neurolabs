import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRoles";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Search, ClipboardList, Loader2, CheckCircle, XCircle, AlertTriangle, Users, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/admin/asistencia")({
  head: () => ({ meta: [{ title: "Reportes de Asistencia — IBL" }] }),
  component: AttendanceReport,
});

function AttendanceReport() {
  const { hasAdminPanelAccess, loading: rolesLoading } = useRoles();
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [records, setRecords] = useState<any[]>([]);
  const [campuses, setCampuses] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);

  // Single search and selection
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  // Active subjects
  const activeSubjects = useMemo(() => {
    return subjects.filter(s => s.tutor_id !== null);
  }, [subjects]);

  // Pagination
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  useEffect(() => {
    if (rolesLoading) return;
    if (!hasAdminPanelAccess) return;

    async function fetchData() {
      setLoading(true);
      try {
        const [recRes, campRes, progRes, subjRes, profRes] = await Promise.all([
          supabase.from("attendance_records").select("*, attendance_sessions(*)").order("created_at", { ascending: false }),
          supabase.from("campuses").select("id, name"),
          supabase.from("programs").select("id, name"),
          supabase.from("subjects").select("id, name, tutor_id"),
          supabase.from("profiles").select("user_id, full_name, campus_id, program_id")
        ]);
        if (recRes.error) throw recRes.error;
        setRecords(recRes.data || []);
        setCampuses(campRes.data || []);
        setPrograms(progRes.data || []);
        setSubjects(subjRes.data || []);
        setProfiles(profRes.data || []);
      } catch (err: any) {
        toast.error("Error cargando datos: " + err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [rolesLoading, hasAdminPanelAccess]);

  // Enriched records
  const enriched = useMemo(() => {
    return records.map(r => {
      const profile = profiles.find(p => p.user_id === r.user_id);
      const subject = subjects.find(s => s.id === r.subject_id);
      const campus = campuses.find(c => c.id === profile?.campus_id);
      const program = programs.find(p => p.id === profile?.program_id);
      return {
        ...r,
        studentName: profile?.full_name || "Sin nombre",
        subjectName: subject?.name || "—",
        campusName: campus?.name || "—",
        programName: program?.name || "—",
        sessionDate: r.attendance_sessions?.session_date || null,
        sessionTitle: r.attendance_sessions?.title || "",
      };
    });
  }, [records, profiles, subjects, campuses, programs]);

  // Stats
  const stats = useMemo(() => {
    const total = enriched.length;
    const presentes = enriched.filter(r => r.status === "presente").length;
    const ausentes = enriched.filter(r => r.status === "ausente").length;
    const excusados = enriched.filter(r => r.status === "excusado").length;
    const uniqueStudents = new Set(enriched.map(r => r.user_id)).size;
    return { total, presentes, ausentes, excusados, uniqueStudents };
  }, [enriched]);

  // Filtered
  const filtered = useMemo(() => {
    let result = enriched;
    
    // 1. Mandatory filter: Selected Subject
    if (selectedSubjectId) {
      result = result.filter(r => r.subject_id === selectedSubjectId);
    } else {
      return []; // Return empty if no subject selected
    }

    if (statusFilter !== "all") {
      result = result.filter(r => r.status === statusFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      result = result.filter(r =>
        r.studentName.toLowerCase().includes(q) ||
        r.campusName.toLowerCase().includes(q) ||
        r.programName.toLowerCase().includes(q) ||
        r.sessionTitle.toLowerCase().includes(q)
      );
    }
    return result.sort((a: any, b: any) => {
      if (!a.sessionDate || !b.sessionDate) return 0;
      return new Date(b.sessionDate).getTime() - new Date(a.sessionDate).getTime();
    });
  }, [enriched, search, statusFilter, selectedSubjectId]);

  const paginated = useMemo(() => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filtered, page]);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, statusFilter, selectedSubjectId]);

  const handleExportCSV = () => {
    setExporting(true);
    try {
      const headers = ["Fecha", "Estudiante", "Materia", "Estado", "Sede", "Programa"];
      const rows = filtered.map(r =>
        [r.sessionDate, r.studentName, r.subjectName, r.status.toUpperCase(), r.campusName, r.programName]
          .map(cell => `"${String(cell).replace(/"/g, '""')}"`)
          .join(",")
      );
      const csvContent = [headers.join(","), ...rows].join("\n");
      const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Asistencia_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("CSV descargado");
    } catch {
      toast.error("Error al exportar");
    } finally {
      setExporting(false);
    }
  };

  if (loading || rolesLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground animate-pulse">Cargando registros de asistencia...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-10 animate-in fade-in duration-500">

      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 p-6 shadow-lg">
        <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/5" />
        <div className="absolute right-12 bottom-2 h-20 w-20 rounded-full bg-white/5" />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <ClipboardList className="h-6 w-6" /> Control de Asistencia
            </h1>
            <p className="text-sm text-indigo-200 mt-1">
              Busca por nombre, materia, sede o programa. Exporta los datos filtrados a Excel.
            </p>
          </div>
          <Button
            onClick={handleExportCSV}
            disabled={exporting || filtered.length === 0}
            className="bg-white/15 hover:bg-white/25 text-white border border-white/20 shadow-md gap-2 backdrop-blur-sm cursor-pointer"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Exportar CSV ({filtered.length})
          </Button>
        </div>
      </div>

      {/* Module Selector */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-700">Selecciona un Módulo Activo</h3>
        {activeSubjects.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center text-sm text-slate-500">
            No hay módulos activos con tutores asignados en este momento.
          </div>
        ) : (
          <div className="max-w-md w-full flex items-center gap-2">
            <Select 
              value={selectedSubjectId || "unselected"} 
              onValueChange={(val) => setSelectedSubjectId(val === "unselected" ? null : val)}
            >
              <SelectTrigger className="w-full bg-white shadow-sm border-slate-200">
                <SelectValue placeholder="Selecciona un módulo activo..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="unselected" className="font-bold text-slate-500">-- Vista General (Sin módulo) --</SelectItem>
                {activeSubjects.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedSubjectId && (
              <Button variant="ghost" size="icon" onClick={() => setSelectedSubjectId(null)} className="shrink-0 text-slate-400 hover:text-rose-500">
                <XCircle className="h-5 w-5" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Registros", value: stats.total, icon: CalendarDays, color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-100" },
          { label: "Estudiantes", value: stats.uniqueStudents, icon: Users, color: "text-blue-600", bg: "bg-blue-50 border-blue-100" },
          { label: "Presentes", value: stats.presentes, icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
          { label: "Ausentes", value: stats.ausentes, icon: XCircle, color: "text-red-600", bg: "bg-red-50 border-red-100" },
          { label: "Excusados", value: stats.excusados, icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
        ].map(s => (
          <div key={s.label} className={`rounded-xl border p-3.5 ${s.bg} transition-all hover:shadow-sm`}>
            <div className="flex items-center gap-2 mb-1">
              <s.icon className={`h-4 w-4 ${s.color}`} />
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{s.label}</span>
            </div>
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Search + Quick Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={selectedSubjectId ? "Buscar estudiante, sede o programa..." : "Selecciona un módulo arriba para buscar"}
            value={search}
            disabled={!selectedSubjectId}
            onChange={e => setSearch(e.target.value)}
            className="pl-10 h-11 text-sm border-slate-200 bg-white shadow-sm focus-visible:ring-indigo-500 disabled:opacity-50"
          />
        </div>
        <div className="flex gap-1.5 bg-slate-100 rounded-lg p-1 shrink-0 opacity-100 transition-opacity">
          {([
            { key: "all", label: "Todos" },
            { key: "presente", label: "✓ Presentes" },
            { key: "ausente", label: "✗ Ausentes" },
            { key: "excusado", label: "E Excusados" },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                statusFilter === f.key
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50 border-b border-slate-200">
              <TableRow>
                <TableHead className="font-bold text-slate-700 pl-5 w-[110px]">Fecha</TableHead>
                <TableHead className="font-bold text-slate-700">Estudiante</TableHead>
                <TableHead className="font-bold text-slate-700">Materia</TableHead>
                <TableHead className="font-bold text-slate-700 hidden lg:table-cell">Programa</TableHead>
                <TableHead className="font-bold text-slate-700 hidden md:table-cell">Sede</TableHead>
                <TableHead className="font-bold text-slate-700 text-center w-[100px]">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!selectedSubjectId ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-48 text-center text-slate-500 bg-slate-50/50">
                    <div className="flex flex-col items-center gap-3">
                      <div className="p-4 rounded-full bg-indigo-100 text-indigo-500">
                        <CalendarDays className="h-8 w-8" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-700 text-lg">Selecciona un módulo</p>
                        <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                          Elige una materia activa en la parte superior para cargar sus registros de asistencia y evitar sobrecargar el sistema.
                        </p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <ClipboardList className="h-10 w-10 text-slate-300" />
                      <p className="font-medium">Sin registros de asistencia</p>
                      <p className="text-xs text-slate-400">Los tutores deben tomar asistencia desde el portal de materias.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((r: any) => (
                  <TableRow key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <TableCell className="pl-5 text-sm font-medium text-slate-600">
                      {r.sessionDate ? new Date(r.sessionDate).toLocaleDateString("es-ES", { day: '2-digit', month: 'short' }) : "—"}
                    </TableCell>
                    <TableCell>
                      <p className="font-bold text-slate-800 text-sm">{r.studentName}</p>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{r.subjectName}</TableCell>
                    <TableCell className="text-sm text-slate-500 hidden lg:table-cell">{r.programName}</TableCell>
                    <TableCell className="text-sm text-slate-500 hidden md:table-cell">{r.campusName}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className={`text-[10px] uppercase tracking-wider py-0.5 font-black border ${
                        r.status === 'presente' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        r.status === 'ausente' ? 'bg-red-50 text-red-700 border-red-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {r.status === 'presente' ? '✓' : r.status === 'ausente' ? '✗' : 'E'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-muted-foreground">
              Mostrando {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} de {filtered.length}
            </p>
            <div className="flex gap-1">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="h-7 text-xs cursor-pointer">
                Anterior
              </Button>
              <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="h-7 text-xs cursor-pointer">
                Siguiente
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
