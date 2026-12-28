import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { 
  MapPin, Plus, School, Users, PlusCircle, Building2, 
  MapPinned, CalendarClock, ArrowRightLeft, Trash2 
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, 
  DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/admin/configuracion")({
  component: AdminConfiguracion,
});

type Campus = {
  id: string;
  name: string;
  city: string;
  address: string | null;
  sede_type: string;
  created_at: string;
  _studentCount?: number;
};

function AdminConfiguracion() {
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [sedeType, setSedeType] = useState("otro");

  async function loadData() {
    setLoading(true);
    try {
      const [campusesRes, profilesRes] = await Promise.all([
        supabase.from("campuses").select("id, name, city, address, sede_type, created_at").order("name"),
        supabase.from("profiles").select("id, campus_id"),
      ]);

      const rawCampuses = campusesRes.data ?? [];
      const rawProfiles = profilesRes.data ?? [];

      // Calculate student counts per campus
      const campusStats = rawCampuses.map((camp) => {
        const studentCount = rawProfiles.filter((prof) => prof.campus_id === camp.id).length;
        return {
          ...camp,
          _studentCount: studentCount,
        };
      });

      setCampuses(campusStats);
    } catch (err: any) {
      toast.error("Error al cargar sedes: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleAddCampus(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !city.trim()) {
      toast.error("Por favor completa todos los campos.");
      return;
    }

    setAdding(true);
    try {
      const { error } = await supabase
        .from("campuses")
        .insert({
          name: name.trim(),
          city: city.trim(),
          address: address.trim(),
          sede_type: sedeType,
        });

      if (error) throw error;

      toast.success("¡Sede creada exitosamente!");
      setName("");
      setCity("");
      setAddress("");
      setSedeType("otro");
      setOpenModal(false);
      void loadData();
    } catch (err: any) {
      toast.error("Error al crear sede: " + err.message);
    } finally {
      setAdding(false);
    }
  }

  async function handleDeleteCampus(id: string, name: string) {
    if (!confirm(`¿Estás seguro de que deseas eliminar la sede "${name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("campuses")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast.success("Sede eliminada exitosamente.");
      void loadData();
    } catch (err: any) {
      toast.error("Error al eliminar sede: " + err.message);
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-1.5 text-gold">
            <MapPinned className="h-4 w-4 fill-gold/25" />
            <span className="text-xs font-semibold uppercase tracking-[0.18em]">Parámetros del Instituto</span>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-primary tracking-tight mt-1">Configuración</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Administra las sedes autorizadas a nivel nacional y gestiona el crecimiento de la red educativa.
          </p>
        </div>

        <Dialog open={openModal} onOpenChange={setOpenModal}>
          <DialogTrigger asChild>
            <Button className="bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95 cursor-pointer self-start sm:self-center gap-2">
              <Plus className="h-4 w-4" />
              Nueva Sede Nacional
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <form onSubmit={handleAddCampus}>
              <DialogHeader>
                <DialogTitle className="font-display text-xl text-primary flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-gold" />
                  Agregar Sede Nacional
                </DialogTitle>
                <DialogDescription>
                  Ingresa los detalles para registrar una nueva sucursal del Instituto Bíblico.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-6">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-left font-semibold">Nombre oficial de la sede</Label>
                  <div className="relative">
                    <School className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input 
                      id="name" 
                      value={name} 
                      onChange={(e) => setName(e.target.value)} 
                      placeholder="Ej. Sede Bogotá D.C." 
                      className="pl-9" 
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city" className="text-left font-semibold">Ciudad / Municipio</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input 
                      id="city" 
                      value={city} 
                      onChange={(e) => setCity(e.target.value)} 
                      placeholder="Ej. Bogotá" 
                      className="pl-9" 
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address" className="text-left font-semibold">Dirección de la Sede</Label>
                  <div className="relative">
                    <MapPinned className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input 
                      id="address" 
                      value={address} 
                      onChange={(e) => setAddress(e.target.value)} 
                      placeholder="Ej. Calle 123 #45-67" 
                      className="pl-9" 
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-left font-semibold">Tipo de Sede</Label>
                  <select 
                    value={sedeType} 
                    onChange={(e) => setSedeType(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="principal">Principal</option>
                    <option value="area_metropolitana">Área Metropolitana</option>
                    <option value="distrito">Distrito</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpenModal(false)}>Cancelar</Button>
                <Button type="submit" disabled={adding} className="bg-gold-gradient text-gold-foreground shadow-gold hover:opacity-95">
                  {adding ? "Creando..." : "Guardar Sede"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Grid of campuses */}
      {loading ? (
        <div className="flex h-[30vh] flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground animate-pulse">Cargando sedes nacionales...</p>
        </div>
      ) : campuses.length === 0 ? (
        <Card className="border-dashed border-border/60 py-12 text-center max-w-md mx-auto">
          <CardContent className="flex flex-col items-center justify-center gap-3">
            <MapPinned className="h-10 w-10 text-muted-foreground/50" />
            <h3 className="font-semibold text-lg">No hay sedes creadas</h3>
            <p className="text-sm text-muted-foreground">Registra la primera sede nacional del Instituto para comenzar a inscribir alumnos.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {campuses.map((camp) => (
            <Card key={camp.id} className="border-border/50 shadow-sm relative overflow-hidden group hover:border-primary/40 hover:shadow-elegant transition-all duration-300">
              <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                {camp._studentCount === 0 && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-red-500 hover:bg-red-50/50 rounded-full"
                    onClick={() => handleDeleteCampus(camp.id, camp.name)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold border border-gold/20 shadow-inner">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="font-display text-lg font-bold text-primary tracking-tight">
                      {camp.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-0.5 text-xs text-muted-foreground font-medium">
                      <MapPin className="h-3.5 w-3.5" />
                      {camp.city} — {camp.address} ({camp.sede_type.replace('_', ' ')})
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-2 pb-5 space-y-4">
                <div className="grid grid-cols-2 gap-4 bg-muted/30 p-3 rounded-lg border border-border/20 text-xs">
                  <div className="space-y-0.5">
                    <p className="text-muted-foreground font-semibold flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-primary" /> Alumnos
                    </p>
                    <p className="text-base font-extrabold text-foreground">{camp._studentCount ?? 0}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-muted-foreground font-semibold flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-primary" /> Registrada
                    </p>
                    <p className="text-base font-extrabold text-foreground">
                      {new Date(camp.created_at).toLocaleDateString("es-ES", { month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
