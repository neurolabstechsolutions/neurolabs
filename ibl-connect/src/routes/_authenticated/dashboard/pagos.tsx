import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Wallet, FileText, CreditCard, ArrowUpRight, DollarSign, AlertCircle, CheckCircle2, Loader2, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/dashboard/pagos")({
  component: PagosPage,
});

type Pendiente = {
  id: string; // enrollment id
  subject: { id: string; code: string; name: string; unit_price: number } | null;
};
type Payment = {
  id: string;
  concept: string;
  amount: number;
  method: string;
  status: string;
  paid_at: string;
};

const methods = [
  { value: "transferencia", label: "Transferencia bancaria" },
  { value: "tarjeta", label: "Tarjeta de crédito/débito" },
  { value: "efectivo", label: "Efectivo" },
  { value: "paypal", label: "PayPal" },
  { value: "zelle", label: "Zelle" },
  { value: "otro", label: "Otro" },
];

const formatCOP = (val: number) => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(val);
};

function PagosPage() {
  const { user } = useAuth();
  const [pendientes, setPendientes] = useState<Pendiente[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProgram, setHasProgram] = useState(true);
  const [enrollmentId, setEnrollmentId] = useState<string>("");
  const [method, setMethod] = useState<string>("transferencia");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data: profile } = await supabase.from("profiles").select("program_id").eq("user_id", user.id).maybeSingle();
    if (!profile?.program_id) { setHasProgram(false); setLoading(false); return; }
    setHasProgram(true);

    const [pendRes, payRes] = await Promise.all([
      supabase
        .from("enrollments")
        .select("id, subject:subjects(id, code, name, unit_price, sort_order)")
        .eq("user_id", user.id)
        .eq("payment_status", "pendiente"),
      supabase
        .from("payments")
        .select("id, concept, amount, method, status, paid_at")
        .eq("user_id", user.id)
        .order("paid_at", { ascending: false }),
    ]);
    const pend = ((pendRes.data as any) ?? []).sort((a: any, b: any) => (a.subject?.sort_order ?? 0) - (b.subject?.sort_order ?? 0));
    setPendientes(pend);
    setPayments((payRes.data as any) ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  const selected = useMemo(() => pendientes.find((p) => p.id === enrollmentId), [pendientes, enrollmentId]);

  async function pagar() {
    if (!user) return;
    if (!selected?.subject) return toast.error("Selecciona una materia");
    setSubmitting(true);
    const { error } = await supabase.from("payments").insert({
      user_id: user.id,
      subject_id: selected.subject.id,
      concept: `Pago módulo: ${selected.subject.name}`,
      amount: selected.subject.unit_price,
      method: method as any,
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Pago reportado. Finanzas lo verificará pronto.");
    setEnrollmentId("");
    void load();
  }

  function descargarRecibo(p: Payment) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Recibo ${p.id.slice(0, 8)}</title>
<style>body{font-family:Georgia,serif;padding:40px;color:#1a2647}h1{color:#1e3a8a;border-bottom:3px solid #c9a84c;padding-bottom:8px}
.box{margin-top:24px;border:1px solid #ddd;border-radius:8px;padding:24px}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #eee}
.tot{font-weight:700;font-size:1.2em;color:#1e3a8a}small{color:#666}</style></head><body>
<h1>Instituto Bíblico Latinoamericano</h1><p><small>Comprobante de transacción</small></p>
<div class="box">
<div class="row"><span>Referencia N°</span><span>${p.id}</span></div>
<div class="row"><span>Fecha</span><span>${new Date(p.paid_at).toLocaleString("es-CO")}</span></div>
<div class="row"><span>Estudiante</span><span>${(user?.user_metadata?.full_name as string) ?? user?.email ?? ""}</span></div>
<div class="row"><span>Concepto</span><span>${p.concept}</span></div>
<div class="row"><span>Método</span><span>${p.method}</span></div>
<div class="row"><span>Estado</span><span>${p.status === 'completed' ? 'Aprobado' : p.status === 'pending' ? 'En Revisión' : 'Rechazado'}</span></div>
<div class="row tot"><span>Total pagado</span><span>${formatCOP(p.amount)}</span></div>
</div>
<p style="margin-top:30px;text-align:center;color:#666"><small>Este documento es de carácter informativo.</small></p>
<script>window.onload=()=>window.print()</script></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  }

  if (loading) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
    </div>
  );

  if (!hasProgram) {
    return (
      <Card className="border-border/60 max-w-xl mx-auto mt-10">
        <CardHeader>
          <CardTitle>Aún no has elegido un programa</CardTitle>
          <CardDescription>Selecciona un programa en el resumen para ver tu estado de cuenta.</CardDescription>
        </CardHeader>
        <CardContent><Button asChild className="bg-blue-600 hover:bg-blue-700 text-white"><Link to="/dashboard">Ir al resumen</Link></Button></CardContent>
      </Card>
    );
  }

  const totalPagado = payments.filter(p => p.status === 'completed').reduce((s, p) => s + Number(p.amount), 0);
  const totalPendiente = pendientes.reduce((s, p) => s + Number(p.subject?.unit_price ?? 0), 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-300 max-w-6xl">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-3xl font-extrabold text-[#0A192F] tracking-tight">Estado de Cuenta</h1>
        <p className="mt-2 text-slate-500">Realiza pagos pendientes, reporta transferencias y descarga tus comprobantes.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Total Pagado Aprobado</p>
          <p className="text-3xl font-black text-emerald-600">{formatCOP(totalPagado)}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 shadow-sm flex flex-col justify-center">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600 mb-1">Deuda Pendiente</p>
          <p className="text-3xl font-black text-red-600">{formatCOP(totalPendiente)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">Módulos en Mora</p>
            <p className="text-3xl font-black text-[#0A192F]">{pendientes.length}</p>
          </div>
          <div className="h-12 w-12 bg-blue-50 rounded-full flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr,1.2fr]">
        
        {/* Left Column: Accounts and History */}
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-800">Cuentas Autorizadas</h3>
            </div>
            <div className="p-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
                <div className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
                    <span className="text-xl">🏦</span>
                  </div>
                  <h4 className="font-bold text-slate-800 mb-1">Bancolombia</h4>
                  <p className="text-sm text-slate-500 mb-3">Ahorros</p>
                  <p className="font-mono font-bold text-blue-700 text-lg tracking-wide mb-1">123-456789-00</p>
                  <p className="text-xs text-slate-400">NIT: 900.123.456-7</p>
                </div>
                <div className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="h-10 w-10 bg-purple-50 rounded-xl flex items-center justify-center mb-4">
                    <span className="text-xl">📱</span>
                  </div>
                  <h4 className="font-bold text-slate-800 mb-1">Nequi / Daviplata</h4>
                  <p className="text-sm text-slate-500 mb-3">Celular</p>
                  <p className="font-mono font-bold text-purple-700 text-lg tracking-wide mb-1">300 000 0000</p>
                  <p className="text-xs text-slate-400">A nombre de: IBL</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="font-bold text-slate-800">Historial de Reportes</h3>
            </div>
            <div className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Concepto</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Soporte</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-sm text-slate-500">Aún no hay pagos reportados.</TableCell></TableRow>
                  )}
                  {payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">{new Date(p.paid_at).toLocaleDateString("es-CO")}</TableCell>
                      <TableCell className="font-semibold text-slate-700">{p.concept}</TableCell>
                      <TableCell className="font-bold">{formatCOP(p.amount)}</TableCell>
                      <TableCell>
                        {p.status === 'completed' && <span className="bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Aprobado</span>}
                        {p.status === 'pending' && <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Revisión</span>}
                        {p.status === 'failed' && <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Rechazado</span>}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-blue-600 hover:bg-blue-50" onClick={() => descargarRecibo(p)} title="Descargar comprobante">
                          <FileText className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        {/* Right Column: Report Payment Form */}
        <div>
          <div className="bg-[#0A192F] rounded-3xl p-1 shadow-xl sticky top-6">
            <div className="bg-white rounded-[22px] p-6 sm:p-8 h-full">
              <div className="mb-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 mb-4">
                  <ArrowUpRight className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-800">Reportar Pago</h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Selecciona la materia, adjunta tu comprobante de transferencia y repórtalo al área financiera.
                </p>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-700 uppercase tracking-wide">1. ¿Qué módulo pagaste?</Label>
                  <Select value={enrollmentId} onValueChange={setEnrollmentId}>
                    <SelectTrigger className="w-full h-12 border-slate-200 bg-slate-50 rounded-xl text-slate-700 font-medium focus:ring-blue-500/20">
                      <SelectValue placeholder={pendientes.length ? "Selecciona el módulo..." : "Estás al día, no hay deudas"} />
                    </SelectTrigger>
                    <SelectContent>
                      {pendientes.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="font-medium">
                          {p.subject?.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selected && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 flex justify-between items-center">
                    <span className="text-blue-800 font-semibold text-sm">Valor de la cuota</span>
                    <span className="text-xl font-black text-blue-900">{formatCOP(selected.subject?.unit_price ?? 0)}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-700 uppercase tracking-wide">2. Método de Pago</Label>
                  <Select value={method} onValueChange={setMethod}>
                    <SelectTrigger className="w-full h-12 border-slate-200 bg-slate-50 rounded-xl text-slate-700 font-medium focus:ring-blue-500/20">
                      <SelectValue placeholder="Selecciona cómo pagaste" />
                    </SelectTrigger>
                    <SelectContent>
                      {methods.map((m) => <SelectItem key={m.value} value={m.value} className="font-medium">{m.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold text-slate-700 uppercase tracking-wide">3. Comprobante (PDF o Imagen)</Label>
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-200 border-dashed rounded-xl cursor-pointer bg-slate-50 hover:bg-slate-100/50 hover:border-blue-300 transition-colors group">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <FileText className="w-8 h-8 text-slate-400 group-hover:text-blue-500 transition-colors mb-2" />
                      <p className="mb-1 text-sm text-slate-600 font-medium">
                        <span className="text-blue-600">Haz clic para subir</span> o arrastra
                      </p>
                      <p className="text-[10px] text-slate-400 font-medium">PDF, JPG o PNG (Máx 5MB)</p>
                    </div>
                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp" />
                  </label>
                </div>

                <Button
                  onClick={pagar}
                  disabled={submitting || !enrollmentId}
                  className="w-full h-14 rounded-xl bg-[#0A192F] hover:bg-blue-900 text-white font-bold text-base shadow-lg shadow-blue-900/20 transition-all active:scale-[0.98]"
                >
                  {submitting ? (
                    <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> Registrando...</>
                  ) : (
                    "Enviar Reporte de Pago"
                  )}
                </Button>
                
                <p className="text-[10px] text-center text-slate-400 px-4 font-medium">
                  🔒 El área de finanzas validará la transacción en las próximas 24 horas hábiles.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
