import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Target, Plus, Trash2, Calendar, Users, BarChart3, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/autoevaluacion")({
  component: AdminAutoevaluacion,
});

function AdminAutoevaluacion() {
  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("institutional_evaluations").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      setEvaluations(data || []);
    } catch (err: any) {
      toast.error(err.message || "Error cargando evaluaciones");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrUpdate = async () => {
    if (!title || !startDate || !endDate) {
      return toast.error("Completa título y fechas");
    }

    try {
      if (editingId) {
        const { error } = await supabase.from("institutional_evaluations").update({
          title,
          description,
          start_date: startDate,
          end_date: endDate,
        }).eq("id", editingId);
        
        if (error) throw error;
        toast.success("Ciclo de autoevaluación actualizado");
      } else {
        const { error } = await supabase.from("institutional_evaluations").insert({
          title,
          description,
          start_date: startDate,
          end_date: endDate,
          created_by: (await supabase.auth.getUser()).data.user?.id
        });
        
        if (error) throw error;
        toast.success("Ciclo de autoevaluación creado");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error al guardar evaluación");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setStartDate("");
    setEndDate("");
  };

  const openEditDialog = (evalCycle: any) => {
    setEditingId(evalCycle.id);
    setTitle(evalCycle.title);
    setDescription(evalCycle.description || "");
    setStartDate(evalCycle.start_date);
    setEndDate(evalCycle.end_date);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar este ciclo de evaluación? Se borrarán también las respuestas asociadas.")) return;
    try {
      const { error } = await supabase.from("institutional_evaluations").delete().eq("id", id);
      if (error) throw error;
      toast.success("Evaluación eliminada");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error al eliminar");
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-2">
            <Target className="h-8 w-8 text-rose-600" />
            Autoevaluación Institucional
          </h1>
          <p className="text-slate-500 mt-1">Gestiona los ciclos de evaluación de docentes y estudiantes.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button className="bg-rose-600 hover:bg-rose-700 text-white font-bold gap-2" onClick={resetForm}>
              <Plus className="h-4 w-4" /> Nuevo Ciclo
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar Autoevaluación" : "Abrir Autoevaluación"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Título</label>
                <Input placeholder="Ej. Autoevaluación Semestre I 2026..." value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Descripción (Opcional)</label>
                <Input placeholder="Instrucciones breves..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Fecha de Inicio</label>
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Fecha de Cierre</label>
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              
              <Button onClick={handleCreateOrUpdate} className="w-full bg-rose-600 hover:bg-rose-700 font-bold">
                {editingId ? "Guardar Cambios" : "Crear y Activar"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {loading ? (
          <p className="text-slate-500 animate-pulse col-span-2">Cargando autoevaluaciones...</p>
        ) : evaluations.length === 0 ? (
          <div className="col-span-2 py-12 text-center text-slate-500 border border-dashed rounded-xl">
            No hay ciclos de autoevaluación activos.
          </div>
        ) : (
          evaluations.map((evalCycle) => {
            const isActive = evalCycle.is_active && new Date(evalCycle.end_date + "T23:59:59") >= new Date();
            
            return (
              <Card key={evalCycle.id} className="border border-slate-200/80 shadow-sm relative overflow-hidden group">
                <div className={`absolute top-0 left-0 w-1 h-full ${isActive ? 'bg-rose-500' : 'bg-slate-300'}`} />
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant={isActive ? "default" : "secondary"} className={isActive ? "bg-rose-100 text-rose-700 hover:bg-rose-100 border-none" : ""}>
                      {isActive ? "Activo" : "Cerrado"}
                    </Badge>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => openEditDialog(evalCycle)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(evalCycle.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold text-slate-800 mb-1">{evalCycle.title}</h3>
                  <p className="text-sm text-slate-500 mb-4">{evalCycle.description || "Sin descripción"}</p>
                  
                  <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 mb-6 bg-slate-50 p-2 rounded-md">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {evalCycle.start_date} al {evalCycle.end_date}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" className="w-full gap-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50" disabled>
                      <BarChart3 className="h-4 w-4" /> Ver Resultados
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
