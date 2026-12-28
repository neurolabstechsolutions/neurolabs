import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { ScrollText, FileText, BadgeCheck, FileCheck, Search, Download, Loader2, Printer, Plus, Clock, CheckCircle2, CheckSquare, Upload, Trash2 } from "lucide-react";
import { CertificateDocument } from "@/components/CertificateDocument";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/certificados")({
  component: CertificadosView,
});

type Profile = {
  user_id: string;
  full_name: string | null;
  program_id: string | null;
};

type Program = { id: string; name: string };

type Enrollment = {
  id: string;
  academic_status: string;
  grade: number | null;
  subject: { id: string; code: string; name: string; } | null;
};

type CertificateRequest = {
  id: string;
  student_id: string;
  requested_by: string;
  type: string;
  status: "pending_academic" | "pending_director" | "issued" | "rejected";
  verification_code: string | null;
  academic_signature_id: string | null;
  director_signature_id: string | null;
  created_at: string;
  profiles?: { full_name: string; program_id: string }; // Student
  academic_signature?: { full_name: string | null, signature_base64: string | null } | null;
  director_signature?: { full_name: string | null, signature_base64: string | null } | null;
};

function CertificadosView() {
  const { user } = useAuth();
  const { isAdmin, isSecretary, isAcademic } = useRoles();

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [requests, setRequests] = useState<CertificateRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  // Modal states
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRequest, setPreviewRequest] = useState<CertificateRequest | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [certificateType, setCertificateType] = useState<"notas" | "estudios" | "convivencia" | null>(null);
  const [studentEnrollments, setStudentEnrollments] = useState<Enrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [verificationCode, setVerificationCode] = useState<string>("");
  
  // Signature States
  const [mySignature, setMySignature] = useState<string | null>(null);
  const [uploadingSignature, setUploadingSignature] = useState(false);

  const certificateRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
    // Subscribe to changes in requests
    const channel = supabase.channel('cert_requests')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'certificate_requests' }, () => {
        loadData();
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, []);

  async function loadData() {
    const sb = supabase as any;
    try {
      const [profRes, progRes, roleRes, reqRes, mySigRes] = await Promise.all([
        sb.from("profiles").select("user_id, full_name, program_id, signature_base64"),
        sb.from("programs").select("id, name"),
        sb.from("user_roles").select("user_id").eq("role", "student"),
        sb.from("certificate_requests").select(`
          *,
          profiles:student_id(full_name, program_id)
        `).order("created_at", { ascending: false }),
        user ? sb.from("profiles").select("signature_base64").eq("user_id", user.id).single() : Promise.resolve({ data: null })
      ]);

      const allProfiles: any[] = profRes.data || [];
      const profileMap = Object.fromEntries(allProfiles.map((p: any) => [p.user_id, p]));

      const studentIds = new Set((roleRes.data || []).map((r: any) => r.user_id));
      const students = allProfiles.filter((p: any) => studentIds.has(p.user_id));

      // Enrich requests with signature data from local profile map
      const enrichedRequests = (reqRes.data || []).map((req: any) => ({
        ...req,
        academic_signature: req.academic_signature_id ? profileMap[req.academic_signature_id] ?? null : null,
        director_signature: req.director_signature_id ? profileMap[req.director_signature_id] ?? null : null,
      }));

      setProfiles(students);
      setPrograms(progRes.data || []);
      setRequests(enrichedRequests);
      if (mySigRes.data) {
        setMySignature(mySigRes.data.signature_base64);
      }
    } catch (err: any) {
      toast.error("Error cargando datos: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const programMap = useMemo(() => {
    return Object.fromEntries(programs.map(p => [p.id, p.name]));
  }, [programs]);

  const filteredStudents = useMemo(() => {
    if (!search) return profiles;
    const term = search.toLowerCase();
    return profiles.filter(p => (p.full_name || "").toLowerCase().includes(term));
  }, [profiles, search]);

  const handleInitiateRequest = async (student: Profile, type: "notas" | "estudios" | "convivencia") => {
    if (!user) return;
    try {
      const { error } = await (supabase as any).from("certificate_requests").insert({
        student_id: student.user_id,
        requested_by: user.id,
        type,
        status: 'pending_academic'
      });
      if (error) throw error;
      toast.success("Trámite iniciado. Enviado a Coordinación Académica.");
      loadData();
    } catch (e: any) {
      toast.error("Error al iniciar trámite: " + e.message);
    }
  };

  const handleApproveAcademic = async (reqId: string) => {
    try {
      const { error } = await (supabase as any).from("certificate_requests").update({
        status: 'pending_director',
        academic_signature_id: user?.id
      }).eq('id', reqId);
      if (error) throw error;
      toast.success("Firma Académica aplicada. Enviado a Dirección General.");
      // Update UI immediately without waiting for DB round-trip
      setRequests(prev => prev.map(r =>
        r.id === reqId ? { ...r, status: 'pending_director' as const } : r
      ));
      // Sync with DB after a brief delay so commit is visible
      setTimeout(() => { void loadData(); }, 800);
    } catch (e: any) {
      toast.error("Error: " + e.message);
    }
  };



  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    if (file.size > 2 * 1024 * 1024) {
      toast.error("La imagen debe pesar menos de 2MB");
      return;
    }

    setUploadingSignature(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        const { error } = await supabase
          .from("profiles")
          .update({ signature_base64: base64String })
          .eq("user_id", user.id);
          
        if (error) throw error;
        setMySignature(base64String);
        toast.success("Firma actualizada exitosamente");
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      toast.error("Error al guardar la firma: " + err.message);
    } finally {
      setUploadingSignature(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveSignature = async () => {
    if (!user) return;
    if (!confirm("¿Seguro que deseas eliminar tu firma digital?")) return;
    
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ signature_base64: null })
        .eq("user_id", user.id);
        
      if (error) throw error;
      setMySignature(null);
      toast.success("Firma eliminada");
    } catch (err: any) {
      toast.error("Error al eliminar la firma: " + err.message);
    }
  };

  const handlePreviewToEmit = async (req: CertificateRequest) => {
    setPreviewRequest(req);
    const student = profiles.find(p => p.user_id === req.student_id) || null;
    setSelectedStudent(student);
    setCertificateType(req.type as any);
    
    // Generate a new verification code if it doesn't have one
    const code = req.verification_code || Math.random().toString(36).substring(2, 10).toUpperCase();
    setVerificationCode(code);
    
    setPreviewOpen(true);

    if (req.type === "notas" && student) {
      setLoadingEnrollments(true);
      try {
        const { data, error } = await supabase
          .from("enrollments")
          .select("id, academic_status, grade, subject:subjects(id, code, name)")
          .eq("user_id", student.user_id);
        if (error) throw error;
        setStudentEnrollments(data as unknown as Enrollment[]);
      } catch (err: any) {
        toast.error("Error cargando materias: " + err.message);
      } finally {
        setLoadingEnrollments(false);
      }
    } else {
      setStudentEnrollments([]);
    }
  };

  const handleDownloadAndEmit = async () => {
    if (!certificateRef.current || !previewRequest || !user) return;
    setIsExporting(true);
    toast.info("Generando y sellando PDF Oficial...");
    try {
      // 1. Generate PDF
      const { default: html2canvas } = await import("html2canvas");
      const { default: jsPDF } = await import("jspdf");
      
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        onclone: (doc) => {
          // html2canvas parser crashes when reading Tailwind v4 stylesheets containing oklch() colors.
          // Since our certificate uses 100% inline styles now, we can safely remove all external
          // and global styles from the cloned document before html2canvas parses them.
          const styles = doc.querySelectorAll("style, link[rel='stylesheet']");
          styles.forEach(s => s.remove());
        },
      });
      const imgData = canvas.toDataURL("image/jpeg", 0.95);
      
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      
      const fileName = `Certificado_${certificateType}_${selectedStudent?.full_name?.replace(/\s+/g, "_")}_${verificationCode}.pdf`;
      
      // 2. We skip uploading to storage for now and just save the status to DB since Storage might not be configured.
      // We will just emit the certificate with the verification code.
      
      if (previewRequest.status !== 'issued') {
        const { error } = await (supabase as any).from("certificate_requests").update({
          status: 'issued',
          director_signature_id: user.id,
          verification_code: verificationCode
        }).eq('id', previewRequest.id).select().single();
        if (error) throw new Error("No se pudo actualizar el estado en la base de datos (Posible bloqueo de permisos). " + error.message);
        
        // Force manual reload just in case the realtime subscription is slow
        await loadData();
      }
      
      pdf.save(fileName);
      toast.success("Certificado Emitido Oficialmente y Descargado");
      setPreviewOpen(false);
    } catch (e: any) {
      console.error(e);
      toast.error("Error al generar el documento PDF: " + e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const today = new Date();
  const dateFormatted = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(today);

  // Group requests
  const pendingRequests = requests.filter(r => r.status === 'pending_academic' || r.status === 'pending_director');
  const issuedRequests = requests.filter(r => r.status === 'issued');

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto pb-10">
      <div className="border-b border-border pb-5">
        <div className="flex items-center gap-2 text-rose-500">
          <ScrollText className="h-4 w-4" />
          <p className="text-xs uppercase tracking-[0.18em] font-bold">Gestión Documental</p>
        </div>
        <h1 className="font-display text-3xl font-extrabold text-foreground tracking-tight mt-1">
          Trámites de Certificación
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Flujo de aprobación y emisión inalterable de documentos oficiales.
        </p>
      </div>

      <Tabs defaultValue={(isSecretary || isAdmin) && !isAcademic ? "directorio" : "tramites"} className="space-y-6">
        <TabsList>
          {(isSecretary || isAdmin) && <TabsTrigger value="directorio">Directorio (Iniciar)</TabsTrigger>}
          <TabsTrigger value="tramites" className="flex gap-2">
            Trámites Pendientes
            {pendingRequests.length > 0 && (
              <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100 px-1.5 min-w-5 h-5 flex items-center justify-center text-[10px]">
                {pendingRequests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="historial">Historial Emitido</TabsTrigger>
          {(isAdmin || isAcademic) && (
            <TabsTrigger value="firma" className="ml-auto bg-primary/5 hover:bg-primary/10 text-primary border border-primary/20">Mi Firma Digital</TabsTrigger>
          )}
        </TabsList>

        {(isSecretary || isAdmin) && (
        <TabsContent value="directorio">
          <Card className="border border-border/60 shadow-sm bg-card">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <CardTitle className="text-base font-bold text-foreground">Directorio de Estudiantes para Trámite</CardTitle>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre..."
                    className="pl-9 h-9 text-sm"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[60vh] overflow-y-auto">
                {loading ? (
                  <div className="flex flex-col items-center justify-center p-10 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-primary" />
                    <p>Cargando directorio...</p>
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div className="p-10 text-center text-muted-foreground">
                    No se encontraron estudiantes.
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {filteredStudents.map(s => (
                      <div key={s.user_id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-muted/20 transition-colors">
                        <div>
                          <h3 className="font-bold text-foreground text-base">{s.full_name || "Sin nombre"}</h3>
                          <p className="text-sm text-muted-foreground mt-0.5">{programMap[s.program_id || ""] || "Sin programa asignado"}</p>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-2">
                          <Button size="sm" variant="outline" className="h-8 text-xs bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200" onClick={() => handleInitiateRequest(s, "notas")}>
                            <Plus className="h-3.5 w-3.5 mr-1.5" /> Solicitar Notas
                          </Button>
                          <Button size="sm" variant="outline" className="h-8 text-xs bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200" onClick={() => handleInitiateRequest(s, "estudios")}>
                            <Plus className="h-3.5 w-3.5 mr-1.5" /> Solicitar Estudios
                          </Button>
                          <Button size="sm" variant="outline" className="h-8 text-xs bg-white hover:bg-purple-50 hover:text-purple-700 hover:border-purple-200" onClick={() => handleInitiateRequest(s, "convivencia")}>
                            <Plus className="h-3.5 w-3.5 mr-1.5" /> Solicitar Convivencia
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        )}

        <TabsContent value="tramites">
          <Card>
            <CardHeader>
              <CardTitle>Bandeja de Aprobaciones</CardTitle>
              <CardDescription>Trámites iniciados por Secretaría esperando validación institucional.</CardDescription>
            </CardHeader>
            <CardContent>
              {pendingRequests.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">No hay trámites pendientes.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Estudiante</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingRequests.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <p className="font-semibold">{r.profiles?.full_name}</p>
                          <p className="text-xs text-muted-foreground">{programMap[r.profiles?.program_id || ""]}</p>
                        </TableCell>
                        <TableCell className="capitalize">{r.type}</TableCell>
                        <TableCell>
                          {r.status === 'pending_academic' ? (
                            <Badge variant="outline" className="bg-orange-50 text-orange-700"><Clock className="w-3 h-3 mr-1"/> Falta Firma Académica</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700"><Clock className="w-3 h-3 mr-1"/> Falta Firma Director(a)</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Always visible preview button */}
                            <Button size="sm" variant="outline" className="bg-white gap-1 text-slate-600 hover:text-indigo-700 hover:border-indigo-300" onClick={() => handlePreviewToEmit(r)}>
                              <Printer className="w-3.5 h-3.5"/> Ver
                            </Button>
                            {r.status === 'pending_academic' && (isAcademic || isAdmin) && (
                              <Button size="sm" className="bg-orange-600 hover:bg-orange-700 gap-1" onClick={() => handleApproveAcademic(r.id)}>
                                <CheckSquare className="w-3.5 h-3.5"/> Aprobar
                              </Button>
                            )}
                            {r.status === 'pending_director' && isAdmin && (
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 gap-1" onClick={() => handlePreviewToEmit(r)}>
                                <CheckCircle2 className="w-3.5 h-3.5"/> Emitir
                              </Button>
                            )}
                            {r.status === 'pending_director' && isAcademic && !isAdmin && (
                              <span className="text-xs text-muted-foreground">Esperando a Dirección</span>
                            )}
                            {r.status === 'pending_academic' && isSecretary && !isAdmin && !isAcademic && (
                              <span className="text-xs text-muted-foreground">Esperando a Académico</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="historial">
          <Card>
            <CardHeader>
              <CardTitle>Historial Emitido y Evidencia</CardTitle>
              <CardDescription>Registro inalterable de certificaciones validadas institucionalmente.</CardDescription>
            </CardHeader>
            <CardContent>
              {issuedRequests.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">No hay certificados emitidos.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Emisión</TableHead>
                      <TableHead>Código Val.</TableHead>
                      <TableHead>Estudiante</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {issuedRequests.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                        <TableCell><code className="bg-muted px-1.5 py-0.5 rounded text-xs font-bold">{r.verification_code}</code></TableCell>
                        <TableCell>
                          <p className="font-semibold">{r.profiles?.full_name}</p>
                        </TableCell>
                        <TableCell className="capitalize">{r.type}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="ghost" onClick={() => handlePreviewToEmit(r)}>
                            <Download className="w-4 h-4 mr-1"/> Ver Copia
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="firma">
          <Card className="max-w-xl mx-auto">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl">Mi Firma Digital</CardTitle>
              <CardDescription>
                Esta firma se inyectará automáticamente en los certificados que autorices. Sube una imagen clara, preferiblemente con fondo transparente (PNG).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6">
              <div className="w-full h-48 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex items-center justify-center relative overflow-hidden group">
                {mySignature ? (
                  <img src={mySignature} alt="Mi Firma" className="max-h-full max-w-full object-contain p-4" />
                ) : (
                  <div className="text-center text-slate-400 p-4">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p className="font-semibold">Sin firma registrada</p>
                    <p className="text-xs mt-1">Haz clic en el botón de abajo para subir una</p>
                  </div>
                )}
              </div>
              
              <div className="flex gap-3 w-full sm:w-auto">
                <input 
                  type="file" 
                  accept="image/png, image/jpeg" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleSignatureUpload}
                />
                <Button 
                  disabled={uploadingSignature} 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {uploadingSignature ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                  {mySignature ? "Reemplazar Firma" : "Subir Firma"}
                </Button>
                
                {mySignature && (
                  <Button variant="outline" onClick={handleRemoveSignature} className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0">
          <DialogHeader className="p-4 sm:p-6 border-b bg-muted/30 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Printer className="h-5 w-5 text-primary" />
                {previewRequest?.status === 'issued' ? 'Copia Oficial Emitida' : 'Vista Previa de Emisión (Requiere Firma General)'}
              </DialogTitle>
              <div className="flex gap-2">
                {previewRequest?.status !== 'issued' && isAdmin && (
                  <Button onClick={handleDownloadAndEmit} disabled={isExporting || loadingEnrollments} className="bg-primary hover:bg-primary-deep text-white font-bold gap-2">
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Aprobar, Emitir y Descargar
                  </Button>
                )}
                {previewRequest?.status === 'issued' && (
                  <Button onClick={handleDownloadAndEmit} disabled={isExporting} variant="outline" className="bg-white gap-2">
                    {isExporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                    Descargar PDF
                  </Button>
                )}
              </div>
            </div>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8 flex justify-center">
            <CertificateDocument
              innerRef={certificateRef}
              certificateType={certificateType}
              selectedStudent={selectedStudent}
              programMap={programMap}
              loadingEnrollments={loadingEnrollments}
              studentEnrollments={studentEnrollments}
              dateFormatted={dateFormatted}
              previewRequest={previewRequest}
              verificationCode={verificationCode}
              mySignature={mySignature}
              isAdmin={isAdmin}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
