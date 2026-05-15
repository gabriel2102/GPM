"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

import { searchTrackedProduct } from "@/lib/api/client";

export function SearchNowButton({
  productId,
  label = "Buscar ahora",
  size = "default",
}: {
  productId: string;
  label?: string;
  size?: "default" | "compact";
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  const handleSearch = async () => {
    setStatus("loading");
    setMessage("");

    try {
      const response = await searchTrackedProduct(productId, {});
      setStatus("success");
      setMessage(`Búsqueda ejecutada: ${response.data.status}`);
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "No se pudo ejecutar la búsqueda",
      );
    }
  };

  const buttonClass =
    size === "compact"
      ? "inline-flex items-center justify-center rounded-md border border-white/[0.12] bg-transparent px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
      : "inline-flex items-center justify-center rounded-md border border-white/[0.12] bg-transparent px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:bg-white/[0.04] hover:text-white disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className={size === "compact" ? "inline-flex flex-col items-start gap-1" : "space-y-1.5"}>
      <button
        type="button"
        onClick={handleSearch}
        disabled={status === "loading"}
        className={buttonClass}
      >
        {status === "loading" ? "Buscando…" : label}
      </button>
      {message ? (
        <p
          className={`text-[11px] ${
            status === "error" ? "text-red-300" : "text-success"
          }`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
