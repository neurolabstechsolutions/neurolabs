import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { LogOut, GraduationCap, Wallet, BookOpen, LayoutDashboard, ShieldCheck, UserCog, Menu, Clock, BookMarked, Library, MessageSquareWarning, FileCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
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

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Panel del estudiante — IBL" }],
  }),
  component: DashboardLayout,
});

const navItems = [
  { to: "/dashboard", label: "Resumen", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/materias", label: "Mis Materias", icon: BookOpen },
  { to: "/dashboard/calificaciones", label: "Calificaciones", icon: GraduationCap },
  { to: "/dashboard/certificados", label: "Mis Certificados", icon: FileCheck },
  { to: "/dashboard/pagos", label: "Estado de Cuenta", icon: Wallet },
  { to: "/dashboard/horarios", label: "Horarios de Clase", icon: Clock },
  { to: "/dashboard/pei", label: "Documento PEI", icon: BookMarked },
  { to: "/dashboard/biblioteca", label: "Biblioteca", icon: Library },
  { to: "/dashboard/quejas", label: "Quejas y Reclamos", icon: MessageSquareWarning },
];

function DashboardLayout() {
  const { user, signOut } = useAuth();
  const { isTutor, hasAdminPanelAccess } = useRoles();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const displayName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "Estudiante";
  const { profile } = useProfile();

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  useEffect(() => {
    if (!user) return;

    // Supabase Realtime Subscription para Notificaciones
    const channel = supabase.channel('student_notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pei_documents' }, (payload) => {
        toast.info("📘 El Director Académico ha publicado una nueva versión del PEI.", { duration: 8000 });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'class_schedules' }, (payload) => {
        toast.info("📅 Se ha programado una nueva clase sincrónica.", { duration: 8000 });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'institutional_evaluations' }, (payload) => {
        toast.info("🎯 Se ha abierto un nuevo ciclo de Autoevaluación Institucional.", { duration: 8000 });
      })
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'certificate_requests',
        filter: `student_id=eq.${user.id}`
      }, (payload) => {
        if (payload.new.status === 'issued' && payload.old.status !== 'issued') {
          toast.success("🎓 ¡Tu certificado ha sido aprobado y está listo para descargar en tu panel!", { duration: 10000 });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return (
    <SidebarProvider>
      <Sidebar variant="inset" className="bg-muted/30">
        <SidebarHeader className="border-b border-border/50 pb-4 pt-4">
          <Link to="/" className="flex items-center gap-3 px-2">
            <img src={iblLogo} alt="IBL Logo" className="h-10 w-10 object-contain rounded-md shadow-sm" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-primary">Portal IBL</p>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Estudiante</p>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Académico</SidebarGroupLabel>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={isActive(item.to, item.exact)} tooltip={item.label}>
                    <Link to={item.to}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>

          {(hasAdminPanelAccess || isTutor) && (
            <SidebarGroup>
              <SidebarGroupLabel>Administración</SidebarGroupLabel>
              <SidebarMenu>
                {hasAdminPanelAccess && (
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link to="/admin">
                        <ShieldCheck className="h-4 w-4 text-amber-600" />
                        <span>Panel Admin</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
                {isTutor && (
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link to="/tutor">
                        <UserCog className="h-4 w-4 text-blue-600" />
                        <span>Panel Tutor</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )}
              </SidebarMenu>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className="border-t border-border/50 p-4">
          <div className="flex flex-col gap-3">
            <UserProfileDialog>
              <button className="flex items-center gap-3 px-2 text-left hover:bg-slate-100 p-1.5 -mx-1.5 rounded-xl transition-colors group cursor-pointer">
                <Avatar className="h-9 w-9 ring-2 ring-transparent group-hover:ring-blue-100 transition-all">
                  <AvatarImage src={profile?.avatar_url || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate text-sm font-medium group-hover:text-blue-700 transition-colors">{displayName}</span>
                  <span className="truncate text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Estudiante activo</span>
                </div>
              </button>
            </UserProfileDialog>
            <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-destructive" onClick={() => signOut()}>
              <LogOut className="mr-2 h-4 w-4" /> Salir del portal
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex flex-col flex-1 overflow-hidden bg-background">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-border/40 bg-background/80 px-4 backdrop-blur sm:px-6">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-6" />
          <div className="flex-1">
            <h1 className="text-sm font-medium text-muted-foreground">Plataforma Académica</h1>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
