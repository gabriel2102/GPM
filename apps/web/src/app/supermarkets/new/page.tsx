import { AppShell } from "@/components/app-shell";
import { ActionLink } from "@/components/ui";
import { StoreFormV2 } from "@/features/supermarkets/store-form-v2";

export default function NewStorePage() {
  return (
    <AppShell
      title="Nuevo supermercado"
      description="Configura el retailer y sus parámetros técnicos."
      actions={<ActionLink href="/supermarkets">Cancelar</ActionLink>}
    >
      <div className="max-w-3xl">
        <StoreFormV2 />
      </div>
    </AppShell>
  );
}
