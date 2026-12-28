import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { BookMarked, Download, FileText, Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/pei")({
  component: AdminPEI,
});

function AdminPEI() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [version, setVersion] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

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

  const handleUpload = async () => {
    if (!title || !version || !file) {
      return toast.error("Completa título, versión y selecciona un archivo");
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `pei_${version}_${Date.now()}.${fileExt}`;
      const filePath = `pei/${fileName}`;

      // 1. Upload file
      const { error: uploadError } = await supabase.storage.from("documents").upload(filePath, file);
      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: { publicUrl } } = supabase.storage.from("documents").getPublicUrl(filePath);

      // 3. Save to database
      const { error: dbError } = await supabase.from("pei_documents").insert({
        title,
        version,
        description,
        file_url: publicUrl,
        uploaded_by: (await supabase.auth.getUser()).data.user?.id
      });

      if (dbError) throw dbError;

      toast.success("Documento PEI publicado");
      setIsDialogOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Error publicando PEI");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Eliminar este registro del PEI?")) return;
    try {
      const { error } = await supabase.from("pei_documents").delete().eq("id", id);
      if (error) throw error;
      toast.success("Documento eliminado");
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
            <BookMarked className="h-8 w-8 text-emerald-600" />
            Proyecto Educativo Institucional (PEI)
          </h1>
          <p className="text-slate-500 mt-1">Repositorio oficial de versiones del PEI.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2">
              <Plus className="h-4 w-4" /> Subir Nueva Versión
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Publicar Versión del PEI</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Título del Documento</label>
                <Input placeholder="PEI IBL 2026..." value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Versión</label>
                <Input placeholder="v1.0" value={version} onChange={(e) => setVersion(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Descripción (Opcional)</label>
                <Input placeholder="Resumen de cambios..." value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold">Archivo (PDF, Word)</label>
                <Input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </div>
              
              <Button onClick={handleUpload} disabled={uploading} className="w-full bg-emerald-600 hover:bg-emerald-700 font-bold">
                {uploading ? "Subiendo..." : "Publicar Documento"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {loading ? (
          <p className="text-slate-500 animate-pulse">Cargando repositorio...</p>
        ) : documents.length === 0 ? (
          <div className="py-12 text-center text-slate-500 border border-dashed rounded-xl">
            No hay versiones del PEI publicadas.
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
                      {index === 0 && <Badge className="bg-emerald-500">Actual</Badge>}
                      <Badge variant="outline">Versión {doc.version}</Badge>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">{doc.description || "Sin descripción"}</p>
                    <p className="text-xs text-slate-400 mt-1">Publicado el {new Date(doc.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <a href={doc.file_url} target="_blank" rel="noreferrer">
                    <Button variant="outline" className="gap-2 border-slate-300 text-slate-700 font-semibold hover:bg-slate-50">
                      <Download className="h-4 w-4" /> Descargar
                    </Button>
                  </a>
                  <Button variant="ghost" size="icon" className="text-slate-400 hover:text-red-600" onClick={() => handleDelete(doc.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

import { Badge } from "@/components/ui/badge";
