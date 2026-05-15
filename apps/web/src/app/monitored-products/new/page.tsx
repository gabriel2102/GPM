import { AppShell } from "@/components/app-shell";
import { ActionLink, ErrorState } from "@/components/ui";
import { ProductFormV2 } from "@/features/monitored-products/product-form-v2";
import { getStores } from "@/lib/api/client";

export default async function NewTrackedProductPage() {
  try {
    const stores = await getStores({
      isActive: true,
      limit: 100,
      sortBy: "name",
      sortOrder: "asc",
    });

    return (
      <AppShell
        title="Nuevo producto"
        description="Define la query base y los supermercados a consultar."
        actions={<ActionLink href="/monitored-products">Cancelar</ActionLink>}
      >
        <div className="max-w-3xl">
          <ProductFormV2 stores={stores.data} />
        </div>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Nuevo producto">
        <ErrorState
          title="No pudimos cargar el formulario"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
