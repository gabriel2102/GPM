import { AppShell } from "@/components/app-shell";
import { ActionLink, ErrorState } from "@/components/ui";
import { StoreFormV2 } from "@/features/supermarkets/store-form-v2";
import { getStore } from "@/lib/api/client";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditStorePage({ params }: Props) {
  const { id } = await params;

  try {
    const store = await getStore(id);

    return (
      <AppShell
        title={`Editar · ${store.data.name}`}
        description="Ajusta parámetros técnicos y configuración del retailer."
        actions={<ActionLink href="/supermarkets">Cancelar</ActionLink>}
      >
        <div className="max-w-3xl">
          <StoreFormV2 store={store.data} />
        </div>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Editar supermercado">
        <ErrorState
          title="No pudimos cargar el supermercado"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}
