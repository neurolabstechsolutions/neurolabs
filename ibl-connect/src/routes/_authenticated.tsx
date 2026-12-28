import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Clock, CheckCircle2, ShieldAlert, LogOut, Phone, MapPin, 
  Sparkles, FileText, UserCheck, AlertTriangle, Loader2, Paperclip, Upload
} from "lucide-react";
import { toast } from "sonner";
import iblLogo from "@/assets/ibl-logo.jpeg";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

type StudentProfile = {
  verification_status: "pendiente" | "aprobado" | "rechazado";
  has_cedula: boolean;
  has_foto: boolean;
  has_diploma: boolean;
  has_carta_pastoral: boolean;
  doc_cedula_url: string | null;
  doc_foto_url: string | null;
  doc_diploma_url: string | null;
  doc_carta_url: string | null;
  full_name: string | null;
  phone: string | null;
  address: string | null;
} | null;

function AuthLayout() {
  const { session, user, loading: authLoading, signOut } = useAuth();
  const { isStudent, isTutor, hasAdminPanelAccess, loading: rolesLoading } = useRoles();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState<StudentProfile>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  const handleUploadDoc = async (key: 'cedula' | 'foto' | 'diploma' | 'carta_pastoral', file: File) => {
    if (!user) return;
    setUploadingDoc(key);
    
    let hasKey: string;
    let urlKey: string;
    
    if (key === 'cedula') {
      hasKey = 'has_cedula';
      urlKey = 'doc_cedula_url';
    } else if (key === 'foto') {
      hasKey = 'has_foto';
      urlKey = 'doc_foto_url';
    } else if (key === 'diploma') {
      hasKey = 'has_diploma';
      urlKey = 'doc_diploma_url';
    } else {
      hasKey = 'has_carta_pastoral';
      urlKey = 'doc_carta_url';
    }

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${key}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('student-docs')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from('student-docs')
        .createSignedUrl(filePath, 315360000); // 10 years

      if (signedError) throw signedError;
      const signedUrl = signedData.signedUrl;

      const { error: updateError } = await (supabase as any)
        .from('profiles')
        .update({
          [hasKey]: true,
          [urlKey]: signedUrl
        })
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      toast.success(`Documento "${file.name}" subido con éxito`);

      if (profile) {
        setProfile({
          ...profile,
          [hasKey]: true,
          [urlKey]: signedUrl
        });
      }
    } catch (err: any) {
      console.error('Error uploading document:', err);
      toast.error('Error al subir documento: ' + err.message);
    } finally {
      setUploadingDoc(null);
    }
  };

  // Load student profile documents & status
  useEffect(() => {
    if (authLoading || !user) return;
    
    const userId = user.id;
    let cancel = false;
    async function loadProfile() {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("verification_status, has_cedula, has_foto, has_diploma, has_carta_pastoral, doc_cedula_url, doc_foto_url, doc_diploma_url, doc_carta_url, full_name, phone, address")
          .eq("user_id", userId)
          .maybeSingle();
          
        if (!cancel) {
          setProfile(data as any);
          setProfileLoading(false);
        }
      } catch (err) {
        console.error("Error loading profile status:", err);
        if (!cancel) setProfileLoading(false);
      }
    }
    
    void loadProfile();
    return () => { cancel = true; };
  }, [user, authLoading]);

  useEffect(() => {
    if (!authLoading && !session) {
      const path = window.location.pathname;
      if (path.startsWith("/admin")) {
        navigate({ to: "/admin/login" });
      } else if (path.startsWith("/tutor")) {
        navigate({ to: "/tutor/login" });
      } else {
        navigate({ to: "/login" });
      }
    }
  }, [authLoading, session, navigate]);

  if (authLoading || rolesLoading || (profileLoading && session && isStudent && !hasAdminPanelAccess && !isTutor)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-xs text-muted-foreground animate-pulse">Cargando credenciales de acceso...</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  // Lógica de Admisiones: Si el rol es 'student' y su verificación está 'pendiente'
  // Pero se omite si el usuario también tiene roles administrativos o de tutor para evitar conflictos de acceso
  const isPending = isStudent && !hasAdminPanelAccess && !isTutor && profile?.verification_status === "pendiente";

  if (isPending) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-6 lg:p-8">
        <div className="max-w-xl w-full space-y-6">
          
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <img src={iblLogo} alt="IBL Logo" className="h-16 w-16 object-contain rounded-xl bg-white p-1 shadow-md" />
            <div>
              <h2 className="font-display text-2xl font-black text-primary-deep tracking-tight">
                Instituto Bíblico Latinoamericano
              </h2>
              <p className="text-xs font-bold uppercase tracking-widest text-gold mt-0.5">Portal de Admisiones</p>
            </div>
          </div>

          {/* Core Alert Card */}
          <Card className="border-border/60 shadow-lg overflow-hidden bg-card">
            
            {/* Colored top header */}
            <div className="bg-primary-deep p-6 text-primary-foreground text-center space-y-2">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold/20 text-gold animate-bounce mb-1">
                <Clock className="h-5 w-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">Solicitud en Proceso de Revisión</h3>
              <p className="text-xs text-slate-300 max-w-sm mx-auto leading-relaxed">
                Hola, <strong className="text-white">{profile?.full_name ?? user?.email}</strong>. Tu cuenta ha sido registrada con éxito pero requiere validación física o digital de tus requisitos.
              </p>
            </div>

            <CardContent className="p-6 space-y-6">
              
              {/* Requirements checklist */}
              <div className="space-y-3.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-primary" />
                  Checklist de Requisitos Académicos
                </h4>

                <div className="grid gap-3 sm:grid-cols-2">
                  <DocItem
                    label="Fotocopia de Cédula"
                    done={profile?.has_cedula ?? false}
                    url={profile?.doc_cedula_url ?? null}
                    uploading={uploadingDoc === "cedula"}
                    onUpload={(file) => handleUploadDoc("cedula", file)}
                  />
                  <DocItem
                    label="Foto tamaño carnet"
                    done={profile?.has_foto ?? false}
                    url={profile?.doc_foto_url ?? null}
                    uploading={uploadingDoc === "foto"}
                    onUpload={(file) => handleUploadDoc("foto", file)}
                  />
                  <DocItem
                    label="Fotocopia Diploma de Bachiller"
                    done={profile?.has_diploma ?? false}
                    url={profile?.doc_diploma_url ?? null}
                    uploading={uploadingDoc === "diploma"}
                    onUpload={(file) => handleUploadDoc("diploma", file)}
                  />
                  <DocItem
                    label="Carta Pastoral"
                    done={profile?.has_carta_pastoral ?? false}
                    url={profile?.doc_carta_url ?? null}
                    uploading={uploadingDoc === "carta_pastoral"}
                    onUpload={(file) => handleUploadDoc("carta_pastoral", file)}
                  />
                </div>
              </div>

              <Separator className="bg-border/60" />

              {/* Student info fields (Name, Phone, Address) */}
              <div className="space-y-3 bg-muted/40 p-4 rounded-xl border border-border/40 text-xs">
                <h5 className="font-bold text-primary flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-gold" />
                  Datos de Contacto Registrados
                </h5>
                <div className="space-y-1.5 text-muted-foreground">
                  <p><strong className="text-foreground">Teléfono:</strong> {profile?.phone ?? "No registrado"}</p>
                  <p><strong className="text-foreground">Dirección:</strong> {profile?.address ?? "No registrada"}</p>
                </div>
              </div>

              {/* Warning box */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-amber-900">En espera de autorización</p>
                  <p className="text-[10px] text-amber-700 leading-normal">
                    La secretaría del instituto validará los requisitos provistos. Una vez autorizada tu solicitud, se te dará de alta en el sistema, se generarán tus asignaturas del semestre y podrás cursar tu primer módulo del mes.
                  </p>
                </div>
              </div>

            </CardContent>
          </Card>

          {/* Footer Actions */}
          <div className="flex justify-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => signOut()}
              className="text-xs text-muted-foreground hover:text-red-500 hover:bg-red-50 cursor-pointer h-9 px-4 gap-1.5"
            >
              <LogOut className="h-4 w-4" />
              Cerrar Sesión Activa
            </Button>
          </div>

        </div>
      </div>
    );
  }

  return <Outlet />;
}

