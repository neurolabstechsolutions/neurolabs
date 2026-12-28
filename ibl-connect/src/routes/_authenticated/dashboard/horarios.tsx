import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Video, CalendarDays, Film } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/horarios")({
  component: StudentHorarios,
});

function StudentHorarios() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [programName, setProgramName] = useState("");

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: profile } = await supabase.from("profiles").select("program_id, programs(name)").eq("user_id", user!.id).maybeSingle();
      if (!profile?.program_id) {
        setLoading(false);
        return;
      }
      
      setProgramName((profile.programs as any)?.name || "");

      const { data, error } = await supabase
        .from("class_schedules")
        .select("*, subject:subjects(name)")
        .eq("program_id", profile.program_id)
        .order("day_of_week");

      if (error) throw error;
      setSchedules(data || []);
    } catch (err: any) {
      toast.error(err.message || "Error cargando horarios");
    } finally {
      setLoading(false);
    }
  };

  const DAYS_ORDER: Record<string, number> = { "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6, "Domingo": 7 };
  const sortedSchedules = [...schedules].sort((a, b) => (DAYS_ORDER[a.day_of_week] || 99) - (DAYS_ORDER[b.day_of_week] || 99));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
          <CalendarDays className="h-6 w-6 text-indigo-600" />
          Mi Horario de Clases
        </h1>
        <p className="text-slate-500 mt-1">
          {programName ? `Clases sincrónicas programadas para ${programName}.` : "Clases sincrónicas programadas."}
        </p>
      </div>

      {loading ? (
        <p className="text-slate-500 animate-pulse">Cargando horario...</p>
      ) : sortedSchedules.length === 0 ? (
        <div className="py-12 text-center text-slate-500 border border-dashed rounded-xl">
          No tienes clases programadas en este momento.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sortedSchedules.map(schedule => (
            <Card key={schedule.id} className="border border-slate-200/80 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <CardContent className="p-5">
                <div className="mb-2">
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 font-bold border-indigo-200 uppercase">
                    {schedule.day_of_week}
                  </Badge>
                </div>
                <p className="text-lg font-black text-slate-800 leading-tight mb-4">{schedule.subject?.name}</p>
                
                <div className="flex items-center gap-3 text-sm font-bold text-slate-700">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {schedule.start_time.slice(0,5)} - {schedule.end_time.slice(0,5)}
                </div>

                <div className="flex flex-col gap-2 mt-4">
                  {schedule.meeting_url && (
                    <a href={schedule.meeting_url} target="_blank" rel="noreferrer" className="flex justify-center items-center gap-2 text-xs font-bold text-white bg-indigo-600 p-2 rounded-md hover:bg-indigo-700 transition-colors">
                      <Video className="h-4 w-4" /> Entrar a Clase en Vivo
                    </a>
                  )}
                  {schedule.recording_url && (
                    <a href={schedule.recording_url} target="_blank" rel="noreferrer" className="flex justify-center items-center gap-2 text-xs font-bold text-slate-700 bg-slate-100 p-2 rounded-md hover:bg-slate-200 transition-colors">
                      <Film className="h-4 w-4" /> Ver Grabación
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
