import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookMarked, Download, FileText } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/dashboard/pei")({
  component: StudentPEI,
});

function StudentPEI() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from("pei_documents").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      setDocuments(data || []);
    } catch (err: any) {
      toast.error(err.message || "Error cargando PEI");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-800 flex items-center gap-2">
          <BookMarked className="h-6 w-6 text-emerald-600" />
          Proyecto Educativo Institucional
        </h1>
        <p className="text-slate-500 mt-1">Conoce los principios, valores y lineamientos académicos de IBL.</p>
      </div>

      <div className="grid gap-4">
        {loading ? (
          <p className="text-slate-500 animate-pulse">Cargando documentos...</p>
        ) : documents.length === 0 ? (
          <div className="py-12 text-center text-slate-500 border border-dashed rounded-xl">
            No hay documentos publicados actualmente.
          </div>
        ) : (
          documents.map((doc, index) => (
            <Card key={doc.id} className={`border ${index === 0 ? 'border-emerald-500 shadow-md ring-1 ring-emerald-500/20' : 'border-slate-200/80'} shadow-sm relative overflow-hidden group`}>
              <CardContent className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${index === 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-800">{doc.title}</h3>
                      {index === 0 && <Badge className="bg-emerald-500">Vigente</Badge>}
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{doc.description || "Sin descripción"}</p>
                    <p className="text-xs text-slate-400 mt-1">Publicado el {new Date(doc.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                
                <a href={doc.file_url} target="_blank" rel="noreferrer">
                  <Button variant="outline" className="gap-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50">
                    <Download className="h-4 w-4" /> Ver / Descargar
                  </Button>
                </a>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