// Sub-component for Document items
function DocItem({
  label,
  done,
  url,
  uploading,
  onUpload
}: {
  label: string;
  done: boolean;
  url: string | null;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <div className={`flex flex-col gap-2.5 rounded-lg border p-3 bg-card transition-all duration-300 ${
      done ? "border-emerald-200 bg-emerald-50/5" : "border-border/60 bg-muted/10"
    }`}>
      <div className="flex items-center gap-2.5">
        {uploading ? (
          <Loader2 className="h-4.5 w-4.5 text-blue-600 animate-spin shrink-0" />
        ) : done ? (
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
        ) : (
          <Clock className="h-4.5 w-4.5 text-slate-400 shrink-0" />
        )}
        <div className="leading-tight flex-1">
          <p className="text-xs font-bold text-foreground">{label}</p>
          <span className={`text-[9px] font-semibold tracking-wider uppercase mt-0.5 ${done ? "text-emerald-600" : "text-slate-400"}`}>
            {uploading ? "Subiendo..." : done ? "Entregado" : "Pendiente"}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/40 pt-2 mt-1 flex-wrap">
        {done && url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[10px] text-emerald-600 hover:text-emerald-700 font-bold hover:underline"
          >
            <Paperclip className="h-3.5 w-3.5" />
            Ver archivo
          </a>
        ) : (
          <span className="text-[9px] text-muted-foreground italic">No subido</span>
        )}

        <label className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold transition-all cursor-pointer ${
          uploading 
            ? "border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed" 
            : done 
              ? "border-slate-200 hover:bg-slate-50 text-slate-600" 
              : "border-primary-deep/20 bg-primary/5 hover:bg-primary-deep/10 text-primary-deep"
        }`}>
          <Upload className="h-3 w-3" />
          {done ? "Reemplazar" : "Subir"}
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            disabled={uploading}
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUpload(e.target.files[0]);
              }
            }}
          />
        </label>
      </div>
    </div>
  );
}

// Simple separator for clean rendering
function Separator({ className }: { className?: string }) {
  return <div className={`h-px w-full bg-border ${className}`} />;
}
