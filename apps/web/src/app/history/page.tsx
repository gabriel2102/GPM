import { AppShell } from "@/components/app-shell";
import { ActionLink, EmptyState, ErrorState, StatusBadge } from "@/components/ui";
import { getTrackedProductHistory, getTrackedProducts } from "@/lib/api/client";
import {
  discountPercent,
  formatCurrency,
  formatRelativeTime,
} from "@/lib/utils/format";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function HistoryPage({ searchParams }: Props) {
  const query = await searchParams;

  try {
    const productsResponse = await getTrackedProducts({
      limit: 100,
      sortBy: "internalName",
      sortOrder: "asc",
    });
    const selectedProductId =
      typeof query.productId === "string"
        ? query.productId
        : productsResponse.data[0]?.id;
    const historyResponse = selectedProductId
      ? await getTrackedProductHistory(selectedProductId, {
          storeId: typeof query.storeId === "string" ? query.storeId : undefined,
          q: typeof query.q === "string" ? query.q : undefined,
          sortBy: typeof query.sortBy === "string" ? query.sortBy : "searchedAt",
          sortOrder:
            query.sortOrder === "asc" || query.sortOrder === "desc"
              ? query.sortOrder
              : "desc",
        })
      : null;

    return (
      <AppShell
        title="Historial"
        description="Snapshots inmutables de cada búsqueda ejecutada."
      >
        {productsResponse.data.length === 0 ? (
          <EmptyState
            title="No hay productos para revisar"
            description="Crea un producto monitoreado y ejecuta una búsqueda para empezar el histórico."
            action={
              <ActionLink href="/monitored-products/new" variant="primary">
                Crear producto
              </ActionLink>
            }
          />
        ) : (
          <>
            <form className="mb-6 flex flex-wrap items-center gap-2">
              <select
                name="productId"
                defaultValue={selectedProductId}
                className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
              >
                {productsResponse.data.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.internalName}
                  </option>
                ))}
              </select>
              <input
                name="q"
                defaultValue={typeof query.q === "string" ? query.q : ""}
                placeholder="Buscar nombre encontrado"
                className="focus-ring h-9 w-64 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white placeholder:text-zinc-500"
              />
              <select
                name="sortOrder"
                defaultValue={
                  typeof query.sortOrder === "string" ? query.sortOrder : "desc"
                }
                className="focus-ring h-9 rounded-md border border-white/[0.08] bg-transparent px-3 text-sm text-white"
              >
                <option value="desc">Más reciente</option>
                <option value="asc">Más antiguo</option>
              </select>
              <button className="h-9 rounded-md bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-soft">
                Aplicar
              </button>
            </form>

            {!historyResponse || historyResponse.data.items.length === 0 ? (
              <EmptyState
                title="Sin histórico para este producto"
                description="Ejecuta búsquedas manuales desde el detalle del producto para empezar a registrar resultados."
                action={
                  <ActionLink
                    href={
                      selectedProductId
                        ? `/monitored-products/${selectedProductId}`
                        : "/monitored-products"
                    }
                  >
                    Ir al producto
                  </ActionLink>
                }
              />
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
                    {historyResponse.data.items.map((item) => {
                      const off = discountPercent(
                        item.normalPrice,
                        item.promoPrice,
                      );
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
                            <div className="space-y-1">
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
                              {off !== null ? (
                                <StatusBadge tone="brand">−{off}%</StatusBadge>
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
          </>
        )}
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell
        title="Historial"
        description="Snapshots inmutables de cada búsqueda ejecutada."
      >
        <ErrorState
          title="No pudimos cargar el histórico"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
