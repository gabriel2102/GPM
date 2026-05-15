"use client";

import { startTransition, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import type {
  ProductFormPayload,
  Store,
  StoreAssignment,
  TrackedProduct,
} from "@/lib/api/client";
import {
  assignStoreToTrackedProduct,
  createTrackedProduct,
  updateTrackedProduct,
  updateTrackedProductStoreAssignment,
} from "@/lib/api/client";

type ProductFormErrors = Partial<
  Record<"internalName" | "defaultQuery" | "stores" | "general", string>
>;

function validateProductForm(
  form: ProductFormPayload,
  storeSelection: Record<string, boolean>,
): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (!form.internalName.trim()) {
    errors.internalName = "Ingresa un nombre interno para identificar el producto.";
  }

  if (!form.defaultQuery.trim()) {
    errors.defaultQuery = "La query por defecto es obligatoria para ejecutar búsquedas.";
  }

  if (!Object.values(storeSelection).some(Boolean)) {
    errors.stores = "Selecciona al menos un supermercado para monitorear.";
  }

  return errors;
}

export function ProductFormV2({
  stores,
  product,
}: {
  stores: Store[];
  product?: TrackedProduct | null;
}) {
  const router = useRouter();
  const assignmentMap = useMemo(() => {
    const source = new Map<string, StoreAssignment>();
    product?.stores?.forEach((assignment) => {
      source.set(assignment.storeId, assignment);
    });
    return source;
  }, [product]);

  const [form, setForm] = useState<ProductFormPayload>({
    internalName: product?.internalName ?? "",
    defaultQuery: product?.defaultQuery ?? "",
    isActive: product?.isActive ?? true,
  });
  const [storeSelection, setStoreSelection] = useState<Record<string, boolean>>(
    Object.fromEntries(
      stores.map((store) => [
        store.id,
        assignmentMap.has(store.id)
          ? assignmentMap.get(store.id)?.isActive ?? true
          : false,
      ]),
    ),
  );
  const [status, setStatus] = useState<"idle" | "saving" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<ProductFormErrors>({});

  const updateField = <K extends keyof ProductFormPayload>(
    key: K,
    value: ProductFormPayload[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, general: undefined }));
  };

  const toggleStore = (storeId: string, selected: boolean) => {
    setStoreSelection((current) => ({ ...current, [storeId]: selected }));
    setErrors((current) => ({ ...current, stores: undefined, general: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateProductForm(form, storeSelection);
    if (Object.keys(validationErrors).length > 0) {
      setStatus("error");
      setMessage("Revisa los campos marcados antes de guardar.");
      setErrors(validationErrors);
      return;
    }

    setStatus("saving");
    setMessage("");
    setErrors({});

    try {
      const payload: ProductFormPayload = {
        internalName: form.internalName.trim(),
        defaultQuery: form.defaultQuery.trim(),
        isActive: form.isActive,
      };

      const response = product
        ? await updateTrackedProduct(product.id, payload)
        : await createTrackedProduct(payload);
      const trackedProductId = response.data.id;

      for (const store of stores) {
        const selected = Boolean(storeSelection[store.id]);
        const existing = assignmentMap.get(store.id);

        if (existing) {
          await updateTrackedProductStoreAssignment(trackedProductId, existing.id, {
            isActive: selected,
          });
          continue;
        }

        if (!selected) {
          continue;
        }

        await assignStoreToTrackedProduct(trackedProductId, {
          storeId: store.id,
          isActive: true,
        });
      }

      setStatus("success");
      setMessage("Producto guardado correctamente.");
      startTransition(() => {
        router.push(`/monitored-products/${trackedProductId}`);
        router.refresh();
      });
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "No se pudo guardar el producto.");
      setErrors((current) => ({
        ...current,
        general: "No fue posible sincronizar el producto con la API.",
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <section className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
          <Field label="Nombre interno" error={errors.internalName}>
            <input
              className={inputClassName(Boolean(errors.internalName))}
              value={form.internalName}
              onChange={(event) => updateField("internalName", event.target.value)}
              placeholder="Ej. Coca Cola Zero 1.5L"
            />
          </Field>
          <Field label="Estado">
            <select
              className={inputClassName(false)}
              value={String(form.isActive)}
              onChange={(event) =>
                updateField("isActive", event.target.value === "true")
              }
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
          </Field>
        </div>
        <Field
          label="Query por defecto"
          hint="Lo que el adapter usa para buscar en cada supermercado."
          error={errors.defaultQuery}
        >
          <input
            className={`${inputClassName(Boolean(errors.defaultQuery))} font-mono`}
            value={form.defaultQuery}
            onChange={(event) => updateField("defaultQuery", event.target.value)}
            placeholder="coca cola zero 1.5l"
          />
        </Field>
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Supermercados
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Selecciona los retailers que se incluirán en cada búsqueda manual.
          </p>
          {errors.stores ? (
            <p className="mt-2 text-sm text-red-300">{errors.stores}</p>
          ) : null}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {stores.map((store) => {
            const selected = Boolean(storeSelection[store.id]);
            return (
              <label
                key={store.id}
                className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition ${
                  selected
                    ? "border-brand/40 bg-brand/[0.06] text-white"
                    : "border-white/[0.08] bg-transparent text-zinc-300 hover:bg-white/[0.03]"
                }`}
              >
                <input
                  type="checkbox"
                  className="accent-brand"
                  checked={selected}
                  onChange={(event) => toggleStore(store.id, event.target.checked)}
                />
                <span className="font-medium">{store.name}</span>
                <span className="ml-auto font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  {store.code}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-6">
        <div className="text-sm">
          {message ? (
            <p
              className={status === "error" ? "text-red-300" : "text-success"}
            >
              {message}
            </p>
          ) : errors.general ? (
            <p className="text-red-300">{errors.general}</p>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={status === "saving"}
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === "saving" ? "Guardando…" : "Guardar producto"}
        </button>
      </footer>
    </form>
  );
}

function inputClassName(hasError: boolean) {
  return `focus-ring h-9 w-full rounded-md border bg-transparent px-3 text-sm text-white placeholder:text-zinc-600 ${
    hasError ? "border-red-300/70" : "border-white/[0.08]"
  }`;
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-zinc-400">{label}</span>
      {children}
      {hint && !error ? (
        <span className="block text-[11px] text-zinc-500">{hint}</span>
      ) : null}
      {error ? <span className="block text-xs text-red-300">{error}</span> : null}
    </label>
  );
}
