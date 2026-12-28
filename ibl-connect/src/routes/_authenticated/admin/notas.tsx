import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { FileSpreadsheet, Search, Download, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/admin/notas")({
  component: NotasView,
});

type Profile = {
  user_id: string;
  full_name: string | null;
  program_id: string | null;
  verification_status: string;
};

type Program = { id: string; name: string };

type Enrollment = {
  id: string;
  user_id: string;
  academic_status: string;
  grade: number | null;
  subject: {
    id: string;
    code: string;
    name: string;
  } | null;
};

function NotasView() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const sb = supabase as any;
      try {
        const [profRes, progRes, roleRes, enrRes] = await Promise.all([
          sb.from("profiles").select("user_id, full_name, program_id, verification_status"),
          sb.from("programs").select("id, name"),
          sb.from("user_roles").select("user_id").eq("role", "student"),
          sb.from("enrollments").select("id, user_id, academic_status, grade, subject:subjects(id, code, name)")
        ]);

        const studentIds = new Set((roleRes.data || []).map((r: any) => r.user_id));
        const students = (profRes.data || []).filter((p: any) => studentIds.has(p.user_id));

        setProfiles(students);
        setPrograms(progRes.data || []);
        setEnrollments(enrRes.data || []);
      } catch (err: any) {
        toast.error("Error cargando datos: " + err.message);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const programMap = useMemo(() => {
    return Object.fromEntries(programs.map(p => [p.id, p.name]));
  }, [programs]);

  // Agrupar matriculas por estudiante
  const studentData = useMemo(() => {
    const data: Record<string, {
      profile: Profile;
      programName: string;
      enrollments: Enrollment[];
      avgGrade: number;
      approvedCount: number;
    }> = {};

    profiles.forEach(p => {
      data[p.user_id] = {
        profile: p,
        programName: programMap[p.program_id || ""] || "Sin programa",
        enrollments: [],
        avgGrade: 0,
        approvedCount: 0
      };
    });

    enrollments.forEach(e => {
      if (data[e.user_id]) {
        data[e.user_id].enrollments.push(e);
      }
    });

    // Calcular promedios
    Object.values(data).forEach(d => {
      const graded = d.enrollments.filter(e => e.grade !== null);
      if (graded.length > 0) {
        d.avgGrade = graded.reduce((sum, e) => sum + Number(e.grade), 0) / graded.length;
      }
      d.approvedCount = d.enrollments.filter(e => e.academic_status === "aprobada").length;
    });

    return Object.values(data);
  }, [profiles, enrollments, programMap]);

  const filteredData = useMemo(() => {
    if (!search) return studentData;
    const term = search.toLowerCase();
    return studentData.filter(d => (d.profile.full_name || "").toLowerCase().includes(term));
  }, [studentData, search]);

  const handleExportCSV = () => {
    const headers = ["Estudiante", "Programa", "Materia", "Codigo", "Estado Academico", "Nota Definitiva"];
    const rows: string[][] = [];

    studentData.forEach(d => {
      if (d.enrollments.length === 0) {
        rows.push([
          d.profile.full_name || "Sin nombre",
          d.programName,
          "Sin materias matriculadas",
          "",
          "",
          ""
        ]);
      } else {
        d.enrollments.forEach(e => {
          rows.push([
            d.profile.full_name || "Sin nombre",
            d.programName,
            e.subject?.name || "N/A",
            e.subject?.code || "N/A",
            e.academic_status,
            e.grade !== null ? Number(e.grade).toFixed(2) : "Sin calificar"
          ]);
        });
      }
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Tabulacion_Notas_IBL_${new Date().toISOString().split("T")[0]}.csv`;
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Tabulación general exportada a CSV exitosamente");
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-10">
      <div className="border-b border-border pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary">
            <FileSpreadsheet className="h-4 w-4" />
            <p className="text-xs uppercase tracking-[0.18em] font-bold">Gestión Académica</p>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-foreground tracking-tight mt-1">
            Tabulación de Notas
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Consolidado general de calificaciones. Tabula las notas de todos los estudiantes a formato Excel (CSV).
          </p>
        </div>
        <Button onClick={handleExportCSV} disabled={loading || studentData.length === 0} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
          <Download className="h-4 w-4" />
          Exportar Tabulación General
        </Button>
      </div>

      <Card className="border border-border/60 shadow-sm bg-card">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <CardTitle className="text-base font-bold text-foreground">Registro de Calificaciones</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre de estudiante..."
                className="pl-9 h-9 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10"></TableHead>
                  <TableHead className="font-bold">Estudiante</TableHead>
                  <TableHead className="font-bold">Programa</TableHead>
                  <TableHead className="text-center font-bold">Materias Aprobadas</TableHead>
                  <TableHead className="text-center font-bold">Promedio Definitivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                      Cargando notas...
                    </TableCell>
                  </TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                      No se encontraron estudiantes.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((d) => (
                    <React.Fragment key={d.profile.user_id}>
                      <TableRow 
                        className={`hover:bg-muted/30 cursor-pointer transition-colors ${expandedRow === d.profile.user_id ? 'bg-muted/30' : ''}`}
                        onClick={() => setExpandedRow(expandedRow === d.profile.user_id ? null : d.profile.user_id)}
                      >
                        <TableCell>
                          <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full shrink-0">
                            {expandedRow === d.profile.user_id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground">
                          {d.profile.full_name || "Sin nombre"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {d.programName}
                        </TableCell>
                        <TableCell className="text-center font-medium">
                          {d.approvedCount} <span className="text-xs text-muted-foreground">/ {d.enrollments.length}</span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={`font-black ${d.avgGrade >= 3 ? 'text-emerald-600 border-emerald-200 bg-emerald-50' : d.avgGrade > 0 ? 'text-red-600 border-red-200 bg-red-50' : 'text-slate-500'}`}>
                            {d.avgGrade > 0 ? d.avgGrade.toFixed(2) : "—"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                      {expandedRow === d.profile.user_id && (
                        <TableRow className="bg-muted/10">
                          <TableCell colSpan={5} className="p-0 border-b">
                            <div className="p-4 sm:p-6 shadow-inner animate-in slide-in-from-top-2 duration-200">
                              <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                                <FileSpreadsheet className="h-4 w-4 text-primary" />
                                Detalle de Calificaciones: {d.profile.full_name}
                              </h4>
                              {d.enrollments.length === 0 ? (
                                <p className="text-sm text-muted-foreground bg-white p-4 rounded-md border border-border">El estudiante no tiene materias matriculadas aún.</p>
                              ) : (
                                <div className="rounded-md border border-border bg-white overflow-hidden">
                                  <Table>
                                    <TableHeader>
                                      <TableRow className="bg-slate-50 hover:bg-slate-50">
                                        <TableHead className="text-xs h-8 font-semibold">Código</TableHead>
                                        <TableHead className="text-xs h-8 font-semibold">Materia</TableHead>
                                        <TableHead className="text-xs h-8 font-semibold text-center">Estado</TableHead>
                                        <TableHead className="text-xs h-8 font-semibold text-right">Nota Final</TableHead>
                                      </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                      {d.enrollments.map(e => (
                                        <TableRow key={e.id}>
                                          <TableCell className="text-xs text-muted-foreground py-2">{e.subject?.code}</TableCell>
                                          <TableCell className="text-sm font-medium py-2">{e.subject?.name}</TableCell>
                                          <TableCell className="text-center py-2">
                                            <Badge variant="outline" className="text-[10px] uppercase">
                                              {e.academic_status}
                                            </Badge>
                                          </TableCell>
                                          <TableCell className="text-right font-black py-2" style={{ color: e.grade && e.grade < 3 ? '#ef4444' : e.grade ? '#22c55e' : '' }}>
                                            {e.grade !== null ? Number(e.grade).toFixed(2) : "—"}
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </React.Fragment>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
