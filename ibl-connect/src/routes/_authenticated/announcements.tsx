import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/announcements")({
  component: Announcements,
});

function Announcements() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Avisos Institucionales</h2>
        <p className="text-muted-foreground">
          Noticias y eventos importantes del Instituto Bíblico.
        </p>
      </div>
      <div className="rounded-xl border bg-card text-card-foreground shadow-sm p-8 text-center">
        <h3 className="text-lg font-medium">Módulo en construcción</h3>
        <p className="text-sm text-muted-foreground mt-2">
          El muro de avisos estará disponible próximamente.
        </p>
      </div>
    </div>
  );
}
