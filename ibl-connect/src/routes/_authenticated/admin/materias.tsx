import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRoles } from "@/hooks/useRoles";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/materias")({
  component: MateriasAdmin,
});

type Program = { id: string; name: string; price: number; schedule_type: string };
type Subject = {
  id: string;
  code: string;
  name: string;
  program_id: string;
  duration_months: number;
  credits: number;
  weekly_hours: number;
  module_month: number | null;
  sort_order: number;
};
type Scholarship = {
  id: string;
  name: string;
  discount_percentage: number;
  discount_fixed: number;
};

function MateriasAdmin() {
  const { isAdmin, isFinance } = useRoles();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [filterProgram, setFilterProgram] = useState<string>("__all__");
  const [draft, setDraft] = useState<Record<string, Partial<Subject>>>({});
  const [draftProgram, setDraftProgram] = useState<Record<string, Partial<Program>>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingProgId, setSavingProgId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // New scholarship form
  const [newScholarshipName, setNewScholarshipName] = useState("");
  const [newScholarshipType, setNewScholarshipType] = useState<"percentage" | "fixed">("percentage");
  const [newScholarshipValue, setNewScholarshipValue] = useState(0);

  async function load() {
    setLoading(true);
    const sb = supabase as any;
    const [prog, subj, schol] = await Promise.all([
      sb.from("programs").select("id, name, price, schedule_type").order("name"),
      sb
        .from("subjects")
        .select("id, code, name, program_id, duration_months, credits, weekly_hours, module_month, sort_order")
        .order("program_id")
        .order("sort_order"),
      sb.from("scholarships").select("*").order("created_at")
    ]);

    if (prog.error) {
      console.error("Error loading programs:", prog.error);
      toast.error("Error cargando programas: " + prog.error.message);
    }
    if (subj.error) {
      console.error("Error loading subjects:", subj.error);
      toast.error("Error cargando materias: " + subj.error.message);
    }
    if (schol.error) {
      console.error("Error loading scholarships:", schol.error);
      toast.error("Error cargando becas: " + schol.error.message);
    }

    setPrograms(prog.data ?? []);
    setSubjects(subj.data ?? []);
    setScholarships(schol.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered =
    filterProgram === "__all__"
      ? subjects
      : subjects.filter((s) => s.program_id === filterProgram);

  function updateDraft(id: string, patch: Partial<Subject>) {
    setDraft((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  }

  function updateProgramDraft(id: string, patch: Partial<Program>) {
    setDraftProgram((d) => ({ ...d, [id]: { ...d[id], ...patch } }));
  }

  async function save(s: Subject) {
    const patch = draft[s.id];
    if (!patch) return;
    setSavingId(s.id);
    const { error } = await (supabase as any).from("subjects").update(patch).eq("id", s.id);
    setSavingId(null);
    if (error) return toast.error(error.message);
    toast.success("Materia actualizada");
    setDraft((d) => {
      const { [s.id]: _, ...rest } = d;
      return rest;
    });
    load();
  }

  async function saveProgram(p: Program) {
    const patch = draftProgram[p.id];
    if (!patch) return;
    setSavingProgId(p.id);
    const { error } = await (supabase as any).from("programs").update(patch).eq("id", p.id);
    setSavingProgId(null);
    if (error) return toast.error(error.message);
    toast.success("Programa actualizado");
    setDraftProgram((d) => {
      const { [p.id]: _, ...rest } = d;
      return rest;
    });
    load();
  }

  async function createScholarship() {
    if (!newScholarshipName) return toast.error("El nombre es requerido");
    const payload = {
      name: newScholarshipName,
      discount_percentage: newScholarshipType === "percentage" ? newScholarshipValue : 0,
      discount_fixed: newScholarshipType === "fixed" ? newScholarshipValue : 0,
    };
    const { error } = await (supabase as any).from("scholarships").insert([payload]);
    if (error) return toast.error(error.message);
    toast.success("Beca creada");
    setNewScholarshipName("");
    setNewScholarshipValue(0);
    load();
  }

  async function deleteScholarship(id: string) {
    if (!confirm("¿Eliminar beca? Los estudiantes con esta beca asignada podrían tener problemas de cálculo si se elimina.")) return;
    const { error } = await (supabase as any).from("scholarships").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Beca eliminada");
    load();
  }

  const programName = (id: string) => programs.find((p) => p.id === id)?.name ?? "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">Materias y módulos</h1>
          <p className="text-sm text-muted-foreground">
            Cada materia es un módulo mensual. Define el mes, valor, créditos e intensidad horaria.
          </p>
        </div>
        <Select value={filterProgram} onValueChange={setFilterProgram}>
          <SelectTrigger className="w-[260px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Todos los programas</SelectItem>
            {programs.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue="materias" className="space-y-4">
        <TabsList>
          {(isAdmin || isFinance) && <TabsTrigger value="programas">Programas</TabsTrigger>}
          <TabsTrigger value="materias">Malla Curricular</TabsTrigger>
          {(isAdmin || isFinance) && <TabsTrigger value="becas">Becas y Beneficios</TabsTrigger>}
        </TabsList>

        {(isAdmin || isFinance) && (
          <TabsContent value="programas">
          <Card>
            <CardHeader>
              <CardTitle>Programas Académicos</CardTitle>
              <CardDescription>Configura el precio total y la jornada de cada programa.</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Cargando...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Programa</TableHead>
                      <TableHead className="w-48">Precio Total (COP)</TableHead>
                      <TableHead className="w-48">Jornada</TableHead>
                      <TableHead className="text-right">Acción</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {programs.map((p) => {
                      const d = draftProgram[p.id] ?? {};
                      const changed = Object.keys(d).length > 0;
                      const v = { ...p, ...d };
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              min={0}
                              value={v.price ?? 0}
                              disabled={isAdmin || !isFinance}
                              onChange={(e) => updateProgramDraft(p.id, { price: Number(e.target.value) })}
                              className="h-8"
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={v.schedule_type}
                              disabled={isAdmin || !isFinance}
                              onValueChange={(val) => updateProgramDraft(p.id, { schedule_type: val })}
                            >
                              <SelectTrigger className="h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="diurna">Diurna</SelectItem>
                                <SelectItem value="nocturna">Nocturna</SelectItem>
                                <SelectItem value="ambas">Ambas</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            {!isAdmin && (
                            <Button
                              size="sm"
                              disabled={!changed || savingProgId === p.id}
                              onClick={() => saveProgram(p)}
                            >
                              <Save className="h-4 w-4 mr-2" />
                              {savingProgId === p.id ? "..." : "Guardar"}
                            </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        )}

        <TabsContent value="materias">
          <Card>
        <CardHeader>
          <CardTitle>
            <BookOpen className="mr-2 inline h-5 w-5" /> {filtered.length} materias
          </CardTitle>
          <CardDescription>Cambios se guardan por fila.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Cargando...</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Programa</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead>Materia</TableHead>
                    <TableHead className="w-24">Mes</TableHead>
                    <TableHead className="w-32">Duración (Meses)</TableHead>
                    <TableHead className="w-20">Créd.</TableHead>
                    <TableHead className="w-20">H/sem</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => {
                    const d = draft[s.id] ?? {};
                    const changed = Object.keys(d).length > 0;
                    const v = { ...s, ...d };
                    return (
                      <TableRow key={s.id}>
                        <TableCell>
                          <Badge variant="outline">{programName(s.program_id)}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{s.code}</TableCell>
                        <TableCell className="font-medium">{s.name}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min={1}
                            disabled={isAdmin}
                            value={v.module_month ?? ""}
                            onChange={(e) =>
                              updateDraft(s.id, {
                                module_month: e.target.value ? Number(e.target.value) : null,
                              })
                            }
                            className="h-8"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min={1}
                            max={12}
                            step="1"
                            disabled={isAdmin}
                            value={v.duration_months}
                            onChange={(e) =>
                              updateDraft(s.id, { duration_months: Number(e.target.value) })
                            }
                            className="h-8"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min={0}
                            disabled={isAdmin}
                            value={v.credits}
                            onChange={(e) => updateDraft(s.id, { credits: Number(e.target.value) })}
                            className="h-8"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            min={0}
                            disabled={isAdmin}
                            value={v.weekly_hours}
                            onChange={(e) =>
                              updateDraft(s.id, { weekly_hours: Number(e.target.value) })
                            }
                            className="h-8"
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          {!isAdmin && (
                          <Button
                            size="sm"
                            disabled={!changed || savingId === s.id}
                            onClick={() => save(s)}
                          >
                            <Save className="h-4 w-4" />
                            {savingId === s.id ? "..." : "Guardar"}
                          </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      </TabsContent>

      {(isAdmin || isFinance) && (
        <TabsContent value="becas">
        <Card>
          <CardHeader>
            <CardTitle>Configuración de Becas</CardTitle>
            <CardDescription>Crea y gestiona los tipos de beneficios financieros disponibles para los estudiantes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {!isAdmin && isFinance && (
              <div className="flex flex-col sm:flex-row gap-4 items-end bg-muted/30 p-4 rounded-xl border border-border/60">
                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold">Nombre de Beca</label>
                  <Input value={newScholarshipName} onChange={(e) => setNewScholarshipName(e.target.value)} placeholder="Ej: Beca Pastoral 30%" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold">Tipo de Descuento</label>
                  <Select value={newScholarshipType} onValueChange={(v: any) => setNewScholarshipType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Porcentaje (%)</SelectItem>
                      <SelectItem value="fixed">Valor Fijo ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold">
                    Valor ({newScholarshipType === "percentage" ? "%" : "COP"})
                  </label>
                  <Input type="number" min={0} value={newScholarshipValue} onChange={(e) => setNewScholarshipValue(Number(e.target.value))} />
                </div>
                <Button onClick={createScholarship} className="gap-2 shrink-0">
                  <Plus className="h-4 w-4" /> Crear Beca
                </Button>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Beneficio</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scholarships.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-8">No hay becas configuradas</TableCell>
                  </TableRow>
                )}
                {scholarships.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-semibold">{s.name}</TableCell>
                    <TableCell>
                      {s.discount_percentage > 0 && <Badge variant="outline" className="bg-blue-50 text-blue-800">{s.discount_percentage}% de descuento</Badge>}
                      {s.discount_fixed > 0 && <Badge variant="outline" className="bg-emerald-50 text-emerald-800">$-{s.discount_fixed.toLocaleString()} COP</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      {!isAdmin && isFinance && (
                        <Button variant="ghost" size="sm" onClick={() => deleteScholarship(s.id)} className="text-red-500 hover:text-red-700 hover:bg-red-50">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>
      )}
      </Tabs>
    </div>
  );
}
