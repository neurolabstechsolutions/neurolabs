import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { CertificateDocument } from "@/components/CertificateDocument";
import { Download, FileText, Loader2, Clock, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/dashboard/certificados")({
  component: DashboardCertificados,
});

const programMap: Record<string, string> = {
  teologia_basica: "Teología Básica",
  ministerio_pastoral: "Ministerio Pastoral",
  liderazgo_cristiano: "Liderazgo Cristiano",
};

const certificateTypeMap = {
  notas: "Certificado de Calificaciones",
  estudios: "Certificado de Estudios",
  convivencia: "Constancia de Convivencia",
};

function DashboardCertificados() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);

  // States for generating the PDF
  const certificateRef = useRef<HTMLDivElement>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [studentEnrollments, setStudentEnrollments] = useState<any[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);

  const loadData = async () => {
    if (!user) return;
    try {
      setLoading(true);
      // Fetch requests (no join on signatures since FK is to auth.users, not profiles)
      const { data: reqData, error: reqError } = await (supabase as any)
        .from("certificate_requests")
        .select("*")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false });

      if (reqError) throw reqError;

      // Get student profile info
      const { data: myProfile } = await (supabase as any)
        .from("profiles")
        .select("user_id, full_name, program_id")
        .eq("user_id", user.id)
        .single();

      // Collect unique signature IDs to fetch their profiles
      const sigIds = new Set<string>();
      (reqData || []).forEach((r: any) => {
        if (r.academic_signature_id) sigIds.add(r.academic_signature_id);
        if (r.director_signature_id) sigIds.add(r.director_signature_id);
      });

      let profileMap: Record<string, any> = {};
      if (sigIds.size > 0) {
        const { data: sigProfiles } = await (supabase as any)
          .from("profiles")
          .select("user_id, signature_base64")
          .in("user_id", Array.from(sigIds));
        profileMap = Object.fromEntries((sigProfiles || []).map((p: any) => [p.user_id, p]));
      }

      // Enrich each request with student info and signature data
      const enriched = (reqData || []).map((req: any) => ({
        ...req,
        student: myProfile || { id: user.id, full_name: user.user_metadata?.full_name, program_id: null },
        academic_signature: req.academic_signature_id ? profileMap[req.academic_signature_id] ?? null : null,
        director_signature: req.director_signature_id ? profileMap[req.director_signature_id] ?? null : null,
      }));

      setRequests(enriched);
    } catch (err: any) {
      console.error(err);
      toast.error("Error cargando tus certificados: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Subscribe to changes to update status in real-time
    const channel = supabase.channel('my_cert_requests')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'certificate_requests',
        filter: `student_id=eq.${user?.id}`
      }, () => {
        loadData();
      }).subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const loadEnrollmentsForStudent = async (studentId: string) => {
    try {
      setLoadingEnrollments(true);
      const { data, error } = await (supabase as any)
        .from("enrollments")
        .select(`
          id,
          academic_status,
          grade,
          subject:subject_id (id, code, name)
        `)
        .eq("student_id", studentId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setStudentEnrollments(data || []);
    } catch (e) {
      console.error("Error fetching student enrollments:", e);
    } finally {
      setLoadingEnrollments(false);
    }
  };

  const handleDownload = async (req: any) => {
    if (req.status !== 'issued') {
      toast.error("Este certificado aún no ha sido emitido.");
      return;
    }

    setExportingId(req.id);
    setIsExporting(true);
    setPreviewData(req);

    if (req.type === 'notas') {
      await loadEnrollmentsForStudent(req.student_id);
    } else {
      setStudentEnrollments([]);
    }

    // Wait a brief moment for the hidden DOM to render the data
    setTimeout(async () => {
      try {
        if (!certificateRef.current) return;
        toast.info("Generando tu documento oficial...");
        
        const { default: html2canvas } = await import("html2canvas");
        const { default: jsPDF } = await import("jspdf");
        
        const canvas = await html2canvas(certificateRef.current, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          onclone: (doc) => {
            const styles = doc.querySelectorAll("style, link[rel='stylesheet']");
            styles.forEach(s => s.remove());
          },
        });
        const imgData = canvas.toDataURL("image/jpeg", 0.95);
        
        const pdf = new jsPDF("p", "mm", "a4");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
        
        const fileName = `Certificado_${req.type}_${req.student?.full_name?.replace(/\s+/g, "_")}_${req.verification_code}.pdf`;
        pdf.save(fileName);
        toast.success("Certificado descargado con éxito");
      } catch (e: any) {
        console.error(e);
        toast.error("Error al descargar el documento: " + e.message);
      } finally {
        setIsExporting(false);
        setExportingId(null);
        setPreviewData(null);
      }
    }, 500);
  };

  const today = new Date();
  const dateFormatted = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }).format(today);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto pb-10">
      <div className="border-b border-border pb-5">
        <div className="flex items-center gap-2 text-primary">
          <FileText className="w-8 h-8" />
          <h1 className="text-3xl font-bold tracking-tight">Mis Certificados</h1>
        </div>
        <p className="text-muted-foreground mt-2 text-lg">
          Historial y descarga de certificados oficiales solicitados.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center flex flex-col items-center text-muted-foreground">
            <Loader2 className="w-10 h-10 animate-spin mb-4" />
            <p>Cargando tus certificados...</p>
          </div>
        ) : requests.length === 0 ? (
          <Card className="col-span-full py-12 bg-muted/20 border-dashed">
            <CardContent className="flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <FileText className="w-8 h-8 text-primary/50" />
              </div>
              <p className="text-lg font-medium text-slate-700">No tienes certificados</p>
              <p className="text-sm text-slate-500 mt-2 max-w-sm">
                Aún no has solicitado ningún certificado o constancia académica a la secretaría.
              </p>
            </CardContent>
          </Card>
        ) : (
          requests.map(req => {
            const isIssued = req.status === 'issued';
            const statusLabel = isIssued ? "Emitido y Listo" : "En Proceso";
            const StatusIcon = isIssued ? CheckCircle2 : Clock;
            
            return (
              <Card key={req.id} className="overflow-hidden border border-slate-200 transition-all hover:shadow-md group">
                <div className={`h-2 w-full ${isIssued ? 'bg-green-500' : 'bg-amber-400'}`} />
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="bg-slate-100 p-2 rounded-md text-slate-600 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                      isIssued ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {statusLabel}
                    </div>
                  </div>
                  <CardTitle className="text-lg mt-4 leading-tight">
                    {certificateTypeMap[req.type as keyof typeof certificateTypeMap] || req.type}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Solicitado el {new Date(req.created_at).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="pt-2">
                  <div className="pt-4 border-t border-slate-100 mt-2">
                    <Button 
                      className="w-full shadow-sm" 
                      variant={isIssued ? "default" : "secondary"}
                      disabled={!isIssued || isExporting}
                      onClick={() => handleDownload(req)}
                    >
                      {isExporting && exportingId === req.id ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Generando...
                        </>
                      ) : isIssued ? (
                        <>
                          <Download className="w-4 h-4 mr-2" />
                          Descargar PDF
                        </>
                      ) : (
                        "Firma Pendiente"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Hidden DOM element for HTML2Canvas to capture */}
      <div style={{ position: "absolute", top: "-9999px", left: "-9999px", pointerEvents: "none" }}>
        {previewData && (
          <CertificateDocument
            innerRef={certificateRef}
            certificateType={previewData.type}
            selectedStudent={previewData.student}
            programMap={programMap}
            loadingEnrollments={loadingEnrollments}
            studentEnrollments={studentEnrollments}
            dateFormatted={dateFormatted}
            previewRequest={previewData}
            verificationCode={previewData.verification_code}
            mySignature={null}
            isAdmin={false}
          />
        )}
      </div>

    </div>
  );
}
