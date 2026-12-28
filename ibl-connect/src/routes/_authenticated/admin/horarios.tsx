import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Clock, Plus, Trash2, Video, Film, Edit } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/horarios")({
  component: AdminHorarios,
});

function AdminHorarios() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [programId, setProgramId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [meetingUrl, setMeetingUrl] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [schedRes, progRes, subjRes] = await Promise.all([
        supabase.from("class_schedules").select("*, program:programs(name), subject:subjects(name)"),
        supabase.from("programs").select("id, name"),
        supabase.from("subjects").select("id, name, program_id")
      ]);
      if (schedRes.error) throw schedRes.error;
      setSchedules(schedRes.data || []);
      setPrograms(progRes.data || []);
      setSubjects(subjRes.data || []);
    } catch (err: any) {
      toast.error(err.message || "Error cargando datos");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrUpdate = async () => {
    if (!programId || !subjectId || !dayOfWeek || !startTime || !endTime) {
      return toast.error("Por favor completa los campos obligatorios");
    }
    
    try {
      const payload = {
        program_id: programId,
        subject_id: subjectId,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        meeting_url: meetingUrl || null,
        recording_url: recordingUrl || null
      };

      if (editingId) {
        const { error } = await supabase.from("class_schedules").update(payload).eq("id", editingId);
        if (error) throw error;
        toast.success("Horario actualizado exitosamente");
      } else {
        const { error } = await supabase.from("class_schedules").insert(payload);
        if (error) throw error;
        toast.success("Horario creado exitosamente");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error guardando horario");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setProgramId("");
    setSubjectId("");
    setDayOfWeek("");
    setStartTime("");
    setEndTime("");
    setMeetingUrl("");
    setRecordingUrl("");
  };

  const openEdit = (schedule: any) => {
    setEditingId(schedule.id);
    setProgramId(schedule.program_id);
    setSubjectId(schedule.subject_id);
    setDayOfWeek(schedule.day_of_week);
    setStartTime(schedule.start_time);
    setEndTime(schedule.end_time);
    setMeetingUrl(schedule.meeting_url || "");
    setRecordingUrl(schedule.recording_url || "");
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar este horario?")) return;
    try {
      const { error } = await supabase.from("class_schedules").delete().eq("id", id);
      if (error) throw error;
      toast.success("Horario eliminado");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error eliminando horario");
    }
  };

  const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

  return (
    <div className="max-w-5xl mx-auto pb-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-2">
            <Clock className="h-8 w-8 text-indigo-600" />
            Horarios de Clase
          </h1>
          <p className="text-slate-500 mt-1">Programa las clases sincrónicas en vivo.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
              <Plus className="h-4 w-4" /> Nuevo Horario
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar Horario" : "Programar Clase"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Programa Académico</label>
                <Select value={programId} onValueChange={setProgramId}>
                  <SelectTrigger><SelectValue placeholder="Selecciona un programa" /></SelectTrigger>
                  <SelectContent>
                    {programs.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Materia</label>
                <Select value={subjectId} onValueChange={setSubjectId} disabled={!programId}>
                  <SelectTrigger><SelectValue placeholder="Selecciona una materia" /></SelectTrigger>
                  <SelectContent>
                    {subjects.filter(s => s.program_id === programId).map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Día de la Semana</label>
                <Select value={dayOfWeek} onValueChange={setDayOfWeek}>
                  <SelectTrigger><SelectValue placeholder="Día" /></SelectTrigger>
                  <SelectContent>
                    {DAYS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Hora de Inicio</label>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Hora de Fin</label>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Enlace de Reunión en Vivo</label>
                <Input placeholder="https://zoom.us/..." value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">Enlace de Grabación (Opcional)</label>
                <Input placeholder="Enlace a YouTube, Drive, etc." value={recordingUrl} onChange={(e) => setRecordingUrl(e.target.value)} />
              </div>
              
              <Button onClick={handleCreateOrUpdate} className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold">
                {editingId ? "Actualizar Horario" : "Guardar Horario"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-slate-500 animate-pulse col-span-3">Cargando horarios...</p>
        ) : schedules.length === 0 ? (
          <div className="col-span-3 py-12 text-center text-slate-500 border border-dashed rounded-xl">
            No hay horarios programados.
          </div>
        ) : (
          schedules.map(schedule => (
            <Card key={schedule.id} className="border border-slate-200/80 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className="bg-indigo-50 text-indigo-700 font-bold border-indigo-200">
                    {schedule.day_of_week}
                  </Badge>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-slate-400 hover:text-red-600" onClick={() => handleDelete(schedule.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-lg font-black text-slate-800 leading-tight mb-1">{schedule.subject?.name}</p>
                <p className="text-xs font-semibold text-slate-500 mb-4">{schedule.program?.name}</p>
                
                <div className="flex items-center gap-3 text-sm font-bold text-slate-700">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {schedule.start_time.slice(0,5)} - {schedule.end_time.slice(0,5)}
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  {schedule.meeting_url && (
                    <a href={schedule.meeting_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 p-2 rounded-md hover:bg-indigo-100 transition-colors">
                      <Video className="h-4 w-4" /> Entrar a Clase
                    </a>
                  )}
                  {schedule.recording_url && (
                    <a href={schedule.recording_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-bold text-slate-600 bg-slate-100 p-2 rounded-md hover:bg-slate-200 transition-colors">
                      <Film className="h-4 w-4" /> Ver Grabación
                    </a>
                  )}
                  <Button variant="outline" size="sm" className="w-full gap-2 text-xs font-bold mt-1" onClick={() => openEdit(schedule)}>
                    <Edit className="h-3 w-3" /> Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
