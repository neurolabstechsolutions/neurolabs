import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  UserPlus, Mail, Lock, User, ArrowLeft, MapPin, 
  GraduationCap, Phone, Home, Sparkles, FileText, Check, Upload, Paperclip, Loader2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import iblLogo from "@/assets/ibl-logo.jpeg";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Crear cuenta — Portal IBL" },
      { name: "description", content: "Regístrate en el portal del Instituto Bíblico Latinoamericano." },
    ],
  }),
  component: RegisterPage,
});

const schema = z.object({
  fullName: z.string().trim().min(2, "Nombre muy corto").max(120),
  email: z.string().trim().email("Correo inválido").max(255),
  password: z.string().min(6, "Mínimo 6 caracteres").max(72),
  programId: z.string().uuid("Selecciona un programa académico"),
  campusId: z.string().uuid("Selecciona una sede de inscripción"),
  phone: z.string().trim().min(7, "Teléfono muy corto").max(20),
  address: z.string().trim().min(5, "Dirección muy corta").max(200),
});

function RegisterPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  
  const [campuses, setCampuses] = useState<{ id: string; name: string; city: string }[]>([]);
  const [programs, setPrograms] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [selectedCampus, setSelectedCampus] = useState("");
  const [selectedProgram, setSelectedProgram] = useState("");
  const [loadingLists, setLoadingLists] = useState(true);
  
  const [submitting, setSubmitting] = useState(false);

  // Document files (real files for upload)
  const [fileCedula, setFileCedula] = useState<File | null>(null);
  const [fileFoto, setFileFoto] = useState<File | null>(null);
  const [fileDiploma, setFileDiploma] = useState<File | null>(null);
  const [fileCarta, setFileCarta] = useState<File | null>(null);

  useEffect(() => {
    if (!loading && session) navigate({ to: "/dashboard" });
  }, [loading, session, navigate]);

  useEffect(() => {
    async function loadLists() {
      try {
        const [campusesRes, programsRes] = await Promise.all([
          supabase.from("campuses").select("id, name, city").order("name"),
          supabase.from("programs").select("id, name, slug").order("name"),
        ]);
        setCampuses(campusesRes.data ?? []);
        setPrograms(programsRes.data ?? []);
      } catch (err) {
        console.error("Error loading register lists:", err);
      } finally {
        setLoadingLists(false);
      }
    }
    void loadLists();
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ 
      fullName, 
      email, 
      password, 
      programId: selectedProgram, 
      campusId: selectedCampus,
      phone,
      address
    });

    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    const redirectUrl = `${window.location.origin}/dashboard`;
    const { data: signUpData, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { 
          full_name: parsed.data.fullName,
          program_id: parsed.data.programId,
          campus_id: parsed.data.campusId,
          phone: parsed.data.phone,
          address: parsed.data.address,
          verification_status: "pendiente",
          has_cedula: !!fileCedula,
          has_foto: !!fileFoto,
          has_diploma: !!fileDiploma,
          has_carta_pastoral: !!fileCarta,
        },
      },
    });

    if (error) {
      setSubmitting(false);
      toast.error(error.message);
      return;
    }

    // Upload files to Supabase Storage if provided
    const userId = signUpData?.user?.id;
    if (userId) {
      const docs: { key: string; hasKey: string; urlKey: string; file: File | null }[] = [
        { key: 'cedula',        hasKey: 'has_cedula',        urlKey: 'doc_cedula_url',  file: fileCedula },
        { key: 'foto',          hasKey: 'has_foto',          urlKey: 'doc_foto_url',    file: fileFoto },
        { key: 'diploma',       hasKey: 'has_diploma',       urlKey: 'doc_diploma_url', file: fileDiploma },
        { key: 'carta_pastoral',hasKey: 'has_carta_pastoral',urlKey: 'doc_carta_url',   file: fileCarta },
      ];

      for (const doc of docs) {
        if (!doc.file) continue;
        try {
          const fileExt = doc.file.name.split('.').pop();
          const filePath = `${userId}/${doc.key}/${Date.now()}.${fileExt}`;
          const { error: upErr } = await supabase.storage
            .from('student-docs')
            .upload(filePath, doc.file, { cacheControl: '3600', upsert: true });
          if (upErr) throw upErr;

          const { data: signed, error: signErr } = await supabase.storage
            .from('student-docs')
            .createSignedUrl(filePath, 315360000); // 10 años
          if (signErr) throw signErr;

          await (supabase as any).from('profiles')
            .update({ [doc.hasKey]: true, [doc.urlKey]: signed!.signedUrl })
            .eq('user_id', userId);
        } catch (uploadErr: any) {
          console.warn(`No se pudo subir ${doc.key}:`, uploadErr);
        }
      }
    }

    setSubmitting(false);

    toast.success("¡Registro completado! Tu solicitud de admisión está en proceso de revisión.");
    navigate({ to: "/dashboard" });
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border/40 bg-card p-6 md:p-8 shadow-2xl backdrop-blur animate-in fade-in zoom-in-95 duration-300 space-y-6">
        
        {/* Back Link */}
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors">
          <ArrowLeft className="h-4 w-4" /> Volver al Inicio
        </Link>

        {/* Title area */}
        <div className="flex flex-col items-center text-center space-y-2">
          <img src={iblLogo} alt="IBL Logo" className="h-14 w-14 object-contain rounded-xl bg-white p-1 shadow-sm" />
          <h1 className="font-display text-2xl font-black text-primary-deep tracking-tight">Formulario de Inscripción</h1>
          <p className="text-xs text-muted-foreground max-w-xs leading-normal">
            Ingresa tus datos personales y adjunta tus requisitos para enviar tu solicitud de matrícula académica.
          </p>
        </div>

        {/* Sign up form */}
        <form onSubmit={onSubmit} className="space-y-5">
          
          {/* Step 1: Personal Data */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1 border-b border-border pb-1">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              1. Información Personal
            </h3>
            
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className="text-xs font-semibold">Nombre completo</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="pl-9 h-10 text-sm bg-background" placeholder="Ej: Juan Carlos Pérez" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold">Correo electrónico</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9 h-10 text-sm bg-background" placeholder="correo@ejemplo.com" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-semibold">Contraseña</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9 h-10 text-sm bg-background" placeholder="Mínimo 6 caracteres" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-semibold">Número de Teléfono</Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="phone" required value={phone} onChange={(e) => setPhone(e.target.value)} className="pl-9 h-10 text-sm bg-background" placeholder="Ej: +57 300 123 4567" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="address" className="text-xs font-semibold">Dirección de Residencia</Label>
                  <div className="relative">
                    <Home className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input id="address" required value={address} onChange={(e) => setAddress(e.target.value)} className="pl-9 h-10 text-sm bg-background" placeholder="Ej: Calle 45 N° 12-34" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Academic Program & Campus */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1 border-b border-border pb-1">
              <GraduationCap className="h-4 w-4 text-gold" />
              2. Programa y Sede Académica
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="program" className="text-xs font-semibold">Programa Teológico</Label>
                <div className="relative">
                  <GraduationCap className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 z-10 text-slate-400" />
                  <Select value={selectedProgram} onValueChange={setSelectedProgram} disabled={loadingLists}>
                    <SelectTrigger id="program" className="pl-9 bg-background w-full text-left h-10 text-xs">
                      <SelectValue placeholder={loadingLists ? "Cargando..." : "Elegir Programa"} />
                    </SelectTrigger>
                    <SelectContent>
                      {programs.map((prog) => (
                        <SelectItem key={prog.id} value={prog.id} className="text-xs">
                          {prog.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="campus" className="text-xs font-semibold">Sede de Inscripción</Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 z-10 text-slate-400" />
                  <Select value={selectedCampus} onValueChange={setSelectedCampus} disabled={loadingLists}>
                    <SelectTrigger id="campus" className="pl-9 bg-background w-full text-left h-10 text-xs">
                      <SelectValue placeholder={loadingLists ? "Cargando..." : "Elegir Sede"} />
                    </SelectTrigger>
                    <SelectContent>
                      {campuses.map((camp) => (
                        <SelectItem key={camp.id} value={camp.id} className="text-xs">
                          {camp.name} ({camp.city})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Requirements Upload Box */}
          <div className="space-y-3.5">
            <div className="border-b border-border pb-1 flex items-center justify-between">
              <h3 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1">
                <FileText className="h-4 w-4 text-gold" />
                3. Requisitos de Admisión
              </h3>
              <span className="text-[9px] font-bold text-orange-500 uppercase tracking-widest bg-orange-50 px-2 py-0.5 rounded border border-orange-200">Requerido</span>
            </div>
            
            <p className="text-[10px] text-muted-foreground leading-normal">
              Adjunta los documentos en formato PDF o imagen. Puedes subirlos ahora o entregarlos posteriormente en secretaría:
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <FileUploadItem
                label="Fotocopia de Cédula"
                file={fileCedula}
                onFile={setFileCedula}
              />
              <FileUploadItem
                label="Foto tamaño carnet"
                file={fileFoto}
                onFile={setFileFoto}
              />
              <FileUploadItem
                label="Diploma de Bachiller"
                file={fileDiploma}
                onFile={setFileDiploma}
              />
              <FileUploadItem
                label="Carta Pastoral"
                file={fileCarta}
                onFile={setFileCarta}
              />
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={submitting || loadingLists}
            className="w-full mt-4 bg-primary hover:bg-primary-accent text-primary-foreground font-extrabold h-11 text-sm shadow-md cursor-pointer gap-2"
          >
            <UserPlus className="h-4.5 w-4.5" />
            {submitting ? "Procesando Inscripción..." : "Enviar Solicitud e Inscribirme"}
          </Button>
        </form>
        
        <Separator className="bg-border/60" />

        {/* Access login */}
        <p className="text-center text-xs text-muted-foreground">
          ¿Ya tienes cuenta académica?{" "}
          <Link to="/login" className="font-bold text-primary hover:underline">Inicia Sesión aquí</Link>
        </p>
      </div>
    </div>
  );
}

// File Upload Item Component
function FileUploadItem({ label, file, onFile }: { label: string; file: File | null; onFile: (f: File | null) => void }) {
  return (
    <label className={`w-full rounded-lg border p-3 flex flex-col gap-2 bg-background cursor-pointer transition-all duration-300 ${
      file
        ? "border-emerald-500 bg-emerald-50/10 ring-1 ring-emerald-500/10"
        : "border-border/60 hover:border-primary/40"
    }`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-foreground">{label}</span>
        <div className={`h-5 w-5 rounded-md border flex items-center justify-center transition-all shrink-0 ${
          file ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 bg-slate-50"
        }`}>
          {file && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </div>
      </div>

      {file ? (
        <div className="flex items-center gap-1.5 text-[10px] text-emerald-700 font-semibold">
          <Paperclip className="h-3 w-3 shrink-0" />
          <span className="truncate">{file.name}</span>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); onFile(null); }}
            className="ml-auto text-slate-400 hover:text-red-500 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <Upload className="h-3 w-3 shrink-0" />
          <span>Clic para adjuntar PDF o imagen</span>
        </div>
      )}

      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          onFile(f);
        }}
      />
    </label>
  );
}

function Separator({ className }: { className?: string }) {
  return <div className={`h-px w-full bg-border ${className}`} />;
}
