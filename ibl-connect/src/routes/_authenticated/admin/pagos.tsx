import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { 
  CreditCard, DollarSign, TrendingUp, ArrowUpRight, Download,
  Filter, Search, CheckCircle2, XCircle, Clock, FileText, Loader2,
  ShieldCheck, Users, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/pagos")({
  component: AdminFinanzas,
});

const formatCOP = (val: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);

type Payment = {
  id: string;
  created_at: string;
  amount: number;
  method: string;
  status: string;
  concept: string;
  user_id: string;
  subject_id: string | null;
  student_name?: string;
  subject_name?: string;
};

type EnrollmentDebt = {
  id: string;
  user_id: string;
  subject_id: string;
  payment_status: string;
  academic_status: string;
  student_name?: string;
  subject_name?: string;
  unit_price?: number;
};

function AdminFinanzas() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [debts, setDebts] = useState<EnrollmentDebt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [approvingId, setApprovingId] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);
    
    // Load payments with student and subject info
    const { data: paymentsRaw, error: pErr } = await supabase
      .from("payments")
      .select("id, created_at, amount, method, status, concept, user_id, subject_id")
      .order("created_at", { ascending: false });

    if (pErr) { toast.error("Error cargando pagos: " + pErr.message); }

    // Load pending enrollments (debts)
    const { data: debtsRaw, error: dErr } = await supabase
      .from("enrollments")
      .select("id, user_id, subject_id, payment_status, academic_status")
      .eq("payment_status", "pendiente");

    if (dErr) toast.error("Error cargando cartera: " + dErr.message);

    // Enrich with profiles and subjects
    const allUserIds = Array.from(new Set([
      ...(paymentsRaw || []).map(p => p.user_id),
      ...(debtsRaw || []).map(d => d.user_id),
    ]));
    const allSubjectIds = Array.from(new Set([
      ...(paymentsRaw || []).filter(p => p.subject_id).map(p => p.subject_id!),
      ...(debtsRaw || []).map(d => d.subject_id),
    ]));

    const [profilesRes, subjectsRes] = await Promise.all([
      allUserIds.length > 0 ? supabase.from("profiles").select("user_id, full_name").in("user_id", allUserIds) : Promise.resolve({ data: [] }),
      allSubjectIds.length > 0 ? supabase.from("subjects").select("id, name, unit_price").in("id", allSubjectIds) : Promise.resolve({ data: [] }),
    ]);

    const profMap: Record<string, string> = {};
    (profilesRes.data || []).forEach((p: any) => { profMap[p.user_id] = p.full_name || "Sin nombre"; });
    const subjMap: Record<string, { name: string; unit_price: number }> = {};
    (subjectsRes.data || []).forEach((s: any) => { subjMap[s.id] = { name: s.name, unit_price: s.unit_price }; });

    setPayments((paymentsRaw || []).map(p => ({
      ...p,
      student_name: profMap[p.user_id] || "Desconocido",
      subject_name: p.subject_id ? (subjMap[p.subject_id]?.name || "Módulo") : "General",
    })));

    setDebts((debtsRaw || []).map(d => ({
      ...d,
      student_name: profMap[d.user_id] || "Desconocido",
      subject_name: subjMap[d.subject_id]?.name || "Módulo",
      unit_price: subjMap[d.subject_id]?.unit_price || 0,
    })));

    setLoading(false);
  }

  useEffect(() => { void loadData(); }, []);

  async function approvePayment(paymentId: string, userId: string, subjectId: string | null) {
    setApprovingId(paymentId);
    // Update payment status to completed
    const { error: pErr } = await supabase.from("payments").update({ status: "completed" }).eq("id", paymentId);
    if (pErr) { toast.error(pErr.message); setApprovingId(null); return; }
    
    // Unlock enrollment if subject linked
    if (subjectId) {
      await supabase.from("enrollments")
        .update({ payment_status: "pagado" })
        .eq("user_id", userId)
        .eq("subject_id", subjectId);
    }
    toast.success("✅ Pago aprobado y módulo liberado.");
    setApprovingId(null);
    void loadData();
  }

  async function rejectPayment(paymentId: string) {
    setApprovingId(paymentId);
    const { error } = await supabase.from("payments").update({ status: "failed" }).eq("id", paymentId);
    if (error) toast.error(error.message);
    else toast.error("Pago rechazado.");
    setApprovingId(null);
    void loadData();
  }

  // Stats
  const stats = useMemo(() => {
    const completed = payments.filter(p => p.status === "completed");
    const pending = payments.filter(p => p.status === "pending");
    const totalRecaudado = completed.reduce((acc, p) => acc + (p.amount || 0), 0);
    const totalPendiente = pending.reduce((acc, p) => acc + (p.amount || 0), 0);
    return { totalRecaudado, totalPendiente, completedCount: completed.length, pendingCount: pending.length };
  }, [payments]);

  // Monthly chart data
  const chartData = useMemo(() => {
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const byMonth: Record<number, number> = {};
    payments.filter(p => p.status === "completed").forEach(p => {
      const m = new Date(p.created_at).getMonth();
      byMonth[m] = (byMonth[m] || 0) + (p.amount || 0);
    });
    return months.map((name, i) => ({ name, total: byMonth[i] || 0 }));
  }, [payments]);

  // Filter payments
  const filteredPayments = useMemo(() => {
    let list = payments;
    if (filterStatus !== "all") list = list.filter(p => p.status === filterStatus);
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(p =>
        p.student_name?.toLowerCase().includes(q) ||
        p.subject_name?.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
      );
    }
    return list;
  }, [payments, searchTerm, filterStatus]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed": return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Aprobado</Badge>;
      case "pending": return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20"><Clock className="w-3 h-3 mr-1" /> En Revisión</Badge>;
      case "failed": return <Badge className="bg-red-500/15 text-red-600 border-red-500/20"><XCircle className="w-3 h-3 mr-1" /> Rechazado</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const methodLabel: Record<string, string> = {
    transferencia: "Transferencia Bancaria",
    tarjeta: "Tarjeta Crédito/Débito",
    efectivo: "Efectivo",
    paypal: "PayPal",
    zelle: "Zelle",
    nequi: "Nequi",
    daviplata: "Daviplata",
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-[#0A192F] dark:text-white flex items-center gap-2">
            <DollarSign className="h-8 w-8 text-[#D4AF37]" />
            Finanzas y Tesorería
          </h2>
          <p className="text-muted-foreground mt-1">Control de pagos, recaudos reales y cartera de estudiantes.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={loadData} disabled={loading} className="border-slate-200 shadow-sm gap-2">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Actualizar
          </Button>
          <Button className="bg-[#0A192F] text-white hover:bg-[#0A192F]/90 shadow-md gap-2">
            <Download className="h-4 w-4" /> Exportar
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Recaudado</CardTitle>
            <div className="p-2 bg-emerald-100 rounded-lg"><DollarSign className="h-4 w-4 text-emerald-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : formatCOP(stats.totalRecaudado)}</div>
            <p className="text-xs text-emerald-600 flex items-center font-medium mt-1">
              <ArrowUpRight className="h-3 w-3 mr-1" /> {stats.completedCount} pagos aprobados
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Por Verificar</CardTitle>
            <div className="p-2 bg-amber-100 rounded-lg"><Clock className="h-4 w-4 text-amber-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : formatCOP(stats.totalPendiente)}</div>
            <p className="text-xs text-amber-600 flex items-center font-medium mt-1">
              {stats.pendingCount} reportes en espera
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Cartera Pendiente</CardTitle>
            <div className="p-2 bg-red-100 rounded-lg"><Users className="h-4 w-4 text-red-600" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : debts.length}</div>
            <p className="text-xs text-red-600 font-medium mt-1">Estudiantes sin pago registrado</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/60 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Total Transacciones</CardTitle>
            <div className="p-2 bg-[#D4AF37]/20 rounded-lg"><TrendingUp className="h-4 w-4 text-[#b5952f]" /></div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : payments.length}</div>
            <p className="text-xs text-slate-500 mt-1">Registradas en el sistema</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="pending" className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-900/50 p-1">
          <TabsTrigger value="pending" className="rounded-md gap-2">
            <Clock className="h-3.5 w-3.5" /> Por Verificar
            {stats.pendingCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">{stats.pendingCount}</span>
            )}
          </TabsTrigger>
          <TabsTrigger value="overview" className="rounded-md">Resumen General</TabsTrigger>
          <TabsTrigger value="transactions" className="rounded-md">Historial Completo</TabsTrigger>
          <TabsTrigger value="debtors" className="rounded-md">Cartera Pendiente</TabsTrigger>
        </TabsList>

        {/* TAB: PENDING VERIFICATION */}
        <TabsContent value="pending" className="space-y-4">
          <Card className="border-slate-200/60 shadow-sm">
            <CardHeader>
              <CardTitle>Pagos Reportados — Pendientes de Verificación</CardTitle>
              <CardDescription>El estudiante reportó su pago. Verifícalo y aprueba o rechaza para liberar el módulo.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Cargando reportes...</p>
                </div>
              ) : payments.filter(p => p.status === "pending").length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                  <p className="font-semibold text-slate-600">¡Todo al día! No hay pagos pendientes de verificación.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.filter(p => p.status === "pending").map(p => (
                    <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-amber-50 border border-amber-200 rounded-xl p-4">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
                          <Clock className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{p.student_name}</p>
                          <p className="text-xs text-slate-500">{p.subject_name} · {methodLabel[p.method] || p.method}</p>
                          <p className="text-xs text-slate-400">{new Date(p.created_at).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className="text-lg font-black text-slate-800">{formatCOP(p.amount)}</span>
                        <Button
                          size="sm"
                          disabled={approvingId === p.id}
                          onClick={() => approvePayment(p.id, p.user_id, p.subject_id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs"
                        >
                          {approvingId === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />}
                          Aprobar y Liberar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={approvingId === p.id}
                          onClick={() => rejectPayment(p.id)}
                          className="border-red-300 text-red-600 hover:bg-red-50 text-xs"
                        >
                          Rechazar
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 border-slate-200/60 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg text-[#0A192F]">Flujo de Ingresos (Año en Curso)</CardTitle>
                <CardDescription>Total de pagos aprobados por mes (datos reales)</CardDescription>
              </CardHeader>
              <CardContent className="pl-2">
                <div className="h-[300px] w-full">
                  {loading ? (
                    <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                        <Tooltip
                          cursor={{ fill: "#f1f5f9" }}
                          contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)" }}
                          formatter={(v: number) => [formatCOP(v), "Recaudado"]}
                        />
                        <Bar dataKey="total" fill="#0A192F" radius={[4, 4, 0, 0]} maxBarSize={50} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-3 border-slate-200/60 shadow-sm flex flex-col">
              <CardHeader>
                <CardTitle className="text-lg text-[#0A192F]">Últimos Pagos Aprobados</CardTitle>
                <CardDescription>Datos reales del sistema</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 overflow-auto">
                {loading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
                ) : (
                  <div className="space-y-4">
                    {payments.filter(p => p.status === "completed").slice(0, 6).map(p => (
                      <div key={p.id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-full bg-emerald-100 text-emerald-600">
                            <DollarSign className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold leading-none">{p.student_name}</p>
                            <p className="text-xs text-muted-foreground mt-1">{p.subject_name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold">{formatCOP(p.amount)}</p>
                          <p className="text-xs text-muted-foreground mt-1">{new Date(p.created_at).toLocaleDateString("es-CO")}</p>
                        </div>
                      </div>
                    ))}
                    {payments.filter(p => p.status === "completed").length === 0 && (
                      <p className="text-sm text-slate-500 italic text-center py-4">Sin pagos aprobados aún.</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB: FULL TRANSACTION HISTORY */}
        <TabsContent value="transactions" className="space-y-4">
          <Card className="border-slate-200/60 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                  <CardTitle>Historial Completo</CardTitle>
                  <CardDescription>Todos los pagos registrados en el sistema (datos reales).</CardDescription>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto">
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-36 bg-slate-50 border-slate-200 text-xs">
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="completed">Aprobados</SelectItem>
                      <SelectItem value="pending">En Revisión</SelectItem>
                      <SelectItem value="failed">Rechazados</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="relative flex-1 md:w-64">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Buscar estudiante o módulo..."
                      className="pl-9 bg-slate-50 border-slate-200"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Button variant="outline" size="icon" className="shrink-0 border-slate-200">
                    <Filter className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : (
                <div className="rounded-md border border-slate-200 overflow-hidden">
                  <Table>
                    <TableHeader className="bg-slate-50">
                      <TableRow>
                        <TableHead className="font-semibold">Estudiante</TableHead>
                        <TableHead className="font-semibold">Módulo</TableHead>
                        <TableHead className="font-semibold">Método</TableHead>
                        <TableHead className="font-semibold">Fecha</TableHead>
                        <TableHead className="font-semibold">Estado</TableHead>
                        <TableHead className="text-right font-semibold">Monto</TableHead>
                        <TableHead className="w-[80px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPayments.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-slate-500">No se encontraron transacciones.</TableCell>
                        </TableRow>
                      ) : filteredPayments.map(p => (
                        <TableRow key={p.id} className="hover:bg-slate-50/50">
                          <TableCell className="font-semibold text-[#0A192F]">{p.student_name}</TableCell>
                          <TableCell className="text-slate-600">{p.subject_name}</TableCell>
                          <TableCell className="text-slate-500 text-xs">{methodLabel[p.method] || p.method}</TableCell>
                          <TableCell className="text-slate-500 text-xs">{new Date(p.created_at).toLocaleDateString("es-CO")}</TableCell>
                          <TableCell>{getStatusBadge(p.status)}</TableCell>
                          <TableCell className="text-right font-bold">{formatCOP(p.amount)}</TableCell>
                          <TableCell>
                            {p.status === "pending" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={approvingId === p.id}
                                onClick={() => approvePayment(p.id, p.user_id, p.subject_id)}
                                className="text-emerald-600 hover:bg-emerald-50 text-xs h-7 px-2"
                              >
                                Aprobar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB: DEBTORS / CARTERA */}
        <TabsContent value="debtors" className="space-y-4">
          <Card className="border-slate-200/60 shadow-sm">
            <CardHeader>
              <CardTitle>Cartera Pendiente de Cobro</CardTitle>
              <CardDescription>Estudiantes con matrícula activa pero sin pago registrado.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12 gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : debts.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed">
                  <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
                  <p className="font-semibold text-slate-600">¡Sin cartera pendiente! Todos los estudiantes están al día.</p>
                </div>
              ) : (
                <Accordion type="single" collapsible className="w-full space-y-4">
                  {Object.entries(
                    debts.reduce((acc, d) => {
                      if (!acc[d.user_id]) acc[d.user_id] = { name: d.student_name, debts: [] };
                      acc[d.user_id].debts.push(d);
                      return acc;
                    }, {} as Record<string, { name: string, debts: EnrollmentDebt[] }>)
                  ).map(([userId, { name, debts: userDebts }]) => {
                    const totalDebt = userDebts.reduce((sum, d) => sum + (d.unit_price || 0), 0);
                    return (
                      <AccordionItem key={userId} value={userId} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <AccordionTrigger className="px-5 py-4 hover:no-underline hover:bg-slate-50 transition-colors">
                          <div className="flex flex-1 items-center justify-between pr-4">
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                                <Users className="h-5 w-5 text-slate-600" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-slate-800">{name}</p>
                                <p className="text-xs text-slate-500">{userDebts.length} {userDebts.length === 1 ? 'módulo' : 'módulos'} pendiente(s)</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-red-600">{formatCOP(totalDebt)}</p>
                              <p className="text-xs text-red-400">Total en mora</p>
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="bg-slate-50 border-t border-slate-100 px-5 py-4">
                          <div className="space-y-3">
                            {userDebts.map(d => (
                              <div key={d.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-3">
                                <div>
                                  <p className="font-semibold text-slate-800 text-sm">{d.subject_name}</p>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block ${d.academic_status === "cursando" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                                    Estado: {d.academic_status}
                                  </span>
                                </div>
                                <span className="font-bold text-slate-700 text-sm">{formatCOP(d.unit_price || 0)}</span>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 pt-4 border-t border-slate-200 flex justify-end">
                            <Button variant="outline" size="sm" className="gap-2 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700">
                              <Clock className="h-3 w-3" /> Enviar Recordatorio de Pago
                            </Button>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
