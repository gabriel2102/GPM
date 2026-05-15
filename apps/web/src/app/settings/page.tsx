import { AppShell } from "@/components/app-shell";
import {
  ErrorState,
  MetricCard,
  SectionIntro,
  StatusBadge,
} from "@/components/ui";
import { getHealth } from "@/lib/api/client";
import { formatRelativeTime } from "@/lib/utils/format";

export default async function SettingsPage() {
  try {
    const health = await getHealth();
    const upAdapters = health.data.adapters.filter((a) => a.ok).length;

    return (
      <AppShell
        title="Configuración"
        description="Estado de la API, adaptadores y señales de salud de la plataforma."
      >
        <section className="grid gap-3 sm:grid-cols-3">
          <MetricCard label="Servicio" value={health.data.service} />
          <MetricCard
            label="Base de datos"
            value={health.data.db === "up" ? "Disponible" : "Caída"}
            detail={health.data.db}
          />
          <MetricCard
            label="Último chequeo"
            value={formatRelativeTime(health.data.timestamp)}
          />
        </section>

        <section className="mt-10">
          <header className="mb-4">
            <SectionIntro
              eyebrow="Adaptadores"
              title={`Estado por retailer (${upAdapters}/${health.data.adapters.length})`}
              description="Cada adapter se prueba contra su endpoint base."
            />
          </header>
          {health.data.adapters.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] px-6 py-10 text-center">
              <p className="text-sm text-zinc-400">
                No hay adaptadores registrados.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-white/[0.08]">
              <ul className="divide-y divide-white/[0.04]">
                {health.data.adapters.map((adapter) => (
                  <li
                    key={adapter.code}
                    className="flex items-start justify-between gap-4 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-white">
                        {adapter.code}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        {adapter.message}
                      </p>
                    </div>
                    <StatusBadge tone={adapter.ok ? "success" : "danger"}>
                      {adapter.ok ? "Disponible" : "Caído"}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell
        title="Configuración"
        description="Estado técnico y señales de salud de la plataforma."
      >
        <ErrorState
          title="No pudimos cargar la configuración"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
