import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogOut, ShieldCheck, Users, GraduationCap, BookOpen, LayoutDashboard, Settings, CreditCard, Shield, Award, Clock, BookMarked, Target, Activity, FileSpreadsheet, ScrollText, MessageSquare, ClipboardList } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserProfileDialog } from "@/components/UserProfileDialog";
import { useProfile } from "@/hooks/useProfile";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import iblLogo from "@/assets/ibl-logo.jpeg";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Administración — IBL" }] }),
  component: AdminLayout,
});

const navItems = [
  { to: "/admin", label: "Panel de Control", icon: LayoutDashboard, exact: true },
  { to: "/admin/seguimiento", label: "Seguimiento y Analítica", icon: Activity },
  { to: "/admin/estudiantes", label: "Gestión Estudiantes", icon: Users },
  { to: "/admin/asistencia", label: "Reportes Asistencia", icon: ClipboardList },
  { to: "/admin/notas", label: "Tabulación de Notas", icon: FileSpreadsheet },
  { to: "/admin/certificados", label: "Certificados", icon: ScrollText },
  { to: "/admin/tutores", label: "Gestión Tutores", icon: ShieldCheck },
  { to: "/admin/materias", label: "Programas y Materias", icon: BookOpen },
  { to: "/admin/horarios", label: "Horarios de Clase", icon: Clock },
  { to: "/admin/pei", label: "Proyecto PEI", icon: BookMarked },
  { to: "/admin/autoevaluacion", label: "Autoevaluación", icon: Target },
  { to: "/admin/pagos", label: "Finanzas y Pagos", icon: CreditCard },
  { to: "/admin/quejas", label: "Quejas y Reclamos", icon: MessageSquare },
  { to: "/admin/configuracion", label: "Configuración", icon: Settings },
] as const;

