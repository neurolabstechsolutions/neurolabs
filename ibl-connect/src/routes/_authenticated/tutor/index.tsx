import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, Users, ChevronRight, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/tutor/")({
  component: TutorMaterias,
});

type Subject = {
  id: string;
  code: string;
  name: string;
  module_month: number | null;
  program_id: string;
};
type Enrollment = {
  id: string;
  user_id: string;
  subject_id: string;
};

function TutorMaterias() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    setLoading(true);
    const { data: subs } = await supabase
      .from("subjects")
      .select("id, code, name, module_month, program_id")
      .eq("tutor_id", user.id)
      .order("module_month");
    
    const subjectIds = (subs ?? []).map((s: Subject) => s.id);
    if (subjectIds.length === 0) {
      setSubjects([]);
      setEnrollments([]);
      setLoading(false);
      return;
    }
    
    const { data: enr } = await supabase
      .from("enrollments")
      .select("id, user_id, subject_id")
      .in("subject_id", subjectIds);
      
    setSubjects(subs ?? []);
    setEnrollments(enr ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [user]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Mis materias asignadas</h1>
        <p className="text-sm text-slate-500 mt-1">
          Gestiona las unidades, recursos, tareas y califica las entregas de los estudiantes de tus materias.
        </p>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-slate-400 animate-pulse">Cargando materias...</p>
      ) : subjects.length === 0 ? (
        <Card className="border-dashed border-slate-200 bg-slate-50 shadow-none">
          <CardContent className="py-16 text-center text-sm text-slate-500">
            <BookOpen className="h-10 w-10 mx-auto mb-3 text-slate-300" />
            Aún no tienes materias asignadas. Contacta al administrador académico.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((s) => {
            const studentsInSubject = enrollments.filter((e) => e.subject_id === s.id);
            return (
              <Card key={s.id} className="group hover:border-slate-300 transition-colors border-slate-200 shadow-sm flex flex-col overflow-hidden">
                <CardHeader className="bg-slate-50 pb-4 border-b border-slate-200">
                  <div className="flex justify-between items-start mb-2">
                    <Badge variant="outline" className="bg-white text-slate-600 border-slate-200 font-medium">Módulo {s.module_month ?? "—"}</Badge>
                    <span className="font-mono text-[10px] font-bold text-slate-400">{s.code}</span>
                  </div>
                  <CardTitle className="text-lg leading-snug text-slate-800 group-hover:text-blue-700 transition-colors">
                    {s.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 flex-1 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-600 font-medium mb-6">
                    <Users className="h-4 w-4 text-slate-400" /> {studentsInSubject.length} Estudiantes inscritos
                  </div>
                  <Button asChild className="w-full bg-slate-800 hover:bg-slate-900 text-white shadow-sm" variant="default">
                    <Link to="/tutor/materias/$subjectId" params={{ subjectId: s.id }}>
                      <Settings className="h-4 w-4 mr-2" />
                      Gestionar Módulo
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
