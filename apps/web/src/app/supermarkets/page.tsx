import { AppShell } from "@/components/app-shell";
import { ActionLink, EmptyState, ErrorState, StatusBadge } from "@/components/ui";
import { StoreRowActions } from "@/features/supermarkets/store-row-actions";
import { getStores } from "@/lib/api/client";
import { formatRelativeTime } from "@/lib/utils/format";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SupermarketsPage({ searchParams }: Props) {
  const query = await searchParams;

  try {
    const response = await getStores({
      q: typeof query.q === "string" ? query.q : undefined,
      code: typeof query.code === "string" ? query.code : undefined,
      isActive:
        typeof query.isActive === "string"
          ? query.isActive === "true"
          : undefined,
      sortBy: typeof query.sortBy === "string" ? query.sortBy : undefined,
      sortOrder:
        query.sortOrder === "asc" || query.sortOrder === "desc"
          ? query.sortOrder
          : undefined,
    });

    const filtersActive = Boolean(query.q || query.isActive);

    return (
      <AppShell
        title="Supermercados"
        description="Retailers integrados y sus parámetros técnicos."
        actions={
          <ActionLink href="/supermarkets/new" variant="primary">
            Nuevo supermercado
          </ActionLink>
        }
      >
        <form className="mb-6 flex flex-wrap items-center gap-2">
          <input
            name="q"
            defaultValue={typeof query.q === "string" ? query.q : ""}
            placeholder="Buscar por nombre, código o URL"
            className="focus-ring h-9 w-72 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white placeholder:text-zinc-500"
          />
          <select
            name="isActive"
            defaultValue={
              typeof query.isActive === "string" ? query.isActive : ""
            }
            className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
          >
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
          <select
            name="sortBy"
            defaultValue={
              typeof query.sortBy === "string" ? query.sortBy : "name"
            }
            className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
          >
            <option value="name">Nombre</option>
            <option value="updatedAt">Última actualización</option>
            <option value="createdAt">Creación</option>
          </select>
          <button className="h-9 rounded-md bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-soft">
            Filtrar
          </button>
          {filtersActive ? (
            <a
              href="/supermarkets"
              className="h-9 px-2 text-sm text-zinc-400 transition hover:text-white"
            >
              Limpiar
            </a>
          ) : null}
        </form>

        {response.data.length === 0 ? (
          <EmptyState
            title={
              filtersActive ? "Sin coincidencias" : "Sin supermercados configurados"
            }
            description={
              filtersActive
                ? "Ajusta los filtros para ver más resultados."
                : "Agrega un supermercado para empezar a integrar adapters."
            }
            action={
              filtersActive ? (
                <ActionLink href="/supermarkets">Limpiar filtros</ActionLink>
              ) : (
                <ActionLink href="/supermarkets/new" variant="primary">
                  Nuevo supermercado
                </ActionLink>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3 font-medium">Supermercado</th>
                  <th className="px-4 py-3 font-medium">Parámetros</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Actualizado</th>
                  <th className="px-4 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {response.data.map((store) => (
                  <tr
                    key={store.id}
                    className="border-b border-white/[0.04] align-top last:border-b-0"
                  >
                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-white">
                        {store.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        <span className="font-mono">{store.code}</span> ·{" "}
                        {store.baseUrl}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-mono text-xs text-zinc-400">
                        delay {store.requestDelayMs}ms · max {store.maxResults} ·
                        timeout {store.timeoutMs}ms
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge tone={store.isActive ? "success" : "muted"}>
                        {store.isActive ? "Activo" : "Inactivo"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-xs text-zinc-400">
                        {formatRelativeTime(store.updatedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-start justify-end gap-3">
                        <a
                          href={`/supermarkets/${store.id}/edit`}
                          className="text-xs text-zinc-400 transition hover:text-white"
                        >
                          Editar →
                        </a>
                        <div className="w-32">
                          <StoreRowActions id={store.id} isActive={store.isActive} />
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell
        title="Supermercados"
        description="Retailers integrados y sus parámetros técnicos."
      >
        <ErrorState
          title="No pudimos cargar los supermercados"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