function AdminLayout() {
  const { user, signOut } = useAuth();
  const { isAdmin, isSecretary, isFinance, isAcademic, hasAdminPanelAccess, loading } = useRoles();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [pendingComplaints, setPendingComplaints] = useState(0);
  const { profile } = useProfile();
  
  // Establecer el título del usuario basado en su rol
  let roleTitle = "Staff Administrativo";
  if (isAdmin) roleTitle = "Director / Admin";
  else if (isSecretary) roleTitle = "Secretaría / Control Escolar";
  else if (isAcademic) roleTitle = "Coordinación Académica";
  else if (isFinance) roleTitle = "Finanzas y Tesorería";

  const displayName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "Usuario";

  useEffect(() => {
    if (!loading && !hasAdminPanelAccess) navigate({ to: "/dashboard" });
  }, [loading, hasAdminPanelAccess, navigate]);

  useEffect(() => {
    if (loading || !hasAdminPanelAccess || (!isAdmin && !isSecretary && !isAcademic && !isFinance)) return;
    
    // Fetch pending complaints count
    async function fetchPending() {
      let query = supabase
        .from("complaints")
        .select("*", { count: "exact", head: true })
        .eq("status", "pendiente");

      if (!isAdmin) {
        let categories: string[] = [];
        if (isAcademic) categories.push('academica', 'convivencia');
        if (isSecretary) categories.push('administrativa', 'general');
        if (isFinance) categories.push('financiera');
        if (categories.length > 0) {
          query = query.in("category", categories);
        } else {
          // If no matching roles, they shouldn't see anything
          setPendingComplaints(0);
          return;
        }
      }

      const { count } = await query;
      if (count !== null) setPendingComplaints(count);
    }
    
    void fetchPending();

    // Subscribe to changes to dynamically update the badge
    const channel = supabase.channel('complaints_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'complaints' }, (payload) => {
        void fetchPending();
        if (payload.eventType === 'INSERT') {
          const newComplaint = payload.new as any;
          const showToast = isAdmin || 
             (isAcademic && ['academica', 'convivencia'].includes(newComplaint.category)) ||
             (isSecretary && ['administrativa', 'general'].includes(newComplaint.category)) ||
             (isFinance && newComplaint.category === 'financiera');
             
          if (showToast) {
            import("sonner").then(({ toast }) => {
              toast.info("Nueva Solicitud Estudiantil", {
                description: `Se ha recibido un nuevo caso en el área: ${newComplaint.category || "General"}`,
                duration: 6000,
              });
            });
          }
        }
      })
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, [loading, hasAdminPanelAccess, isAdmin, isSecretary, isAcademic, isFinance]);

  if (loading || !hasAdminPanelAccess) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground animate-pulse">Validando credenciales de dirección...</p>
      </div>
    );
  }

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  const filteredNavItems = navItems.filter(item => {
    if (isAdmin) return true; // Director/Admin sees all
    if (item.to === "/admin") return true; // Everyone with admin access sees the main dashboard
    if (item.to === "/admin/seguimiento" && (isSecretary || isAcademic)) return true;
    if (item.to === "/admin/estudiantes" && (isSecretary || isAcademic)) return true;
    if (item.to === "/admin/asistencia" && (isSecretary || isAcademic)) return true;
    if (item.to === "/admin/notas" && isSecretary) return true;
    if (item.to === "/admin/certificados" && (isSecretary || isAcademic || isAdmin)) return true;
    if (item.to === "/admin/tutores" && isAcademic) return true; // Solo Académico
    if (item.to === "/admin/materias" && (isAcademic || isFinance || isSecretary)) return true;
    if (item.to === "/admin/horarios" && isAcademic) return true;
    if (item.to === "/admin/pei" && isAcademic) return true;
    if (item.to === "/admin/autoevaluacion" && isAcademic) return true;
    if (item.to === "/admin/pagos" && isFinance) return true;
    if (item.to === "/admin/quejas" && (isSecretary || isAcademic || isAdmin || isFinance)) return true;
    return false;
  });

  return (
    <SidebarProvider>
      <Sidebar 
        variant="inset" 
        className="border-r-0"
        style={{
          "--sidebar": "oklch(0.20 0.18 265)",
          "--sidebar-foreground": "rgba(255, 255, 255, 0.75)",
          "--sidebar-accent": "oklch(0.30 0.20 265)",
          "--sidebar-accent-foreground": "oklch(0.82 0.16 85)",
          "--sidebar-border": "rgba(255, 255, 255, 0.07)",
          "--sidebar-ring": "oklch(0.78 0.14 85)",
          background: "linear-gradient(160deg, oklch(0.22 0.20 268) 0%, oklch(0.18 0.16 262) 60%, oklch(0.14 0.12 258) 100%)",
        } as React.CSSProperties}
      >
        <SidebarHeader className="border-b border-white/10 pb-5 pt-5">
          <Link to="/" className="flex items-center gap-3 px-2">
            <div className="relative">
              <img src={iblLogo} alt="IBL Logo" className="h-11 w-11 object-contain rounded-xl bg-white p-1 shadow-lg ring-1 ring-white/20" />
              <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-emerald-400 border-2 border-[oklch(0.20_0.18_265)] shadow" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-black text-white tracking-tight">IBL Connect</p>
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-semibold">Panel Institucional</p>
            </div>
          </Link>
          {/* Role badge */}
          <div className="mx-2 mt-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 flex items-center gap-2">
            {isAcademic && !isAdmin ? (
              <><Award className="h-3.5 w-3.5 text-gold shrink-0" /><span className="text-[10px] font-bold text-gold/90 leading-tight">Coordinación Académica</span></>
            ) : isAdmin ? (
              <><Shield className="h-3.5 w-3.5 text-gold shrink-0" /><span className="text-[10px] font-bold text-gold/90 leading-tight">Director / Administrador</span></>
            ) : isSecretary ? (
              <><ShieldCheck className="h-3.5 w-3.5 text-blue-300 shrink-0" /><span className="text-[10px] font-bold text-blue-200/90 leading-tight">Secretaría Académica</span></>
            ) : (
              <><CreditCard className="h-3.5 w-3.5 text-amber-300 shrink-0" /><span className="text-[10px] font-bold text-amber-200/90 leading-tight">Finanzas y Tesorería</span></>
            )}
          </div>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="text-white/30 uppercase tracking-widest font-bold text-[9px] px-2 pt-3">Gestión Institucional</SidebarGroupLabel>
            <SidebarMenu>
              {filteredNavItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={isActive(item.to, "exact" in item ? item.exact : false)} 
                    tooltip={item.label}
                    className="rounded-xl mx-1 hover:bg-white/10 hover:text-white data-[active=true]:bg-gradient-to-r data-[active=true]:from-gold/20 data-[active=true]:to-gold/5 data-[active=true]:text-gold data-[active=true]:border data-[active=true]:border-gold/20 transition-all text-sidebar-foreground font-medium text-sm"
                  >
                    <Link to={item.to} className="flex-1 flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                      {item.to === "/admin/quejas" && pendingComplaints > 0 && (
                        <div className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white shadow-sm animate-in zoom-in">
                          {pendingComplaints}
                        </div>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>

          <SidebarGroup className="mt-auto">
            <SidebarGroupLabel className="text-white/30 uppercase tracking-widest font-bold text-[9px] px-2">Atajos</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  asChild 
                  className="rounded-xl mx-1 hover:bg-white/10 hover:text-white text-sidebar-foreground/70 font-medium text-sm"
                >
                  <Link to="/dashboard">
                    <GraduationCap className="h-4 w-4 shrink-0" />
                    <span>Ver como Estudiante</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-white/10 p-4" style={{ background: "rgba(0,0,0,0.25)" }}>
          <div className="flex flex-col gap-3">
            <UserProfileDialog>
              <button className="flex items-center gap-3 px-2 py-1.5 rounded-xl bg-white/5 border border-white/8 text-left hover:bg-white/10 transition-colors group cursor-pointer w-full">
                <Avatar className="h-9 w-9 ring-2 ring-transparent group-hover:ring-gold/30 transition-all rounded-xl">
                  <AvatarImage src={profile?.avatar_url || ""} />
                  <AvatarFallback className="bg-gradient-to-br from-gold/30 to-gold/10 text-gold font-black text-base border border-gold/20 rounded-xl">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate text-xs font-bold text-white group-hover:text-gold transition-colors">{displayName}</span>
                  <span className="truncate text-[10px] text-white/40 font-medium uppercase tracking-wider">{roleTitle}</span>
                </div>
              </button>
            </UserProfileDialog>
            <Button variant="ghost" size="sm" className="w-full justify-start text-white/40 hover:text-red-400 hover:bg-red-500/10 gap-2 text-xs font-semibold transition-all" onClick={() => signOut()}>
              <LogOut className="h-3.5 w-3.5" /> Cerrar sesión
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex flex-col flex-1 overflow-hidden bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border/40 bg-background/80 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-6" />
          <div className="flex-1">
            <h1 className="text-sm font-medium text-muted-foreground">Sistema de Control Administrativo</h1>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
