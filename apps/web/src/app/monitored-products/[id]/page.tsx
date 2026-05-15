import { AppShell } from "@/components/app-shell";
import {
  ActionLink,
  ErrorState,
  MetricCard,
  SectionIntro,
  StatusBadge,
} from "@/components/ui";
import { SearchNowButton } from "@/features/monitored-products/search-now-button";
import { ToggleProductButton } from "@/features/monitored-products/toggle-product-button";
import {
  getTrackedProduct,
  getTrackedProductHistory,
  getTrackedProductResults,
} from "@/lib/api/client";
import {
  discountPercent,
  formatCurrency,
  formatRelativeTime,
} from "@/lib/utils/format";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function TrackedProductDetailPage({ params }: Props) {
  const { id } = await params;

  try {
    const [productResponse, currentResponse, historyResponse] = await Promise.all([
      getTrackedProduct(id),
      getTrackedProductResults(id, { sortBy: "searchedAt", sortOrder: "desc" }),
      getTrackedProductHistory(id, {
        limit: 20,
        sortBy: "searchedAt",
        sortOrder: "desc",
      }),
    ]);

    const product = productResponse.data;
    const currentItems = currentResponse.data.items;
    const historyItems = historyResponse.data.items;

    const totalStores = currentItems.length;
    const storesWithResult = currentItems.filter(
      (item) => item.latestResult,
    ).length;
    const lastSearchedAt = currentItems
      .map((item) => item.latestResult?.searchedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1);

    return (
      <AppShell
        title={product.internalName}
        actions={
          <>
            <SearchNowButton productId={id} />
            <ActionLink href={`/monitored-products/${id}/edit`}>Editar</ActionLink>
          </>
        }
      >
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <StatusBadge tone={product.isActive ? "success" : "muted"}>
            {product.isActive ? "Activo" : "Inactivo"}
          </StatusBadge>
          <code className="font-mono text-xs text-zinc-500">
            {product.defaultQuery}
          </code>
        </div>

        <section className="grid gap-3 sm:grid-cols-3">
          <MetricCard
            label="Tiendas asignadas"
            value={String(totalStores)}
          />
          <MetricCard
            label="Con resultado"
            value={`${storesWithResult} de ${totalStores}`}
          />
          <MetricCard
            label="Última búsqueda"
            value={lastSearchedAt ? formatRelativeTime(lastSearchedAt) : "—"}
          />
        </section>

        <section className="mt-10">
          <header className="mb-4">
            <SectionIntro
              eyebrow="Resultados actuales"
              title="Precio por supermercado"
              description="Último resultado registrado para cada tienda asignada."
            />
          </header>

          {currentItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] px-6 py-10 text-center">
              <p className="text-sm text-zinc-400">
                Aún no hay tiendas asignadas. Edita el producto para agregar al
                menos una.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-3 font-medium">Supermercado</th>
                    <th className="px-4 py-3 font-medium">Precio</th>
                    <th className="px-4 py-3 font-medium">Actualizado</th>
                    <th className="px-4 py-3 font-medium text-right" />
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((item) => {
                    const result = item.latestResult;
                    const off = discountPercent(
                      result?.normalPrice,
                      result?.promoPrice,
                    );
                    const finalPrice = result?.promoPrice ?? result?.normalPrice;
                    return (
                      <tr
                        key={item.store.id}
                        className="border-b border-white/[0.04] align-top last:border-b-0"
                      >
                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-white">
                            {item.store.name}
                          </p>
                          {!item.assignment.isActive ? (
                            <p className="mt-1 text-[11px] text-zinc-600">
                              Asignación pausada
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-4">
                          {result ? (
                            <div className="space-y-1">
                              <div className="flex items-baseline gap-2">
                                <span className="text-sm font-medium tabular-nums text-white">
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
                            </div>
                          ) : (
                            <span className="text-xs text-zinc-600">
                              Sin resultado
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-xs text-zinc-400">
                            {result ? formatRelativeTime(result.searchedAt) : "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-right">
                          {result ? (
                            <a
                              href={result.officialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-zinc-400 transition hover:text-white"
                            >
                              Ver ficha →
                            </a>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-10">
          <header className="mb-4">
            <SectionIntro
              eyebrow="Histórico"
              title="Últimas búsquedas"
              description="Snapshots inmutables generados por las corridas de búsqueda."
            />
          </header>

          {historyItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-white/[0.08] px-6 py-10 text-center">
              <p className="text-sm text-zinc-400">Sin histórico todavía.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium">Supermercado</th>
                    <th className="px-4 py-3 font-medium">Producto encontrado</th>
                    <th className="px-4 py-3 font-medium">Precio</th>
                    <th className="px-4 py-3 font-medium text-right" />
                  </tr>
                </thead>
                <tbody>
                  {historyItems.map((item) => {
                    const off = discountPercent(item.normalPrice, item.promoPrice);
                    const finalPrice = item.promoPrice ?? item.normalPrice;
                    return (
                      <tr
                        key={item.id}
                        className="border-b border-white/[0.04] align-top last:border-b-0"
                      >
                        <td className="px-4 py-4">
                          <p className="text-xs text-zinc-400">
                            {formatRelativeTime(item.searchedAt)}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-sm text-zinc-200">
                          {item.store.name}
                        </td>
                        <td className="px-4 py-4 text-sm text-zinc-400">
                          {item.foundName}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-medium tabular-nums text-white">
                              {formatCurrency(finalPrice)}
                            </span>
                            {off !== null ? (
                              <span className="text-xs text-zinc-500 line-through tabular-nums">
                                {formatCurrency(item.normalPrice)}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <a
                            href={item.officialUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-zinc-400 transition hover:text-white"
                          >
                            Ver ficha →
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

        <section className="mt-12 border-t border-white/[0.06] pt-8">
          <SectionIntro
            eyebrow="Operación"
            title="Acciones del producto"
            description="Activa, desactiva o elimina este producto monitoreado."
          />
          <div className="mt-4 max-w-xs">
            <ToggleProductButton id={id} isActive={product.isActive} />
          </div>
        </section>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Detalle de producto">
        <ErrorState
          title="No pudimos cargar el detalle"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
