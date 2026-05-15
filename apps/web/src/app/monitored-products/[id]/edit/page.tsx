import { AppShell } from "@/components/app-shell";
import { ActionLink, ErrorState } from "@/components/ui";
import { ProductFormV2 } from "@/features/monitored-products/product-form-v2";
import { getStores, getTrackedProduct } from "@/lib/api/client";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditTrackedProductPage({ params }: Props) {
  const { id } = await params;

  try {
    const [stores, product] = await Promise.all([
      getStores({ limit: 100, sortBy: "name", sortOrder: "asc" }),
      getTrackedProduct(id),
    ]);

    return (
      <AppShell
        title={`Editar · ${product.data.internalName}`}
        description="Ajusta datos base, query y supermercados asociados."
        actions={
          <ActionLink href={`/monitored-products/${id}`}>Cancelar</ActionLink>
        }
      >
        <div className="max-w-3xl">
          <ProductFormV2 stores={stores.data} product={product.data} />
        </div>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Editar producto">
        <ErrorState
          title="No pudimos cargar el producto"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
