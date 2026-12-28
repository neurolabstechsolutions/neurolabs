import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Search, Save, GraduationCap, MapPin, Users, AlertTriangle,
  BookOpen, CreditCard, CalendarDays, Check, Mail, Lock,
  Clock, ShieldCheck, Loader2, ArrowRight, UserPlus, Phone, Home, FileText, CheckSquare,
  User as UserIcon, Upload, Paperclip, Download, Eye, EyeOff
} from "lucide-react";
import { useRoles } from "@/hooks/useRoles";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/estudiantes")({
  component: EstudiantesAdmin,
});

type Program = { id: string; name: string; slug: string };
type Campus = { id: string; name: string; city: string };
type Profile = {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  program_id: string | null;
  campus_id: string | null;
  created_at: string;
  phone: string | null;
  address: string | null;
  scholarship_id: string | null;
  scholarships?: {
    id: string;
    name: string;
    discount_percentage: number;
    discount_fixed: number;
  } | null;
  verification_status: "pendiente" | "aprobado" | "rechazado";
  has_cedula: boolean;
  has_foto: boolean;
  has_diploma: boolean;
  has_carta_pastoral: boolean;
  doc_cedula_url: string | null;
  doc_foto_url: string | null;
  doc_diploma_url: string | null;
  doc_carta_url: string | null;
};

type Enrollment = {
  id: string;
  academic_status: "pendiente" | "cursando" | "aprobada" | "reprobada";
  payment_status: "pendiente" | "pagado";
  grade: number | null;
  student_absences?: { id: string; absence_date: string; reason: string | null }[];
  subject: {
    id: string;
    code: string;
    name: string;
    sort_order: number;
    unit_price: number;
  } | null;
};

const academicMeta = {
  pendiente: { label: "Pendiente", icon: Clock, cls: "bg-slate-100 text-slate-600 border-slate-200" },
  cursando: { label: "En Curso", icon: AlertTriangle, cls: "bg-blue-50 text-blue-600 border-blue-100 ring-1 ring-blue-500/10" },
  aprobada: { label: "Aprobada", icon: Check, cls: "bg-emerald-50 text-emerald-600 border-emerald-100" },
  reprobada: { label: "Falla", icon: AlertTriangle, cls: "bg-red-50 text-red-600 border-red-100" },
};

