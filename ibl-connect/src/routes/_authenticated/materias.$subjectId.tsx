import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  BookOpen, GraduationCap, Wallet, Video, CheckCircle2, AlertCircle, XCircle, ListChecks,
  Play, FileText, Link as LinkIcon, MessageSquare, ChevronRight, Menu, X, Info, ArrowLeft, Target,
  Award, Clock, ClipboardList, TrendingUp, Users, Radio, ExternalLink, Calendar as CalendarIcon,
  ArrowUpRight, DollarSign
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export const Route = createFileRoute("/_authenticated/materias/$subjectId")({
  component: MateriaDetailPage,
});

type Subject = {
  id: string; code: string; name: string; unit_price: number;
  description: string | null; objectives: string | null;
  credits: number | null; weekly_hours: number | null;
  program: { id: string; name: string } | null;
  banner_url?: string | null;
  announcement?: string | null;
  announcement_date?: string | null;
  tutor_id?: string | null;
  tutor_name?: string | null;
  tutor_avatar?: string | null;
};
type Unit = { id: string; sort_order: number; title: string; description: string | null };
type Enrollment = {
  id: string;
  academic_status: "pendiente" | "cursando" | "aprobada" | "reprobada";
  payment_status: "pendiente" | "pagado";
  grade: number | null;
  access_count?: number;
  last_accessed_at?: string;
};

const formatCOP = (val: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);

const statusMeta = {
  pendiente: { label: "Pendiente", icon: AlertCircle, color: "text-amber-600" },
  cursando: { label: "En curso", icon: BookOpen, color: "text-blue-600" },
  aprobada: { label: "Aprobada", icon: CheckCircle2, color: "text-emerald-600" },
  reprobada: { label: "Reprobada", icon: XCircle, color: "text-red-600" },
} as const;

const methods = [
  { value: "transferencia", label: "Transferencia bancaria" },
  { value: "tarjeta", label: "Tarjeta crédito/débito" },
  { value: "efectivo", label: "Efectivo" },
  { value: "paypal", label: "PayPal" },
  { value: "zelle", label: "Zelle" },
];

