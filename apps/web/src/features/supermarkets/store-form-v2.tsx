"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

import type { Store, StoreFormPayload } from "@/lib/api/client";
import { createStore, updateStore } from "@/lib/api/client";

type StoreFormErrors = Partial<
  Record<
    | "name"
    | "code"
    | "baseUrl"
    | "requestDelayMs"
    | "maxResults"
    | "timeoutMs"
    | "configJson"
    | "general",
    string
  >
>;

function validateStoreForm(
  form: StoreFormPayload,
  rawConfig: string,
): StoreFormErrors {
  const errors: StoreFormErrors = {};

  if (!form.name.trim()) {
    errors.name = "El nombre del supermercado es obligatorio.";
  }

  if (!form.code.trim()) {
    errors.code = "El código interno es obligatorio.";
  }

  try {
    const url = new URL(form.baseUrl);
    if (!url.protocol.startsWith("http")) {
      errors.baseUrl = "La URL base debe comenzar con http o https.";
    }
  } catch {
    errors.baseUrl = "Ingresa una URL base válida.";
  }

  if (Number.isNaN(form.requestDelayMs) || form.requestDelayMs < 0) {
    errors.requestDelayMs = "El delay debe ser un número mayor o igual a 0.";
  }

  if (Number.isNaN(form.maxResults) || form.maxResults < 1) {
    errors.maxResults = "El máximo de resultados debe ser al menos 1.";
  }

  if (Number.isNaN(form.timeoutMs) || form.timeoutMs < 100) {
    errors.timeoutMs = "El timeout debe ser al menos 100 ms.";
  }

  const trimmedConfig = rawConfig.trim();
  if (trimmedConfig) {
    try {
      JSON.parse(trimmedConfig);
    } catch {
      errors.configJson = "El JSON de configuración no es válido.";
    }
  }

  return errors;
}

export function StoreFormV2({ store }: { store?: Store | null }) {
  const router = useRouter();
  const [form, setForm] = useState<StoreFormPayload>({
    name: store?.name ?? "",
    code: store?.code ?? "",
    baseUrl: store?.baseUrl ?? "",
    requestDelayMs: store?.requestDelayMs ?? 350,
    maxResults: store?.maxResults ?? 5,
    timeoutMs: store?.timeoutMs ?? 8000,
    isActive: store?.isActive ?? true,
    configJson: (store?.configJson as Record<string, unknown> | undefined) ?? undefined,
  });
  const [rawConfig, setRawConfig] = useState(
    store?.configJson ? JSON.stringify(store.configJson, null, 2) : "",
  );
  const [status, setStatus] = useState<"idle" | "saving" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<StoreFormErrors>({});

  const updateField = <K extends keyof StoreFormPayload>(
    key: K,
    value: StoreFormPayload[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, general: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateStoreForm(form, rawConfig);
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
      const trimmedConfig = rawConfig.trim();
      const payload: StoreFormPayload = {
        name: form.name.trim(),
        code: form.code.trim(),
        baseUrl: form.baseUrl.trim(),
        requestDelayMs: form.requestDelayMs,
        maxResults: form.maxResults,
        timeoutMs: form.timeoutMs,
        isActive: form.isActive,
      };
      if (trimmedConfig) {
        payload.configJson = JSON.parse(trimmedConfig);
      }

      const response = store
        ? await updateStore(store.id, payload)
        : await createStore(payload);

      setStatus("success");
      setMessage("Supermercado guardado correctamente.");

      startTransition(() => {
        router.push("/supermarkets");
        router.refresh();
      });

      return response;
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "No se pudo guardar el supermercado.",
      );
      setErrors((current) => ({
        ...current,
        general: "No fue posible sincronizar la configuración con la API.",
      }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      <section className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" error={errors.name}>
            <input
              className={inputClassName(Boolean(errors.name))}
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Lider"
            />
          </Field>
          <Field
            label="Código"
            hint="Identificador interno del adapter."
            error={errors.code}
          >
            <input
              className={`${inputClassName(Boolean(errors.code))} font-mono`}
              value={form.code}
              onChange={(event) => updateField("code", event.target.value)}
              placeholder="lider"
            />
          </Field>
        </div>
        <Field label="URL base" error={errors.baseUrl}>
          <input
            className={inputClassName(Boolean(errors.baseUrl))}
            value={form.baseUrl}
            onChange={(event) => updateField("baseUrl", event.target.value)}
            placeholder="https://www.lider.cl"
          />
        </Field>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Parámetros técnicos
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Controla el comportamiento del scraping por tienda.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Delay (ms)" error={errors.requestDelayMs}>
            <input
              type="number"
              min="0"
              className={inputClassName(Boolean(errors.requestDelayMs))}
              value={form.requestDelayMs}
              onChange={(event) =>
                updateField("requestDelayMs", Number(event.target.value))
              }
            />
          </Field>
          <Field label="Máx. resultados" error={errors.maxResults}>
            <input
              type="number"
              min="1"
              className={inputClassName(Boolean(errors.maxResults))}
              value={form.maxResults}
              onChange={(event) =>
                updateField("maxResults", Number(event.target.value))
              }
            />
          </Field>
          <Field label="Timeout (ms)" error={errors.timeoutMs}>
            <input
              type="number"
              min="100"
              className={inputClassName(Boolean(errors.timeoutMs))}
              value={form.timeoutMs}
              onChange={(event) =>
                updateField("timeoutMs", Number(event.target.value))
              }
            />
          </Field>
        </div>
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
      </section>

      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Config JSON
          </p>
          <p className="mt-1 text-sm text-zinc-400">
            Configuración extra serializada como JSON. Déjalo vacío si no aplica.
          </p>
        </div>
        <textarea
          className={`focus-ring min-h-40 w-full rounded-md border bg-transparent px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 ${
            errors.configJson ? "border-red-300/70" : "border-white/[0.08]"
          }`}
          placeholder='{"region": "cl"}'
          value={rawConfig}
          onChange={(event) => {
            setRawConfig(event.target.value);
            setErrors((current) => ({
              ...current,
              configJson: undefined,
              general: undefined,
            }));
          }}
        />
        {errors.configJson ? (
          <p className="text-xs text-red-300">{errors.configJson}</p>
        ) : null}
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
          {status === "saving" ? "Guardando…" : "Guardar supermercado"}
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