const paymentMeta = {
  pendiente: { label: "Pago Pendiente", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  pagado: { label: "Matrícula Pagada", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};

const semesterNames = ["", "Semestre I", "Semestre II", "Semestre III", "Semestre IV", "Semestre V", "Semestre VI"];

// Formateador COP sin decimales
const formatCOP = (val: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);

function EstudiantesAdmin() {
  const { isAdmin, isFinance } = useRoles();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [studentIds, setStudentIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [listTab, setListTab] = useState("todos"); // 'todos' | 'pendiente' | 'aprobado'
  const [page, setPage] = useState(1);
  const [uploadingDocSec, setUploadingDocSec] = useState<string | null>(null);
  const [allAbsences, setAllAbsences] = useState<any[]>([]);

  // Drawer / Sheet State for selected student
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(false);
  const [savingEnrollments, setSavingEnrollments] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState("matricula");
  const [studentAttendance, setStudentAttendance] = useState<{records: any[], sessions: any[]}>({records: [], sessions: []});

  // Draft profile edits in modal
  const [modalProgram, setModalProgram] = useState("");
  const [modalCampus, setModalCampus] = useState("");
  const [modalPhone, setModalPhone] = useState("");
  const [modalAddress, setModalAddress] = useState("");
  const [modalCedula, setModalCedula] = useState(false);
  const [modalFoto, setModalFoto] = useState(false);
  const [modalDiploma, setModalDiploma] = useState(false);
  const [modalCarta, setModalCarta] = useState(false);
  const [modalScholarship, setModalScholarship] = useState<string | null>(null);
  const [modalScholarshipDiscount, setModalScholarshipDiscount] = useState(0);

  // Manual Enrollment Modal State
  const [manualOpen, setManualOpen] = useState(false);
  const [mEmail, setMEmail] = useState("");
  const [mPassword, setMPassword] = useState("");
  const [mFullName, setMFullName] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mAddress, setMAddress] = useState("");
  const [mProgram, setMProgram] = useState("");
  const [mCampus, setMCampus] = useState("");
  const [mCedula, setMCedula] = useState<File | null>(null);
  const [mFoto, setMFoto] = useState<File | null>(null);
  const [mDiploma, setMDiploma] = useState<File | null>(null);
  const [mCarta, setMCarta] = useState<File | null>(null);
  const [mScholarship, setMScholarship] = useState<string | null>(null);
  const [mScholarshipDiscount, setMScholarshipDiscount] = useState<number>(0);
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [creatingManual, setCreatingManual] = useState(false);

  // Payment Dialog & Register Status
  const [registeringPaymentId, setRegisteringPaymentId] = useState<string | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedEnrollmentForPayment, setSelectedEnrollmentForPayment] = useState<Enrollment | null>(null);
  const [discountType, setDiscountType] = useState("ninguno");
  const [customDiscount, setCustomDiscount] = useState<number>(0);

  // Access credentials and deletion states
  const [showPassword, setShowPassword] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [studentEmail, setStudentEmail] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, listTab]);

  const handleSecretaryUploadDoc = async (key: 'cedula' | 'foto' | 'diploma' | 'carta_pastoral', file: File) => {
    if (!selectedStudent) return;
    setUploadingDocSec(key);
    
    let hasKey: string;
    let urlKey: string;
    
    if (key === 'cedula') {
      hasKey = 'has_cedula';
      urlKey = 'doc_cedula_url';
    } else if (key === 'foto') {
      hasKey = 'has_foto';
      urlKey = 'doc_foto_url';
    } else if (key === 'diploma') {
      hasKey = 'has_diploma';
      urlKey = 'doc_diploma_url';
    } else {
      hasKey = 'has_carta_pastoral';
      urlKey = 'doc_carta_url';
    }

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${selectedStudent.user_id}/${key}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('student-docs')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from('student-docs')
        .createSignedUrl(filePath, 315360000); // 10 years

      if (signedError) throw signedError;
      const signedUrl = signedData.signedUrl;

      const { error: updateError } = await (supabase as any)
        .from('profiles')
        .update({
          [hasKey]: true,
          [urlKey]: signedUrl
        })
        .eq('id', selectedStudent.id);

      if (updateError) throw updateError;

      toast.success(`Documento "${file.name}" subido con éxito en nombre del estudiante`);

      if (key === 'cedula') setModalCedula(true);
      else if (key === 'foto') setModalFoto(true);
      else if (key === 'diploma') setModalDiploma(true);
      else setModalCarta(true);

      const updatedStudent = {
        ...selectedStudent,
        [hasKey]: true,
        [urlKey]: signedUrl
      };
      setSelectedStudent(updatedStudent);
      void load();
    } catch (err: any) {
      console.error('Error secretary uploading:', err);
      toast.error('Error al subir documento: ' + err.message);
    } finally {
      setUploadingDocSec(null);
    }
  };

  async function load() {
    setLoading(true);
    const sb = supabase as any;
    try {
      const [prog, prof, roles, camps, schol, abs] = await Promise.all([
        sb.from("programs").select("id, name, slug").order("name"),
        sb.from("profiles").select("id, user_id, full_name, avatar_url, program_id, campus_id, created_at, phone, address, verification_status, has_cedula, has_foto, has_diploma, has_carta_pastoral, doc_cedula_url, doc_foto_url, doc_diploma_url, doc_carta_url, scholarship_id, scholarships(id, name, discount_percentage, discount_fixed)").order("created_at", { ascending: false }),
        sb.from("user_roles").select("user_id").eq("role", "student"),
        sb.from("campuses").select("id, name, city").order("name"),
        sb.from("scholarships").select("*").order("created_at"),
        sb.from("student_absences").select("user_id")
      ]);
      setPrograms(prog.data ?? []);
      setProfiles(prof.data ?? []);
      setStudentIds(new Set((roles.data ?? []).map((r: { user_id: string }) => r.user_id)));
      setCampuses(camps.data ?? []);
      setScholarships(schol.data ?? []);
      setAllAbsences(abs.data ?? []);
    } catch (err: any) {
      toast.error("Error al cargar estudiantes: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const students = useMemo(() => {
    return profiles.filter((p) => studentIds.has(p.user_id));
  }, [profiles, studentIds]);

  const filtered = useMemo(() => {
    let list = students;
    if (listTab !== "todos") {
      list = students.filter((s) => s.verification_status === listTab);
    }
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter((p) =>
      (p.full_name ?? "").toLowerCase().includes(term)
    );
  }, [students, search, listTab]);

  const PAGE_SIZE = 10;
  const paginated = useMemo(() => {
    return filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  }, [filtered, page]);

  // Statistics for KPIs
  const stats = useMemo(() => {
    const total = students.length;
    const sinPrograma = students.filter((s) => s.verification_status === "pendiente").length;
    const cursando = students.filter((s) => s.verification_status === "aprobado").length;
    return { total, sinPrograma, cursando, sedes: campuses.length };
  }, [students, campuses]);

  const programName = (id: string | null) =>
    programs.find((p) => p.id === id)?.name ?? "Sin asignar";

  const campusName = (id: string | null) =>
    campuses.find((c) => c.id === id)?.name ?? "Sin asignar";

  // Load enrollments for selected student
  async function loadStudentDetails(student: Profile) {
    setSelectedStudent(student);
    setModalProgram(student.program_id ?? "");
    setModalCampus(student.campus_id ?? "");
    setModalPhone(student.phone ?? "");
    setModalAddress(student.address ?? "");
    setModalCedula(student.has_cedula);
    setModalFoto(student.has_foto);
    setModalDiploma(student.has_diploma);
    setModalCarta(student.has_carta_pastoral);
    setModalScholarship(student.scholarship_id ?? null);
    setShowPassword(false);
    setConfirmDeleteName("");
    
    setLoadingEnrollments(true);
    setActiveTab("matricula");
    setStudentEmail(null);
    
    try {
      const { data, error } = await supabase
        .from("enrollments")
        .select(`
          id,
          academic_status,
          payment_status,
          grade,
          student_absences(id, absence_date, reason),
          subject:subjects(id, code, name, sort_order, unit_price)
        `)
        .eq("user_id", student.user_id);
        
      if (error) throw error;
      
      const sorted = (data as unknown as Enrollment[] ?? []).sort(
        (a, b) => (a.subject?.sort_order ?? 0) - (b.subject?.sort_order ?? 0)
      );
      setEnrollments(sorted);
      
      // Fetch attendance history for the dossier
      const { data: recordsData } = await supabase
        .from("attendance_records")
        .select("*, attendance_sessions(*)")
        .eq("user_id", student.user_id);
      
      setStudentAttendance({
        records: recordsData || [],
        sessions: (recordsData || []).map(r => r.attendance_sessions).filter(Boolean)
      });
      
    } catch (err: any) {
      toast.error("Error al cargar materias: " + err.message);
    } finally {
      setLoadingEnrollments(false);
    }
  }

  // Save base profile (program, campus, phone, address, and requirements checkpoints)
  async function handleSaveProfile() {
    if (!selectedStudent) return;
    setUpdatingProfile(true);
    
    try {
      const { error } = await (supabase as any)
        .from("profiles")
        .update({
          program_id: modalProgram || null,
          campus_id: modalCampus || null,
          phone: modalPhone || null,
          address: modalAddress || null,
          has_cedula: modalCedula,
          has_foto: modalFoto,
          has_diploma: modalDiploma,
          has_carta_pastoral: modalCarta,
          scholarship_id: modalScholarship,
        })
        .eq("id", selectedStudent.id);
        
      if (error) throw error;
      
      toast.success("Expediente y requisitos del alumno actualizados");
      
      // Update selected student locally
      const updated = { 
        ...selectedStudent, 
        program_id: modalProgram || null, 
        campus_id: modalCampus || null,
        phone: modalPhone || null,
        address: modalAddress || null,
        has_cedula: modalCedula,
        has_foto: modalFoto,
        has_diploma: modalDiploma,
        has_carta_pastoral: modalCarta,
        scholarship_id: modalScholarship,
        scholarships: scholarships.find((s) => s.id === modalScholarship) ?? null,
      };
      setSelectedStudent(updated);
      void load();
      await loadStudentDetails(updated);
    } catch (err: any) {
      toast.error("Error al guardar: " + err.message);
    } finally {
      setUpdatingProfile(false);
    }
  }

  // Approve a self-registered student in pending review queue
  async function handleAuthorizeStudent() {
    if (!selectedStudent) return;
    if (!modalProgram || !modalCampus) {
      return toast.error("Debe asignar un programa académico y una sede antes de autorizar.");
    }
    setUpdatingProfile(true);

    try {
      // 1. Update verification_status to 'aprobado' and save documents checklist
      const { error } = await (supabase as any)
        .from("profiles")
        .update({
          verification_status: "aprobado",
          program_id: modalProgram,
          campus_id: modalCampus,
          phone: modalPhone || null,
          address: modalAddress || null,
          has_cedula: modalCedula,
          has_foto: modalFoto,
          has_diploma: modalDiploma,
          has_carta_pastoral: modalCarta,
          scholarship_id: modalScholarship,
        })
        .eq("id", selectedStudent.id);

      if (error) throw error;

      toast.success(`¡Estudiante ${selectedStudent.full_name} AUTORIZADO y Matriculado con éxito!`);
      
      const updated = {
        ...selectedStudent,
        verification_status: "aprobado" as const,
        program_id: modalProgram,
        campus_id: modalCampus,
        scholarship_id: modalScholarship,
        scholarships: scholarships.find((s) => s.id === modalScholarship) ?? null,
      };
      setSelectedStudent(updated);
      void load();
      await loadStudentDetails(updated);
      setActiveTab("academic"); // jump to subjects tab
    } catch (err: any) {
      toast.error("Error al autorizar: " + err.message);
    } finally {
      setUpdatingProfile(false);
    }
  }

  // Set selected subject as the Month's Module (cursando)
  async function handleSetModuleOfMonth(enrollmentId: string) {
    if (!selectedStudent) return;
    setSavingEnrollments(true);
    
    try {
      const otherActiveEnrollments = enrollments.filter(
        (e) => e.academic_status === "cursando" && e.id !== enrollmentId
      );
      
      // 1. Activate the selected enrollment
      const { error: activeErr } = await supabase
        .from("enrollments")
        .update({ academic_status: "cursando" })
        .eq("id", enrollmentId);
        
      if (activeErr) throw activeErr;
      
      // 2. Set all other 'cursando' back to 'pendiente'
      if (otherActiveEnrollments.length > 0) {
        const resetIds = otherActiveEnrollments.map((e) => e.id);
        const { error: resetErr } = await supabase
          .from("enrollments")
          .update({ academic_status: "pendiente" })
          .in("id", resetIds);
          
        if (resetErr) throw resetErr;
      }
      
      toast.success("¡Módulo del mes establecido con éxito!");
      await loadStudentDetails(selectedStudent);
    } catch (err: any) {
      toast.error("Error al definir módulo del mes: " + err.message);
    } finally {
      setSavingEnrollments(false);
    }
  }

  async function handleRegisterAbsence(enrollmentId: string, subjectId: string) {
    if (!selectedStudent) return;
    const reason = prompt("Motivo de la falla (opcional):");
    if (reason === null) return;
    
    try {
      const { error } = await supabase.from("student_absences").insert({
        enrollment_id: enrollmentId,
        user_id: selectedStudent.user_id,
        subject_id: subjectId,
        reason: reason || null
      });
      if (error) throw error;
      toast.success("Falla registrada");
      await loadStudentDetails(selectedStudent);
    } catch (err: any) {
      toast.error("Error al registrar falla: " + err.message);
    }
  }

  // Directly register a payment to unlock a module (auto-applies student scholarship)
  async function handleRegisterDirectPayment() {
    if (!selectedStudent || !selectedEnrollmentForPayment || !selectedEnrollmentForPayment.subject) return;
    setRegisteringPaymentId(selectedEnrollmentForPayment.id);
    
    const basePrice = selectedEnrollmentForPayment.subject.unit_price;
    // Use student's stored scholarship by default, but allow override via dialog
    let finalAmount = basePrice;
    if (discountType === "beca_completa") finalAmount = 0;
    else if (discountType === "media_beca") finalAmount = basePrice / 2;
    else if (discountType === "personalizado") finalAmount = Math.max(0, basePrice - customDiscount);

    try {
      const { error } = await supabase.from("payments").insert({
        user_id: selectedStudent.user_id,
        subject_id: selectedEnrollmentForPayment.subject.id,
        concept: `Pago módulo: ${selectedEnrollmentForPayment.subject.name}${discountType !== "ninguno" ? ' (Con Beca/Descuento)' : ''}`,
        amount: finalAmount,
        method: "efectivo",
      });
      
      if (error) throw error;
      
      toast.success(`Colegiatura para ${selectedEnrollmentForPayment.subject.name} pagada y liberada`);
      setPaymentDialogOpen(false);
      await loadStudentDetails(selectedStudent);
    } catch (err: any) {
      toast.error("Error al registrar pago: " + err.message);
    } finally {
      setRegisteringPaymentId(null);
    }
  }

  // Handle direct manual student registration by Secretary (Using RPC)
  async function handleCreateManualStudent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!mEmail || !mPassword || !mFullName || !mProgram || !mCampus) {
      return toast.error("Por favor rellene todos los campos requeridos (*).");
    }
    setCreatingManual(true);

    try {
      const { createSecondaryClient } = await import("@/lib/secondarySupabase");
      const secClient = createSecondaryClient();

      const { data: authData, error: signupError } = await secClient.auth.signUp({
        email: mEmail,
        password: mPassword,
        options: {
          data: {
            full_name: mFullName,
            program_id: mProgram,
            campus_id: mCampus,
            phone: mPhone || null,
            address: mAddress || null,
          }
        }
      });
      if (signupError) throw signupError;
      
      const newUserId = authData.user?.id;
      if (!newUserId) throw new Error("No se pudo obtener el ID del usuario");

      // Use RPC (SECURITY DEFINER) to bypass RLS and set up student role,
      // profile verification, and course enrollments atomically.
      const { error: rpcError } = await (supabase as any).rpc("setup_new_student", {
        p_user_id: newUserId,
        p_program_id: mProgram,
        p_has_cedula: !!mCedula,
        p_has_foto: !!mFoto,
        p_has_diploma: !!mDiploma,
        p_has_carta_pastoral: !!mCarta,
      });
      if (rpcError) throw rpcError;

      // --- Subir archivos seleccionados a Storage ---
      const uploadDoc = async (file: File, urlKey: string, namePrefix: string) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${newUserId}/${namePrefix}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('student-docs')
          .upload(fileName, file, { cacheControl: '3600', upsert: true });

        if (uploadError) throw uploadError;

        const { data: signedData, error: signedError } = await supabase.storage
          .from('student-docs')
          .createSignedUrl(fileName, 315360000); // 10 years

        if (signedError) throw signedError;
        return signedData.signedUrl;
      };

      const updates: any = {};
      
      if (mCedula) updates.doc_cedula_url = await uploadDoc(mCedula, 'doc_cedula_url', 'cedula');
      if (mFoto) updates.doc_foto_url = await uploadDoc(mFoto, 'doc_foto_url', 'foto');
      if (mDiploma) updates.doc_diploma_url = await uploadDoc(mDiploma, 'doc_diploma_url', 'diploma');
      if (mCarta) updates.doc_carta_url = await uploadDoc(mCarta, 'doc_carta_url', 'carta_pastoral');

      if (Object.keys(updates).length > 0) {
        const { error: updateError } = await (supabase as any)
          .from('profiles')
          .update(updates)
          .eq('user_id', newUserId);
          
        if (updateError) throw updateError;
      }
      // ---------------------------------------------

      // Save scholarship to profile after RPC (update profile)
      const { error: scholarshipError } = await (supabase as any)
        .from('profiles')
        .update({
          scholarship_type: mScholarship,
          scholarship_discount: mScholarshipDiscount,
        })
        .eq('user_id', newUserId);
      if (scholarshipError) console.warn("Beca no guardada:", scholarshipError.message);

      toast.success(`¡Estudiante ${mFullName} matriculado y documentos subidos exitosamente!`);
      
      // Clean form fields
      setMEmail("");
      setMPassword("");
      setMFullName("");
      setMPhone("");
      setMAddress("");
      setMProgram("");
      setMCampus("");
      setMCedula(null);
      setMFoto(null);
      setMDiploma(null);
      setMCarta(null);
      setMScholarship("ninguno");
      setMScholarshipDiscount(0);
      
      setManualOpen(false);
      void load(); // Refresh the general student listing
    } catch (err: any) {
      toast.error("Error al crear matrícula manual: " + err.message);
    } finally {
      setCreatingManual(false);
    }
  }

  // Dynamic Semester grouping logic
  const semestersData = useMemo(() => {
    if (!selectedStudent || !selectedStudent.program_id) return {};
    const studentProgram = programs.find(p => p.id === selectedStudent.program_id);
    if (!studentProgram) return {};
    
    const slug = studentProgram.slug;
    const semesters: Record<number, Enrollment[]> = {};

    enrollments.forEach((e) => {
      if (!e.subject) return;
      const sortOrder = e.subject.sort_order;
      let semester = 1;

      if (slug === "teologia-basica") {
        semester = Math.ceil(sortOrder / 6);
      } else if (slug === "ministerial") {
        semester = Math.ceil(sortOrder / 4);
      } else if (slug === "profundizacion") {
        if (sortOrder <= 4) semester = 1;
        else if (sortOrder <= 8) semester = 2;
        else if (sortOrder <= 11) semester = 3;
        else semester = 4;
      } else {
        semester = Math.ceil(sortOrder / 4);
      }

      if (!semesters[semester]) semesters[semester] = [];
      semesters[semester].push(e);
    });

    return semesters;
  }, [enrollments, selectedStudent, programs]);

  const exportToCSV = () => {
    const headers = [
      "ID_Estudiante",
      "Nombre_Completo",
      "Estado_Verificacion",
      "Programa",
      "Sede",
      "Telefono",
      "Direccion",
      "Fecha_Inscripcion"
    ];

    const rows = filtered.map(p => [
      p.user_id,
      p.full_name ?? "Sin nombre",
      p.verification_status,
      programName(p.program_id),
      campusName(p.campus_id),
      p.phone ?? "",
      p.address ?? "",
      new Date(p.created_at).toLocaleDateString("es-ES")
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(e => e.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `estudiantes_ibl_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Archivo CSV exportado exitosamente");
  };

  const exportIndividualReport = (student: Profile) => {
    const headers = [
      "Materia / Codigo",
      "Estado Academico",
      "Estado Pago",
      "Nota Final"
    ];
    
    const rows = enrollments.map(e => [
      e.subject ? `"${e.subject.name} (${e.subject.code})"` : '"N/A"',
      `"${academicMeta[e.academic_status].label}"`,
      `"${e.payment_status === 'pagado' ? 'Liberado/Pagado' : 'Pendiente'}"`,
      e.grade !== null ? `"${Number(e.grade).toFixed(1)}"` : '"Sin nota"'
    ]);

    const csvContent = [
      `"Reporte Academico Individual"`,
      `"Estudiante:","${student.full_name ?? 'Sin nombre'}"`,
      `"Programa:","${programName(student.program_id)}"`,
      `"Sede:","${campusName(student.campus_id)}"`,
      `"Telefono:","${student.phone ?? 'Sin telefono'}"`,
      `"Direccion:","${student.address ?? 'Sin direccion'}"`,
      `"Fecha Ficha:","${new Date().toLocaleDateString("es-ES")}"`,
      "",
      headers.join(","),
      ...rows.map(e => e.join(","))
    ].join("\n");

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `reporte_academico_${(student.full_name ?? "estudiante").toLowerCase().replace(/\s+/g, "_")}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Ficha académica y reporte descargado con éxito");
  };

  async function handleDeleteStudent() {
    if (!selectedStudent) return;
    if (confirmDeleteName.trim().toLowerCase() !== (selectedStudent.full_name ?? "").trim().toLowerCase()) {
      return toast.error("El nombre ingresado no coincide con el del estudiante.");
    }
    
    setDeleting(true);
    try {
      // 1. Delete payments
      const { error: payErr } = await supabase
        .from("payments")
        .delete()
        .eq("user_id", selectedStudent.user_id);
      if (payErr) console.error("Error borrando pagos:", payErr);

      // 2. Delete enrollments
      const { error: enrErr } = await supabase
        .from("enrollments")
        .delete()
        .eq("user_id", selectedStudent.user_id);
      if (enrErr) throw enrErr;

      // 3. Delete user roles
      const { error: roleErr } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", selectedStudent.user_id);
      if (roleErr) throw roleErr;

      // 4. Delete profile
      const { error: profErr } = await supabase
        .from("profiles")
        .delete()
        .eq("id", selectedStudent.id);
      if (profErr) throw profErr;

      toast.success(`Estudiante "${selectedStudent.full_name}" dado de baja e historial de Supabase eliminado.`);
      setSelectedStudent(null);
      setDeleteConfirmOpen(false);
      void load();
    } catch (err: any) {
      console.error("Error al dar de baja:", err);
      toast.error("Error al dar de baja: " + err.message);
    } finally {
      setDeleting(false);
    }
  }

  // Fetch real email from auth.users via admin RPC (only when credentials tab is opened)
  async function loadStudentEmail(userId: string) {
    if (studentEmail) return; // already loaded
    setLoadingEmail(true);
    try {
      const { data, error } = await (supabase as any).rpc("get_student_email", { _user_id: userId });
      if (error) throw error;
      setStudentEmail(data as string ?? null);
    } catch (err: any) {
      console.warn("No se pudo obtener el email del estudiante:", err.message);
      setStudentEmail(null);
    } finally {
      setLoadingEmail(false);
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2 text-gold">
            <Users className="h-4 w-4 fill-gold/15" />
            <p className="text-xs uppercase tracking-[0.18em] font-bold">Gestión de Control Escolar</p>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-primary tracking-tight mt-1">
            Espacio de Trabajo de Secretaría
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Control de admisión, validación de requisitos físicos/digitales y matrículas oficiales directas.
          </p>
        </div>
        
        {/* ACTION BUTTONS & SEARCH BAR */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <Button onClick={exportToCSV} variant="outline" className="border-border/80 h-10 px-4 text-xs font-bold gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
            <Download className="h-4 w-4" />
            Exportar CSV
          </Button>

          {!isAdmin && (
          <Dialog open={manualOpen} onOpenChange={setManualOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gold-gradient text-gold-foreground hover:opacity-95 font-bold shadow-gold cursor-pointer gap-1.5 h-10 px-4 text-xs">
                <UserPlus className="h-4 w-4 stroke-[2.5]" />
                Matricular Alumno
              </Button>
            </DialogTrigger>
            <DialogContent className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-card border-border">
              <DialogHeader>
                <DialogTitle className="font-display text-lg font-bold text-primary flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-gold" />
                  Matrícula Académica Directa (Manual)
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Crea una cuenta oficial para un estudiante entregando documentación en físico. Se le dará de alta directamente.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleCreateManualStudent} className="space-y-4 pt-2">
                
                {/* Section 1: Auth data */}
                <div className="bg-muted/30 border border-border/60 rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1.5 border-b border-border/60 pb-2">
                    <div className="bg-gold/20 p-1.5 rounded-md">
                      <UserIcon className="h-3.5 w-3.5 text-gold" />
                    </div>
                    1. Información Personal del Alumno
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="mFullName" className="text-xs font-semibold">Nombre Completo *</Label>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <Input id="mFullName" required value={mFullName} onChange={(e) => setMFullName(e.target.value)} placeholder="Ej: Alberto Gómez" className="pl-9 h-9 text-xs bg-background" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="mPhone" className="text-xs font-semibold">Número de Teléfono</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <Input id="mPhone" value={mPhone} onChange={(e) => setMPhone(e.target.value)} placeholder="Ej: +57 301 222 3344" className="pl-9 h-9 text-xs bg-background" />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="mEmail" className="text-xs font-semibold">Correo Electrónico *</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <Input id="mEmail" type="email" required value={mEmail} onChange={(e) => setMEmail(e.target.value)} placeholder="estudiante@correo.com" className="pl-9 h-9 text-xs bg-background" />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="mPassword" className="text-xs font-semibold">Contraseña Temporal *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <Input id="mPassword" type="password" required value={mPassword} onChange={(e) => setMPassword(e.target.value)} placeholder="Contraseña de inicio" className="pl-9 h-9 text-xs bg-background" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mAddress" className="text-xs font-semibold">Dirección de Residencia</Label>
                    <div className="relative">
                      <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <Input id="mAddress" value={mAddress} onChange={(e) => setMAddress(e.target.value)} placeholder="Ej: Carrera 20 # 45-67" className="pl-9 h-9 text-xs bg-background" />
                    </div>
                  </div>
                </div>

                {/* Section 2: Academic data */}
                <div className="bg-muted/30 border border-border/60 rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1.5 border-b border-border/60 pb-2">
                    <div className="bg-gold/20 p-1.5 rounded-md">
                      <GraduationCap className="h-3.5 w-3.5 text-gold" />
                    </div>
                    2. Asignación Académica
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="mProgram" className="text-xs font-semibold">Programa Teológico *</Label>
                      <Select value={mProgram} onValueChange={setMProgram}>
                        <SelectTrigger id="mProgram" className="h-9 text-xs bg-background">
                          <SelectValue placeholder="Elegir Programa" />
                        </SelectTrigger>
                        <SelectContent>
                          {programs.map((p) => (
                            <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="mCampus" className="text-xs font-semibold">Sede Nacional *</Label>
                      <Select value={mCampus} onValueChange={setMCampus}>
                        <SelectTrigger id="mCampus" className="h-9 text-xs bg-background">
                          <SelectValue placeholder="Elegir Sede" />
                        </SelectTrigger>
                        <SelectContent>
                          {campuses.map((c) => (
                            <SelectItem key={c.id} value={c.id} className="text-xs">{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Section 2.5: Beneficio Financiero */}
                <div className="bg-muted/30 border border-border/60 rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1.5 border-b border-border/60 pb-2">
                    <div className="bg-gold/20 p-1.5 rounded-md">
                      <CreditCard className="h-3.5 w-3.5 text-gold" />
                    </div>
                    Beneficio Financiero (Opcional)
                  </h4>
                  <div className="space-y-1.5">
                    <Label htmlFor="mScholarship" className="text-xs font-semibold">Tipo de Beca</Label>
                    <Select value={mScholarship || "ninguno"} onValueChange={(v) => setMScholarship(v === "ninguno" ? null : v)}>
                      <SelectTrigger id="mScholarship" className="h-9 text-xs bg-background">
                        <SelectValue placeholder="Seleccionar Beca" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ninguno" className="text-xs">Sin Beneficio</SelectItem>
                        {scholarships.map((s) => (
                          <SelectItem key={s.id} value={s.id} className="text-xs">{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Section 3: Documents physical checkpoints */}
                <div className="bg-muted/30 border border-border/60 rounded-xl p-4 space-y-4">
                  <h4 className="text-xs font-bold text-primary-deep uppercase tracking-wider flex items-center gap-1.5 border-b border-border/60 pb-2">
                    <div className="bg-gold/20 p-1.5 rounded-md">
                      <FileText className="h-3.5 w-3.5 text-gold" />
                    </div>
                    3. Entrega de Requisitos Físicos
                  </h4>
                  <p className="text-[10px] text-muted-foreground leading-normal mt-1 mb-2">
                    Confirma los requisitos físicos que el estudiante entregó físicamente en secretaría al momento del registro:
                  </p>
                  
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                    <div className="border border-border/60 rounded-lg p-3 bg-background shadow-sm hover:border-primary/40 transition-colors">
                      <Label className="text-[11px] font-semibold block mb-1.5">Fotocopia de Cédula (PDF/IMG)</Label>
                      <Input type="file" accept=".pdf,.jpg,.jpeg,.png" className="text-[10px] h-7 file:text-[10px] file:h-7 file:py-0 border-none px-0 shadow-none bg-transparent" onChange={(e) => setMCedula(e.target.files ? e.target.files[0] : null)} />
                    </div>
                    <div className="border border-border/60 rounded-lg p-3 bg-background shadow-sm hover:border-primary/40 transition-colors">
                      <Label className="text-[11px] font-semibold block mb-1.5">Foto tamaño carnet (IMG)</Label>
                      <Input type="file" accept=".jpg,.jpeg,.png" className="text-[10px] h-7 file:text-[10px] file:h-7 file:py-0 border-none px-0 shadow-none bg-transparent" onChange={(e) => setMFoto(e.target.files ? e.target.files[0] : null)} />
                    </div>
                    <div className="border border-border/60 rounded-lg p-3 bg-background shadow-sm hover:border-primary/40 transition-colors">
                      <Label className="text-[11px] font-semibold block mb-1.5">Diploma de Bachiller (PDF/IMG)</Label>
                      <Input type="file" accept=".pdf,.jpg,.jpeg,.png" className="text-[10px] h-7 file:text-[10px] file:h-7 file:py-0 border-none px-0 shadow-none bg-transparent" onChange={(e) => setMDiploma(e.target.files ? e.target.files[0] : null)} />
                    </div>
                    <div className="border border-border/60 rounded-lg p-3 bg-background shadow-sm hover:border-primary/40 transition-colors">
                      <Label className="text-[11px] font-semibold block mb-1.5">Carta Pastoral (PDF/IMG)</Label>
                      <Input type="file" accept=".pdf,.jpg,.jpeg,.png" className="text-[10px] h-7 file:text-[10px] file:h-7 file:py-0 border-none px-0 shadow-none bg-transparent" onChange={(e) => setMCarta(e.target.files ? e.target.files[0] : null)} />
                    </div>
                  </div>
                </div>

                <DialogFooter className="pt-4 border-t border-border mt-4">
                  <Button type="button" variant="outline" size="sm" onClick={() => setManualOpen(false)} className="text-xs h-9 cursor-pointer">
                    Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={creatingManual} className="bg-primary hover:bg-primary-accent text-primary-foreground text-xs font-bold gap-1.5 h-9 cursor-pointer">
                    {creatingManual ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Creando Cuenta...
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        Confirmar y Matricular
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          )}

          {/* Quick search input */}
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar estudiante..."
              className="pl-9 h-10 bg-card text-xs border-border/80"
            />
          </div>
        </div>
      </div>

      {/* KPI DASHBOARD CARDS */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card className="border-border/60 bg-gradient-to-br from-card to-primary/5 hover:shadow-sm transition-all duration-300">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total Estudiantes</p>
              <h3 className="text-3xl font-black text-foreground">{loading ? "..." : stats.total}</h3>
              <p className="text-[10px] text-muted-foreground">Alumnado registrado</p>
            </div>
            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-card to-orange-500/5 hover:shadow-sm transition-all duration-300">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Cola de Admisión</p>
              <h3 className="text-3xl font-black text-orange-600">{loading ? "..." : stats.sinPrograma}</h3>
              <p className="text-[10px] text-muted-foreground">Pendientes de validar</p>
            </div>
            <div className="h-10 w-10 bg-orange-100 rounded-xl flex items-center justify-center text-orange-600">
              <Clock className="h-5 w-5 animate-pulse" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-card to-blue-500/5 hover:shadow-sm transition-all duration-300">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Matriculados Oficiales</p>
              <h3 className="text-3xl font-black text-blue-600">{loading ? "..." : stats.cursando}</h3>
              <p className="text-[10px] text-muted-foreground">Estudiantes activos</p>
            </div>
            <div className="h-10 w-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
              <CheckSquare className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-card to-emerald-500/5 hover:shadow-sm transition-all duration-300">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Sedes Nacionales</p>
              <h3 className="text-3xl font-black text-emerald-600">{loading ? "..." : stats.sedes}</h3>
              <p className="text-[10px] text-muted-foreground">Planteles activos</p>
            </div>
            <div className="h-10 w-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
              <MapPin className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ADMISSSIONS QUEUE FILTERS */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setListTab("todos")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            listTab === "todos" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Todos los Alumnos
        </button>
        <button
          onClick={() => setListTab("pendiente")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            listTab === "pendiente" ? "border-orange-500 text-orange-600" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Cola de Admisiones (Pendientes)
          {stats.sinPrograma > 0 && (
            <Badge className="bg-orange-500 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded-full h-4 min-w-4 flex items-center justify-center">
              {stats.sinPrograma}
            </Badge>
          )}
        </button>
        <button
          onClick={() => setListTab("aprobado")}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            listTab === "aprobado" ? "border-emerald-500 text-emerald-600" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Matriculados Oficiales (Aprobados)
        </button>
      </div>

      {/* MAIN ADAPTABLE CONTAINER */}
      <Card className="border-border/60 shadow-md overflow-hidden bg-card">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex h-[35vh] flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground animate-pulse">Cargando registros escolares...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground space-y-2">
              <Users className="h-12 w-12 text-muted-foreground/30 mx-auto" />
              <p className="font-medium text-foreground">No se encontraron estudiantes para este filtro.</p>
              <p className="text-xs">Valida que el estudiante haya completado su registro de cuenta.</p>
            </div>
          ) : (
            <div>
              {/* DESKTOP VIEW (TABLE) */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/20">
                    <TableRow>
                      <TableHead className="pl-6 w-[200px]">Estudiante</TableHead>
                      <TableHead className="w-[120px]">Estatus</TableHead>
                      <TableHead className="w-[200px]">Programa Teológico</TableHead>
                      <TableHead className="w-[180px]">Sede Nacional</TableHead>
                      <TableHead className="w-[120px]">Teléfono</TableHead>
                      <TableHead className="text-right pr-6 w-[120px]">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.map((p) => (
                      <TableRow key={p.id} className="hover:bg-muted/40 transition-colors">
                        <TableCell className="pl-6 py-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-10 w-10 ring-2 ring-transparent">
                              <AvatarImage src={p.avatar_url || ""} />
                              <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                {(p.full_name || "S").charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col gap-1.5">
                              <p className="font-bold text-foreground text-sm leading-none flex items-center gap-2">
                                {p.full_name ?? "Sin nombre"}
                                {allAbsences.some(a => a.user_id === p.user_id) && (
                                  <Badge variant="outline" className="text-[9px] bg-red-50 text-red-600 border-red-200 uppercase tracking-wide">
                                    ⚠️ Riesgo por inasistencia
                                  </Badge>
                                )}
                              </p>
                              <p className="text-[10px] text-muted-foreground mt-1.5">
                                Inscrito: {new Date(p.created_at).toLocaleDateString("es-ES")}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          {p.verification_status === "pendiente" ? (
                            <Badge className="bg-orange-100 text-orange-800 border border-orange-200 text-[9px] font-black h-5 uppercase tracking-wide">
                              Revisión
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9px] font-black h-5 uppercase tracking-wide">
                              Matriculado
                            </Badge>
                          )}
                        </TableCell>
                        
                        <TableCell className="py-4">
                          {p.program_id ? (
                            <Badge variant="secondary" className="text-[10px] font-bold py-1 bg-primary-deep/10 text-primary border border-primary/20">
                              {programName(p.program_id)}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] py-1 text-orange-500 border-orange-200 bg-orange-50">
                              ⚠️ Pendiente
                            </Badge>
                          )}
                        </TableCell>
                        
                        <TableCell className="py-4">
                          {p.campus_id ? (
                            <Badge variant="outline" className="text-[10px] font-semibold py-1 border-muted-foreground/30 text-muted-foreground">
                              📍 {campusName(p.campus_id)}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[10px] py-1 text-slate-400 border-dashed">
                              No asignada
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="py-4 font-mono text-xs">
                          {p.phone ?? "--"}
                        </TableCell>
                        
                        <TableCell className="text-right pr-6 py-4">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => loadStudentDetails(p)}
                            className="bg-primary hover:bg-primary-accent text-primary-foreground h-8 text-xs font-semibold cursor-pointer gap-1 px-3"
                          >
                            Gestionar
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* MOBILE VIEW (CARD LIST) */}
              <div className="block md:hidden p-4 space-y-4">
                {paginated.map((p) => (
                  <Card key={p.id} className="border border-border/70 shadow-sm bg-card hover:border-primary/45 transition-colors">
                    <CardContent className="p-5 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-foreground text-base leading-tight">{p.full_name ?? "Sin nombre"}</h4>
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Inscrito: {new Date(p.created_at).toLocaleDateString("es-ES")}
                          </p>
                        </div>
                        {p.verification_status === "pendiente" ? (
                          <Badge className="bg-orange-100 text-orange-800 border border-orange-200 text-[8px] font-black uppercase">
                            Revisión
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-[8px] font-black uppercase">
                            Matriculado
                          </Badge>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-bold">Programa</span>
                          <span className="font-semibold text-primary block truncate">
                            {p.program_id ? programName(p.program_id) : "⚠️ Pendiente"}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-bold">Sede</span>
                          <span className="font-semibold text-muted-foreground block truncate">
                            {p.campus_id ? campusName(p.campus_id) : "No asignada"}
                          </span>
                        </div>
                      </div>

                      <Separator className="bg-border/60" />

                      <Button
                        size="sm"
                        className="w-full bg-primary hover:bg-primary-accent text-primary-foreground text-xs font-semibold cursor-pointer gap-1.5 h-9"
                        onClick={() => loadStudentDetails(p)}
                      >
                        Gestionar Matrícula y Módulos
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* PAGINACIÓN CON CONTROLES */}
              {Math.ceil(filtered.length / PAGE_SIZE) > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/60 p-4 bg-muted/10 shrink-0 text-xs mt-2">
                  <div className="text-muted-foreground font-medium">
                    Mostrando alumnos {(page - 1) * PAGE_SIZE + 1} - {Math.min(page * PAGE_SIZE, filtered.length)} de {filtered.length}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 1}
                      onClick={() => setPage(p => Math.max(p - 1, 1))}
                      className="h-8 text-xs font-semibold cursor-pointer"
                    >
                      ← Anterior
                    </Button>
                    <span className="text-foreground font-semibold px-2">
                      Página {page} de {Math.ceil(filtered.length / PAGE_SIZE)}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === Math.ceil(filtered.length / PAGE_SIZE)}
                      onClick={() => setPage(p => Math.min(p + 1, Math.ceil(filtered.length / PAGE_SIZE)))}
                      className="h-8 text-xs font-semibold cursor-pointer"
                    >
                      Siguiente →
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* INTERACTIVE WORKSPACE SIDE PANEL (SHEET) */}
      <Sheet open={selectedStudent !== null} onOpenChange={(open) => { if (!open) setSelectedStudent(null); }}>
        <SheetContent className="w-full sm:max-w-xl md:max-w-2xl overflow-y-auto p-0 flex flex-col h-full bg-background border-l border-border animate-in slide-in-from-right duration-300">
          {selectedStudent && (
            <div className="flex flex-col h-full">
              
              {/* Drawer Header */}
              <SheetHeader className="p-6 bg-primary-deep text-primary-foreground border-b border-white/10 shrink-0">
                <div className="flex items-center gap-2 text-gold">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-[10px] uppercase tracking-widest font-bold">Expediente Escolar</span>
                </div>
                <SheetTitle className="text-2xl font-black text-white mt-1">
                  {selectedStudent.full_name ?? "Expediente del Alumno"}
                </SheetTitle>
                <SheetDescription className="text-slate-300 text-xs mt-1">
                  Admisión, validación de requisitos físicos, módulos semanales y cobros.
                </SheetDescription>
              </SheetHeader>

              {/* Drawer Navigation Tabs */}
              <div className="px-6 border-b border-border/40 bg-muted/20 shrink-0">
                <Tabs value={activeTab} onValueChange={(tab) => { setActiveTab(tab); if (tab === "credentials" && selectedStudent) void loadStudentEmail(selectedStudent.user_id); }} className="w-full mt-2">
                  <TabsList className="grid w-full grid-cols-4 bg-muted/50 border border-border/40">
                    <TabsTrigger value="matricula" className="text-xs font-semibold">1. Inscripción y Datos</TabsTrigger>
                    <TabsTrigger value="academic" className="text-xs font-semibold" disabled={selectedStudent.verification_status === "pendiente"}>
                      2. Módulos Malla
                    </TabsTrigger>
                    <TabsTrigger value="payments" className="text-xs font-semibold" disabled={selectedStudent.verification_status === "pendiente"}>
                      3. Pagos COP
                    </TabsTrigger>
                    <TabsTrigger value="credentials" className="text-xs font-semibold" disabled={selectedStudent.verification_status === "pendiente"}>
                      4. Cuenta y Baja
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value={activeTab} className="mt-0" />
                </Tabs>
              </div>

              {/* Drawer Main Content Box */}
              <div className="flex-1 overflow-y-auto min-h-0 bg-background/50">
                <ScrollArea className="h-full">
                  <div className="p-6 space-y-6">

                    {/* TAB 1: BASE MATRICULA & REQUIREMENTS VALIDATOR */}
                    {activeTab === "matricula" && (
                      <div className="space-y-6">
                        
                        {/* Status badge */}
                        <div className="flex items-center justify-between bg-card border rounded-xl p-4 border-border/60">
                          <div>
                            <span className="text-[9px] uppercase tracking-wider text-muted-foreground block font-bold">Estatus de Solicitud</span>
                            <span className="text-sm font-bold text-foreground mt-0.5 block">
                              {selectedStudent.verification_status === "pendiente" ? "⚠️ Pendiente de Autorización" : "✓ Matriculado Oficial"}
                            </span>
                          </div>
                          {selectedStudent.verification_status === "pendiente" ? (
                            <Badge className="bg-orange-100 text-orange-800 border-orange-200">Revisión Requerida</Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Aprobado</Badge>
                          )}
                        </div>

                        {/* Program & Sede selection */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Datos Académicos Base</CardTitle>
                          </CardHeader>
                          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                <GraduationCap className="h-4 w-4 text-primary" />
                                Programa Académico *
                              </label>
                              <Select value={modalProgram} onValueChange={setModalProgram} disabled={isAdmin}>
                                <SelectTrigger className="w-full bg-card h-9 text-xs">
                                  <SelectValue placeholder="Seleccionar programa teológico" />
                                </SelectTrigger>
                                <SelectContent>
                                  {programs.map((p) => (
                                    <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                <MapPin className="h-4 w-4 text-primary" />
                                Sede de Inscripción *
                              </label>
                              <Select value={modalCampus} onValueChange={setModalCampus} disabled={isAdmin}>
                                <SelectTrigger className="w-full bg-card h-9 text-xs">
                                  <SelectValue placeholder="Seleccionar sede nacional" />
                                </SelectTrigger>
                                <SelectContent>
                                  {campuses.map((c) => (
                                    <SelectItem key={c.id} value={c.id} className="text-xs">{c.name}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Phone & Address card */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Información de Contacto</CardTitle>
                          </CardHeader>
                          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                              <Label htmlFor="modalPhone" className="text-xs font-bold flex items-center gap-1.5"><Phone className="h-4 w-4 text-primary" /> Teléfono</Label>
                              <Input id="modalPhone" value={modalPhone} onChange={(e) => setModalPhone(e.target.value)} placeholder="Ej: +57 301 000 0000" className="h-9 text-xs" disabled={isAdmin} />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="modalAddress" className="text-xs font-bold flex items-center gap-1.5"><Home className="h-4 w-4 text-primary" /> Dirección de Residencia</Label>
                              <Input id="modalAddress" value={modalAddress} onChange={(e) => setModalAddress(e.target.value)} placeholder="Ej: Calle 30 # 10-20" className="h-9 text-xs" disabled={isAdmin} />
                            </div>
                          </CardContent>
                        </Card>

                        {/* Scholarship / Financial Benefit Card */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <CreditCard className="h-4 w-4 text-primary" />
                              Beneficio Financiero Asignado
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            {!isAdmin && isFinance ? (
                              <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-1.5">
                                  <Label className="text-xs font-semibold">Tipo de Beca / Descuento</Label>
                                  <Select value={modalScholarship || "ninguno"} onValueChange={(v) => setModalScholarship(v === "ninguno" ? null : v)}>
                                    <SelectTrigger className="h-9 text-xs">
                                      <SelectValue placeholder="Seleccionar" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="ninguno" className="text-xs">Sin beneficio</SelectItem>
                                      {scholarships.map((s) => (
                                        <SelectItem key={s.id} value={s.id} className="text-xs">{s.name}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                                    {modalScholarship ? scholarships.find(s => s.id === modalScholarship)?.name : "Sin beneficio asignado"}
                                  </Badge>
                                </div>
                                <span className="text-[10px] text-muted-foreground mt-1 bg-muted p-2 rounded inline-block w-fit">
                                  * Estos valores solo pueden ser autorizados y modificados por el departamento de Finanzas.
                                </span>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Requirements checklist */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Documentación Entregada</CardTitle>
                          </CardHeader>
                          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="flex items-center gap-2 border rounded-lg p-2.5 bg-background cursor-pointer hover:border-slate-300">
                              <input type="checkbox" disabled={isAdmin} checked={modalCedula} onChange={(e) => setModalCedula(e.target.checked)} className="h-4 w-4 rounded text-primary" />
                              <div className="text-xs font-semibold">Fotocopia de Cédula</div>
                            </label>
                            <label className="flex items-center gap-2 border rounded-lg p-2.5 bg-background cursor-pointer hover:border-slate-300">
                              <input type="checkbox" disabled={isAdmin} checked={modalFoto} onChange={(e) => setModalFoto(e.target.checked)} className="h-4 w-4 rounded text-primary" />
                              <div className="text-xs font-semibold">Foto tamaño carnet</div>
                            </label>
                            <label className="flex items-center gap-2 border rounded-lg p-2.5 bg-background cursor-pointer hover:border-slate-300">
                              <input type="checkbox" disabled={isAdmin} checked={modalDiploma} onChange={(e) => setModalDiploma(e.target.checked)} className="h-4 w-4 rounded text-primary" />
                              <div className="text-xs font-semibold">Fotocopia diploma de bachiller</div>
                            </label>
                            <label className="flex items-center gap-2 border rounded-lg p-2.5 bg-background cursor-pointer hover:border-slate-300">
                              <input type="checkbox" disabled={isAdmin} checked={modalCarta} onChange={(e) => setModalCarta(e.target.checked)} className="h-4 w-4 rounded text-primary" />
                              <div className="text-xs font-semibold">Carta pastoral</div>
                            </label>
                          </CardContent>
                        </Card>

                        {/* Digital Documents Card */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <FileText className="h-4 w-4 text-primary" />
                              Expediente de Documentos Digitales
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                              
                              <SecretaryDocRow
                                label="Fotocopia de Cédula"
                                url={selectedStudent.doc_cedula_url}
                                uploading={uploadingDocSec === "cedula"}
                                onUpload={(file) => handleSecretaryUploadDoc("cedula", file)}
                                isAdmin={isAdmin}
                              />
                              
                              <SecretaryDocRow
                                label="Foto tamaño carnet"
                                url={selectedStudent.doc_foto_url}
                                uploading={uploadingDocSec === "foto"}
                                onUpload={(file) => handleSecretaryUploadDoc("foto", file)}
                                isAdmin={isAdmin}
                              />
                              
                              <SecretaryDocRow
                                label="Fotocopia Diploma de Bachiller"
                                url={selectedStudent.doc_diploma_url}
                                uploading={uploadingDocSec === "diploma"}
                                onUpload={(file) => handleSecretaryUploadDoc("diploma", file)}
                                isAdmin={isAdmin}
                              />
                              
                              <SecretaryDocRow
                                label="Carta Pastoral"
                                url={selectedStudent.doc_carta_url}
                                uploading={uploadingDocSec === "carta_pastoral"}
                                onUpload={(file) => handleSecretaryUploadDoc("carta_pastoral", file)}
                                isAdmin={isAdmin}
                              />

                            </div>
                          </CardContent>
                        </Card>

                        {/* Action buttons */}
                        {!isAdmin && (
                        <div className="flex flex-col sm:flex-row items-center gap-3 pt-4 border-t border-border">
                          <Button
                            onClick={handleSaveProfile}
                            disabled={updatingProfile}
                            className="w-full sm:w-auto bg-slate-800 hover:bg-slate-900 text-white font-bold gap-2 text-xs h-9 cursor-pointer"
                          >
                            {updatingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Guardar Expediente
                          </Button>
                          
                          {selectedStudent.verification_status === "pendiente" && (
                            <Button
                              onClick={handleAuthorizeStudent}
                              disabled={updatingProfile}
                              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2 text-xs h-9 cursor-pointer"
                            >
                              {updatingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckSquare className="h-3.5 w-3.5" />}
                              Autorizar Matrícula
                            </Button>
                          )}
                        </div>
                        )}

                      </div>
                    )}

                    {/* TAB 2: ACADEMIC MODULE SCHEDULER */}
                    {activeTab === "academic" && (
                      <div className="space-y-6">
                        
                        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-950/30 flex items-start gap-3">
                          <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-blue-900 dark:text-blue-200">Planificador de Semestres</p>
                            <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
                              Todos los módulos del programa teológico se pre-matriculan en estado <strong>Pendiente</strong>. Define cuál módulo tomará el estudiante este mes seleccionando <strong>Módulo del Mes</strong>.
                            </p>
                          </div>
                        </div>

                        {loadingEnrollments ? (
                          <div className="flex flex-col items-center justify-center py-12 gap-2">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <p className="text-xs text-muted-foreground">Cargando malla académica...</p>
                          </div>
                        ) : Object.keys(semestersData).length === 0 ? (
                          <p className="text-center py-8 text-xs text-muted-foreground">Sin materias asignadas. Guarda los datos base del programa primero.</p>
                        ) : (
                          <div className="space-y-6">
                            {Object.keys(semestersData).sort().map((semStr) => {
                              const sem = Number(semStr);
                              const subjects = semestersData[sem] ?? [];

                              return (
                                <div key={sem} className="space-y-3">
                                  <div className="flex items-center gap-2 border-b border-border/60 pb-1.5">
                                    <CalendarDays className="h-4 w-4 text-gold" />
                                    <h4 className="font-display font-bold text-sm text-primary">
                                      {semesterNames[sem] || `Semestre ${sem}`}
                                    </h4>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {subjects.map((e) => {
                                      const isCursando = e.academic_status === "cursando";
                                      const status = academicMeta[e.academic_status];
                                      const StatusIcon = status.icon;

                                      return (
                                        <div
                                          key={e.id}
                                          className={`rounded-lg border flex flex-col bg-card transition-all duration-300 ${
                                            isCursando 
                                              ? "border-blue-500 bg-blue-50/10 shadow-sm ring-1 ring-blue-500/20" 
                                              : "border-border/60 hover:border-muted-foreground/30"
                                          }`}
                                        >
                                          <div className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                          <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                              <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                {e.subject?.code}
                                              </span>
                                              <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[9px] font-semibold ${status.cls}`}>
                                                <StatusIcon className="h-2.5 w-2.5" />
                                                {status.label}
                                              </span>
                                            </div>
                                            <p className="font-semibold text-sm mt-1 text-foreground">
                                              {e.subject?.name}
                                            </p>
                                          </div>

                                          <div className="shrink-0 flex items-center gap-2 self-end sm:self-center">
                                            {!isAdmin && !isCursando && e.academic_status !== "aprobada" && (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                disabled={savingEnrollments}
                                                onClick={() => handleSetModuleOfMonth(e.id)}
                                                className="h-7 text-[10px] font-bold border-blue-200 text-blue-600 hover:bg-blue-50 cursor-pointer"
                                              >
                                                Módulo del Mes
                                              </Button>
                                            )}
                                            {isCursando && (
                                              <Badge className="bg-blue-600 text-white border-0 text-[9px] font-black h-6 uppercase tracking-wider">
                                                ★ Activo
                                              </Badge>
                                            )}
                                          </div>

                                          {isCursando && (
                                            <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-blue-200">
                                              <span className="text-xs font-semibold text-blue-800">
                                                Fallas Registradas (Automático): {studentAttendance.records.filter(r => r.subject_id === e.subject?.id && r.status === 'ausente').length} / 3
                                              </span>
                                              {!isAdmin && (
                                              <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleRegisterAbsence(e.id, e.subject?.id ?? "")}
                                                className="h-6 text-[10px] font-bold border-red-200 text-red-600 hover:bg-red-50 cursor-pointer px-2 hidden"
                                              >
                                                Registrar Falla
                                              </Button>
                                              )}
                                            </div>
                                          )}
                                          </div>
                                        {/* Attendance History Detail */}
                                        {studentAttendance.records.filter(r => r.subject_id === e.subject?.id).length > 0 && (
                                          <div className="px-3 pb-3 text-xs border-t border-border/50 pt-3 bg-muted/20">
                                            <p className="font-semibold text-muted-foreground mb-1.5 flex items-center gap-1"><CalendarDays className="h-3 w-3" /> Historial de Asistencia:</p>
                                            <div className="flex flex-wrap gap-2">
                                              {studentAttendance.records.filter(r => r.subject_id === e.subject?.id).sort((a,b) => new Date(a.attendance_sessions?.session_date).getTime() - new Date(b.attendance_sessions?.session_date).getTime()).map(record => (
                                                <Badge key={record.id} variant="outline" className={`text-[10px] py-0.5 px-1.5 font-medium border ${record.status === 'presente' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : record.status === 'ausente' ? 'bg-red-50 text-red-700 border-red-200 font-bold' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                                  {new Date(record.attendance_sessions?.session_date).toLocaleDateString("es-ES", {month: 'short', day: 'numeric'})}: {record.status.toUpperCase()}
                                                </Badge>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                      </div>
                    )}

                    {/* TAB 3: PAYMENTS & FINANCE CONTROL */}
                    {activeTab === "payments" && (
                      <div className="space-y-6">
                        
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30 flex items-start gap-3">
                          <CreditCard className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                          <div className="space-y-1 flex-1">
                            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Liberación y Cobro Mensual (COP)</p>
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-300 leading-relaxed">
                              Registra pagos directos de estudiantes en efectivo o transferencia para liberar de inmediato sus contenidos en la plataforma del alumno.
                            </p>
                          </div>
                          {/* Scholarship badge */}
                          {selectedStudent.scholarships && (
                            <div className="shrink-0 flex items-center gap-1.5 bg-amber-100 border border-amber-200 text-amber-800 rounded-lg px-2.5 py-1.5">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span className="text-[10px] font-bold">
                                {selectedStudent.scholarships.name}
                              </span>
                            </div>
                          )}
                        </div>

                        {loadingEnrollments ? (
                          <div className="flex flex-col items-center justify-center py-12 gap-2">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <p className="text-xs text-muted-foreground">Cargando aranceles...</p>
                          </div>
                        ) : enrollments.length === 0 ? (
                          <p className="text-center py-8 text-xs text-muted-foreground">Sin materias asignadas. Guarda los datos base del programa primero.</p>
                        ) : (
                          <div className="space-y-4">
                            <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Módulos del Programa y Estado de Pago</h4>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              {enrollments.map((e) => {
                                if (!e.subject) return null;
                                const isPagado = e.payment_status === "pagado";
                                const isCursando = e.academic_status === "cursando";
                                const status = paymentMeta[e.payment_status];

                                return (
                                  <div
                                    key={e.id}
                                    className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card ${
                                      isCursando ? "border-blue-300" : "border-border/60"
                                    }`}
                                  >
                                    <div>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`text-[9px] font-bold px-2 py-0.2 rounded border ${status.cls}`}>
                                          {status.label}
                                        </span>
                                        {isCursando && (
                                          <Badge variant="outline" className="text-[9px] border-blue-300 text-blue-600 bg-blue-50/20 font-bold">
                                            Módulo del Mes
                                          </Badge>
                                        )}
                                      </div>
                                      <p className="font-semibold text-sm mt-1 text-foreground">
                                        {e.subject.name}
                                      </p>
                                      <p className="text-xs text-muted-foreground font-mono mt-0.5">
                                         Valor base: {formatCOP(e.subject.unit_price)} COP
                                         {selectedStudent.scholarships && (
                                           <span className="ml-2 text-amber-600 font-bold">
                                             → Con beca: {formatCOP(
                                               selectedStudent.scholarships.discount_percentage > 0 
                                                ? e.subject.unit_price * (1 - selectedStudent.scholarships.discount_percentage / 100)
                                                : Math.max(0, e.subject.unit_price - selectedStudent.scholarships.discount_fixed)
                                             )} COP
                                           </span>
                                         )}
                                      </p>
                                    </div>

                                    <div className="shrink-0 self-end sm:self-center">
                                      {!isPagado ? (
                                        (!isAdmin && isFinance) ? (
                                          <Button
                                            size="sm"
                                            disabled={registeringPaymentId !== null}
                                            onClick={() => {
                                              setSelectedEnrollmentForPayment(e);
                                              setPaymentDialogOpen(true);
                                            }}
                                            className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                          >
                                            {registeringPaymentId === e.id ? (
                                              <>
                                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                                                Liberando...
                                              </>
                                            ) : (
                                              <>
                                                <Check className="h-3.5 w-3.5 mr-1" />
                                                Registrar Pago
                                              </>
                                            )}
                                          </Button>
                                        ) : (
                                          <Badge variant="outline" className="text-slate-500 border-slate-200">
                                            Pago Requerido
                                          </Badge>
                                        )
                                      ) : (
                                        <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                                          ✓ Liberada
                                        </Badge>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Payment/Discount Dialog */}
                            <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
                              <DialogContent className="sm:max-w-[425px] bg-card border-border">
                                <DialogHeader>
                                  <DialogTitle className="flex items-center gap-2">
                                    <CreditCard className="h-5 w-5 text-emerald-600" />
                                    Registrar Pago de Colegiatura
                                  </DialogTitle>
                                  <DialogDescription>
                                    Confirme el pago del estudiante para el módulo seleccionado y aplique becas si corresponde.
                                  </DialogDescription>
                                </DialogHeader>
                                
                                {selectedEnrollmentForPayment && selectedEnrollmentForPayment.subject && (
                                  <div className="grid gap-4 py-4">
                                    <div className="bg-muted/30 p-3 rounded-lg border border-border/50 text-sm">
                                      <p className="font-semibold">{selectedEnrollmentForPayment.subject.name}</p>
                                      <p className="text-muted-foreground">Valor Base: {formatCOP(selectedEnrollmentForPayment.subject.unit_price)} COP</p>
                                    </div>
                                    
                                    {selectedStudent.scholarships && (
                                      <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-sm flex justify-between items-center">
                                        <span className="font-semibold text-amber-800">Beneficio Aplicado:</span>
                                        <span className="font-bold text-amber-900">{selectedStudent.scholarships.name}</span>
                                      </div>
                                    )}

                                    <div className="pt-2 border-t border-border flex justify-between items-center">
                                      <span className="font-bold text-muted-foreground">Total a Cobrar:</span>
                                      <span className="font-black text-emerald-600 text-lg">
                                        {formatCOP(
                                          selectedStudent.scholarships 
                                            ? (selectedStudent.scholarships.discount_percentage > 0 
                                                ? selectedEnrollmentForPayment.subject.unit_price * (1 - selectedStudent.scholarships.discount_percentage / 100)
                                                : Math.max(0, selectedEnrollmentForPayment.subject.unit_price - selectedStudent.scholarships.discount_fixed))
                                            : selectedEnrollmentForPayment.subject.unit_price
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                )}
                                
                                <DialogFooter>
                                  <Button variant="outline" onClick={() => setPaymentDialogOpen(false)}>
                                    Cancelar
                                  </Button>
                                  <Button 
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                    onClick={handleRegisterDirectPayment}
                                    disabled={registeringPaymentId !== null}
                                  >
                                    {registeringPaymentId !== null ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                                    Confirmar Pago y Liberar
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>

                          </div>
                        )}

                      </div>
                    )}

                    {/* TAB 4: CREDENTIALS & ACCOUNT TERMINATION */}
                    {activeTab === "credentials" && (
                      <div className="space-y-6 animate-in fade-in duration-300">
                        
                        {/* Credentials Card */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <Lock className="h-4 w-4 text-gold" />
                              Credenciales de Acceso Oficiales
                            </CardTitle>
                            <CardDescription className="text-[11px]">
                              Utilice estos datos para habilitar el ingreso del alumno al Instituto Bíblico Latinoamericano.
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            
                            {/* Email / Username field */}
                            <div className="space-y-1.5">
                              <Label className="text-xs font-bold text-foreground">Usuario / Correo Electrónico (Supabase Auth)</Label>
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                  {loadingEmail ? (
                                    <div className="flex items-center gap-2 pl-9 h-9 bg-muted/30 rounded-md border border-input text-xs text-muted-foreground">
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      Cargando email real...
                                    </div>
                                  ) : (
                                    <Input 
                                      readOnly 
                                      value={studentEmail ?? "No disponible (ejecute la RPC en Supabase)"}
                                      className="pl-9 bg-muted/30 text-xs font-mono h-9" 
                                    />
                                  )}
                                </div>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  disabled={!studentEmail || loadingEmail}
                                  className="h-9 px-3 text-xs font-semibold cursor-pointer disabled:opacity-50"
                                  onClick={() => {
                                    if (!studentEmail) return;
                                    void navigator.clipboard.writeText(studentEmail);
                                    toast.success("Correo copiado al portapapeles");
                                  }}
                                >
                                  Copiar
                                </Button>
                              </div>
                              {!studentEmail && !loadingEmail && (
                                <p className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-1">
                                  <AlertTriangle className="h-3 w-3" />
                                  Aplique el SQL <code className="font-mono bg-muted px-1 rounded">get_student_email.sql</code> en Supabase para habilitar esta función.
                                </p>
                              )}
                            </div>

                            {/* Password field */}
                            <div className="space-y-1.5">
                              <Label className="text-xs font-bold text-foreground">Contraseña Temporal de Acceso</Label>
                              <div className="flex gap-2">
                                <div className="relative flex-1">
                                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                                  <Input 
                                    type={showPassword ? "text" : "password"}
                                    readOnly 
                                    value={
                                      selectedStudent.full_name 
                                        ? `IBL.2026.${selectedStudent.full_name.split(" ")[0]}` 
                                        : "IBL.2026.Estudiante"
                                    } 
                                    className="pl-9 bg-muted/30 text-xs font-mono tracking-wide h-9" 
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                                  >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  className="h-9 px-3 text-xs font-semibold cursor-pointer"
                                  onClick={() => {
                                    const pass = selectedStudent.full_name 
                                      ? `IBL.2026.${selectedStudent.full_name.split(" ")[0]}` 
                                      : "IBL.2026.Estudiante";
                                    void navigator.clipboard.writeText(pass);
                                    toast.success("Contraseña copiada al portapapeles");
                                  }}
                                >
                                  Copiar
                                </Button>
                              </div>
                              <p className="text-[10px] text-muted-foreground leading-normal mt-1">
                                * Nota: Se recomienda que el estudiante cambie esta contraseña temporal al iniciar sesión por primera vez.
                              </p>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Report & Printing Card */}
                        <Card className="border-border/60 bg-card">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <FileText className="h-4 w-4 text-gold" />
                              Reportes y Fichas Académicas
                            </CardTitle>
                            <CardDescription className="text-[11px]">
                              Genere el reporte de progreso individual o el comprobante oficial de matrícula para entregar al estudiante.
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="flex flex-col sm:flex-row gap-3">
                              <Button
                                variant="outline"
                                className="flex-1 text-xs font-bold gap-1.5 h-9 border-border/80 text-muted-foreground hover:text-foreground cursor-pointer"
                                onClick={() => exportIndividualReport(selectedStudent)}
                              >
                                <Download className="h-4 w-4" />
                                Descargar Ficha Académica (CSV)
                              </Button>
                              <Button
                                variant="default"
                                className="flex-1 text-xs font-bold gap-1.5 h-9 bg-gold-gradient text-gold-foreground shadow-gold cursor-pointer"
                                onClick={() => {
                                  toast.info("Generando vista de impresión oficial...");
                                  window.print();
                                }}
                              >
                                <FileText className="h-4 w-4" />
                                Imprimir Comprobante Oficial
                              </Button>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Danger Zone (Delete student) */}
                        {!isAdmin && (
                        <Card className="border-red-200/50 bg-red-50/5 dark:border-red-950 dark:bg-red-950/10">
                          <CardHeader className="py-4">
                            <CardTitle className="text-xs font-bold uppercase tracking-wider text-red-600 dark:text-red-400 flex items-center gap-1.5">
                              <AlertTriangle className="h-4 w-4" />
                              Zona de Peligro (Baja del Alumno)
                            </CardTitle>
                            <CardDescription className="text-[11px] text-red-700/80 dark:text-red-300/80">
                              Esta acción eliminará permanentemente la matrícula del estudiante, sus calificaciones, sus cobros registrados y su perfil en el Instituto.
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <Dialog open={deleteConfirmOpen} onOpenChange={(open) => {
                              setDeleteConfirmOpen(open);
                              if (!open) setConfirmDeleteName("");
                            }}>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="destructive" 
                                  className="w-full text-xs font-bold gap-1.5 h-9 bg-red-600 hover:bg-red-700 text-white cursor-pointer uppercase tracking-wide"
                                >
                                  Dar de Baja Permanentemente
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="bg-card border-border">
                                <DialogHeader>
                                  <DialogTitle className="font-display text-lg font-bold text-red-600 flex items-center gap-2">
                                    <AlertTriangle className="h-5 w-5" />
                                    Confirmar Baja de Estudiante
                                  </DialogTitle>
                                  <DialogDescription className="text-xs text-muted-foreground leading-normal">
                                    Esta acción eliminará permanentemente el expediente completo de <strong>{selectedStudent.full_name}</strong> en Supabase, incluyendo el histórico de pagos, notas y pre-matrículas. Esta operación es irreversible.
                                  </DialogDescription>
                                </DialogHeader>
                                
                                <div className="space-y-3 py-3 border-t border-b border-border my-2">
                                  <Label className="text-xs font-bold text-foreground">
                                    Para confirmar, escriba el nombre completo del estudiante tal como aparece abajo:
                                    <span className="block mt-1 font-mono font-bold text-primary text-xs bg-muted px-2 py-1 rounded">
                                      {selectedStudent.full_name}
                                    </span>
                                  </Label>
                                  <Input 
                                    value={confirmDeleteName}
                                    onChange={(e) => setConfirmDeleteName(e.target.value)}
                                    placeholder="Ingrese nombre del estudiante..."
                                    className="h-9 text-xs"
                                  />
                                </div>

                                <DialogFooter>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => setDeleteConfirmOpen(false)}
                                    className="text-xs h-9 cursor-pointer"
                                    type="button"
                                  >
                                    Cancelar
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    disabled={deleting || confirmDeleteName.trim().toLowerCase() !== (selectedStudent.full_name ?? "").trim().toLowerCase()}
                                    onClick={handleDeleteStudent}
                                    className="text-xs font-bold gap-1.5 h-9 bg-red-600 hover:bg-red-700 text-white cursor-pointer uppercase tracking-wider disabled:opacity-50"
                                  >
                                    {deleting ? (
                                      <>
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        Procesando Baja...
                                      </>
                                    ) : (
                                      "Confirmar Baja"
                                    )}
                                  </Button>
                                </DialogFooter>
                              </DialogContent>
                            </Dialog>
                          </CardContent>
                        </Card>
                        )}

                      </div>
                    )}

                  </div>
                </ScrollArea>
              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-border bg-muted/20 flex justify-end shrink-0">
                <Button variant="outline" size="sm" onClick={() => setSelectedStudent(null)} className="h-9 px-4 cursor-pointer text-xs">
                  Cerrar Expediente
                </Button>
              </div>

            </div>
          )}
        </SheetContent>
      </Sheet>

    </div>
  );
}

// Sub-component for Secretary Document Rows
function SecretaryDocRow({
  label,
  url,
  uploading,
  onUpload,
  isAdmin
}: {
  label: string;
  url: string | null;
  uploading: boolean;
  onUpload: (file: File) => void;
  isAdmin?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 border rounded-lg p-3 bg-muted/20 transition-all duration-300 ${
      url ? "border-emerald-100 bg-emerald-50/5" : "border-border/60"
    }`}>
      <div className="leading-tight flex-1">
        <p className="text-xs font-bold text-foreground">{label}</p>
        {url ? (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 mt-1.5 font-bold text-[9px] h-4.5 px-1.5">
            ✓ Subido
          </Badge>
        ) : (
          <Badge variant="secondary" className="mt-1.5 font-bold text-[9px] h-4.5 px-1.5 text-slate-400 border border-slate-200 bg-slate-50">
            Falta archivo
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {url && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 text-[10px] text-emerald-600 hover:text-emerald-700 border border-emerald-200 rounded-md px-2 py-1.5 font-bold hover:bg-emerald-50 bg-white shadow-sm h-8"
          >
            <Paperclip className="h-3 w-3" />
            Ver
          </a>
        )}

        {!isAdmin && (
        <label className={`inline-flex items-center justify-center gap-1 rounded-md border px-2 py-1.5 text-[10px] font-bold transition-all cursor-pointer bg-white shadow-sm h-8 ${
          uploading 
            ? "border-slate-200 text-slate-400 cursor-not-allowed" 
            : "border-primary-deep/20 hover:bg-primary/5 text-primary-deep"
        }`}>
          {uploading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Upload className="h-3 w-3" />
          )}
          {uploading ? "Subiendo..." : url ? "Reemplazar" : "Subir"}
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            disabled={uploading}
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUpload(e.target.files[0]);
              }
            }}
          />
        </label>
        )}
      </div>
    </div>
  );
}
