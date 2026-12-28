import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import {
  ShieldCheck, UserPlus, BookOpen, Loader2, Mail, Lock, Phone,
  Home, GraduationCap, MapPin, User as UserIcon, ChevronRight,
  Check, ArrowLeft, X, Search
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

export const Route = createFileRoute("/_authenticated/admin/tutores")({
  component: TutoresAdmin,
});

type Tutor = {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  campus_id: string | null;
  phone: string | null;
  address: string | null;
  created_at: string;
};

type Subject = {
  id: string;
  code: string;
  name: string;
  program_id: string;
  tutor_id: string | null;
  module_month: number | null;
  sort_order: number;
};

type Program = { id: string; name: string; slug: string };
type Campus = { id: string; name: string; city: string };

function TutoresAdmin() {
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Create tutor dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [cFullName, setCFullName] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPassword, setCPassword] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cAddress, setCAddress] = useState("");
  const [cCampus, setCCampus] = useState("");

  // Manage tutor sheet
  const [selectedTutor, setSelectedTutor] = useState<Tutor | null>(null);
  const [savingAssignments, setSavingAssignments] = useState(false);
  const [filterProgram, setFilterProgram] = useState("__all__");

  async function load() {
    setLoading(true);
    const sb = supabase as any;
    const [tutorRoles, profs, subj, prog, camps] = await Promise.all([
      sb.from("user_roles").select("user_id").eq("role", "tutor"),
      sb.from("profiles").select("id, user_id, full_name, avatar_url, campus_id, phone, address, created_at").order("full_name"),
      sb.from("subjects").select("id, code, name, program_id, tutor_id, module_month, sort_order").order("sort_order"),
      sb.from("programs").select("id, name, slug").order("name"),
      sb.from("campuses").select("id, name, city").order("name"),
    ]);
    const tutorIds = new Set((tutorRoles.data ?? []).map((r: { user_id: string }) => r.user_id));
    const tutorProfiles = (profs.data ?? []).filter((p: Tutor) => tutorIds.has(p.user_id));
    setTutors(tutorProfiles);
    setSubjects(subj.data ?? []);
    setPrograms(prog.data ?? []);
    setCampuses(camps.data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const campusName = (id: string | null) => campuses.find(c => c.id === id)?.name ?? "Sin sede";
  const programName = (id: string) => programs.find(p => p.id === id)?.name ?? "—";

  async function handleCreateTutor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!cFullName || !cEmail || !cPassword || !cCampus) {
      return toast.error("Los campos marcados con * son obligatorios.");
    }
    setCreating(true);
    try {
      const { createSecondaryClient } = await import("@/lib/secondarySupabase");
      const secClient = createSecondaryClient();

      // 1. Sign up user using secondary client (so admin doesn't get logged out)
      const { data: authData, error: signupError } = await secClient.auth.signUp({
        email: cEmail,
        password: cPassword,
        options: {
          data: {
            full_name: cFullName,
            campus_id: cCampus,
            phone: cPhone || null,
            address: cAddress || null,
          }
        }
      });

      if (signupError) throw signupError;
      const newUserId = authData.user?.id;
      if (!newUserId) throw new Error("No se pudo obtener el ID del nuevo usuario.");

      // 2. Assign 'tutor' role
      const { error: roleError } = await (supabase as any).from("user_roles").insert({
        user_id: newUserId,
        role: "tutor"
      });
      if (roleError) console.error("Role error:", roleError);

      // 3. Update profile to 'aprobado'
      const { error: profError } = await (supabase as any).from("profiles")
        .update({ verification_status: "aprobado" })
        .eq("user_id", newUserId);
      if (profError) console.error("Profile error:", profError);

      toast.success(`¡Docente ${cFullName} registrado y cuenta creada exitosamente!`);

      // Reset form
      setCFullName(""); setCEmail(""); setCPassword("");
      setCPhone(""); setCAddress(""); setCCampus("");
      setCreateOpen(false);
      void load();
    } catch (err: any) {
      toast.error("Error al crear cuenta de docente: " + err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRevokeTutor(userId: string, name: string | null) {
    const { error } = await (supabase as any)
      .from("user_roles").delete()
      .eq("user_id", userId).eq("role", "tutor");
    if (error) return toast.error(error.message);
    toast.success(`Rol de tutor removido de ${name ?? "usuario"}`);
    if (selectedTutor?.user_id === userId) setSelectedTutor(null);
    void load();
  }

  async function handleAssignSubject(subjectId: string, tutorUserId: string | null) {
    setSavingAssignments(true);
    const { error } = await (supabase as any)
      .from("subjects")
      .update({ tutor_id: tutorUserId })
      .eq("id", subjectId);
    setSavingAssignments(false);
    if (error) return toast.error(error.message);
    toast.success("Asignación actualizada");
    void load();
  }

  // Subjects assigned to selected tutor
  const tutorSubjects = useMemo(() => {
    if (!selectedTutor) return [];
    return subjects.filter(s => s.tutor_id === selectedTutor.user_id);
  }, [subjects, selectedTutor]);

  // Subjects filterable by program for assignment
  const filteredSubjectsForAssign = useMemo(() => {
    if (!selectedTutor) return [];
    if (filterProgram === "__all__") return subjects;
    return subjects.filter(s => s.program_id === filterProgram);
  }, [subjects, filterProgram, selectedTutor]);

  const filteredTutors = useMemo(() => {
    if (!search.trim()) return tutors;
    return tutors.filter(t =>
      (t.full_name ?? "").toLowerCase().includes(search.toLowerCase())
    );
  }, [tutors, search]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">

      {/* HEADER */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 text-gold">
            <ShieldCheck className="h-4 w-4 fill-gold/15" />
            <p className="text-xs uppercase tracking-[0.18em] font-bold">Panel de Docentes</p>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-primary tracking-tight mt-1">
            Gestión de Tutores / Docentes
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Registra nuevos docentes, asígnalos a su sede y define los programas y módulos que dictarán.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center w-full lg:w-auto">
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar docente..." className="pl-9 h-10 text-xs border-border/80" />
          </div>
          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-gold-gradient text-gold-foreground hover:opacity-95 font-bold shadow-gold cursor-pointer gap-1.5 h-10 px-4 text-xs"
          >
            <UserPlus className="h-4 w-4 stroke-[2.5]" />
            Registrar Docente
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border/60 bg-gradient-to-br from-card to-primary/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total Docentes</p>
              <h3 className="text-3xl font-black text-foreground">{loading ? "..." : tutors.length}</h3>
            </div>
            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-gradient-to-br from-card to-blue-500/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Módulos Asignados</p>
              <h3 className="text-3xl font-black text-blue-600">{loading ? "..." : subjects.filter(s => s.tutor_id !== null).length}</h3>
            </div>
            <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-gradient-to-br from-card to-amber-500/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide">Sin Tutor Asignado</p>
              <h3 className="text-3xl font-black text-amber-600">{loading ? "..." : subjects.filter(s => s.tutor_id === null).length}</h3>
            </div>
            <div className="h-10 w-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/60 bg-gradient-to-br from-card to-emerald-500/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Sedes</p>
              <h3 className="text-3xl font-black text-emerald-600">{loading ? "..." : campuses.length}</h3>
            </div>
            <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <MapPin className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TUTORS TABLE */}
      <Card className="border-border/60 shadow-md overflow-hidden bg-card">
        <CardHeader className="border-b border-border/40 bg-muted/20 px-6 py-4">
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Docentes Registrados ({filteredTutors.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Haz clic en "Gestionar" para ver el detalle y asignar programas/módulos a cada docente.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-40 items-center justify-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground animate-pulse">Cargando cuerpo docente...</p>
            </div>
          ) : filteredTutors.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ShieldCheck className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <p className="text-sm font-medium text-muted-foreground">No hay docentes registrados aún.</p>
              <p className="text-xs text-muted-foreground">Usa el botón "Registrar Docente" para añadir el primer docente.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/20">
                  <TableRow>
                    <TableHead className="pl-6">Nombre del Docente</TableHead>
                    <TableHead>Sede Asignada</TableHead>
                    <TableHead>Teléfono</TableHead>
                    <TableHead>Módulos Asignados</TableHead>
                    <TableHead className="text-right pr-6">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTutors.map((t) => {
                    const assigned = subjects.filter(s => s.tutor_id === t.user_id);
                    return (
                      <TableRow key={t.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="pl-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9 ring-2 ring-transparent">
                              <AvatarImage src={t.avatar_url || ""} />
                              <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm shrink-0">
                                {(t.full_name ?? "?").charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-bold text-foreground text-sm">{t.full_name ?? "Sin nombre"}</p>
                              <p className="text-[10px] text-muted-foreground">
                                Desde: {new Date(t.created_at).toLocaleDateString("es-ES")}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          {t.campus_id ? (
                            <Badge variant="outline" className="text-[10px] font-semibold border-muted-foreground/30 text-muted-foreground">
                              📍 {campusName(t.campus_id)}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] text-slate-400 border-dashed">Sin asignar</Badge>
                          )}
                        </TableCell>
                        <TableCell className="py-4 font-mono text-xs">{t.phone ?? "—"}</TableCell>
                        <TableCell className="py-4">
                          {assigned.length === 0 ? (
                            <Badge variant="outline" className="text-[10px] text-amber-500 border-amber-200 bg-amber-50">Sin módulos</Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                              {assigned.length} módulo{assigned.length > 1 ? "s" : ""}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right pr-6 py-4">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => { setSelectedTutor(t); setFilterProgram("__all__"); }}
                            className="bg-primary hover:bg-primary-accent text-primary-foreground h-8 text-xs font-semibold cursor-pointer gap-1 px-3"
                          >
                            Gestionar
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CREATE TUTOR DIALOG */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-card border-border">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-primary flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-gold" />
              Registrar Nuevo Docente
            </DialogTitle>
            <DialogDescription className="text-xs">
              Crea la cuenta oficial del docente. Se le asignará el rol de tutor automáticamente.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTutor} className="space-y-4 pt-2">
            {/* Personal data */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1 border-b border-border pb-1">
                <UserIcon className="h-3.5 w-3.5 text-gold" />
                1. Información Personal
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cFullName" className="text-xs font-semibold">Nombre Completo *</Label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input id="cFullName" required value={cFullName} onChange={e => setCFullName(e.target.value)} placeholder="Ej: Pastor Juan García" className="pl-9 h-9 text-xs" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cPhone" className="text-xs font-semibold">Teléfono de Contacto</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input id="cPhone" value={cPhone} onChange={e => setCPhone(e.target.value)} placeholder="+57 301 222 3344" className="pl-9 h-9 text-xs" />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cAddress" className="text-xs font-semibold">Dirección de Residencia</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <Input id="cAddress" value={cAddress} onChange={e => setCAddress(e.target.value)} placeholder="Ej: Carrera 20 # 45-67, Ciudad" className="pl-9 h-9 text-xs" />
                </div>
              </div>
            </div>

            {/* Account data */}
            <div className="space-y-3 pt-1">
              <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1 border-b border-border pb-1">
                <ShieldCheck className="h-4 w-4 text-gold" />
                2. Credenciales de Acceso
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cEmail" className="text-xs font-semibold">Correo Electrónico *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input id="cEmail" type="email" required value={cEmail} onChange={e => setCEmail(e.target.value)} placeholder="docente@ibl.edu" className="pl-9 h-9 text-xs" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cPassword" className="text-xs font-semibold">Contraseña Temporal *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <Input id="cPassword" type="password" required value={cPassword} onChange={e => setCPassword(e.target.value)} placeholder="Contraseña inicial" className="pl-9 h-9 text-xs" />
                  </div>
                </div>
              </div>
            </div>

            {/* Academic / Campus */}
            <div className="space-y-3 pt-1">
              <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1 border-b border-border pb-1">
                <MapPin className="h-4 w-4 text-gold" />
                3. Sede Asignada
              </h4>
              <div className="space-y-1.5">
                <Label htmlFor="cCampus" className="text-xs font-semibold">Sede Nacional *</Label>
                <Select value={cCampus} onValueChange={setCCampus}>
                  <SelectTrigger id="cCampus" className="h-9 text-xs">
                    <SelectValue placeholder="Selecciona la sede del docente" />
                  </SelectTrigger>
                  <SelectContent>
                    {campuses.map(c => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        📍 {c.name} — {c.city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Los programas y módulos que el docente dictará se asignan desde el botón "Gestionar" después de crearlo.
              </p>
            </div>

            <DialogFooter className="pt-4 border-t border-border mt-4">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)} className="text-xs h-9 cursor-pointer">
                Cancelar
              </Button>
              <Button type="submit" size="sm" disabled={creating} className="bg-primary hover:bg-primary-accent text-primary-foreground text-xs font-bold gap-1.5 h-9 cursor-pointer">
                {creating ? (
                  <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Registrando...</>
                ) : (
                  <><Check className="h-3.5 w-3.5 stroke-[3]" /> Crear Cuenta Docente</>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MANAGE TUTOR SHEET */}
      <Sheet open={selectedTutor !== null} onOpenChange={(open) => { if (!open) setSelectedTutor(null); }}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l border-border animate-in slide-in-from-right duration-300">
          {selectedTutor && (
            <div className="flex flex-col h-full">

              {/* Sheet Header */}
              <SheetHeader className="p-6 bg-primary-deep text-primary-foreground border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2 text-gold">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-[10px] uppercase tracking-widest font-bold">Ficha del Docente</span>
                </div>
                <SheetTitle className="text-2xl font-black text-white mt-1">
                  {selectedTutor.full_name ?? "Docente"}
                </SheetTitle>
                <SheetDescription className="text-slate-300 text-xs mt-1">
                  Sede: {campusName(selectedTutor.campus_id)} · Tel: {selectedTutor.phone ?? "No registrado"}
                </SheetDescription>
              </SheetHeader>

              <ScrollArea className="flex-1 min-h-0">
                <div className="p-6 space-y-6">

                  {/* Currently assigned modules */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-2 border-b border-border pb-2">
                      <BookOpen className="h-3.5 w-3.5 text-gold" />
                      Módulos Actualmente Asignados ({tutorSubjects.length})
                    </h4>
                    {tutorSubjects.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4 bg-muted/20 rounded-lg border border-dashed">
                        Este docente no tiene módulos asignados aún.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tutorSubjects.map(s => (
                          <div key={s.id} className="flex items-center justify-between gap-3 border rounded-lg p-3 bg-emerald-50/5 border-emerald-200/30">
                            <div>
                              <p className="text-xs font-bold text-foreground">{s.name}</p>
                              <div className="flex gap-2 mt-0.5">
                                <span className="text-[9px] text-muted-foreground font-mono">{s.code}</span>
                                <span className="text-[9px] text-muted-foreground">·</span>
                                <span className="text-[9px] text-muted-foreground">{programName(s.program_id)}</span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleAssignSubject(s.id, null)}
                              disabled={savingAssignments}
                              className="h-7 text-[10px] text-red-500 hover:bg-red-50 hover:text-red-600 cursor-pointer px-2 shrink-0"
                            >
                              <X className="h-3 w-3 mr-1" />Quitar
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Module assignment by program */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-2 border-b border-border pb-2">
                      <GraduationCap className="h-3.5 w-3.5 text-gold" />
                      Asignar Módulos al Docente
                    </h4>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">Filtrar por Programa</Label>
                      <Select value={filterProgram} onValueChange={setFilterProgram}>
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="Todos los programas" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__all__" className="text-xs">Todos los programas</SelectItem>
                          {programs.map(p => (
                            <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-96 overflow-y-auto pr-1">
                      {filteredSubjectsForAssign.map(s => {
                        const isAssignedToThisTutor = s.tutor_id === selectedTutor.user_id;
                        const isAssignedToOther = s.tutor_id !== null && !isAssignedToThisTutor;
                        const otherTutor = isAssignedToOther ? tutors.find(t => t.user_id === s.tutor_id) : null;

                        return (
                          <div
                            key={s.id}
                            className={`flex items-center justify-between gap-3 border rounded-lg p-3 transition-all ${
                              isAssignedToThisTutor
                                ? "border-primary/30 bg-primary/5"
                                : isAssignedToOther
                                ? "border-border/40 bg-muted/10 opacity-75"
                                : "border-border/60 bg-card hover:border-primary/30"
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[9px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">M{s.module_month ?? "—"}</span>
                                <p className="text-xs font-semibold text-foreground truncate">{s.name}</p>
                              </div>
                              <div className="flex gap-2 mt-0.5">
                                <span className="text-[9px] text-muted-foreground">{programName(s.program_id)}</span>
                                {isAssignedToOther && otherTutor && (
                                  <span className="text-[9px] text-amber-600 font-semibold">· Asignado a {otherTutor.full_name}</span>
                                )}
                              </div>
                            </div>

                            <div className="shrink-0">
                              {isAssignedToThisTutor ? (
                                <Badge className="bg-primary/10 text-primary border-primary/20 text-[9px] font-bold px-2">
                                  <Check className="h-2.5 w-2.5 mr-1" />Asignado
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={savingAssignments}
                                  onClick={() => handleAssignSubject(s.id, selectedTutor.user_id)}
                                  className="h-7 text-[10px] font-bold cursor-pointer px-2 border-primary/30 text-primary hover:bg-primary/5"
                                >
                                  {isAssignedToOther ? "Reasignar" : "Asignar"}
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Sheet Footer */}
              <div className="p-4 border-t border-border bg-muted/20 flex justify-between shrink-0">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleRevokeTutor(selectedTutor.user_id, selectedTutor.full_name)}
                  className="h-9 text-xs font-semibold cursor-pointer"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Revocar Rol de Tutor
                </Button>
                <Button variant="outline" size="sm" onClick={() => setSelectedTutor(null)} className="h-9 px-4 cursor-pointer text-xs">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Cerrar
                </Button>
              </div>

            </div>
          )}
        </SheetContent>
      </Sheet>

    </div>
  );
}