function MateriaDetailPage() {
  const { subjectId } = Route.useParams();
  const { user } = useAuth();
  const [activeMedia, setActiveMedia] = useState<{url: string, day: string, type: 'live' | 'recorded'} | null>(null);

  const navigate = useNavigate();
  
  const [subject, setSubject] = useState<Subject | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  
  const [resources, setResources] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [resourceViews, setResourceViews] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [liveSessions, setLiveSessions] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState("transferencia");
  const [busy, setBusy] = useState(false);

  const [uploadingActivityId, setUploadingActivityId] = useState<string | null>(null);
  const [submissionDrafts, setSubmissionDrafts] = useState<Record<string, { content: string; file_url: string }>>({});

  const [accordionValue, setAccordionValue] = useState<string[]>([]);
  const [activeVideo, setActiveVideo] = useState<any | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeResource, setActiveResource] = useState<any | null>(null);
  
  const [activeSection, setActiveSection] = useState<"inicio" | "unidades" | "tareas" | "clases" | "calificaciones" | "pago" | "foro">("inicio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  async function load() {
    if (!user) return;
    setLoading(true);
    const [subRes, unitsRes, enrRes] = await Promise.all([
      supabase
        .from("subjects")
        .select("id, code, name, unit_price, description, objectives, credits, weekly_hours, banner_url, announcement, announcement_date, tutor_id, program:programs(id, name)")
        .eq("id", subjectId).maybeSingle(),
      supabase.from("subject_units").select("id, sort_order, title, description").eq("subject_id", subjectId).order("sort_order"),
      supabase.from("enrollments").select("id, academic_status, payment_status, grade")
        .eq("user_id", user.id).eq("subject_id", subjectId).maybeSingle(),
    ]);
    
    let subData = subRes.data as unknown as Subject | null;
    
    if (subData?.tutor_id) {
      const { data: tutorProfile } = await supabase.from("profiles").select("full_name, avatar_url").eq("user_id", subData.tutor_id).maybeSingle();
      if (tutorProfile) {
        subData.tutor_name = tutorProfile.full_name;
        subData.tutor_avatar = tutorProfile.avatar_url;
      }
    }
    
    setSubject(subData);
    
    const fetchedUnits = (unitsRes.data as Unit[]) ?? [];
    setUnits(fetchedUnits);
    let enrData = (enrRes.data as Enrollment) ?? null;
    
    if (enrData) {
      await supabase.from("enrollments").update({
        access_count: (enrData.access_count || 0) + 1,
        last_accessed_at: new Date().toISOString()
      } as any).eq("id", enrData.id);
      enrData.access_count = (enrData.access_count || 0) + 1;
    }
    setEnrollment(enrData);

    // Fetch schedules: first try by subject_id, then fallback to program_id
    const programId = (subData as any)?.program?.id;
    let schedData: any[] = [];
    
    const { data: schedBySubject, error: schedErr1 } = await supabase
      .from("class_schedules")
      .select("id, subject_id, program_id, day_of_week, start_time, end_time, meeting_url, recording_url, created_at")
      .eq("subject_id", subjectId)
      .order("created_at");
    
    if (!schedErr1 && schedBySubject && schedBySubject.length > 0) {
      schedData = schedBySubject;
    } else if (programId) {
      // Fallback: show all schedules for the program
      const { data: schedByProgram, error: schedErr2 } = await supabase
        .from("class_schedules")
        .select("id, subject_id, program_id, day_of_week, start_time, end_time, meeting_url, recording_url, created_at")
        .eq("program_id", programId)
        .order("created_at");
      if (!schedErr2 && schedByProgram) schedData = schedByProgram;
    }
    
    console.log("[Aula Virtual] subjectId:", subjectId, "| programId:", programId, "| schedules encontrados:", schedData.length, schedData);
    setSchedules(schedData);

    if (fetchedUnits.length > 0) {
      const unitIds = fetchedUnits.map(u => u.id);
      
      const { data: resRaw } = await supabase.from("unit_resources" as any).select("*").in("unit_id", unitIds).order("created_at");
      const resData = (resRaw as any[]) || [];
      setResources(resData);

      const { data: actsRaw } = await supabase.from("unit_activities" as any).select("*").in("unit_id", unitIds).order("created_at");
      const actsData = (actsRaw as any[]) || [];
      setActivities(actsData);

      if (actsData.length > 0) {
        const actIds = actsData.map(a => a.id);
        const subsRes = await supabase.from("activity_submissions" as any)
          .select("*")
          .in("activity_id", actIds)
          .eq("user_id", user.id);
        setSubmissions((subsRes.data as any[]) || []);
      }

      // Fetch Resource views
      if (resData.length > 0) {
        const resIds = resData.map(r => r.id);
        const viewsRes = await supabase.from("user_resource_views" as any)
          .select("*")
          .in("resource_id", resIds)
          .eq("user_id", user.id);
        setResourceViews((viewsRes.data as any[]) || []);
      }
    }
    
    // Fetch active live sessions created by the tutor for this subject
    const { data: liveData } = await supabase
      .from("live_sessions")
      .select("*")
      .eq("subject_id", subjectId)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    setLiveSessions(liveData ?? []);

    if (unitsRes.data) setAccordionValue(unitsRes.data.map(u => u.id));
    setLoading(false);
  }

  useEffect(() => { void load(); }, [user?.id, subjectId]);

  // Chat / Forum Logic
  useEffect(() => {
    if (activeSection !== "foro" || !subjectId) return;
    
    let channel: any;
    
    const fetchMessages = async () => {
      setChatLoading(true);
      const { data, error } = await supabase
        .from("subject_messages" as any)
        .select(`
          id, message, created_at, user_id
        `)
        .eq("subject_id", subjectId)
        .order("created_at", { ascending: true });
        
      if (!error && data) {
        // Fetch profiles for all unique user_ids
        const userIds = Array.from(new Set(data.map((m: any) => m.user_id)));
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);
          
        const profMap = (profiles || []).reduce((acc: any, p: any) => {
          acc[p.user_id] = p;
          return acc;
        }, {});
        
        const enrichedMessages = data.map((m: any) => ({
          ...m,
          profiles: profMap[m.user_id] || { full_name: "Usuario Desconocido" }
        }));
        
        setMessages(enrichedMessages);
      }
      setChatLoading(false);
    };

    void fetchMessages();

    channel = supabase.channel(`subject_chat_${subjectId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "subject_messages", filter: `subject_id=eq.${subjectId}` },
        async (payload) => {
          const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", payload.new.user_id).maybeSingle();
          const newMsg = { ...payload.new, profiles: profile || { full_name: "Usuario Desconocido" } };
          setMessages((prev) => [...prev, newMsg]);
        }
      )
      .subscribe();

    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, [activeSection, subjectId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !subjectId) return;
    
    const msg = newMessage.trim();
    setNewMessage(""); // Optimistic clear
    
    const { error } = await supabase.from("subject_messages" as any).insert({
      subject_id: subjectId,
      user_id: user.id,
      message: msg
    });
    
    if (error) {
      toast.error("No se pudo enviar el mensaje");
      setNewMessage(msg); // restore on error
    }
  };

  async function pagar() {
    if (!user || !subject || !enrollment) return;
    setBusy(true);
    const { error } = await supabase.from("payments").insert({
      user_id: user.id,
      subject_id: subject.id,
      concept: `Pago materia ${subject.name}`,
      amount: subject.unit_price,
      method: method as never,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Pago registrado");
    void load();
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, activityId: string) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingActivityId(activityId);
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `submissions/${subjectId}/${user.id}/${fileName}`;
    const { error: uploadError } = await supabase.storage.from('lms-files').upload(filePath, file);
    if (uploadError) {
      toast.error("Error al subir archivo");
      setUploadingActivityId(null);
      return;
    }
    const { data: { publicUrl } } = supabase.storage.from('lms-files').getPublicUrl(filePath);
    setSubmissionDrafts(prev => ({
      ...prev, [activityId]: { ...(prev[activityId] || { content: "" }), file_url: publicUrl }
    }));
    toast.success("Archivo adjunto");
    setUploadingActivityId(null);
  };

  const submitActivity = async (activityId: string) => {
    if (!user) return;
    const draft = submissionDrafts[activityId];
    if (!draft || (!draft.content && !draft.file_url)) return toast.error("Debe agregar algo");
    setBusy(true);
    const { error } = await supabase.from("activity_submissions" as any).insert({
      activity_id: activityId, user_id: user.id, content: draft.content || "", file_url: draft.file_url || null
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Tarea enviada");
    setSubmissionDrafts(prev => { const newDrafts = { ...prev }; delete newDrafts[activityId]; return newDrafts; });
    load();
  };

  const videos = useMemo(() => resources.filter(r => r.resource_type === 'video'), [resources]);
  
  const progressPercentage = useMemo(() => {
    const totalItems = activities.length + resources.length;
    if (totalItems === 0) return 0;
    const completedItems = submissions.length + resourceViews.length;
    return Math.min(100, Math.round((completedItems / totalItems) * 100));
  }, [activities, resources, submissions, resourceViews]);

  const statusInfo = useMemo(() => {
    if (!enrollment) return null;
    let status = enrollment.academic_status;
    if (status === "aprobada" && progressPercentage < 100) {
      status = "cursando";
    }
    return statusMeta[status];
  }, [enrollment, progressPercentage]);

  // To-Do list items
  const todos = useMemo(() => {
    const list = [];
    if (enrollment?.payment_status === "pendiente") {
      list.push({ id: 'pago', type: 'pago', title: 'Pago de materia pendiente', urgent: true, onClick: () => setActiveSection("pago") });
    }
    for (const act of activities) {
      const isSub = submissions.some(s => s.activity_id === act.id);
      if (!isSub) list.push({ id: act.id, type: 'tarea', title: act.title, urgent: false, onClick: () => setActiveSection("modulos") });
    }
    return list;
  }, [activities, submissions, enrollment]);

  // Determine if there's a live class right now or today based on day_of_week
  const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const currentDayName = DAYS[new Date().getDay()];
  const liveClassToday = useMemo(() => {
    return schedules.find(s => s.day_of_week === currentDayName && s.meeting_url);
  }, [schedules, currentDayName]);

  if (loading) return <p className="text-sm text-slate-500 p-8">Cargando curso...</p>;
  if (!subject) return (
    <Card className="m-8 border-slate-200"><CardHeader><CardTitle>Materia no encontrada</CardTitle></CardHeader>
    <CardContent><Button asChild className="bg-blue-600"><Link to="/dashboard/materias">Volver</Link></Button></CardContent></Card>
  );

  const gradedCount = submissions.filter(s => s.score !== null).length;
  const pendingCount = activities.length - submissions.length;

  const sidebarItems = [
    { id: "inicio", label: "Página de Inicio" },
    { id: "unidades", label: "Módulos" },
    { id: "tareas", label: "Tareas y Quices", badge: pendingCount > 0 ? pendingCount : null, badgeColor: "bg-amber-500" },
    { id: "foro", label: "Foro de Comunicación" },
    { id: "clases", label: "Aula Virtual" },
    { id: "calificaciones", label: "Calificaciones", badge: gradedCount > 0 ? gradedCount : null, badgeColor: "bg-emerald-500" },
    { id: "pago", label: "Financiero" },
  ] as const;

  const handleResourceClick = async (resource: any) => {
    setActiveResource(resource);
    if (!resourceViews.find(rv => rv.resource_id === resource.id)) {
      setResourceViews(prev => [...prev, { resource_id: resource.id, user_id: user?.id }]);
      await supabase.from("user_resource_views" as any).insert({
        user_id: user?.id,
        resource_id: resource.id
      });
    }
  };

  const handleVideoClick = async (vid: any) => {
    setActiveVideo(vid);
    setIsPlaying(false);
    if (!resourceViews.find(rv => rv.resource_id === vid.id)) {
      setResourceViews(prev => [...prev, { resource_id: vid.id, user_id: user?.id }]);
      await supabase.from("user_resource_views" as any).insert({
        user_id: user?.id,
        resource_id: vid.id
      });
    }
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return "";
    try {
      // YouTube
      if (url.includes("youtube.com/watch")) {
        const urlParams = new URLSearchParams(new URL(url).search);
        return `https://www.youtube.com/embed/${urlParams.get("v")}`;
      }
      if (url.includes("youtu.be/")) {
        const videoId = url.split("youtu.be/")[1]?.split("?")[0];
        return `https://www.youtube.com/embed/${videoId}`;
      }
      // Google Drive
      if (url.includes("drive.google.com/file/d/")) {
        return url.replace("/view", "/preview").split("?")[0];
      }
      return url;
    } catch {
      return url;
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans">
      <header className="border-b border-slate-200 px-6 py-4 bg-slate-50 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden text-slate-600 hover:text-slate-900">
          <Menu className="h-6 w-6" />
        </button>
        <button onClick={() => navigate({ to: "/dashboard/materias" })} className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 text-sm transition-colors">
          <ChevronRight className="h-4 w-4 rotate-180" /> Cursos
        </button>
        <ChevronRight className="h-4 w-4 text-slate-400" />
        <span className="text-sm text-slate-900 font-medium truncate">{subject.code}</span>
        {statusInfo && (
          <Badge variant="outline" className={`ml-auto font-normal rounded-full ${statusInfo.color} border-${statusInfo.color.split('-')[1]}-200 bg-${statusInfo.color.split('-')[1]}-50`}>
             {statusInfo.label}
          </Badge>
        )}
      </header>

      <div className="flex flex-1 w-full max-w-[1600px] mx-auto relative">
        <nav className={`w-56 shrink-0 border-r border-slate-200 bg-white pt-6 px-4 md:block ${mobileMenuOpen ? 'block absolute z-20 inset-y-0 left-0 shadow-2xl h-full' : 'hidden'}`}>
          <div className="flex justify-between items-center mb-6 md:hidden">
            <span className="font-bold text-sm text-slate-500 uppercase">Menú</span>
            <button onClick={() => setMobileMenuOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
          </div>
          <p className="text-[11px] font-bold text-slate-500 mb-4 px-3 uppercase tracking-wider line-clamp-2">Período Académico</p>
          <ul className="space-y-0.5">
            {sidebarItems.map(s => (
              <li key={s.id}>
                <button
                  onClick={() => { setActiveSection(s.id); setActiveResource(null); setMobileMenuOpen(false); }}
                  className={`w-full text-left px-3 py-2 text-sm transition-colors border-l-[3px] flex items-center justify-between ${activeSection === s.id && !activeResource ? 'border-slate-800 text-slate-900 font-bold bg-slate-100/50' : 'border-transparent text-blue-600 hover:text-blue-800 hover:underline'}`}
                >
                  <span className="truncate">{s.label}</span>
                  {(s as any).badge && (
                    <span className={`text-[10px] font-bold text-white px-1.5 py-0.5 rounded-full leading-none ${(s as any).badgeColor || 'bg-blue-500'}`}>
                      {(s as any).badge}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main className="flex-1 min-w-0 p-6 md:p-10 overflow-y-auto">
              {activeSection === "inicio" && (
            <div className="space-y-7 animate-in fade-in duration-300 max-w-4xl">
            
              {/* LIVE CLASS BANNER */}
              {liveClassToday && (
                <div className="bg-gradient-to-r from-rose-500 to-rose-600 rounded-2xl p-6 shadow-lg shadow-rose-500/20 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in slide-in-from-top-4 border-2 border-rose-400/50">
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                      <Radio className="h-6 w-6 text-white animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="bg-rose-700 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">En Vivo</span>
                        <h3 className="font-bold text-lg">¡Clase Programada para Hoy!</h3>
                      </div>
                      <p className="text-rose-100 text-sm mt-1">Horario: {liveClassToday.start_time.slice(0,5)} a {liveClassToday.end_time.slice(0,5)}</p>
                    </div>
                  </div>
                  <a href={liveClassToday.meeting_url} target="_blank" rel="noreferrer" className="bg-white text-rose-600 hover:bg-rose-50 px-6 py-3 rounded-xl font-bold transition-transform hover:-translate-y-0.5 shadow flex items-center gap-2 justify-center shrink-0">
                    <ExternalLink className="h-4 w-4" /> Conectarse Ahora
                  </a>
                </div>
              )}

              {/* Hero Banner — elegant with overlay gradient */}
              <div className="relative w-full h-64 md:h-72 overflow-hidden rounded-2xl shadow-lg">
                <img
                  src={subject.banner_url || "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?q=80&w=2128&auto=format&fit=crop"}
                  alt={subject.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/50 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end p-7 md:p-9">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-300 mb-2">
                    <BookOpen className="h-3 w-3" /> {subject.program?.name}
                  </span>
                  <h1 className="text-white font-extrabold text-2xl md:text-4xl leading-tight drop-shadow-md">{subject.name}</h1>
                  {subject.tutor_name && (
                    <p className="text-slate-300 text-sm font-medium mt-2.5 flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-blue-400" /> Tutor: <span className="text-white font-semibold">{subject.tutor_name}</span>
                    </p>
                  )}
                </div>
                {/* Status + Progress badge top-right */}
                <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
                  {statusInfo && (
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-sm border ${
                      statusInfo.label === 'Aprobada' ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40' :
                      statusInfo.label === 'En curso' ? 'bg-blue-500/25 text-blue-200 border-blue-400/40' :
                      'bg-slate-500/25 text-slate-200 border-slate-400/40'
                    }`}>
                      {statusInfo.label}
                    </span>
                  )}
                  <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm border border-white/15 px-3 py-1.5 rounded-full">
                    <div className="relative h-8 w-8">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <path className="text-white/20" strokeWidth="3.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                        <path className="text-emerald-400 transition-all duration-1000 ease-out" strokeDasharray={`${progressPercentage}, 100`} strokeWidth="3.5" stroke="currentColor" fill="none" strokeLinecap="round" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-[10px] font-extrabold text-white">{progressPercentage}%</span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-white">{progressPercentage === 100 ? "¡Completado!" : "Progreso"}</span>
                  </div>
                </div>
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {([
                  { label: "Créditos", value: subject.credits ?? 3, Icon: Award, iconColor: "text-blue-500", bg: "bg-blue-50" },
                  { label: "Horas / Semana", value: subject.weekly_hours ?? 4, Icon: Clock, iconColor: "text-slate-500", bg: "bg-slate-100" },
                  { label: "Actividades", value: activities.length, Icon: ClipboardList, iconColor: "text-amber-500", bg: "bg-amber-50" },
                  { label: "Completado", value: `${progressPercentage}%`, Icon: progressPercentage === 100 ? GraduationCap : TrendingUp, iconColor: "text-emerald-500", bg: "bg-emerald-50" },
                ] as const).map(stat => (
                  <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center gap-2 shadow-sm hover:shadow-md transition-all duration-200">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${stat.bg}`}>
                      <stat.Icon className={`h-4 w-4 ${stat.iconColor}`} />
                    </div>
                    <div className="text-2xl font-extrabold text-slate-800 tracking-tight">{stat.value}</div>
                    <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Announcement */}
              {subject.announcement && (
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm">
                  <div className="flex items-start gap-3 mb-3">
                    <Avatar className="h-9 w-9 ring-2 ring-transparent shadow shrink-0">
                      <AvatarImage src={subject.tutor_avatar || ""} />
                      <AvatarFallback className="bg-blue-600 text-white font-bold">
                        {(subject.tutor_name || "T").charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-bold text-blue-900">Anuncio de {subject.tutor_name || "tu Tutor"}</p>
                      {subject.announcement_date && (
                        <p className="text-[11px] text-blue-400 mt-0.5">
                          Publicado el {new Date(subject.announcement_date).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap pl-12">{subject.announcement}</p>
                </div>
              )}

              {/* Course info cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="h-5 w-1.5 rounded-full bg-blue-500 block"></span>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Presentación del Curso</h3>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{subject.description || "Bienvenidos a este módulo académico. Aquí encontrarás todos los recursos, materiales y actividades para tu formación."}</p>
                </div>

                {subject.objectives ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2.5 mb-4">
                      <span className="h-5 w-1.5 rounded-full bg-emerald-500 block"></span>
                      <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Objetivos de Aprendizaje</h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">{subject.objectives}</p>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm flex flex-col items-center justify-center text-center gap-3 text-slate-400">
                    <Info className="h-8 w-8 opacity-40" />
                    <p className="text-sm">El tutor aún no ha publicado los objetivos de este curso.</p>
                  </div>
                )}
              </div>

              {/* Quick access shortcuts */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Accesos Rápidos</p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-200 bg-white">
                  {[
                    { id: "unidades", label: "Ver Módulos", icon: BookOpen, iconColor: "text-blue-500", desc: `${units.length} unidades` },
                    { id: "tareas", label: "Mis Tareas", icon: ListChecks, iconColor: "text-amber-500", desc: `${activities.length - submissions.length} pendientes`, badge: activities.length - submissions.length },
                    { id: "calificaciones", label: "Calificaciones", icon: GraduationCap, iconColor: "text-emerald-500", desc: enrollment?.grade ? `Nota: ${Number(enrollment.grade).toFixed(1)}` : "Sin nota aún" },
                    { id: "clases", label: "Aula Virtual", icon: Radio, iconColor: "text-rose-500", desc: "Clases en vivo y grabadas" },
                  ].map(item => (
                    <button
                      key={item.id}
                      onClick={() => setActiveSection(item.id as any)}
                      className="flex flex-col items-center gap-2 p-5 hover:bg-slate-50 transition-colors group"
                    >
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 group-hover:scale-110 transition-transform ${item.iconColor}`}>
                        <item.icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-bold text-slate-700 group-hover:text-slate-900">{item.label}</span>
                      <span className="text-[11px] text-slate-400">{item.desc}</span>
                      {item.badge ? (
                        <span className="bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full leading-none">{item.badge} por entregar</span>
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          )}

          {activeSection === "unidades" && (
            <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl">
              {activeResource ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4 border-b border-slate-200 pb-4">
                    <Button variant="outline" size="sm" onClick={() => setActiveResource(null)} className="text-slate-600">
                      <ArrowLeft className="h-4 w-4 mr-2" /> Volver a Módulos
                    </Button>
                    <h2 className="text-2xl font-bold text-slate-800 truncate">{activeResource.title}</h2>
                  </div>
                  
                  <div className="w-full h-[70vh] bg-slate-100 border border-slate-300 rounded overflow-hidden flex items-center justify-center">
                    {activeResource.resource_type === 'video' ? (
                      <video src={activeResource.url} controls className="w-full h-full object-contain bg-black" />
                    ) : (
                      <iframe 
                        src={activeResource.url.match(/\.(doc|docx|ppt|pptx|xls|xlsx)$/i) ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(activeResource.url)}` : activeResource.url} 
                        className="w-full h-full" 
                        title={activeResource.title} 
                      />
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                    <h2 className="text-3xl font-bold text-slate-800">Módulos</h2>
                    <Button variant="outline" size="sm" onClick={() => setAccordionValue(accordionValue.length > 0 ? [] : units.map(u => u.id))} className="text-slate-600">
                      {accordionValue.length > 0 ? "Contraer todo" : "Expandir todo"}
                    </Button>
                  </div>

                  {units.length === 0 ? (
                    <p className="text-slate-500 text-sm italic">No hay módulos disponibles aún.</p>
                  ) : (
                    <Accordion type="multiple" value={accordionValue} onValueChange={setAccordionValue} className="space-y-6">
                      {units.map((unit) => {
                        const unitRes = resources.filter(r => r.unit_id === unit.id && r.resource_type !== 'video');
                        return (
                          <AccordionItem key={unit.id} value={unit.id} className="border border-slate-300 rounded-md overflow-hidden bg-white shadow-sm">
                            <AccordionTrigger className="px-5 py-3 bg-slate-100/80 hover:bg-slate-200/50 transition-colors hover:no-underline border-b border-slate-200">
                              <div className="flex items-center justify-between w-full pr-4">
                                <div className="flex items-center gap-3">
                                  <span className="font-bold text-slate-700">{unit.title}</span>
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="p-0">
                                <div className="flex flex-col divide-y divide-slate-100">
                                {/* Recursos */}
                                {unitRes.length === 0 ? (
                                  <div className="px-10 py-4 text-sm text-slate-500 italic">No hay contenido en esta unidad.</div>
                                ) : (
                                  unitRes.map(r => {
                                    const isViewed = resourceViews.some(rv => rv.resource_id === r.id);
                                    return (
                                      <div key={r.id} className="flex items-center gap-4 px-10 py-3.5 hover:bg-slate-50 transition-colors group">
                                        {r.resource_type === 'link' ? <LinkIcon className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" /> : <FileText className="h-4 w-4 text-slate-400 group-hover:text-blue-500 transition-colors" />}
                                        <button onClick={() => handleResourceClick(r)} className="text-sm font-medium text-slate-700 hover:text-blue-600 hover:underline text-left">
                                          {r.title}
                                        </button>
                                        {isViewed && <CheckCircle2 className="h-4 w-4 text-emerald-500 ml-auto" />}
                                      </div>
                                    );
                                  })
                                )}
                                </div>
                              </AccordionContent>
                          </AccordionItem>
                        );
                      })}
                    </Accordion>
                  )}
                </>
              )}
            </div>
          )}

          {activeSection === "tareas" && (
            <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl">
              <h2 className="text-2xl font-bold text-slate-800 border-b border-slate-200 pb-4">
                Tareas y Quices
              </h2>
              {units.map(unit => {
                const unitActs = activities.filter(a => a.unit_id === unit.id);
                if (unitActs.length === 0) return null;
                return (
                  <div key={`tareas-${unit.id}`} className="space-y-3">
                    <h3 className="text-lg font-bold text-slate-700 border-b border-slate-100 pb-2">{unit.title}</h3>
                    <div className="space-y-3">
                      {unitActs.map(act => {
                        const sub = submissions.find(s => s.activity_id === act.id);
                        const isGraded = sub?.score !== null && sub?.score !== undefined;
                        const isSubmitted = !!sub;
                        const draft = submissionDrafts[act.id] || { content: "", file_url: "" };
                        const isExpanded = submissionDrafts[act.id] !== undefined;
                        
                        const toggleExpand = () => {
                          if (isExpanded) {
                            setSubmissionDrafts(prev => { const d = { ...prev }; delete d[act.id]; return d; });
                          } else {
                            setSubmissionDrafts(prev => ({ ...prev, [act.id]: { content: "", file_url: "" } }));
                          }
                        };
                        
                        return (
                          <div key={act.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                            <div className="flex items-center justify-between p-4">
                              <div className="flex items-center gap-3">
                                <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${isGraded ? 'bg-emerald-100' : isSubmitted ? 'bg-blue-100' : 'bg-amber-100'}`}>
                                  <FileText className={`h-4 w-4 ${isGraded ? 'text-emerald-600' : isSubmitted ? 'text-blue-600' : 'text-amber-600'}`} />
                                </div>
                                <div>
                                  <p className="font-semibold text-slate-800">{act.title}</p>
                                  <p className="text-xs text-slate-500">{act.max_score} puntos máximos</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {isGraded ? (
                                  <span className="text-sm font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                                    ✓ {sub.score} / {act.max_score} pts
                                  </span>
                                ) : isSubmitted ? (
                                  <span className="text-sm font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                                    📬 Enviada · Esperando calificación
                                  </span>
                                ) : (
                                  <Button
                                    size="sm"
                                    onClick={toggleExpand}
                                    className={`gap-1.5 text-xs ${isExpanded ? 'bg-slate-200 text-slate-700 hover:bg-slate-300' : 'bg-amber-500 hover:bg-amber-600 text-white'}`}
                                  >
                                    {isExpanded ? "Cancelar" : "Entregar Tarea"}
                                  </Button>
                                )}
                              </div>
                            </div>

                            {!isSubmitted && !isGraded && isExpanded && (
                              <div className="border-t border-slate-200 bg-slate-50 p-5 space-y-4">
                                {act.description && (
                                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
                                    <p className="font-semibold mb-1">📋 Instrucciones:</p>
                                    <p>{act.description}</p>
                                  </div>
                                )}
                                <div className="space-y-1.5">
                                  <Label className="text-xs font-semibold text-slate-700">Respuesta / Comentarios</Label>
                                  <Textarea
                                    placeholder="Escribe tu respuesta aquí..."
                                    value={draft.content}
                                    onChange={e => setSubmissionDrafts(prev => ({ ...prev, [act.id]: { ...prev[act.id], content: e.target.value } }))}
                                    className="min-h-[100px] text-sm bg-white"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs font-semibold text-slate-700">Adjuntar Archivo (opcional)</Label>
                                  {draft.file_url ? (
                                    <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                      <span className="text-xs text-emerald-700 font-medium">Archivo adjunto listo</span>
                                      <Button variant="ghost" size="sm" className="ml-auto h-6 text-xs text-slate-500" onClick={() => setSubmissionDrafts(prev => ({ ...prev, [act.id]: { ...prev[act.id], file_url: "" } }))}>
                                        Quitar
                                      </Button>
                                    </div>
                                  ) : (
                                    <div>
                                      <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,.zip"
                                        disabled={uploadingActivityId === act.id}
                                        onChange={e => handleFileUpload(e, act.id)}
                                        className="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 file:cursor-pointer border border-slate-300 rounded-lg p-1.5 bg-white"
                                      />
                                      {uploadingActivityId === act.id && (
                                        <p className="text-xs text-blue-600 mt-1 animate-pulse">Subiendo archivo...</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                                  <Button variant="outline" size="sm" onClick={toggleExpand} className="text-xs">Cancelar</Button>
                                  <Button
                                    size="sm"
                                    disabled={busy || (!draft.content && !draft.file_url)}
                                    onClick={() => submitActivity(act.id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
                                  >
                                    {busy ? "Enviando..." : "✓ Confirmar Entrega"}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              
              {activities.length === 0 && (
                <div className="text-center py-12 bg-slate-50 rounded-lg border border-slate-200">
                  <ListChecks className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500 font-medium">No hay tareas o quices asignados aún.</p>
                </div>
              )}
            </div>
          )}


          {activeSection === "foro" && (
            <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl h-[700px] flex flex-col">
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <h2 className="text-2xl font-bold text-slate-800">Foro de Comunicación y Grupos</h2>
              </div>
              
              <div className="flex-1 border border-slate-200 rounded-xl overflow-hidden flex flex-col bg-slate-50 shadow-sm">
                {/* Chat Header */}
                <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <MessageSquare className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">Chat General del Módulo</h3>
                      <p className="text-xs text-slate-500">Espacio de discusión para todos los estudiantes</p>
                    </div>
                  </div>
                  {/* Grupos placeholder for future implementation */}
                  <Button variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50">
                    <Users className="h-4 w-4 mr-2" /> Grupos de Trabajo
                  </Button>
                </div>
                
                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {chatLoading ? (
                    <div className="h-full flex items-center justify-center">
                      <p className="text-slate-400 animate-pulse">Cargando mensajes...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <MessageSquare className="h-12 w-12 text-slate-200 mb-3" />
                      <p className="text-slate-500 font-medium">Aún no hay mensajes en este foro.</p>
                      <p className="text-sm text-slate-400">¡Sé el primero en saludar!</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.user_id === user?.id;
                      return (
                        <div key={msg.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                          <div className={`flex items-end gap-2 max-w-[80%] ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                            <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0">
                              <span className="text-xs font-bold text-slate-600">
                                {msg.profiles?.full_name?.substring(0, 2).toUpperCase() || "??"}
                              </span>
                            </div>
                            <div className={`px-4 py-3 rounded-2xl ${isMe ? "bg-blue-600 text-white rounded-br-none" : "bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm"}`}>
                              {!isMe && <p className="text-[11px] font-bold text-slate-500 mb-1">{msg.profiles?.full_name}</p>}
                              <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                            </div>
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 px-11">
                            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
                
                {/* Message Input */}
                <div className="bg-white border-t border-slate-200 p-4">
                  <form onSubmit={handleSendMessage} className="flex gap-3">
                    <Input
                      placeholder="Escribe un mensaje..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="flex-1 bg-slate-50"
                    />
                    <Button type="submit" disabled={!newMessage.trim()} className="bg-blue-600 hover:bg-blue-700 shrink-0">
                      Enviar
                    </Button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {activeSection === "clases" && (
            <div className="space-y-8 animate-in fade-in duration-300 max-w-5xl">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
                  <Radio className="h-8 w-8 text-rose-600" />
                  Aula Virtual
                </h2>
                <p className="text-slate-500 mt-2">Accede a tus clases en vivo y reproduce las grabaciones de sesiones anteriores directamente aquí.</p>
              </div>

              {/* Reproductor Integrado (Vivo o Grabación) */}
              {activeMedia && (
                <div className="bg-slate-900 rounded-2xl overflow-hidden relative shadow-2xl border border-slate-700 animate-in zoom-in-95 duration-300">
                  <div className={`flex justify-between items-center px-4 py-3 ${activeMedia.type === 'live' ? 'bg-rose-950/80 border-rose-900' : 'bg-slate-800 border-slate-700'} border-b`}>
                    <h3 className="font-bold text-white flex items-center gap-2">
                      {activeMedia.type === 'live' ? <Radio className="h-4 w-4 text-rose-400 animate-pulse" /> : <Film className="h-4 w-4 text-indigo-400" />} 
                      {activeMedia.type === 'live' ? 'Transmisión en Vivo:' : 'Grabación:'} Clase del {activeMedia.day}
                    </h3>
                    <div className="flex gap-2">
                      <a href={activeMedia.url} target="_blank" rel="noreferrer" className={`text-slate-300 hover:text-white px-3 py-1.5 rounded text-xs font-bold transition-colors flex items-center gap-1 ${activeMedia.type === 'live' ? 'bg-rose-900/50 hover:bg-rose-800' : 'bg-slate-700 hover:bg-slate-600'}`}>
                        <ExternalLink className="h-3 w-3" /> Abrir Original
                      </a>
                      <Button variant="ghost" size="icon" className={`text-slate-400 hover:text-white h-8 w-8 ${activeMedia.type === 'live' ? 'hover:bg-rose-900/50' : 'hover:bg-slate-700'}`} onClick={() => setActiveMedia(null)}>
                        <X className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                  <div className="aspect-video w-full bg-black relative border-t border-slate-800">
                    {activeMedia.type === 'live' ? (
                      <iframe 
                        src={`https://meet.jit.si/IBL-AulaVirtual-${subject.id.slice(0,8)}#userInfo.displayName="${encodeURIComponent(user?.user_metadata?.full_name || user?.email || 'Estudiante')}"`} 
                        className="w-full h-full border-0 absolute inset-0 z-10" 
                        allow="camera; microphone; display-capture; accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <iframe 
                        src={getEmbedUrl(activeMedia.url)} 
                        className="w-full h-full border-0 absolute inset-0 z-10 bg-black" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                        allowFullScreen
                      ></iframe>
                    )}
                  </div>
                </div>
              )}

                {/* Live Sessions Jitsi (creadas por el tutor) */}
                {liveSessions.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-1.5 rounded-full bg-rose-500 block animate-pulse"></span>
                      <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <span className="bg-rose-100 text-rose-700 text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-full flex items-center gap-1">
                          <Radio className="h-3 w-3" /> EN VIVO AHORA
                        </span>
                        Clase en Vivo Activa
                      </h3>
                    </div>
                    {liveSessions.map(sess => (
                      <div key={sess.id} className="bg-gradient-to-r from-rose-500 to-rose-700 rounded-2xl p-6 shadow-lg text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                            <Radio className="h-6 w-6 text-white animate-pulse" />
                          </div>
                          <div>
                            <p className="text-rose-100 text-xs font-bold uppercase tracking-widest">Tu tutor te invita</p>
                            <h4 className="text-white font-extrabold text-xl">{sess.title}</h4>
                            <p className="text-rose-100 text-sm mt-0.5">Sala Jitsi activa y lista para conectarte</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                          <button
                            onClick={() => setActiveMedia({ url: `https://meet.jit.si/${sess.room_name}#userInfo.displayName="${encodeURIComponent(user?.user_metadata?.full_name || user?.email || 'Estudiante')}"`, day: sess.title, type: 'live' })}
                            className="bg-white text-rose-600 hover:bg-rose-50 px-6 py-3 rounded-xl font-bold transition-all hover:-translate-y-0.5 shadow flex items-center gap-2 justify-center"
                          >
                            <Play className="h-4 w-4" /> Unirse a la Clase
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Clases en Vivo por Horario (class_schedules) */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-1.5 rounded-full bg-rose-500 block"></span>
                  <h3 className="text-xl font-bold text-slate-800">Transmisión en Vivo</h3>
                </div>
                
                {schedules.filter(s => s.meeting_url).length === 0 ? (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500">
                    No hay clases en vivo programadas para este módulo.
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {schedules.filter(s => s.meeting_url).map(sched => (
                      <div key={sched.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group relative overflow-hidden">
                        <div className={`absolute top-0 left-0 w-1 h-full ${sched.day_of_week === currentDayName ? 'bg-rose-500' : 'bg-slate-300'}`}></div>
                        <div>
                          <div className="flex items-start justify-between mb-3">
                            <Badge variant={sched.day_of_week === currentDayName ? "default" : "secondary"} className={sched.day_of_week === currentDayName ? "bg-rose-100 text-rose-700 hover:bg-rose-200" : ""}>
                              {sched.day_of_week}
                            </Badge>
                            {sched.day_of_week === currentDayName && (
                              <span className="flex h-3 w-3 relative">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                              </span>
                            )}
                          </div>
                          <h4 className="font-bold text-slate-800 mb-1 flex items-center gap-2">
                            <Clock className="h-4 w-4 text-slate-400" /> 
                            {sched.start_time.slice(0,5)} - {sched.end_time.slice(0,5)}
                          </h4>
                        </div>
                        <button onClick={() => setActiveMedia({ url: sched.meeting_url, day: sched.day_of_week, type: 'live' })} className={`mt-5 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-bold transition-colors w-full ${sched.day_of_week === currentDayName ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                          <Radio className="h-4 w-4" /> Entrar al En Vivo Aquí
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Clases Grabadas (URLs Externas) */}
              <div className="space-y-4 pt-6 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="h-6 w-1.5 rounded-full bg-indigo-500 block"></span>
                  <h3 className="text-xl font-bold text-slate-800">Clases Grabadas</h3>
                </div>
                
                {schedules.filter(s => s.recording_url).length === 0 ? (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500">
                    Aún no se han subido grabaciones a la nube (Drive/YouTube).
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {schedules.filter(s => s.recording_url).map(sched => (
                      <button key={`rec-${sched.id}`} onClick={() => setActiveMedia({ url: sched.recording_url, day: sched.day_of_week, type: 'recorded' })} className="text-left flex flex-col gap-3 bg-white border border-slate-200 p-5 rounded-xl shadow-sm hover:shadow-md transition-all hover:border-indigo-500 group relative">
                        {activeMedia?.url === sched.recording_url && <div className="absolute inset-0 border-2 border-indigo-500 rounded-xl pointer-events-none"></div>}
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full transition-transform ${activeMedia?.url === sched.recording_url ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600 group-hover:scale-110 group-hover:bg-indigo-100'}`}>
                          <Play className="h-5 w-5 ml-1" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 line-clamp-1">Clase del {sched.day_of_week}</p>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                            <Film className="h-3 w-3" /> Reproducir aquí
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "calificaciones" && (
            <div className="animate-in fade-in duration-300 max-w-6xl">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200 pb-4 mb-6">
                <h2 className="text-2xl font-bold text-slate-800">
                  Calificaciones para {user?.user_metadata?.full_name || user?.email}
                </h2>
                <Button variant="outline" className="bg-white border-slate-300 mt-4 md:mt-0 flex items-center gap-2" onClick={() => window.print()}>
                  <FileText className="h-4 w-4" /> Imprimir calificaciones
                </Button>
              </div>

              {enrollment?.payment_status !== "pagado" && (
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-md text-amber-800 flex gap-3 items-center mb-6">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <p className="text-sm"><strong>Aviso:</strong> Tienes saldos pendientes. Asegúrate de estar al día para que tus calificaciones sean oficiales.</p>
                </div>
              )}

              <div className="flex flex-col gap-6">
                {/* Resumen Superior (Top Cards) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Card Total */}
                  <div className="bg-slate-50 border border-slate-200 rounded-md p-5 shadow-sm md:col-span-2 flex flex-col justify-center">
                    <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider mb-3">Total Definitivo</h3>
                    <div className="flex items-center gap-4 mb-2">
                      <div className="flex items-end gap-1">
                        <span className="text-4xl font-black text-blue-700">{enrollment?.grade ? Number(enrollment.grade).toFixed(1) : '0.0'}</span>
                        <span className="text-sm text-slate-500 font-medium mb-1.5">/ 5.0</span>
                      </div>
                      <div className="flex-1 w-full max-w-md">
                        <Progress value={enrollment?.grade ? (enrollment.grade / 5) * 100 : 0} className="h-2.5" />
                      </div>
                    </div>
                    <p className="text-xs text-slate-500">Progreso de nota calculado según entregas calificadas.</p>
                  </div>

                  {/* Card Resumen */}
                  <div className="bg-white border border-slate-200 rounded-md p-5 shadow-sm">
                    <h3 className="font-bold text-slate-800 text-sm mb-3">Resumen</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center pb-1.5 border-b border-slate-100">
                        <span className="text-slate-600">Total Tareas</span>
                        <span className="font-bold text-slate-800">{activities.length}</span>
                      </div>
                      <div className="flex justify-between items-center pb-1.5 border-b border-slate-100">
                        <span className="text-slate-600">Entregadas</span>
                        <span className="font-bold text-emerald-600">{submissions.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Pendientes</span>
                        <span className="font-bold text-amber-600">{activities.length - submissions.length}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabla de Calificaciones */}
                <div className="bg-white border border-slate-200 rounded-md overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50/80">
                        <tr>
                           <th className="p-4 font-bold text-slate-700 w-1/2">Nombre</th>
                           <th className="p-4 font-bold text-slate-700">Entregado</th>
                           <th className="p-4 font-bold text-slate-700">Estado</th>
                           <th className="p-4 font-bold text-slate-700 text-right pr-6">Puntaje</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activities.map(act => {
                          const sub = submissions.find(s => s.activity_id === act.id);
                          const isGraded = sub?.score !== null && sub?.score !== undefined;
                          
                          return (
                            <tr key={act.id} className="hover:bg-slate-50 transition-colors">
                              <td className="p-4">
                                <button onClick={() => setActiveSection("tareas")} className="text-blue-600 hover:underline font-medium flex items-center gap-2 text-left">
                                  <span className="line-clamp-2">{act.title}</span>
                                  {act.activity_type === 'quiz' && <Target className="h-3 w-3 text-amber-500 shrink-0" />}
                                </button>
                                <p className="text-xs text-slate-400 mt-1">{act.activity_type === 'quiz' ? 'Examen' : 'Tarea'}</p>
                              </td>
                              <td className="p-4 text-slate-600">
                                {sub ? (
                                  <span className="flex items-center gap-1.5 whitespace-nowrap"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Enviado</span>
                                ) : (
                                  <span className="text-slate-300">-</span>
                                )}
                              </td>
                              <td className="p-4">
                                {isGraded ? (
                                  <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-xs font-bold border border-emerald-100 whitespace-nowrap">Calificado</span>
                                ) : sub ? (
                                  <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded text-xs font-bold border border-amber-100 whitespace-nowrap">En revisión</span>
                                ) : (
                                  <span className="text-slate-400 text-xs whitespace-nowrap">Pendiente</span>
                                )}
                              </td>
                              <td className="p-4 text-right pr-6">
                                <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                                  {sub?.feedback && (
                                    <MessageSquare className="h-4 w-4 text-slate-400 hover:text-blue-500 cursor-pointer" title={sub.feedback} />
                                  )}
                                  <span className="font-bold text-slate-800 w-16 text-right">
                                    {isGraded ? `${sub.score}` : '-'} <span className="text-slate-400 font-normal">/ {act.max_score}</span>
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                        {activities.length === 0 && (
                          <tr><td colSpan={4} className="p-8 text-center text-slate-500">No hay tareas calificables en este módulo.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "pago" && (
            <div className="animate-in fade-in duration-300 max-w-5xl">
              <div className="border-b border-slate-200 pb-4 mb-8">
                <h2 className="text-3xl font-extrabold text-[#0A192F] tracking-tight">Finanzas y Pagos</h2>
                <p className="text-slate-500 mt-2 text-sm">Gestiona el pago de tu colegiatura para desbloquear todo el material y actividades del módulo.</p>
              </div>

              {enrollment?.payment_status === "pagado" ? (
                /* PAID STATE */
                <div className="max-w-2xl mx-auto space-y-6 mt-10">
                  <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 rounded-3xl p-8 text-center shadow-sm">
                    <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl shadow-emerald-500/30 mb-6">
                      <CheckCircle2 className="h-10 w-10" />
                    </div>
                    <h3 className="font-bold text-2xl text-emerald-900 tracking-tight">¡Matrícula Confirmada!</h3>
                    <p className="text-emerald-700 mt-3 max-w-md mx-auto">
                      Tu pago fue verificado exitosamente por el área de Finanzas. Tienes acceso total e ilimitado al contenido de este módulo.
                    </p>
                  </div>
                  
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Módulo Actual</p>
                      <p className="font-bold text-slate-800 text-lg">{subject.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Inversión</p>
                      <p className="font-black text-emerald-600 text-xl">{formatCOP(subject.unit_price)}</p>
                    </div>
                  </div>
                </div>
              ) : (
                /* PENDING PAYMENT STATE */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Column: Alert & Value */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 flex gap-4 items-start shadow-sm">
                      <div className="bg-amber-100 rounded-full p-2 mt-0.5 shrink-0">
                        <AlertCircle className="h-5 w-5 text-amber-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-amber-900">Requiere pago para acceder</h4>
                        <p className="text-sm text-amber-700 mt-1 leading-relaxed">
                          Para ver las clases grabadas, entregar tareas o conectarte a las sesiones en vivo, debes reportar tu pago y esperar la verificación del área de Finanzas.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                          <DollarSign className="h-5 w-5 text-blue-600" /> Resumen de Cobro
                        </h3>
                      </div>
                      <div className="p-6 space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-600 font-medium">Concepto</span>
                          <span className="font-bold text-slate-800 text-right">{subject.name}</span>
                        </div>
                        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                          <span className="text-slate-600 font-medium">Valor Base</span>
                          <span className="font-semibold text-slate-700">{formatCOP(subject.unit_price)}</span>
                        </div>
                        <div className="flex justify-between items-end pt-2">
                          <div>
                            <span className="block font-black text-slate-900 text-lg">Total a pagar</span>
                            <span className="text-xs text-slate-400 font-medium">Impuestos incluidos</span>
                          </div>
                          <span className="text-3xl font-black text-[#0A192F] tracking-tight">{formatCOP(subject.unit_price)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                      <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                        <h3 className="font-bold text-slate-800">Cuentas Autorizadas</h3>
                      </div>
                      <div className="p-0">
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                          <div className="p-6 hover:bg-slate-50 transition-colors">
                            <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                              <span className="text-xl">🏦</span>
                            </div>
                            <h4 className="font-bold text-slate-800 mb-1">Bancolombia</h4>
                            <p className="text-sm text-slate-500 mb-3">Ahorros</p>
                            <p className="font-mono font-bold text-blue-700 text-lg tracking-wide mb-1">123-456789-00</p>
                            <p className="text-xs text-slate-400">NIT: 900.123.456-7</p>
                          </div>
                          <div className="p-6 hover:bg-slate-50 transition-colors">
                            <div className="h-10 w-10 bg-purple-50 rounded-xl flex items-center justify-center mb-4">
                              <span className="text-xl">📱</span>
                            </div>
                            <h4 className="font-bold text-slate-800 mb-1">Nequi / Daviplata</h4>
                            <p className="text-sm text-slate-500 mb-3">Celular</p>
                            <p className="font-mono font-bold text-purple-700 text-lg tracking-wide mb-1">300 000 0000</p>
                            <p className="text-xs text-slate-400">A nombre de: IBL</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Report Form */}
                  <div className="lg:col-span-5">
                    <div className="bg-[#0A192F] rounded-3xl p-1 shadow-xl sticky top-6">
                      <div className="bg-white rounded-[22px] p-6 sm:p-8 h-full">
                        <div className="mb-6">
                          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 mb-4">
                            <ArrowUpRight className="h-5 w-5 text-blue-600" />
                          </div>
                          <h3 className="text-xl font-bold text-slate-800">Reportar Pago</h3>
                          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                            Una vez realizada la transferencia o consignación, sube el comprobante aquí para que Finanzas habilite tu módulo.
                          </p>
                        </div>

                        <div className="space-y-5">
                          <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700 uppercase tracking-wide">Método Utilizado</Label>
                            <Select value={method} onValueChange={setMethod}>
                              <SelectTrigger className="w-full h-12 border-slate-200 bg-slate-50 rounded-xl text-slate-700 font-medium focus:ring-blue-500/20">
                                <SelectValue placeholder="Selecciona cómo pagaste" />
                              </SelectTrigger>
                              <SelectContent>
                                {methods.map((m) => <SelectItem key={m.value} value={m.value} className="font-medium">{m.label}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-xs font-bold text-slate-700 uppercase tracking-wide">Comprobante (Obligatorio)</Label>
                            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-200 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100/50 hover:border-blue-300 transition-colors group">
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <FileText className="w-8 h-8 text-slate-400 group-hover:text-blue-500 transition-colors mb-2" />
                                <p className="mb-1 text-sm text-slate-600 font-medium">
                                  <span className="text-blue-600">Haz clic para subir</span> o arrastra
                                </p>
                                <p className="text-[10px] text-slate-400 font-medium">PDF, JPG o PNG (Máx 5MB)</p>
                              </div>
                              <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" />
                            </label>
                          </div>

                          <Button
                            onClick={pagar}
                            disabled={busy}
                            className="w-full h-14 rounded-xl bg-[#0A192F] hover:bg-blue-900 text-white font-bold text-base shadow-lg shadow-blue-900/20 transition-all active:scale-[0.98]"
                          >
                            {busy ? (
                              <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> Registrando...</>
                            ) : (
                              "Enviar Reporte de Pago"
                            )}
                          </Button>
                          
                          <p className="text-[10px] text-center text-slate-400 px-4 font-medium">
                            🔒 Tu reporte está seguro. El área de finanzas validará la transacción en las próximas 24 horas hábiles.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </main>

        {/* RIGHT SIDEBAR (Por Hacer) */}
        <aside className="w-72 shrink-0 border-l border-slate-200 bg-white p-6 hidden xl:block">
          <h3 className="font-bold text-slate-600 text-sm uppercase tracking-wide mb-4 border-b border-slate-200 pb-2">Por hacer</h3>
          {todos.length === 0 ? (
            <p className="text-sm text-slate-500 italic">Nada pendiente.</p>
          ) : (
            <ul className="space-y-4">
              {todos.map(todo => (
                <li key={todo.id} className="text-sm flex gap-3">
                  {todo.urgent ? <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" /> : <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />}
                  <div>
                    <button onClick={todo.onClick} className="text-left text-blue-600 hover:underline font-medium leading-snug block">{todo.title}</button>
                    {todo.urgent && <span className="block text-[11px] text-red-600 mt-0.5">Pendiente de pago</span>}
                    {!todo.urgent && <span className="block text-[11px] text-slate-500 mt-0.5">10 puntos</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
