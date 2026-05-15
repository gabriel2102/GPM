import { AppShell } from "@/components/app-shell";
import {
  ActionLink,
  EmptyState,
  ErrorState,
  MetricCard,
  StatusBadge,
} from "@/components/ui";
import { getDashboardProducts, type DashboardRow } from "@/lib/api/client";
import {
  discountPercent,
  formatCurrency,
  formatRelativeTime,
} from "@/lib/utils/format";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DashboardPage({ searchParams }: Props) {
  const query = await searchParams;

  try {
    const response = await getDashboardProducts({
      q: typeof query.q === "string" ? query.q : undefined,
      storeId: typeof query.storeId === "string" ? query.storeId : undefined,
      sortBy: typeof query.sortBy === "string" ? query.sortBy : undefined,
      sortOrder:
        query.sortOrder === "asc" || query.sortOrder === "desc"
          ? query.sortOrder
          : undefined,
    });

    const dashboard = response.data;
    const filtersActive = Boolean(query.q || query.storeId);

    return (
      <AppShell
        title="Dashboard"
        description="Mejor precio por producto y comparativo entre supermercados."
        actions={
          <ActionLink href="/monitored-products/new" variant="primary">
            Nuevo producto
          </ActionLink>
        }
      >
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Productos"
            value={String(dashboard.summary.activeTrackedProducts)}
          />
          <MetricCard
            label="Supermercados"
            value={String(dashboard.summary.activeStores)}
          />
          <MetricCard
            label="Filas visibles"
            value={String(dashboard.rows.length)}
            detail={filtersActive ? "Con filtros aplicados" : undefined}
          />
          <MetricCard
            label="Última búsqueda"
            value={
              dashboard.summary.lastRunAt
                ? formatRelativeTime(dashboard.summary.lastRunAt)
                : "—"
            }
          />
        </section>

        <section className="mt-10">
          <form className="mb-6 flex flex-wrap items-center gap-2">
            <input
              name="q"
              defaultValue={typeof query.q === "string" ? query.q : ""}
              placeholder="Buscar producto o query"
              className="focus-ring h-9 w-64 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white placeholder:text-zinc-500"
            />
            <select
              name="storeId"
              defaultValue={
                typeof query.storeId === "string" ? query.storeId : ""
              }
              className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
            >
              <option value="">Todos los supermercados</option>
              {dashboard.stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name}
                </option>
              ))}
            </select>
            <button className="h-9 rounded-md bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-soft">
              Filtrar
            </button>
            {filtersActive ? (
              <a
                href="/dashboard"
                className="h-9 px-2 text-sm text-zinc-400 transition hover:text-white"
              >
                Limpiar
              </a>
            ) : null}
          </form>

          {dashboard.rows.length === 0 ? (
            <EmptyState
              title={
                filtersActive
                  ? "Sin coincidencias"
                  : "Aún no hay productos para mostrar"
              }
              description={
                filtersActive
                  ? "Ajusta o limpia los filtros para ver más resultados."
                  : "Crea un producto monitoreado y ejecuta una búsqueda para poblar el dashboard."
              }
              action={
                filtersActive ? (
                  <ActionLink href="/dashboard">Limpiar filtros</ActionLink>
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
                    {dashboard.stores.map((store) => (
                      <th key={store.id} className="px-4 py-3 font-medium">
                        {store.name}
                      </th>
                    ))}
                    <th className="px-4 py-3 font-medium">Mejor</th>
                    <th className="px-4 py-3 font-medium">Actualizado</th>
                    <th className="px-4 py-3 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {dashboard.rows.map((row) => {
                    const lastSearchedAt = pickMostRecent(row);
                    const winner = pickWinner(row);
                    return (
                      <tr
                        key={row.trackedProductId}
                        className="border-b border-white/[0.04] align-top last:border-b-0"
                      >
                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-white">
                            {row.internalName}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-zinc-500">
                            {row.defaultQuery}
                          </p>
                        </td>
                        {dashboard.stores.map((store) => {
                          const cell = row.stores.find(
                            (item) => item.storeId === store.id,
                          );
                          return (
                            <td key={store.id} className="px-4 py-4">
                              <PriceCell
                                result={cell?.latestResult ?? null}
                                isBestPrice={winner?.storeId === store.id}
                              />
                            </td>
                          );
                        })}
                        <td className="px-4 py-4">
                          {row.bestCurrentPrice != null ? (
                            <div className="space-y-1">
                              <p className="text-sm font-medium tabular-nums text-success">
                                {formatCurrency(row.bestCurrentPrice)}
                              </p>
                              {winner?.storeName ? (
                                <p className="text-[11px] text-zinc-500">
                                  {winner.storeName}
                                </p>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-xs text-zinc-400">
                            {lastSearchedAt
                              ? formatRelativeTime(lastSearchedAt)
                              : "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <a
                            href={`/monitored-products/${row.trackedProductId}`}
                            className="text-xs text-zinc-400 transition hover:text-white"
                          >
                            Ver →
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Dashboard">
        <ErrorState
          title="No pudimos cargar el dashboard"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}

type LatestResult = NonNullable<DashboardRow["stores"][number]["latestResult"]>;

function PriceCell({
  result,
  isBestPrice,
}: {
  result: LatestResult | null;
  isBestPrice: boolean;
}) {
  if (!result) {
    return <span className="text-xs text-zinc-600">—</span>;
  }

  const finalPrice = result.promoPrice ?? result.normalPrice;
  const off = discountPercent(result.normalPrice, result.promoPrice);

  return (
    <a
      href={result.officialUrl}
      target="_blank"
      rel="noreferrer"
      className="block transition hover:opacity-80"
    >
      <div className="flex items-baseline gap-2">
        <span
          className={`text-sm font-medium tabular-nums ${
            isBestPrice ? "text-success" : "text-white"
          }`}
        >
          {formatCurrency(finalPrice)}
        </span>
        {off !== null ? (
          <span className="text-xs text-zinc-500 line-through tabular-nums">
            {formatCurrency(result.normalPrice)}
          </span>
        ) : null}
      </div>
      {off !== null ? (
        <StatusBadge tone="brand">−{off}%</StatusBadge>
      ) : null}
    </a>
  );
}

function pickMostRecent(row: DashboardRow) {
  return row.stores
    .map((item) => item.latestResult?.searchedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
}

function pickWinner(row: DashboardRow) {
  if (row.bestCurrentPrice == null) {
    return null;
  }
  const candidate = row.stores.find((item) => {
    const price = item.latestResult?.promoPrice ?? item.latestResult?.normalPrice;
    return price === row.bestCurrentPrice;
  });
  return candidate
    ? { storeId: candidate.storeId, storeName: candidate.storeName }
    : null;
}
