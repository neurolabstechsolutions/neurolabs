import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  UserPlus, Mail, Lock, User, ArrowLeft, ShieldAlert,
  KeyRound, Building2, ChevronRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import iblLogo from "@/assets/ibl-logo.jpeg";

export const Route = createFileRoute("/admin/register")({
  head: () => ({
    meta: [
      { title: "Registro de Personal — Portal Administrativo IBL" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminRegisterPage,
});

// ------- Roles disponibles para el personal administrativo -------
const STAFF_ROLES = [
  { value: "director",  label: "Director General",         desc: "Acceso total al sistema" },
  { value: "academic",  label: "Director Académico",       desc: "Gestión de programas y materias" },
  { value: "finance",   label: "Director de Finanzas",     desc: "Gestión de pagos y tesorería" },
  { value: "secretary", label: "Secretaria / Control Escolar", desc: "Gestión de estudiantes y matrículas" },
] as const;

// ------- Código de acceso institucional (cámbialo en producción) -------
// Para mayor seguridad, puedes moverlo a una variable de entorno VITE_STAFF_CODE
const INSTITUTIONAL_CODE = "IBL2025STAFF";

const schema = z.object({
  fullName:   z.string().trim().min(2, "Nombre muy corto").max(120),
  email:      z.string().trim().email("Correo inválido").max(255),
  password:   z.string().min(8, "Mínimo 8 caracteres para staff").max(72),
  role:       z.enum(["director", "academic", "finance", "secretary"], {
    required_error: "Selecciona un cargo institucional",
  }),
  accessCode: z.string().trim().min(1, "El código de acceso es requerido"),
});

function AdminRegisterPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();

  const [fullName,    setFullName]    = useState("");
  const [email,       setEmail]       = useState("");
  const [password,    setPassword]    = useState("");
  const [role,        setRole]        = useState("");
  const [accessCode,  setAccessCode]  = useState("");
  const [submitting,  setSubmitting]  = useState(false);
  const [step,        setStep]        = useState<"form" | "success">("form");

  useEffect(() => {
    if (!loading && session) navigate({ to: "/admin" });
  }, [loading, session, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();

    // Validar código institucional primero (no se envía a la BD)
    if (accessCode.trim() !== INSTITUTIONAL_CODE) {
      toast.error("Código de acceso institucional incorrecto.");
      return;
    }

    const parsed = schema.safeParse({ fullName, email, password, role, accessCode });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${window.location.origin}/admin`,
        data: {
          full_name:   parsed.data.fullName,
          role:        parsed.data.role,   // El trigger assign_default_role usará este rol
          // No se envía program_id ni campus_id — son exclusivos de estudiantes
        },
      },
    });

    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setStep("success");
  }

  const selectedRoleInfo = STAFF_ROLES.find(r => r.value === role);

  // ---- Pantalla de éxito ----
  if (step === "success") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-10 shadow-xl text-center animate-in fade-in zoom-in-95 duration-400">
          <div className="flex justify-center mb-5">
            <div className="h-16 w-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
              <ShieldAlert className="h-8 w-8 text-emerald-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">¡Cuenta creada!</h1>
          <p className="text-slate-400 text-sm mb-1">
            Tu cuenta como <span className="font-semibold text-white">{selectedRoleInfo?.label}</span> fue creada exitosamente.
          </p>
          <p className="text-slate-500 text-xs mb-8">
            Revisa tu correo para confirmar tu cuenta y luego accede al panel administrativo.
          </p>
          <Button
            asChild
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold"
          >
            <Link to="/admin/login">
              Ir al acceso administrativo <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  // ---- Formulario ----
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl animate-in fade-in zoom-in-95 duration-300">

        <Link
          to="/admin/login"
          className="mb-6 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Volver al acceso
        </Link>

        {/* Header */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="bg-white p-2 rounded-xl mb-4">
            <img src={iblLogo} alt="IBL" className="h-14 w-14 object-contain" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Building2 className="h-6 w-6 text-amber-400" />
            Registro de Personal Administrativo
          </h1>
          <p className="text-sm text-slate-400 mt-2 max-w-xs">
            Área exclusiva para directivos y personal de la institución. Se requiere código de acceso.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">

          {/* Nombre */}
          <div className="space-y-1.5">
            <Label htmlFor="staff-name" className="text-slate-300">Nombre completo</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                id="staff-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="pl-9 bg-slate-950 border-slate-800 text-white focus-visible:ring-amber-500"
                placeholder="Nombre y apellido"
              />
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="staff-email" className="text-slate-300">Correo corporativo</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                id="staff-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-9 bg-slate-950 border-slate-800 text-white focus-visible:ring-amber-500"
                placeholder="cargo@ibl.edu.co"
              />
            </div>
          </div>

          {/* Contraseña */}
          <div className="space-y-1.5">
            <Label htmlFor="staff-pass" className="text-slate-300">Contraseña segura</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <Input
                id="staff-pass"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-9 bg-slate-950 border-slate-800 text-white focus-visible:ring-amber-500"
                placeholder="Mínimo 8 caracteres"
              />
            </div>
          </div>

          {/* Cargo / Rol */}
          <div className="space-y-1.5">
            <Label htmlFor="staff-role" className="text-slate-300">Cargo institucional</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger
                id="staff-role"
                className="bg-slate-950 border-slate-800 text-white focus:ring-amber-500"
              >
                <SelectValue placeholder="Selecciona tu cargo" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700 text-white">
                {STAFF_ROLES.map((r) => (
                  <SelectItem key={r.value} value={r.value} className="focus:bg-slate-800">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{r.label}</span>
                      <span className="text-[11px] text-slate-400">{r.desc}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedRoleInfo && (
              <p className="text-xs text-amber-400/80 pl-1">
                ✦ {selectedRoleInfo.desc}
              </p>
            )}
          </div>

          {/* Código de acceso institucional */}
          <div className="space-y-1.5">
            <Label htmlFor="staff-code" className="text-slate-300 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              Código de acceso institucional
            </Label>
            <div className="relative">
              <Input
                id="staff-code"
                type="password"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className="bg-slate-950 border-slate-700 border-amber-500/30 text-white focus-visible:ring-amber-500"
                placeholder="Código provisto por la dirección"
              />
            </div>
            <p className="text-[11px] text-slate-500 pl-1">
              Este código lo provee el Director General de la institución.
            </p>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full mt-1 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold cursor-pointer"
          >
            <UserPlus className="h-4 w-4 mr-1" />
            {submitting ? "Registrando cuenta..." : "Crear cuenta institucional"}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          ¿Ya tienes cuenta?{" "}
          <Link to="/admin/login" className="text-amber-400 hover:underline font-medium">
            Iniciar sesión
          </Link>
          {" · "}
          <Link to="/register" className="text-slate-500 hover:underline">
            Soy estudiante
          </Link>
        </p>
      </div>
    </div>
  );
}
