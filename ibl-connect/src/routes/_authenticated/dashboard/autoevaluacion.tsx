import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Target, Calendar, CheckCircle2, MessageSquare, Send, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/dashboard/autoevaluacion")({
  component: StudentAutoevaluacion,
});

function StudentAutoevaluacion() {
  const { user } = useAuth();
  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [responses, setResponses] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  // Simple form state for an evaluation
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<string | null>(null);

  useEffect(() => {
    if (user) fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get all active evaluations
      const { data: evals, error: evalsErr } = await supabase
        .from("institutional_evaluations")
        .select("*")
        .eq("is_active", true);

      if (evalsErr) throw evalsErr;

      // Filter out past ones just in case (allow until end of the given date)
      const activeEvals = (evals || []).filter(e => new Date(e.end_date + "T23:59:59") >= new Date());
      setEvaluations(activeEvals);

      // Check which ones the user has already responded to
      if (activeEvals.length > 0) {
        const { data: respData, error: respErr } = await supabase
          .from("evaluation_responses")
          .select("evaluation_id")
          .eq("user_id", user!.id)
          .in("evaluation_id", activeEvals.map(e => e.id));

        if (respErr) throw respErr;
        
        const respMap: Record<string, boolean> = {};
        respData?.forEach(r => {
          respMap[r.evaluation_id] = true;
        });
        setResponses(respMap);
      }
    } catch (err: any) {
      toast.error(err.message || "Error cargando autoevaluaciones");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (evaluationId: string) => {
    const responseText = feedback[evaluationId] || "Sin comentarios adicionales";
    setSubmitting(evaluationId);

    try {
      const { error } = await supabase.from("evaluation_responses").insert({
        evaluation_id: evaluationId,
        user_id: user!.id,
        responses: { feedback: responseText }
      });

      if (error) throw error;
      
      toast.success("Autoevaluación enviada exitosamente");
      setResponses(prev => ({ ...prev, [evaluationId]: true }));
    } catch (err: any) {
      toast.error(err.message || "Error enviando respuesta");
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      {/* Header section with gradient and premium look */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-950 via-blue-900 to-blue-800 p-8 text-white shadow-xl border-b-4 border-amber-500">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/20 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-amber-500/20 blur-2xl"></div>
        
        <div className="relative z-10 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="rounded-xl bg-white/10 p-2 backdrop-blur-md border border-white/10">
                <Target className="h-6 w-6 text-amber-400" />
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-sm">Autoevaluaciones</h1>
            </div>
            <p className="text-blue-100 max-w-lg mt-2 text-lg font-medium leading-snug">
              Completa los procesos de evaluación requeridos por la institución y ayuda a mejorar nuestra calidad académica.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600 mb-4"></div>
            <p className="font-semibold animate-pulse">Cargando procesos activos...</p>
          </div>
        ) : evaluations.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50">
            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-700">¡Todo al día!</h3>
            <p className="text-slate-500 mt-2 max-w-md">No hay procesos de autoevaluación pendientes en este momento. Te avisaremos cuando se abra un nuevo ciclo.</p>
          </div>
        ) : (
          evaluations.map(ev => {
            const hasResponded = responses[ev.id];
            
            return (
              <div key={ev.id} className={`group relative flex flex-col overflow-hidden rounded-3xl transition-all duration-300 hover:shadow-2xl ${hasResponded ? 'bg-emerald-50/30' : 'bg-white shadow-xl'}`}>
                {/* Decorative side bar */}
                <div className={`absolute bottom-0 left-0 top-0 w-2 ${hasResponded ? 'bg-emerald-400' : 'bg-gradient-to-b from-amber-400 to-amber-600'}`}></div>

                <div className="flex flex-col md:flex-row">
                  {/* Left info panel */}
                  <div className={`flex-1 p-8 ${hasResponded ? 'opacity-80' : ''}`}>
                    <div className="flex justify-between items-start mb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-black text-blue-950 tracking-tight uppercase">{ev.title}</h2>
                          {hasResponded ? (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-200 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full border-none">
                              Completado
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200 px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full border-none flex items-center gap-1 shadow-sm">
                              <AlertCircle className="h-3 w-3" /> Pendiente
                            </Badge>
                          )}
                        </div>
                        <p className="text-base text-slate-600 leading-relaxed max-w-2xl">{ev.description || "Por favor llena este formulario para completar tu proceso de evaluación institucional."}</p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 border border-blue-100">
                      <Calendar className="h-4 w-4 text-amber-500" />
                      <span>Fecha límite de entrega:</span>
                      <span className="text-blue-950 font-bold">{new Date(ev.end_date).toLocaleDateString()}</span>
                    </div>

                    {hasResponded && (
                      <div className="mt-8 flex items-center gap-3 rounded-2xl bg-emerald-100/50 p-6 border border-emerald-100">
                        <div className="rounded-full bg-emerald-200/50 p-2 text-emerald-600">
                          <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="font-bold text-emerald-800">Evaluación entregada con éxito</h4>
                          <p className="text-sm text-emerald-600/80 mt-1">Gracias por participar en este proceso institucional.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Form Panel */}
                  {!hasResponded && (
                    <div className="flex-1 bg-slate-50/80 p-8 border-l border-slate-200">
                      <div className="flex items-center gap-2 mb-4">
                        <MessageSquare className="h-5 w-5 text-blue-600" />
                        <h3 className="font-bold text-blue-950">Tus Comentarios</h3>
                      </div>
                      
                      <div className="relative group/input">
                        <Textarea 
                          placeholder="Escribe aquí tu autoevaluación o comentarios de forma clara y respetuosa..." 
                          value={feedback[ev.id] || ""}
                          onChange={(e) => setFeedback(prev => ({ ...prev, [ev.id]: e.target.value }))}
                          rows={6}
                          className="w-full resize-none rounded-2xl border-2 border-slate-200 bg-white p-5 text-slate-700 shadow-inner transition-all focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>
                      
                      <Button 
                        onClick={() => handleSubmit(ev.id)} 
                        disabled={submitting === ev.id || !feedback[ev.id]?.trim()}
                        className="mt-6 w-full rounded-xl bg-blue-700 py-6 text-base font-bold text-white shadow-lg shadow-blue-700/20 transition-all hover:-translate-y-0.5 hover:bg-blue-800 hover:shadow-xl hover:shadow-blue-800/30 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none border-b-4 border-blue-900 active:border-b-0 active:mt-7 active:mb-[-4px]"
                      >
                        {submitting === ev.id ? (
                          <span className="flex items-center gap-2"><div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Procesando...</span>
                        ) : (
                          <span className="flex items-center gap-2"><Send className="h-5 w-5" /> Enviar Evaluación Oficial</span>
                        )}
                      </Button>
                      <p className="text-center text-xs text-slate-500 mt-4 font-medium">Tus respuestas son confidenciales y serán enviadas a la Dirección Académica.</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  );
}
