import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { LogIn, Mail, Lock, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import iblLogo from "@/assets/ibl-logo.png";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión — Portal IBL" },
      { name: "description", content: "Acceso al portal académico del Instituto Bíblico Latinoamericano." },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email("Correo inválido").max(255),
  password: z.string().min(6, "Mínimo 6 caracteres").max(72),
});

function LoginPage() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { hasAdminPanelAccess, isTutor, isStudent, loading: rolesLoading } = useRoles();

  useEffect(() => {
    if (!loading && !rolesLoading && session) {
      if (hasAdminPanelAccess) {
        navigate({ to: "/admin" });
      } else if (isTutor && !isStudent) {
        navigate({ to: "/tutor" });
      } else {
        navigate({ to: "/dashboard" });
      }
    }
  }, [loading, rolesLoading, session, hasAdminPanelAccess, isTutor, isStudent, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message === "Invalid login credentials" ? "Credenciales inválidas" : error.message);
      return;
    }
    toast.success("¡Bienvenido!");
    if (hasAdminPanelAccess) {
      navigate({ to: "/admin" });
    } else if (isTutor && !isStudent) {
      navigate({ to: "/tutor" });
    } else {
      navigate({ to: "/dashboard" });
    }
  }

  return (
    <div className="min-h-screen flex w-full">
      {/* Panel Izquierdo - Diseño Elegante con Cita Bíblica */}
      <div className="hidden lg:flex w-1/2 bg-[#0A192F] relative flex-col justify-center items-center p-12 overflow-hidden border-r border-[#D4AF37]/20">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#D4AF37]/10 rounded-full blur-[100px]"></div>
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]"></div>
        
        <div className="relative z-10 max-w-xl flex flex-col items-center">
          <div className="bg-white/10 p-6 rounded-full backdrop-blur-sm border border-white/10 mb-10 shadow-[0_0_30px_rgba(212,175,55,0.15)]">
            <img src={iblLogo} alt="IBL" className="h-28 w-28 object-contain drop-shadow-xl" />
          </div>
          
          <div className="relative">
            <div className="absolute -top-6 -left-8 text-6xl text-[#D4AF37] opacity-40 font-serif">"</div>
            <blockquote className="text-2xl md:text-3xl font-serif italic text-white/90 leading-relaxed text-center px-4">
              Porque yo sé muy bien los planes que tengo para ustedes —afirma el Señor—, planes de bienestar y no de calamidad, a fin de darles un futuro y una esperanza.
            </blockquote>
            <div className="absolute -bottom-8 -right-4 text-6xl text-[#D4AF37] opacity-40 font-serif">"</div>
          </div>
          
          <div className="mt-8 text-[#D4AF37] font-semibold text-lg tracking-wider">
            — Jeremías 29:11
          </div>
        </div>
      </div>

      {/* Panel Derecho - Formulario de Login */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8 sm:py-12 relative min-h-screen">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          <div>
            <div className="flex items-center justify-between mb-6">
              <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition-colors">
                <ArrowLeft className="h-4 w-4" /> Volver al inicio
              </Link>
              <img src={iblLogo} alt="IBL" className="h-10 w-10 object-contain lg:hidden" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Portal Académico</h1>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Bienvenido de nuevo. Ingresa con tus credenciales institucionales.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-700 dark:text-slate-300 font-medium">Correo electrónico</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <Input 
                  id="email" 
                  type="email" 
                  autoComplete="email" 
                  required 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  className="pl-10 py-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-[#0A192F]" 
                  placeholder="estudiante@ibl.edu.co" 
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-700 dark:text-slate-300 font-medium">Contraseña</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <Input 
                  id="password" 
                  type="password" 
                  autoComplete="current-password" 
                  required 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  className="pl-10 py-6 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-[#0A192F]" 
                  placeholder="••••••••" 
                />
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={submitting} 
              className="w-full py-6 text-base font-semibold rounded-xl bg-[#0A192F] hover:bg-[#0A192F]/90 text-white shadow-lg shadow-blue-900/20 transition-all"
            >
              <LogIn className="mr-2 h-5 w-5" /> 
              {submitting ? "Ingresando..." : "Iniciar sesión"}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600 dark:text-slate-400">
            ¿No tienes cuenta?{" "}
            <Link to="/register" className="font-semibold text-[#D4AF37] hover:text-[#b5952f] transition-colors">
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
