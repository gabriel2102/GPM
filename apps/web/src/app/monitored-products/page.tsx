import { AppShell } from "@/components/app-shell";
import { ActionLink, EmptyState, ErrorState, StatusBadge } from "@/components/ui";
import { SearchNowButton } from "@/features/monitored-products/search-now-button";
import { getTrackedProducts } from "@/lib/api/client";
import { formatRelativeTime } from "@/lib/utils/format";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MonitoredProductsPage({ searchParams }: Props) {
  const query = await searchParams;

  try {
    const response = await getTrackedProducts({
      q: typeof query.q === "string" ? query.q : undefined,
      storeId: typeof query.storeId === "string" ? query.storeId : undefined,
      isActive:
        typeof query.isActive === "string"
          ? query.isActive === "true"
          : undefined,
      page: typeof query.page === "string" ? Number(query.page) : undefined,
      sortBy: typeof query.sortBy === "string" ? query.sortBy : undefined,
      sortOrder:
        query.sortOrder === "asc" || query.sortOrder === "desc"
          ? query.sortOrder
          : undefined,
    });

    const filtersActive = Boolean(query.q || query.isActive);

    return (
      <AppShell
        title="Productos"
        description="Catálogo de productos monitoreados con sus queries y supermercados asociados."
        actions={
          <ActionLink href="/monitored-products/new" variant="primary">
            Crear producto
          </ActionLink>
        }
      >
        <form className="mb-6 flex flex-wrap items-center gap-2">
          <input
            name="q"
            defaultValue={typeof query.q === "string" ? query.q : ""}
            placeholder="Buscar por nombre o query"
            className="focus-ring h-9 w-64 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white placeholder:text-zinc-500"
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
              typeof query.sortBy === "string" ? query.sortBy : "updatedAt"
            }
            className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
          >
            <option value="updatedAt">Última actualización</option>
            <option value="internalName">Nombre</option>
            <option value="createdAt">Creación</option>
          </select>
          <button className="h-9 rounded-md bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-soft">
            Filtrar
          </button>
          {filtersActive ? (
            <a
              href="/monitored-products"
              className="h-9 px-2 text-sm text-zinc-400 transition hover:text-white"
            >
              Limpiar
            </a>
          ) : null}
        </form>

        {response.data.length === 0 ? (
          <EmptyState
            title={
              filtersActive
                ? "Sin coincidencias"
                : "Aún no hay productos monitoreados"
            }
            description={
              filtersActive
                ? "Ajusta los filtros para ver más resultados."
                : "Crea un producto para empezar a monitorear precios."
            }
            action={
              filtersActive ? (
                <ActionLink href="/monitored-products">
                  Limpiar filtros
                </ActionLink>
              ) : (
                <ActionLink href="/monitored-products/new" variant="primary">
                  Crear producto
                </ActionLink>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="px-4 py-3 font-medium">Producto</th>
                  <th className="px-4 py-3 font-medium">Supermercados</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3 font-medium">Actualizado</th>
                  <th className="px-4 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {response.data.map((product) => {
                  const activeAssignments =
                    product.stores?.filter((item) => item.isActive) ?? [];
                  return (
                    <tr
                      key={product.id}
                      className="border-b border-white/[0.04] align-top last:border-b-0"
                    >
                      <td className="px-4 py-4">
                        <p className="text-sm font-medium text-white">
                          {product.internalName}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-zinc-500">
                          {product.defaultQuery}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {activeAssignments.length === 0 ? (
                          <span className="text-xs text-zinc-600">
                            Sin asociaciones
                          </span>
                        ) : (
                          <p className="text-xs text-zinc-400">
                            {activeAssignments
                              .map(
                                (item) =>
                                  item.store?.name || item.storeId,
                              )
                              .join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={product.isActive ? "success" : "muted"}>
                          {product.isActive ? "Activo" : "Inactivo"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-xs text-zinc-400">
                          {formatRelativeTime(product.updatedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-3">
                          <SearchNowButton
                            productId={product.id}
                            label="Buscar"
                            size="compact"
                          />
                          <a
                            href={`/monitored-products/${product.id}`}
                            className="text-xs text-zinc-400 transition hover:text-white"
                          >
                            Ver →
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell
        title="Productos"
        description="Catálogo de productos monitoreados."
      >
        <ErrorState
          title="No pudimos cargar los productos"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
