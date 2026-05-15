"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteTrackedProduct, updateTrackedProduct } from "@/lib/api/client";

export function ToggleProductButton({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleToggle = async () => {
    setLoading(true);
    setMessage("");

    try {
      await updateTrackedProduct(id, { isActive: !isActive });
      setMessage(isActive ? "Producto desactivado." : "Producto reactivado.");
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo actualizar.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Esto eliminará el producto monitoreado. ¿Continuar?")) {
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await deleteTrackedProduct(id);
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo eliminar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={handleToggle}
        disabled={loading}
        className="w-full rounded-md border border-white/[0.12] bg-transparent px-3 py-1.5 text-sm text-zinc-200 transition hover:bg-white/[0.04] hover:text-white disabled:opacity-60"
      >
        {loading ? "Procesando…" : isActive ? "Desactivar" : "Activar"}
      </button>
      <button
        type="button"
        onClick={handleDelete}
        disabled={loading}
        className="w-full rounded-md border border-red-400/20 bg-transparent px-3 py-1.5 text-sm text-red-300 transition hover:bg-red-400/[0.06] disabled:opacity-60"
      >
        Eliminar
      </button>
      {message ? <p className="text-xs text-zinc-500">{message}</p> : null}
    </div>
  );
}
