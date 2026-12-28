import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LogOut, GraduationCap, LayoutDashboard, Menu, BookOpen } from "lucide-react";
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
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/tutor")({
  head: () => ({ meta: [{ title: "Panel del tutor — IBL" }] }),
  component: TutorLayout,
});

const navItems = [
  { to: "/tutor", label: "Mis materias", icon: LayoutDashboard, exact: true },
] as const;

function TutorLayout() {
  const { user, signOut } = useAuth();
  const { isTutor, isAdmin, loading } = useRoles();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const displayName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? "Tutor";
  const { profile } = useProfile();

  useEffect(() => {
    if (!loading && !isTutor && !isAdmin) navigate({ to: "/dashboard" });
  }, [loading, isTutor, isAdmin, navigate]);

  if (loading || (!isTutor && !isAdmin)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted-foreground">Validando permisos...</p>
      </div>
    );
  }

  const isActive = (to: string, exact?: boolean) =>
    exact ? pathname === to : pathname === to || pathname.startsWith(to + "/");

  return (
    <SidebarProvider>
      <Sidebar variant="inset" className="bg-slate-50 border-r border-slate-200">
        <SidebarHeader className="border-b border-slate-200 pb-4 pt-4">
          <Link to="/" className="flex items-center gap-3 px-2">
            <img src={iblLogo} alt="IBL Logo" className="h-10 w-10 object-contain rounded-md shadow-sm" />
            <div className="leading-tight">
              <p className="text-sm font-bold text-slate-900">Portal IBL</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Panel Tutor</p>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className="text-slate-500 font-bold">Gestión Académica</SidebarGroupLabel>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton asChild isActive={isActive(item.to, item.exact)} tooltip={item.label} className={isActive(item.to, item.exact) ? "bg-slate-200 font-bold text-slate-900" : "text-slate-600 font-medium"}>
                    <Link to={item.to}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel className="text-slate-500 font-bold">Accesos</SidebarGroupLabel>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild className="text-slate-600 font-medium hover:text-blue-700">
                  <Link to="/dashboard">
                    <GraduationCap className="h-4 w-4" />
                    <span>Vista Estudiante</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-slate-200 p-4">
          <div className="flex flex-col gap-3">
            <UserProfileDialog>
              <button className="flex items-center gap-3 px-2 text-left hover:bg-slate-100 p-1.5 -mx-1.5 rounded-xl transition-colors group cursor-pointer">
                <Avatar className="h-9 w-9 ring-2 ring-transparent group-hover:ring-blue-100 transition-all">
                  <AvatarImage src={profile?.avatar_url || ""} />
                  <AvatarFallback className="bg-slate-200 text-slate-700 font-bold">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col overflow-hidden">
                  <span className="truncate text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">{displayName}</span>
                  <span className="truncate text-[10px] text-slate-500 font-bold uppercase tracking-wider">Tutor activo</span>
                </div>
              </button>
            </UserProfileDialog>
            <Button variant="ghost" className="w-full justify-start text-slate-600 hover:text-red-600 hover:bg-red-50" onClick={() => signOut()}>
              <LogOut className="mr-2 h-4 w-4" /> Salir del portal
            </Button>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="flex flex-col flex-1 overflow-hidden bg-white">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-slate-200 bg-slate-50 px-4 sm:px-6">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-6" />
          <div className="flex-1 flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-slate-400" />
            <h1 className="text-sm font-bold text-slate-700">Gestión de Módulos</h1>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
