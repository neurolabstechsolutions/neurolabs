import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Activity, Search, AlertCircle, CheckCircle2, AlertTriangle, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/seguimiento")({
  component: AdminSeguimientoPage,
});

function AdminSeguimientoPage() {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function loadTrackingData() {
      // Fetch all enrollments with profile info and subject info
      const { data: enrs } = await supabase
        .from("enrollments")
        .select(`
          *,
          subjects(name, code),
          programs(name)
        `)
        .order("last_accessed_at", { ascending: false, nullsFirst: false });

      if (enrs) {
        // Fetch profiles
        const userIds = enrs.map((e: any) => e.user_id);
        const { data: profs } = await supabase.from("profiles").select("*").in("user_id", userIds);
        
        if (profs) {
          const profsMap = Object.fromEntries(profs.map((p: any) => [p.user_id, p]));
          const fullEnrs = enrs.map((e: any) => ({ ...e, profiles: profsMap[e.user_id] }));
          setEnrollments(fullEnrs);
        }
      }
      setLoading(false);
    }
    
    loadTrackingData();
  }, []);

  const filteredEnrollments = enrollments.filter(e => {
    const search = searchTerm.toLowerCase();
    const name = e.profiles?.full_name?.toLowerCase() || "";
    const email = e.profiles?.email?.toLowerCase() || "";
    const subject = e.subjects?.name?.toLowerCase() || "";
    return name.includes(search) || email.includes(search) || subject.includes(search);
  });

  const activeCount = enrollments.filter(e => {
    if (!e.last_accessed_at) return false;
    const days = Math.floor((new Date().getTime() - new Date(e.last_accessed_at).getTime()) / (1000 * 3600 * 24));
    return days <= 3;
  }).length;

  const atRiskCount = enrollments.filter(e => {
    if (!e.last_accessed_at) return true;
    const days = Math.floor((new Date().getTime() - new Date(e.last_accessed_at).getTime()) / (1000 * 3600 * 24));
    return days > 7 || e.access_count === 0;
  }).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
            <Activity className="h-8 w-8 text-blue-600" />
            Seguimiento y Analítica
          </h1>
          <p className="text-slate-500 mt-1">Supervisa en tiempo real el comportamiento, conexión y rendimiento de toda la matrícula.</p>
        </div>
      </div>

      {/* Global Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10"><Users className="h-16 w-16" /></div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-slate-500 uppercase">Matrículas Totales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-slate-800">{enrollments.length}</div>
            <p className="text-xs font-medium text-slate-500 mt-1">Cursos asignados actualmente</p>
          </CardContent>
        </Card>
        <Card className="border border-emerald-200 shadow-sm bg-emerald-50 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-emerald-600"><CheckCircle2 className="h-16 w-16" /></div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-emerald-700 uppercase">Estudiantes Activos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-emerald-800">{activeCount}</div>
            <p className="text-xs font-medium text-emerald-600 mt-1">Conectados en los últimos 3 días</p>
          </CardContent>
        </Card>
        <Card className="border border-red-200 shadow-sm bg-red-50 overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-10 text-red-600"><AlertTriangle className="h-16 w-16" /></div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-bold text-red-700 uppercase">Alerta de Deserción</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black text-red-800">{atRiskCount}</div>
            <p className="text-xs font-medium text-red-600 mt-1">Más de 7 días de inactividad</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border border-slate-200 shadow-sm bg-white">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="font-bold text-slate-800 text-lg">Reporte Detallado</h2>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Buscar alumno o materia..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>
        </div>
        
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-400 animate-pulse">Cargando métricas...</div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-bold text-slate-700">Estudiante</th>
                  <th className="p-4 font-bold text-slate-700">Materia / Programa</th>
                  <th className="p-4 font-bold text-slate-700">Visitas</th>
                  <th className="p-4 font-bold text-slate-700">Última Conexión</th>
                  <th className="p-4 font-bold text-slate-700">Alerta Temprana</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEnrollments.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500 italic">No se encontraron registros.</td></tr>
                ) : (
                  filteredEnrollments.map(enr => {
                    let lastAccessText = "Nunca ha entrado";
                    let daysSinceLastAccess = Infinity;
                    if (enr.last_accessed_at) {
                      daysSinceLastAccess = Math.floor((new Date().getTime() - new Date(enr.last_accessed_at).getTime()) / (1000 * 3600 * 24));
                      if (daysSinceLastAccess === 0) lastAccessText = "Hoy";
                      else if (daysSinceLastAccess === 1) lastAccessText = "Ayer";
                      else lastAccessText = `Hace ${daysSinceLastAccess} días`;
                    }

                    // Semáforo Global
                    let dotColor = "bg-slate-300";
                    let badgeClasses = "bg-slate-50 text-slate-700 border-slate-200";
                    let statusText = "Sin Iniciar";

                    if (daysSinceLastAccess > 7) {
                      dotColor = "bg-red-500 animate-pulse";
                      badgeClasses = "bg-red-50 text-red-700 border-red-200 font-bold";
                      statusText = "Riesgo de Deserción";
                    } else if (daysSinceLastAccess > 3) {
                      dotColor = "bg-amber-500";
                      badgeClasses = "bg-amber-50 text-amber-700 border-amber-200 font-bold";
                      statusText = "Atención Requerida";
                    } else if ((enr.access_count || 0) > 0) {
                      dotColor = "bg-emerald-500";
                      badgeClasses = "bg-emerald-50 text-emerald-700 border-emerald-200 font-bold";
                      statusText = "Estudiante Activo";
                    }

                    return (
                      <tr key={enr.id} className="hover:bg-slate-50/50">
                        <td className="p-4 font-medium text-slate-800 flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                            {enr.profiles?.full_name?.charAt(0).toUpperCase() || "?"}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-bold">{enr.profiles?.full_name || "Desconocido"}</p>
                            <p className="text-[10px] text-slate-500 truncate">{enr.profiles?.email}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{enr.subjects?.code || "PROG"}</span>
                            <span className="text-xs text-slate-500">{enr.subjects?.name || enr.programs?.name}</span>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600 font-mono">
                          {enr.access_count || 0}
                        </td>
                        <td className="p-4 text-slate-600">
                          {lastAccessText}
                        </td>
                        <td className="p-4">
                          <Badge variant="outline" className={`flex items-center gap-1.5 w-fit ${badgeClasses}`}>
                            <span className={`h-2 w-2 rounded-full ${dotColor}`}></span>
                            {statusText}
                          </Badge>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
