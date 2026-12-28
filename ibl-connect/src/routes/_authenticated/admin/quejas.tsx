import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MessageSquare, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/admin/quejas")({
  component: AdminQuejasPage,
});

type Complaint = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: "pendiente" | "en_proceso" | "resuelto";
  admin_response: string | null;
  category: string;
  created_at: string;
  updated_at: string;
  profiles: {
    full_name: string;
  } | null;
};

const statusMeta = {
  pendiente: { label: "Pendiente", icon: Clock, cls: "bg-orange-100 text-orange-800 border-orange-200" },
  en_proceso: { label: "En Proceso", icon: AlertCircle, cls: "bg-blue-100 text-blue-800 border-blue-200" },
  resuelto: { label: "Resuelto", icon: CheckCircle, cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
};

function AdminQuejasPage() {
  const { isAdmin, isAcademic, isSecretary } = useRoles();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [responses, setResponses] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  async function loadComplaints() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("complaints")
        .select(`
          id, user_id, title, description, category, status, admin_response, created_at, updated_at
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      const userIds = [...new Set(data?.map(d => d.user_id) || [])];
      let profilesMap: Record<string, string> = {};
      
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
        profiles?.forEach(p => {
          profilesMap[p.user_id] = p.full_name;
        });
      }
      
      const mapped = data?.map(d => ({
        ...d,
        profiles: { full_name: profilesMap[d.user_id] || "Estudiante Desconocido" }
      })) as Complaint[];

      const filteredByRole = mapped.filter(c => {
        if (isAdmin) return true;
        if (isAcademic && ["academica", "convivencia"].includes(c.category)) return true;
        if (isFinance && c.category === "financiera") return true;
        if (isSecretary && ["administrativa", "general"].includes(c.category)) return true;
        return false;
      });

      setComplaints(filteredByRole);
    } catch (err: any) {
      toast.error("Error al cargar quejas: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadComplaints();
  }, []);

  async function updateStatus(id: string, newStatus: "pendiente" | "en_proceso" | "resuelto") {
    try {
      const { error } = await supabase.from("complaints").update({ status: newStatus }).eq("id", id);
      if (error) throw error;
      toast.success("Estado actualizado");
      void loadComplaints();
    } catch (err: any) {
      toast.error("Error al actualizar estado: " + err.message);
    }
  }

  async function submitResponse(id: string) {
    const responseText = responses[id];
    if (!responseText?.trim()) return toast.error("La respuesta no puede estar vacía.");

    setSubmittingId(id);
    try {
      const { error } = await supabase
        .from("complaints")
        .update({
          admin_response: responseText,
          status: "resuelto"
        })
        .eq("id", id);

      if (error) throw error;
      toast.success("Respuesta enviada. La queja ha sido marcada como resuelta.");
      
      setResponses((prev) => {
        const { [id]: _, ...rest } = prev;
        return rest;
      });
      void loadComplaints();
    } catch (err: any) {
      toast.error("Error al enviar respuesta: " + err.message);
    } finally {
      setSubmittingId(null);
    }
  }

  if (!isAdmin && !isAcademic && !isSecretary) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center">
        <h1 className="text-2xl font-bold">Acceso Denegado</h1>
        <p className="text-muted-foreground">No tienes permisos para ver esta página.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-extrabold text-primary tracking-tight">Gestión de Quejas y Reclamos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Atiende y responde las solicitudes y reclamos de los estudiantes.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Cargando quejas...</div>
      ) : complaints.length === 0 ? (
        <Card className="border-dashed py-12 text-center">
          <CardContent className="flex flex-col items-center justify-center gap-3">
            <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
            <h3 className="font-semibold text-lg">Bandeja Vacía</h3>
            <p className="text-sm text-muted-foreground">No hay quejas ni reclamos registrados.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => {
            const StatusIcon = statusMeta[c.status].icon;
            
            return (
              <Card key={c.id} className="border-border/60">
                <CardHeader className="pb-3 border-b border-border/40 bg-muted/10">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <CardTitle className="text-base font-bold text-primary flex items-center gap-2">
                        {c.title}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Enviado por <span className="font-semibold text-foreground">{c.profiles?.full_name ?? "Estudiante Desconocido"}</span> el {new Date(c.created_at).toLocaleDateString("es-ES")}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={`${statusMeta[c.status].cls} flex items-center gap-1 shrink-0`}>
                        <StatusIcon className="h-3 w-3" />
                        {statusMeta[c.status].label}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] capitalize bg-white/50">
                        Área: {c.category || "General"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="bg-muted/30 p-3 rounded-md text-sm whitespace-pre-wrap text-foreground/90 border border-border/40">
                    {c.description}
                  </div>

                  {c.admin_response ? (
                    <div className="bg-emerald-50/50 p-4 rounded-md border border-emerald-100 text-sm">
                      <p className="font-bold text-emerald-800 mb-1">Respuesta de Administración:</p>
                      <p className="text-emerald-900 whitespace-pre-wrap">{c.admin_response}</p>
                    </div>
                  ) : (
                    !isAdmin ? (
                    <div className="space-y-3 border-t border-border/40 pt-4">
                      <div className="flex items-center gap-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-7 text-xs"
                          onClick={() => updateStatus(c.id, "en_proceso")}
                          disabled={c.status === "en_proceso"}
                        >
                          Marcar "En Proceso"
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-primary">Escribir Respuesta:</label>
                        <Textarea 
                          value={responses[c.id] || ""}
                          onChange={(e) => setResponses({ ...responses, [c.id]: e.target.value })}
                          placeholder="Escribe la respuesta al estudiante aquí..." 
                          className="text-sm min-h-[100px]"
                        />
                        <div className="flex justify-end">
                          <Button 
                            onClick={() => submitResponse(c.id)}
                            disabled={submittingId === c.id || !responses[c.id]?.trim()}
                            className="bg-primary text-primary-foreground gap-2"
                          >
                            <MessageSquare className="h-4 w-4" />
                            {submittingId === c.id ? "Enviando..." : "Enviar Respuesta y Resolver"}
                          </Button>
                        </div>
                      </div>
                    </div>
                    ) : (
                      <div className="text-xs text-muted-foreground italic border-t border-border/40 pt-4">
                        Esperando respuesta de la administración.
                      </div>
                    )
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
