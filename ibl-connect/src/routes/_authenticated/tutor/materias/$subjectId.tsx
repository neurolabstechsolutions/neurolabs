import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ArrowLeft, BookOpen, FileText, Upload, Trash2, CheckCircle, Video, Link as LinkIcon, MessageSquare, Image as ImageIcon, Save, Activity, Users, Download, Target, Radio, Play, Square, ExternalLink, Calendar, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useProfile } from "@/hooks/useProfile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const Route = createFileRoute("/_authenticated/tutor/materias/$subjectId")({
  component: TutorSubjectDetails,
});

function TutorSubjectDetails() {
  const { subjectId } = Route.useParams();
  const { user } = useAuth();
  const { profile } = useProfile();
  
  const [subject, setSubject] = useState<any>(null);
  const [units, setUnits] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [allResourceViews, setAllResourceViews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Upload/Create state
  const [activeTab, setActiveTab] = useState("presentacion");
  const [isUploading, setIsUploading] = useState(false);
  const [newResource, setNewResource] = useState({ unit_id: "", title: "", type: "document", url: "" });
  const [newActivity, setNewActivity] = useState({ unit_id: "", title: "", description: "", max_score: 5.0, activity_type: "tarea", starts_at: "", ends_at: "" });
  const [newUnit, setNewUnit] = useState({ title: "", description: "" });

  // Presentation Form state
  const [presentationForm, setPresentationForm] = useState({ banner_url: "", announcement: "", description: "", objectives: "" });
  const [isSavingPresentation, setIsSavingPresentation] = useState(false);

  // Live sessions state
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  const [newLiveSession, setNewLiveSession] = useState({ title: "", scheduled_at: "" });
  const [isCreatingLive, setIsCreatingLive] = useState(false);

  // Attendance state
  const [attendanceSessions, setAttendanceSessions] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [newAttendanceSession, setNewAttendanceSession] = useState({ title: "", session_date: new Date().toISOString().split('T')[0], live_session_id: "" });
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [selectedAttendanceSession, setSelectedAttendanceSession] = useState<string | null>(null);

  // Grading state
  const [gradingDraft, setGradingDraft] = useState<Record<string, { score: number; feedback: string }>>({});

  async function loadData() {
    if (!user) return;
    setLoading(true);

    const { data: sub } = await supabase.from("subjects").select("*").eq("id", subjectId).single();
    setSubject(sub);
    if (sub) {
      setPresentationForm({
        banner_url: sub.banner_url || "",
        announcement: sub.announcement || "",
        description: sub.description || "",
        objectives: sub.objectives || ""
      });
    }

    const { data: uns } = await supabase.from("subject_units").select("*").eq("subject_id", subjectId).order("sort_order");
    setUnits(uns ?? []);

    if (uns && uns.length > 0) {
      const unitIds = uns.map((u: any) => u.id);
      
      const { data: res } = await supabase.from("unit_resources").select("*").in("unit_id", unitIds).order("created_at");
      setResources(res ?? []);

      const { data: acts } = await supabase.from("unit_activities").select("*").in("unit_id", unitIds).order("created_at");
      setActivities(acts ?? []);

      if (acts && acts.length > 0) {
        const actIds = acts.map((a: any) => a.id);
        const { data: subs, error: subsErr } = await supabase
          .from("activity_submissions")
          .select("*")
          .in("activity_id", actIds)
          .order("submitted_at", { ascending: false });
        if (subsErr) console.error("Error fetching submissions:", subsErr);
        setSubmissions(subs ?? []);
      }
      
      const { data: views } = await supabase.from("user_resource_views").select("*").in("resource_id", res?.map((r: any) => r.id) || []);
      setAllResourceViews(views ?? []);
    }

    const { data: enrs, error: enrsErr } = await supabase.from("enrollments").select("*").eq("subject_id", subjectId);
    if (enrsErr) console.error("Error fetching enrollments:", enrsErr);
    
    // Fetch profiles separately to avoid PostgREST relationship errors
    let enrollmentsWithProfiles = enrs ?? [];
    if (enrs && enrs.length > 0) {
      const userIds = enrs.map(e => e.user_id);
      const { data: profs } = await supabase.from("profiles").select("*").in("user_id", userIds);
      if (profs) {
        const profsMap = Object.fromEntries(profs.map(p => [p.user_id, p]));
        enrollmentsWithProfiles = enrs.map(e => ({ ...e, profiles: profsMap[e.user_id] }));
      }
    }
    setEnrollments(enrollmentsWithProfiles);

    setLoading(false);
  }

  async function loadLiveSessions() {
    const { data } = await supabase
      .from("live_sessions")
      .select("*")
      .eq("subject_id", subjectId)
      .order("created_at", { ascending: false });
    setLiveSessions(data ?? []);
  }

  async function loadAttendance() {
    const { data: sessions } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("subject_id", subjectId)
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false });
    
    setAttendanceSessions(sessions ?? []);

    const { data: records } = await supabase
      .from("attendance_records")
      .select("*")
      .eq("subject_id", subjectId);
    
    setAttendanceRecords(records ?? []);
  }

  const createLiveSession = async () => {
    if (!newLiveSession.title.trim()) return toast.error("Escribe un título para la clase");
    setIsCreatingLive(true);
    // Generate URL-safe room name
    const roomName = `ibl-${subject?.code?.toLowerCase().replace(/[^a-z0-9]/g, "-") || "clase"}-${Date.now()}`;
    const { error } = await supabase.from("live_sessions").insert({
      subject_id: subjectId,
      tutor_id: user?.id,
      title: newLiveSession.title,
      room_name: roomName,
      scheduled_at: newLiveSession.scheduled_at || null,
      is_active: false
    });
    setIsCreatingLive(false);
    if (error) return toast.error(error.message);
    toast.success("Sala creada. Actívala cuando empiece la clase.");
    setNewLiveSession({ title: "", scheduled_at: "" });
    loadLiveSessions();
  };

  const toggleLiveSession = async (session: any) => {
    const { error } = await supabase
      .from("live_sessions")
      .update({ is_active: !session.is_active })
      .eq("id", session.id);
    if (error) return toast.error(error.message);
    toast.success(session.is_active ? "Clase finalizada" : "¡Clase iniciada! Los estudiantes pueden unirse ahora.");
    loadLiveSessions();
  };

  const deleteLiveSession = async (id: string) => {
    if (!confirm("¿Eliminar esta sesión?")) return;
    await supabase.from("live_sessions").delete().eq("id", id);
    loadLiveSessions();
  };

  const createAttendanceSession = async () => {
    if (!newAttendanceSession.title.trim() || !newAttendanceSession.session_date) {
      return toast.error("Ingresa título y fecha para la sesión");
    }
    const { data, error } = await supabase.from("attendance_sessions").insert({
      subject_id: subjectId,
      title: newAttendanceSession.title,
      session_date: newAttendanceSession.session_date,
      live_session_id: newAttendanceSession.live_session_id || null,
      created_by: user?.id
    }).select().single();

    if (error) return toast.error(error.message);
    toast.success("Sesión de asistencia creada");
    setSelectedAttendanceSession(data.id);
    setNewAttendanceSession({ title: "", session_date: new Date().toISOString().split('T')[0], live_session_id: "" });
    loadAttendance();
  };

  const handleAttendanceChange = (userId: string, status: string) => {
    setAttendanceRecords(prev => {
      const existing = prev.find(r => r.session_id === selectedAttendanceSession && r.user_id === userId);
      if (existing) {
        return prev.map(r => (r.session_id === selectedAttendanceSession && r.user_id === userId) ? { ...r, status } : r);
      } else {
        return [...prev, { session_id: selectedAttendanceSession, user_id: userId, subject_id: subjectId, status }];
      }
    });
  };

  const saveAttendanceSession = async () => {
    if (!selectedAttendanceSession) return;
    setSavingAttendance(true);
    
    const records = attendanceRecords.filter(r => r.session_id === selectedAttendanceSession);
    const payload = records.map(r => ({
      session_id: r.session_id,
      user_id: r.user_id,
      subject_id: r.subject_id,
      status: r.status,
      recorded_by: user?.id
    }));

    if (payload.length > 0) {
      const { error } = await supabase.from("attendance_records").upsert(payload, { onConflict: "session_id, user_id" });
      if (error) {
        toast.error("Error al guardar asistencia: " + error.message);
      } else {
        toast.success("Asistencia guardada correctamente");
      }
    } else {
      toast.info("Aún no has marcado la asistencia de ningún estudiante.");
    }
    
    setSavingAttendance(false);
    loadAttendance();
  };

  useEffect(() => { loadData(); loadLiveSessions(); loadAttendance(); }, [user, subjectId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "resource" | "banner") => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = type === "banner" ? `banners/${subjectId}/${fileName}` : `resources/${subjectId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('lms-files')
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Error al subir archivo: " + uploadError.message);
      setIsUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('lms-files').getPublicUrl(filePath);
    
    if (type === "resource") {
      setNewResource(prev => ({ ...prev, url: publicUrl }));
    } else if (type === "banner") {
      setPresentationForm(prev => ({ ...prev, banner_url: publicUrl }));
    }
    
    toast.success("Archivo subido correctamente");
    setIsUploading(false);
  };

  const savePresentation = async () => {
    setIsSavingPresentation(true);
    const { error } = await supabase.from("subjects").update({
      banner_url: presentationForm.banner_url,
      announcement: presentationForm.announcement,
      announcement_date: new Date().toISOString(),
      description: presentationForm.description,
      objectives: presentationForm.objectives
    }).eq("id", subjectId);

    setIsSavingPresentation(false);
    if (error) return toast.error(error.message);
    toast.success("Presentación del curso actualizada");
    loadData();
  };

  const createResource = async () => {
    if (!newResource.unit_id || !newResource.title || !newResource.url) {
      return toast.error("Por favor completa todos los campos del recurso");
    }
    const { error } = await supabase.from("unit_resources").insert({
      unit_id: newResource.unit_id,
      title: newResource.title,
      resource_type: newResource.type,
      url: newResource.url
    });
    if (error) return toast.error(error.message);
    toast.success("Recurso añadido");
    setNewResource({ unit_id: "", title: "", type: "document", url: "" });
    loadData();
  };

  const createUnit = async () => {
    if (!newUnit.title) {
      return toast.error("Por favor ingresa el título del tema/unidad");
    }
    const { error } = await supabase.from("subject_units").insert({
      subject_id: subjectId,
      title: newUnit.title,
      description: newUnit.description,
      sort_order: units.length + 1
    });
    if (error) return toast.error(error.message);
    toast.success("Tema / Unidad creado correctamente");
    setNewUnit({ title: "", description: "" });
    loadData();
  };

  const createActivity = async () => {
    if (!newActivity.unit_id || !newActivity.title || !newActivity.description) {
      return toast.error("Por favor completa todos los campos de la tarea");
    }
    
    if (newActivity.starts_at && newActivity.ends_at) {
      if (new Date(newActivity.ends_at) <= new Date(newActivity.starts_at)) {
        return toast.error("La fecha de cierre debe ser posterior a la de inicio");
      }
    }

    const { error } = await supabase.from("unit_activities").insert({
      unit_id: newActivity.unit_id,
      title: newActivity.title,
      description: newActivity.description,
      max_score: newActivity.max_score,
      activity_type: newActivity.activity_type,
      starts_at: newActivity.starts_at || null,
      ends_at: newActivity.ends_at || null
    });
    if (error) return toast.error(error.message);
    toast.success("Actividad creada");
    setNewActivity({ unit_id: "", title: "", description: "", max_score: 5.0, activity_type: "tarea", starts_at: "", ends_at: "" });
    loadData();
  };

  const deleteUnit = async (id: string) => {
    if(!confirm("¿Estás seguro de eliminar este tema/unidad? Se borrarán todos sus recursos y tareas asociadas.")) return;
    const { error } = await supabase.from("subject_units").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Tema / Unidad eliminado");
    loadData();
  };

  const deleteResource = async (id: string) => {
    const { error } = await supabase.from("unit_resources").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Recurso eliminado");
    loadData();
  };

  const deleteActivity = async (id: string) => {
    const { error } = await supabase.from("unit_activities").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Actividad eliminada");
    loadData();
  };

  const exportToCSV = () => {
    if (enrollments.length === 0 || activities.length === 0) return toast.error("No hay datos para exportar");
    
    // Headers
    const headers = ["Estudiante", ...activities.map(a => a.title), "Promedio Definitivo"];
    
    // Rows
    const rows = enrollments.map(enr => {
      const studentName = enr.profiles?.full_name || "Desconocido";
      const studentSubmissions = activities.map(act => {
        const sub = submissions.find(s => s.activity_id === act.id && s.user_id === enr.user_id);
        return sub?.score !== null && sub?.score !== undefined ? sub.score : "-";
      });
      const finalGrade = enr.grade !== null && enr.grade !== undefined ? enr.grade : "0.0";
      return [studentName, ...studentSubmissions, finalGrade];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Calificaciones_${subject?.code || 'Modulo'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleGradeChange = (submId: string, field: "score" | "feedback", value: string | number) => {
    setGradingDraft(prev => ({
      ...prev,
      [submId]: {
        ...prev[submId],
        [field]: value
      }
    }));
  };

  const submitGrade = async (submId: string) => {
    const draft = gradingDraft[submId];
    if (!draft || draft.score === undefined) return toast.error("Debe asignar una nota");
    
    if (draft.score < 0 || draft.score > 5) return toast.error("La nota debe ser entre 0 y 5");

    const { error } = await supabase.from("activity_submissions").update({
      score: draft.score,
      feedback: draft.feedback || "",
      graded_at: new Date().toISOString(),
      graded_by: user?.id
    }).eq("id", submId);

    if (error) return toast.error(error.message);
    toast.success("Nota y retroalimentación enviada. El promedio del estudiante se actualizará.");
    loadData();
  };

  if (loading) return <div className="p-8 text-center text-slate-400 animate-pulse">Cargando detalles del módulo...</div>;
  if (!subject) return <div className="p-8 text-center">Módulo no encontrado.</div>;

  return (
    <div className="space-y-6 max-w-6xl">
      <Link to="/tutor" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors">
        <ArrowLeft className="h-4 w-4" /> Volver a mis materias
      </Link>

      <Card className="border border-slate-200 shadow-sm bg-slate-50 overflow-hidden">
        <CardContent className="p-6 md:p-8">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-slate-500 font-bold mb-2">
            <BookOpen className="h-3.5 w-3.5" />
            Módulo {subject.module_month} • {subject.code}
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">{subject.name}</h1>
        </CardContent>
      </Card>

      <div className="flex flex-col md:flex-row gap-6 w-full items-start">
        {/* Mobile Navigation (Select) */}
        <div className="md:hidden w-full space-y-2">
          <Label className="text-sm font-bold text-slate-700">Módulo a Gestionar</Label>
          <select 
            value={activeTab} 
            onChange={(e) => setActiveTab(e.target.value)}
            className="w-full h-12 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm shadow-sm font-medium text-slate-800 appearance-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            style={{ backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`, backgroundPosition: `right 0.5rem center`, backgroundRepeat: `no-repeat`, backgroundSize: `1.5em 1.5em` }}
          >
            <option value="presentacion">Presentación</option>
            <option value="unidades">Gestión de Contenido</option>
            <option value="en-vivo">Clase en Vivo</option>
            <option value="asistencia">Asistencia</option>
            <option value="calificaciones">Calificar Entregas</option>
            <option value="notas">Libro de Notas</option>
            <option value="seguimiento">Seguimiento</option>
          </select>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col md:flex-row gap-6" orientation="vertical">
          {/* Desktop Navigation (Sidebar) */}
          <TabsList className="hidden md:flex flex-col h-auto w-64 bg-slate-50/50 p-2 rounded-xl border border-slate-200/60 shadow-sm gap-1 shrink-0 sticky top-6">
            <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Secciones</div>
            {[
              { value: "presentacion", label: "Presentación", icon: ImageIcon },
              { value: "unidades", label: "Gestión de Contenido", icon: BookOpen },
              { value: "en-vivo", label: "Clase en Vivo", icon: Radio, iconColor: "text-red-500" },
              { value: "asistencia", label: "Asistencia", icon: Users },
              { value: "calificaciones", label: "Calificar Entregas", icon: CheckCircle },
              { value: "notas", label: "Libro de Notas", icon: BookOpen },
              { value: "seguimiento", label: "Seguimiento", icon: Activity }
            ].map(tab => (
              <TabsTrigger 
                key={tab.value}
                value={tab.value} 
                className="w-full justify-start gap-3 px-3 py-2.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 data-[state=active]:bg-white data-[state=active]:text-blue-700 data-[state=active]:shadow-sm data-[state=active]:font-semibold transition-all border border-transparent data-[state=active]:border-slate-200/60"
              >
                <tab.icon className={`h-4 w-4 ${tab.iconColor || 'opacity-70'}`} /> {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          
          <div className="flex-1 w-full min-w-0">

        <TabsContent value="presentacion" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <Card className="border border-slate-200 shadow-sm">
            <CardHeader className="border-b border-slate-200 bg-slate-50">
              <CardTitle className="text-lg text-slate-800">Lo que ven los estudiantes</CardTitle>
              <CardDescription>Actualiza el banner, escribe anuncios y edita la información general del curso.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              
              <div className="space-y-2">
                <Label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-blue-500" /> Imagen del Banner
                </Label>
                <div className="flex gap-4 items-start">
                  {presentationForm.banner_url && (
                    <img src={presentationForm.banner_url} alt="Banner Preview" className="h-24 w-48 object-cover rounded-md border border-slate-200" />
                  )}
                  <div className="flex-1 space-y-2">
                    <Input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => handleFileUpload(e, "banner")}
                      disabled={isUploading}
                      className="bg-slate-50 text-slate-600"
                    />
                    <p className="text-xs text-slate-500">Sube una imagen apaisada (ideal 16:9) para que aparezca en el inicio del curso.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Avatar className="h-6 w-6 ring-1 ring-slate-200">
                    <AvatarImage src={profile?.avatar_url || ""} />
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-bold">
                      {(profile?.full_name || "T").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  Anuncio Reciente de {profile?.full_name || "Tutor"}
                </Label>
                <Textarea 
                  placeholder="Escribe un anuncio importante, mensaje de bienvenida o recordatorio para los alumnos..."
                  value={presentationForm.announcement}
                  onChange={e => setPresentationForm({...presentationForm, announcement: e.target.value})}
                  className="h-24"
                />
                <p className="text-xs text-slate-500">Este mensaje aparecerá resaltado en la página principal del estudiante.</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="space-y-2">
                  <Label className="text-sm font-bold text-slate-700">Descripción del Módulo</Label>
                  <Textarea 
                    value={presentationForm.description}
                    onChange={e => setPresentationForm({...presentationForm, description: e.target.value})}
                    className="h-32"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-bold text-slate-700">Objetivos de Aprendizaje</Label>
                  <Textarea 
                    value={presentationForm.objectives}
                    onChange={e => setPresentationForm({...presentationForm, objectives: e.target.value})}
                    className="h-32"
                  />
                </div>
              </div>

              <Button onClick={savePresentation} disabled={isSavingPresentation} className="w-full bg-slate-800 hover:bg-slate-900 text-white">
                {isSavingPresentation ? "Guardando..." : <><Save className="mr-2 h-4 w-4" /> Guardar Presentación</>}
              </Button>

            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="en-vivo" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-bold text-xl text-slate-800 flex items-center gap-2">
                <Radio className="h-5 w-5 text-red-500" /> Gestión de Clases en Vivo
              </h2>
              <p className="text-sm text-slate-500 mt-1">Crea una sala Jitsi, actívala cuando empiece la clase y los estudiantes del módulo verán el botón de unirse en su Aula Virtual.</p>
            </div>
          </div>

          {/* Create new session form */}
          <Card className="border border-slate-200 shadow-sm bg-white">
            <CardHeader className="border-b border-slate-200 bg-slate-50 pb-4">
              <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-500" /> Crear Nueva Sala de Clase
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Título de la Clase *</label>
                  <Input
                    placeholder="Ej. Clase 3 – Análisis de casos"
                    value={newLiveSession.title}
                    onChange={e => setNewLiveSession({ ...newLiveSession, title: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600">Fecha y Hora Programada (Opcional)</label>
                  <Input
                    type="datetime-local"
                    value={newLiveSession.scheduled_at}
                    onChange={e => setNewLiveSession({ ...newLiveSession, scheduled_at: e.target.value })}
                  />
                </div>
              </div>
              <Button onClick={createLiveSession} disabled={isCreatingLive} className="bg-red-600 hover:bg-red-700 text-white">
                {isCreatingLive ? "Creando sala..." : <><Radio className="mr-2 h-4 w-4" /> Crear Sala Jitsi</>}
              </Button>
            </CardContent>
          </Card>

          {/* Sessions list */}
          <div className="space-y-4">
            {liveSessions.length === 0 ? (
              <div className="text-center p-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                <Radio className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No hay clases en vivo creadas todavía.</p>
                <p className="text-slate-400 text-sm">Usa el formulario de arriba para crear tu primera sala.</p>
              </div>
            ) : (
              liveSessions.map(session => {
                const jitsiUrl = `https://meet.jit.si/${session.room_name}`;
                const scheduledDate = session.scheduled_at
                  ? new Date(session.scheduled_at).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })
                  : null;
                return (
                  <Card key={session.id} className={`border shadow-sm transition-all ${
                    session.is_active
                      ? "border-red-300 bg-red-50 shadow-red-100"
                      : "border-slate-200 bg-white"
                  }`}>
                    <CardContent className="p-5">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                            session.is_active ? "bg-red-500 text-white animate-pulse" : "bg-slate-200 text-slate-500"
                          }`}>
                            <Radio className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 truncate">{session.title}</p>
                            <div className="flex items-center gap-3 flex-wrap">
                              {session.is_active ? (
                                <span className="text-xs font-bold text-red-600 flex items-center gap-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                                  EN VIVO — Los estudiantes pueden unirse
                                </span>
                              ) : scheduledDate ? (
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Clock className="h-3 w-3" /> Programada: {scheduledDate}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">Lista para iniciar</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(jitsiUrl, "_blank")}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5 mr-1" /> Abrir Jitsi
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => toggleLiveSession(session)}
                            className={session.is_active
                              ? "bg-slate-700 hover:bg-slate-800 text-white"
                              : "bg-red-600 hover:bg-red-700 text-white"
                            }
                          >
                            {session.is_active
                              ? <><Square className="h-3.5 w-3.5 mr-1" /> Finalizar Clase</>
                              : <><Play className="h-3.5 w-3.5 mr-1" /> Iniciar Clase</>
                            }
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteLiveSession(session.id)}
                            className="text-red-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        <TabsContent value="asistencia" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Create/Select Session */}
            <div className="w-full md:w-1/3 space-y-4">
              <Card className="border border-slate-200 shadow-sm bg-white">
                <CardHeader className="border-b border-slate-200 bg-slate-50 pb-4">
                  <CardTitle className="text-base text-slate-800">Nueva Sesión</CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Título</Label>
                    <Input 
                      placeholder="Ej. Clase 1" 
                      value={newAttendanceSession.title} 
                      onChange={e => setNewAttendanceSession({...newAttendanceSession, title: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Fecha</Label>
                    <Input 
                      type="date"
                      value={newAttendanceSession.session_date} 
                      onChange={e => setNewAttendanceSession({...newAttendanceSession, session_date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Vincular a Clase en Vivo (Opcional)</Label>
                    <select 
                      className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm text-slate-800"
                      value={newAttendanceSession.live_session_id}
                      onChange={e => {
                        const sid = e.target.value;
                        const session = liveSessions.find(s => s.id === sid);
                        if (session) {
                          setNewAttendanceSession({
                            ...newAttendanceSession, 
                            live_session_id: sid,
                            title: session.title,
                            session_date: session.scheduled_at ? session.scheduled_at.split('T')[0] : newAttendanceSession.session_date
                          });
                        } else {
                          setNewAttendanceSession({...newAttendanceSession, live_session_id: sid});
                        }
                      }}
                    >
                      <option value="">-- Sin vincular --</option>
                      {liveSessions.map(ls => (
                        <option key={ls.id} value={ls.id}>{ls.title}</option>
                      ))}
                    </select>
                  </div>
                  <Button onClick={createAttendanceSession} className="w-full bg-slate-800 hover:bg-slate-900 text-white">
                    Crear Sesión
                  </Button>
                </CardContent>
              </Card>

              {attendanceSessions.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-600">Seleccionar Sesión para Tomar Lista</Label>
                  <select
                    className="w-full h-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm font-medium text-slate-800"
                    value={selectedAttendanceSession || ""}
                    onChange={e => setSelectedAttendanceSession(e.target.value)}
                  >
                    <option value="">-- Selecciona una sesión --</option>
                    {attendanceSessions.map(sess => (
                      <option key={sess.id} value={sess.id}>
                        {new Date(sess.session_date).toLocaleDateString()} - {sess.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Attendance Record List */}
            <div className="w-full md:w-2/3">
              <Card className="border border-slate-200 shadow-sm bg-white">
                <CardHeader className="border-b border-slate-200 bg-slate-50 flex flex-row items-center justify-between pb-4">
                  <CardTitle className="text-base text-slate-800">
                    {selectedAttendanceSession ? 'Toma de Asistencia' : 'Lista de Estudiantes'}
                  </CardTitle>
                  {selectedAttendanceSession && (
                    <Button 
                      onClick={saveAttendanceSession} 
                      disabled={savingAttendance}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                    >
                      {savingAttendance ? "Guardando..." : "Guardar Asistencia de esta Sesión"}
                    </Button>
                  )}
                </CardHeader>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="p-4 font-bold text-slate-700">Estudiante</th>
                        <th className="p-4 font-bold text-slate-700">Estado</th>
                        <th className="p-4 font-bold text-slate-700">Fallas Acumuladas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {enrollments.length === 0 ? (
                        <tr><td colSpan={3} className="p-8 text-center text-slate-500 italic">No hay estudiantes matriculados.</td></tr>
                      ) : (
                        enrollments.map(enr => {
                          const recordsForUser = attendanceRecords.filter(r => r.user_id === enr.user_id);
                          const totalAbsences = recordsForUser.filter(r => r.status === 'ausente').length;
                          const currentRecord = recordsForUser.find(r => r.session_id === selectedAttendanceSession);
                          const status = currentRecord ? currentRecord.status : 'presente'; // Default to presente in UI if no record yet
                          
                          const isWarning = totalAbsences >= (subject?.max_absences || 3);

                          return (
                            <tr key={enr.id} className="hover:bg-slate-50/50">
                              <td className="p-4 font-medium text-slate-800">
                                {enr.profiles?.full_name || "Estudiante Desconocido"}
                              </td>
                              <td className="p-4">
                                {selectedAttendanceSession ? (
                                  <div className="flex items-center gap-2">
                                    <label className="flex items-center gap-1 cursor-pointer">
                                      <input 
                                        type="radio" 
                                        name={`status-${enr.id}`} 
                                        value="presente"
                                        checked={status === 'presente'}
                                        onChange={() => handleAttendanceChange(enr.user_id, 'presente')}
                                        className="text-emerald-600 focus:ring-emerald-500"
                                      />
                                      <span className="text-xs text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">Presente</span>
                                    </label>
                                    <label className="flex items-center gap-1 cursor-pointer ml-2">
                                      <input 
                                        type="radio" 
                                        name={`status-${enr.id}`} 
                                        value="ausente"
                                        checked={status === 'ausente'}
                                        onChange={() => handleAttendanceChange(enr.user_id, 'ausente')}
                                        className="text-red-600 focus:ring-red-500"
                                      />
                                      <span className="text-xs text-red-700 font-medium bg-red-50 px-2 py-0.5 rounded-full">Ausente</span>
                                    </label>
                                    <label className="flex items-center gap-1 cursor-pointer ml-2">
                                      <input 
                                        type="radio" 
                                        name={`status-${enr.id}`} 
                                        value="excusado"
                                        checked={status === 'excusado'}
                                        onChange={() => handleAttendanceChange(enr.user_id, 'excusado')}
                                        className="text-amber-600 focus:ring-amber-500"
                                      />
                                      <span className="text-xs text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded-full">Excusado</span>
                                    </label>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-xs italic">Seleccione una sesión</span>
                                )}
                              </td>
                              <td className="p-4">
                                <Badge variant="outline" className={isWarning ? "bg-red-50 text-red-700 border-red-200" : "bg-slate-50 text-slate-700 border-slate-200"}>
                                  {totalAbsences} / {subject?.max_absences || 3}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          </div>

          {/* Historial de Asistencia */}
          <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white mt-6">
            <CardHeader className="bg-slate-50 border-b border-slate-200 pb-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" /> Historial de Asistencia
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold text-slate-700 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[1px_0_0_0_#e2e8f0]">Estudiante</th>
                    {attendanceSessions.map(sess => (
                      <th key={sess.id} className="p-4 font-bold text-slate-700 text-center border-r border-slate-100 min-w-[100px]">
                        <div className="truncate max-w-[120px] mx-auto" title={sess.title}>{sess.title}</div>
                        <div className="text-[10px] text-slate-400 font-normal mt-1">{new Date(sess.session_date).toLocaleDateString()}</div>
                      </th>
                    ))}
                    {attendanceSessions.length === 0 && (
                      <th className="p-4 text-slate-500 italic font-normal">Sin sesiones</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr><td colSpan={attendanceSessions.length + 1} className="p-8 text-center text-slate-500 italic">No hay estudiantes matriculados.</td></tr>
                  ) : (
                    enrollments.map(enr => (
                      <tr key={enr.id} className="hover:bg-slate-50/50">
                        <td className="p-4 font-medium text-slate-800 sticky left-0 bg-white z-10 border-r border-slate-200 shadow-[1px_0_0_0_#e2e8f0]">
                          {enr.profiles?.full_name || "Estudiante Desconocido"}
                        </td>
                        {attendanceSessions.map(sess => {
                          const record = attendanceRecords.find(r => r.session_id === sess.id && r.user_id === enr.user_id);
                          return (
                            <td key={sess.id} className="p-4 text-center border-r border-slate-100">
                              {record ? (
                                record.status === 'presente' ? (
                                  <span className="text-emerald-500 text-lg font-bold" title="Presente">✓</span>
                                ) : record.status === 'ausente' ? (
                                  <span className="text-red-500 text-lg font-bold" title="Ausente">✗</span>
                                ) : (
                                  <span className="text-amber-500 text-lg font-bold" title="Excusado">E</span>
                                )
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          );
                        })}
                        {attendanceSessions.length === 0 && <td></td>}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="unidades" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Create Unit Form */}
            <Card className="border border-slate-200 shadow-sm flex flex-col">
              <CardHeader className="pb-4 border-b border-slate-200 bg-slate-50">
                <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-indigo-500" /> Crear Tema / Unidad
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Título del Tema</Label>
                  <Input 
                    value={newUnit.title} 
                    onChange={e => setNewUnit({...newUnit, title: e.target.value})} 
                    placeholder="Ej. Semana 1: Introducción" 
                  />
                </div>
                <div className="space-y-1.5 flex-1">
                  <Label className="text-xs font-bold text-slate-600">Descripción (Opcional)</Label>
                  <Textarea 
                    value={newUnit.description} 
                    onChange={e => setNewUnit({...newUnit, description: e.target.value})} 
                    placeholder="Describe de qué trata este tema..."
                    className="h-20 resize-none"
                  />
                </div>
                <Button onClick={createUnit} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white mt-auto">
                  Añadir Tema
                </Button>
              </CardContent>
            </Card>
            
            {/* Create Resource Form */}
            <Card className="border border-slate-200 shadow-sm flex flex-col">
              <CardHeader className="pb-4 border-b border-slate-200 bg-slate-50">
                <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                  <Upload className="h-4 w-4 text-blue-500" /> Subir Recurso o Clase
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Unidad</Label>
                  <select 
                    className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm text-slate-800"
                    value={newResource.unit_id}
                    onChange={(e) => setNewResource({...newResource, unit_id: e.target.value})}
                  >
                    <option value="">Selecciona una unidad...</option>
                    {units.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Título del Recurso</Label>
                  <Input 
                    value={newResource.title} 
                    onChange={e => setNewResource({...newResource, title: e.target.value})} 
                    placeholder="Ej. Lectura Capítulo 1" 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Tipo</Label>
                    <select 
                      className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm text-slate-800"
                      value={newResource.type}
                      onChange={(e) => setNewResource({...newResource, type: e.target.value})}
                    >
                      <option value="document">Documento / PDF</option>
                      <option value="video">Clase Grabada (Video)</option>
                      <option value="link">Enlace Externo</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">URL o Archivo</Label>
                    {newResource.type === 'document' ? (
                       <Input 
                         type="file" 
                         accept=".pdf,.doc,.docx"
                         onChange={(e) => handleFileUpload(e, "resource")}
                         disabled={isUploading}
                         className="text-slate-600"
                       />
                    ) : (
                      <Input 
                        placeholder="https://..." 
                        value={newResource.url}
                        onChange={e => setNewResource({...newResource, url: e.target.value})}
                      />
                    )}
                  </div>
                </div>
                <Button onClick={createResource} disabled={isUploading} className="w-full bg-blue-600 hover:bg-blue-700 text-white mt-auto">
                  {isUploading ? "Subiendo..." : "Añadir Recurso"}
                </Button>
              </CardContent>
            </Card>

            {/* Create Activity Form */}
            <Card className="border border-slate-200 shadow-sm flex flex-col">
              <CardHeader className="pb-4 border-b border-slate-200 bg-slate-50">
                <CardTitle className="text-base text-slate-800 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-500" /> Crear Tarea / Actividad
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4 flex-1 flex flex-col">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Unidad</Label>
                  <select 
                    className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm text-slate-800"
                    value={newActivity.unit_id}
                    onChange={(e) => setNewActivity({...newActivity, unit_id: e.target.value})}
                  >
                    <option value="">Selecciona una unidad...</option>
                    {units.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Título de la Actividad</Label>
                  <Input 
                    value={newActivity.title} 
                    onChange={e => setNewActivity({...newActivity, title: e.target.value})} 
                    placeholder="Ej. Ensayo sobre Génesis" 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Tipo de Evaluación</Label>
                  <select 
                    className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-sm shadow-sm text-slate-800"
                    value={newActivity.activity_type}
                    onChange={(e) => setNewActivity({...newActivity, activity_type: e.target.value})}
                  >
                    <option value="tarea">Tarea Regular (Ensayo, PDF, Escrito)</option>
                    <option value="quiz">Examen / Quiz Final</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Inicio (Opcional)</Label>
                    <Input 
                      type="datetime-local" 
                      value={newActivity.starts_at} 
                      onChange={e => setNewActivity({...newActivity, starts_at: e.target.value})}
                      className="text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">Cierre (Opcional)</Label>
                    <Input 
                      type="datetime-local" 
                      value={newActivity.ends_at} 
                      onChange={e => setNewActivity({...newActivity, ends_at: e.target.value})}
                      className="text-xs"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">Instrucciones</Label>
                  <Textarea 
                    value={newActivity.description} 
                    onChange={e => setNewActivity({...newActivity, description: e.target.value})} 
                    placeholder="Escribe las instrucciones de lo que el alumno debe hacer y subir..."
                    className="h-16 resize-none"
                  />
                </div>
                <Button onClick={createActivity} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white mt-auto">
                  Crear Actividad Evaluativa
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Units List */}
          <div className="space-y-4">
            <h3 className="font-bold text-xl text-slate-800">Unidades del Módulo</h3>
            {units.map(unit => {
              const unitRes = resources.filter(r => r.unit_id === unit.id);
              const unitActs = activities.filter(a => a.unit_id === unit.id);

              return (
                <Card key={unit.id} className="border border-slate-200 shadow-sm overflow-hidden">
                  <CardHeader className="bg-slate-50 py-3 border-b border-slate-200 flex flex-row items-center justify-between">
                    <CardTitle className="text-base text-slate-800 m-0">{unit.title}</CardTitle>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8" onClick={() => deleteUnit(unit.id)}>
                      <Trash2 className="h-4 w-4 mr-1.5" /> Eliminar Tema
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x border-slate-200">
                      
                      {/* Left: Resources */}
                      <div className="p-4 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                          <BookOpen className="h-3.5 w-3.5" /> Recursos de Estudio ({unitRes.length})
                        </h4>
                        {unitRes.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No hay recursos.</p>
                        ) : (
                          <ul className="space-y-2">
                            {unitRes.map(r => (
                              <li key={r.id} className="flex items-start justify-between bg-white border border-slate-200 p-2.5 rounded-lg shadow-sm">
                                <div className="flex items-start gap-2.5 overflow-hidden">
                                  {r.resource_type === 'video' ? <Video className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> : 
                                   r.resource_type === 'link' ? <LinkIcon className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" /> : 
                                   <FileText className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />}
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-slate-800 truncate">{r.title}</p>
                                    <a href={r.url} target="_blank" rel="noreferrer" className="text-[10px] text-blue-600 hover:underline truncate block max-w-[200px]">Abrir archivo/enlace</a>
                                  </div>
                                </div>
                                <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:bg-red-50 hover:text-red-600 shrink-0" onClick={() => deleteResource(r.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Right: Activities */}
                      <div className="p-4 space-y-3 bg-slate-50/50">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                          <FileText className="h-3.5 w-3.5" /> Tareas Evaluables ({unitActs.length})
                        </h4>
                        {unitActs.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No hay tareas asignadas.</p>
                        ) : (
                          <ul className="space-y-2">
                            {unitActs.map(a => {
                              const now = new Date();
                              let actStatus = 'active';
                              if (a.starts_at && new Date(a.starts_at) > now) actStatus = 'upcoming';
                              if (a.ends_at && new Date(a.ends_at) < now) actStatus = 'closed';

                              return (
                                <li key={a.id} className="flex items-start justify-between bg-white border border-slate-200 shadow-sm p-3 rounded-lg">
                                  <div>
                                    <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                                      {a.title}
                                      {a.activity_type === 'quiz' && <Target className="h-3.5 w-3.5 text-blue-500" />}
                                    </p>
                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{a.description}</p>
                                    <div className="flex gap-2 items-center mt-2 flex-wrap">
                                      <Badge variant="outline" className="text-[9px] border-emerald-200 text-emerald-700 bg-emerald-50">
                                        Puntaje Max: {a.max_score}
                                      </Badge>
                                      {actStatus === 'upcoming' && (
                                        <Badge variant="outline" className="text-[9px] border-slate-200 text-slate-500 bg-slate-50">
                                          Próximamente
                                        </Badge>
                                      )}
                                      {actStatus === 'active' && (a.starts_at || a.ends_at) && (
                                        <Badge variant="outline" className="text-[9px] border-blue-200 text-blue-700 bg-blue-50">
                                          Activa
                                        </Badge>
                                      )}
                                      {actStatus === 'closed' && (
                                        <Badge variant="outline" className="text-[9px] border-red-200 text-red-700 bg-red-50">
                                          Cerrada
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500 hover:bg-red-50 hover:text-red-600 shrink-0" onClick={() => deleteActivity(a.id)}>
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </div>

                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="calificaciones" className="space-y-4 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          {(() => {
            // Grade levels definition (matches calificaciones.tsx system)
            const GRADE_LEVELS = [
              { label: "Insuficiente", value: 1.5, color: "bg-red-100 text-red-700 border-red-200 hover:bg-red-200", dot: "bg-red-500" },
              { label: "Aceptable",    value: 3.0, color: "bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200", dot: "bg-amber-500" },
              { label: "Bueno",        value: 4.0, color: "bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-200", dot: "bg-blue-500" },
              { label: "Excelente",    value: 5.0, color: "bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200", dot: "bg-emerald-500" },
            ];

            const getGradeLevel = (score: number | null) => {
              if (score === null) return null;
              if (score >= 5.0) return GRADE_LEVELS[3];
              if (score >= 4.0) return GRADE_LEVELS[2];
              if (score >= 3.0) return GRADE_LEVELS[1];
              return GRADE_LEVELS[0];
            };

            // Group submissions by activity for easier filtering
            const pendingCount = submissions.filter(s => s.score === null).length;
            const gradedCount = submissions.filter(s => s.score !== null).length;

            // Selected submission state - stored as local variable extracted from the render
            // We'll use the first submission's id as a type reference
            const selectedSubId: string | null = (window as any).__selectedSubId ?? null;
            const setSelectedSubId = (id: string | null) => {
              (window as any).__selectedSubId = id;
            };

            const selectedSub = selectedSubId ? submissions.find(s => s.id === selectedSubId) : null;
            const selectedActivity = selectedSub ? activities.find(a => a.id === selectedSub.activity_id) : null;
            const selectedUnit = selectedActivity ? units.find(u => u.id === selectedActivity.unit_id) : null;
            const selectedStudent = selectedSub ? enrollments.find(e => e.user_id === selectedSub.user_id)?.profiles : null;
            const selectedDraftScore = selectedSub ? (gradingDraft[selectedSub.id]?.score ?? selectedSub.score ?? null) : null;
            const selectedDraftFeedback = selectedSub ? (gradingDraft[selectedSub.id]?.feedback ?? selectedSub.feedback ?? "") : "";

            const quickPhrases = ["Buen trabajo, sigue así.", "Revisar ortografía.", "Falta profundizar más.", "Argumentos sólidos."];

            return (
              <>
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-xl text-slate-800">Entregas de Estudiantes</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Haz clic en una fila para calificar</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 font-medium">{pendingCount} Pendientes</Badge>
                    <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 font-medium">{gradedCount} Calificadas</Badge>
                  </div>
                </div>

                {submissions.length === 0 ? (
                  <Card className="border-dashed border-slate-200 bg-slate-50 shadow-none">
                    <CardContent className="py-16 text-center text-slate-500">
                      <CheckCircle className="h-12 w-12 mx-auto mb-3 text-emerald-400" />
                      No hay entregas registradas aún.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="flex gap-6 items-start">
                    {/* Left: Compact Submissions Table */}
                    <div className={`flex-1 min-w-0 ${selectedSub ? 'hidden lg:block' : ''}`}>
                      <Card className="border border-slate-200 shadow-sm overflow-hidden">
                        <div className="divide-y divide-slate-100">
                          {submissions.map(sub => {
                            const activity = activities.find(a => a.id === sub.activity_id);
                            const unit = units.find(u => u.id === activity?.unit_id);
                            const studentProfile = enrollments.find(e => e.user_id === sub.user_id)?.profiles;
                            const isGraded = sub.score !== null;
                            const gradeLevel = getGradeLevel(sub.score);
                            const isSelected = selectedSubId === sub.id;

                            return (
                              <button
                                key={sub.id}
                                onClick={() => { setSelectedSubId(isSelected ? null : sub.id); window.dispatchEvent(new Event('grading-panel-change')); }}
                                className={`w-full flex items-center gap-4 px-5 py-3.5 text-left transition-all hover:bg-slate-50 ${isSelected ? 'bg-blue-50/70 border-l-2 border-l-blue-500' : 'border-l-2 border-l-transparent'}`}
                              >
                                {/* Avatar */}
                                <div className={`h-9 w-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
                                  {(studentProfile?.full_name || "?").charAt(0).toUpperCase()}
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-slate-800 text-sm truncate">{studentProfile?.full_name || "Desconocido"}</p>
                                  <p className="text-xs text-slate-400 truncate">{unit?.title} · {activity?.title}</p>
                                </div>

                                {/* Grade Badge */}
                                <div className="shrink-0 flex flex-col items-end gap-1">
                                  {isGraded ? (
                                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${gradeLevel?.color}`}>
                                      {gradeLevel?.label}
                                    </span>
                                  ) : (
                                    <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold border bg-amber-50 text-amber-700 border-amber-200">
                                      Pendiente
                                    </span>
                                  )}
                                  <span className="text-[10px] text-slate-400">{new Date(sub.submitted_at).toLocaleDateString()}</span>
                                </div>

                                {/* Arrow */}
                                <div className={`shrink-0 transition-transform ${isSelected ? 'rotate-0 text-blue-500' : '-rotate-90 text-slate-300'}`}>
                                  ▼
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </Card>
                    </div>

                    {/* Right: Grading Panel (Sticky Slide-in) */}
                    {selectedSub && (
                      <div className="w-full lg:w-[360px] shrink-0 lg:sticky top-6 animate-in slide-in-from-right-4 duration-300">
                        <Card className="border border-slate-200/60 shadow-lg rounded-2xl overflow-hidden">
                          {/* Panel Header */}
                          <div className="bg-slate-800 text-white px-6 py-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Panel de Evaluación</p>
                                <h3 className="font-bold text-lg leading-snug">{selectedStudent?.full_name || "Estudiante"}</h3>
                                <p className="text-xs text-slate-300 mt-1">{selectedUnit?.title} · {selectedActivity?.title}</p>
                              </div>
                              <button onClick={() => { setSelectedSubId(null); window.dispatchEvent(new Event('grading-panel-change')); }} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 mt-0.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider lg:hidden">Volver</span>
                                <span className="text-xl leading-none">✕</span>
                              </button>
                            </div>
                          </div>

                          <CardContent className="p-5 space-y-5">
                            {/* Submission Content */}
                            {(selectedSub.content || selectedSub.file_url) && (
                              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
                                <Label className="text-[10px] font-bold tracking-widest text-slate-400 uppercase block">Entrega del Estudiante</Label>
                                {selectedSub.content && (
                                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap max-h-28 overflow-y-auto">{selectedSub.content}</p>
                                )}
                                {selectedSub.file_url && (
                                  <a href={selectedSub.file_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 transition-colors">
                                    <FileText className="h-3.5 w-3.5" /> Ver archivo adjunto
                                  </a>
                                )}
                              </div>
                            )}

                            {/* Grade Selector */}
                            <div className="space-y-2.5">
                              <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Calificación</Label>
                              <div className="grid grid-cols-2 gap-2">
                                {GRADE_LEVELS.map(level => (
                                  <button
                                    key={level.label}
                                    onClick={() => handleGradeChange(selectedSub.id, "score", level.value)}
                                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                                      selectedDraftScore === level.value
                                        ? `${level.color} ring-2 ring-offset-1 ring-current shadow-sm`
                                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
                                    }`}
                                  >
                                    <span className={`h-2 w-2 rounded-full shrink-0 ${selectedDraftScore === level.value ? level.dot : 'bg-slate-300'}`} />
                                    {level.label}
                                    <span className="ml-auto text-xs opacity-60 font-mono">{level.value.toFixed(1)}</span>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Feedback */}
                            <div className="space-y-2">
                              <Label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                                <MessageSquare className="h-3 w-3" /> Retroalimentación
                              </Label>
                              <Textarea
                                placeholder="Ej. Excelente análisis, argumentos bien sustentados. Te sugiero..."
                                value={selectedDraftFeedback}
                                onChange={(e) => handleGradeChange(selectedSub.id, "feedback", e.target.value)}
                                className="h-24 text-sm resize-none bg-white border-slate-200 rounded-xl"
                              />
                              <div className="flex flex-wrap gap-1.5">
                                {quickPhrases.map((phrase, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => {
                                      const current = selectedDraftFeedback.trim();
                                      handleGradeChange(selectedSub.id, "feedback", current ? `${current} ${phrase}` : phrase);
                                    }}
                                    className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-md border border-slate-200 font-medium transition-colors"
                                  >
                                    + {phrase}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Submit */}
                            <Button
                              onClick={() => submitGrade(selectedSub.id)}
                              className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow group transition-all"
                              disabled={selectedDraftScore === null}
                            >
                              <Save className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                              {selectedSub.score !== null ? "Actualizar Evaluación" : "Guardar Calificación"}
                            </Button>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </div>
                )}
              </>
            );
          })()}
        </TabsContent>

        <TabsContent value="seguimiento" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-xl text-slate-800 flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-600" /> Analíticas de Conectividad y Progreso
            </h2>
            <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
              {enrollments.length} Estudiantes
            </Badge>
          </div>

          <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold text-slate-700">Estudiante</th>
                    <th className="p-4 font-bold text-slate-700">Progreso</th>
                    <th className="p-4 font-bold text-slate-700">Visitas al Portal</th>
                    <th className="p-4 font-bold text-slate-700">Última Conexión</th>
                    <th className="p-4 font-bold text-slate-700">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr><td colSpan={5} className="p-8 text-center text-slate-500 italic">No hay estudiantes matriculados.</td></tr>
                  ) : (
                    enrollments.map(enr => {
                      // Calculate progress
                      const totalItems = activities.length + resources.length;
                      const userSubmissions = submissions.filter(s => s.user_id === enr.user_id).length;
                      const userViews = allResourceViews.filter(rv => rv.user_id === enr.user_id);
                      const userViewsCount = userViews.length;
                      const progress = totalItems === 0 ? 0 : Math.min(100, Math.round(((userSubmissions + userViewsCount) / totalItems) * 100));
                      
                      let lastAccessText = "Nunca";
                      let daysSinceLastAccess = Infinity;
                      if (enr.last_accessed_at) {
                        daysSinceLastAccess = Math.floor((new Date().getTime() - new Date(enr.last_accessed_at).getTime()) / (1000 * 3600 * 24));
                        if (daysSinceLastAccess === 0) lastAccessText = "Hoy";
                        else if (daysSinceLastAccess === 1) lastAccessText = "Ayer";
                        else lastAccessText = `Hace ${daysSinceLastAccess} días`;
                      }

                      // Semáforo de Riesgo
                      let dotColor = "bg-slate-300";
                      let badgeClasses = "bg-slate-50 text-slate-700 border-slate-200";
                      let statusText = "Sin iniciar";

                      if (progress === 0 && daysSinceLastAccess > 7) {
                        dotColor = "bg-red-500 animate-pulse";
                        badgeClasses = "bg-red-50 text-red-700 border-red-200 font-bold";
                        statusText = "Riesgo Alto (Inactivo)";
                      } else if (daysSinceLastAccess > 3 || (progress < 40 && totalItems > 0)) {
                        dotColor = "bg-amber-500";
                        badgeClasses = "bg-amber-50 text-amber-700 border-amber-200 font-bold";
                        statusText = "Alerta (Atrasado)";
                      } else if (progress === 100) {
                        dotColor = "bg-emerald-500";
                        badgeClasses = "bg-emerald-50 text-emerald-700 border-emerald-200 font-bold";
                        statusText = "Excelente (Completado)";
                      } else if ((enr.access_count || 0) > 0) {
                        dotColor = "bg-blue-500";
                        badgeClasses = "bg-blue-50 text-blue-700 border-blue-200 font-bold";
                        statusText = "Normal (Activo)";
                      }

                      return (
                        <tr key={enr.id} className="hover:bg-slate-50/50 group">
                          <td className="p-4 font-medium text-slate-800 flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                              {enr.profiles?.full_name?.charAt(0).toUpperCase() || "?"}
                            </div>
                            <div>
                              <p>{enr.profiles?.full_name || "Estudiante Desconocido"}</p>
                              <p className="text-[10px] text-slate-500 font-normal">
                                Visto: {userViewsCount} de {resources.length} recursos
                              </p>
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-3 w-48">
                              <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full transition-all ${progress === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }} />
                              </div>
                              <span className="text-xs font-bold text-slate-600">{progress}%</span>
                            </div>
                          </td>
                          <td className="p-4 text-slate-600">
                            {enr.access_count || 0} sesiones
                          </td>
                          <td className="p-4 text-slate-600">
                            {lastAccessText}
                          </td>
                          <td className="p-4">
                            <Badge variant="outline" className={`flex items-center gap-1.5 ${badgeClasses}`}>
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
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="notas" className="space-y-6 mt-6 md:mt-0 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <h2 className="font-bold text-xl text-slate-800 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600" /> Libro de Calificaciones
            </h2>
            <Button onClick={exportToCSV} variant="outline" className="flex items-center gap-2 bg-white text-slate-700 border-slate-300">
              <Download className="h-4 w-4" /> Exportar a Excel (CSV)
            </Button>
          </div>

          <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold text-slate-700 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[1px_0_0_0_#e2e8f0]">Estudiante</th>
                    {activities.map(act => (
                      <th key={act.id} className="p-4 font-bold text-slate-700 text-center border-r border-slate-100 min-w-[120px]">
                        <div className="truncate max-w-[150px] mx-auto" title={act.title}>{act.title}</div>
                        <div className="text-[10px] text-slate-400 font-normal mt-1">{act.activity_type === 'quiz' ? 'Examen/Quiz' : 'Tarea'}</div>
                      </th>
                    ))}
                    <th className="p-4 font-bold text-slate-800 text-center bg-blue-50/50">Nota Definitiva</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrollments.length === 0 ? (
                    <tr><td colSpan={activities.length + 2} className="p-8 text-center text-slate-500 italic">No hay estudiantes matriculados.</td></tr>
                  ) : (
                    enrollments.map(enr => {
                      return (
                        <tr key={enr.id} className="hover:bg-slate-50/50">
                          <td className="p-4 font-medium text-slate-800 sticky left-0 bg-white z-10 border-r border-slate-200 shadow-[1px_0_0_0_#e2e8f0]">
                            {enr.profiles?.full_name || "Estudiante Desconocido"}
                          </td>
                          {activities.map(act => {
                            const sub = submissions.find(s => s.activity_id === act.id && s.user_id === enr.user_id);
                            const isGraded = sub?.score !== null && sub?.score !== undefined;
                            return (
                              <td key={act.id} className="p-4 text-center border-r border-slate-100 font-mono">
                                {isGraded ? (
                                  <span className={`font-bold ${sub.score >= 3.0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                    {sub.score.toFixed(1)}
                                  </span>
                                ) : sub ? (
                                  <span className="text-amber-500 font-bold text-lg" title="Enviado, sin calificar">•</span>
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                            )
                          })}
                          <td className="p-4 text-center font-bold text-lg bg-blue-50/30">
                            <span className={(enr.grade || 0) >= 3.0 ? 'text-emerald-700' : (enr.grade || 0) > 0 ? 'text-red-600' : 'text-slate-400'}>
                              {enr.grade !== null && enr.grade !== undefined ? enr.grade.toFixed(1) : "0.0"}
                            </span>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
