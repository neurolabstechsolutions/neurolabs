import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type AppRole = "admin" | "tutor" | "student" | "director" | "secretary" | "finance" | "academic";

export function useRoles() {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setRoles([]);
      setLoading(false);
      return;
    }
    let cancel = false;
    (async () => {
      const { data } = await (supabase as any)
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      if (!cancel) {
        setRoles((data ?? []).map((r: { role: AppRole }) => r.role));
        setLoading(false);
      }
    })();
    return () => {
      cancel = true;
    };
  }, [user, authLoading]);

  // Si alguien es director, implícitamente tiene acceso de administrador.
  const isDirector = roles.includes("director");
  const isGeneralAdmin = roles.includes("admin") || isDirector;

  return {
    roles,
    loading,
    isAdmin: isGeneralAdmin,
    isTutor: roles.includes("tutor"),
    isStudent: roles.includes("student"),
    isDirector: isDirector,
    isSecretary: roles.includes("secretary"),
    isFinance: roles.includes("finance"),
    isAcademic: roles.includes("academic"),
    
    // Helper para verificar si tiene acceso al panel de administración general (cualquier rol administrativo)
    hasAdminPanelAccess: isGeneralAdmin || roles.includes("secretary") || roles.includes("finance") || roles.includes("academic"),
  };
}
