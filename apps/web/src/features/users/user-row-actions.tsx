"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { updateManagedUser, type ManagedUser } from "@/lib/api/client";

interface Props {
  user: ManagedUser;
  disabled?: boolean;
}

export function UserRowActions({ user, disabled = false }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function runUpdate(
    payload: Parameters<typeof updateManagedUser>[1],
  ) {
    setError(null);
    startTransition(async () => {
      try {
        await updateManagedUser(user.id, payload);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al actualizar");
      }
    });
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {user.status !== "active" ? (
          <ActionButton
            label="Activar"
            tone="primary"
            disabled={disabled || pending}
            onClick={() => runUpdate({ status: "active" })}
          />
        ) : (
          <ActionButton
            label="Deshabilitar"
            tone="danger"
            disabled={disabled || pending}
            onClick={() => runUpdate({ status: "disabled" })}
          />
        )}
        {user.role === "admin" ? (
          <ActionButton
            label="Quitar admin"
            tone="default"
            disabled={disabled || pending}
            onClick={() => runUpdate({ role: "viewer" })}
          />
        ) : (
          <ActionButton
            label="Hacer admin"
            tone="default"
            disabled={disabled || pending}
            onClick={() => runUpdate({ role: "admin" })}
          />
        )}
      </div>
      {error ? <p className="text-[11px] text-amber-300">{error}</p> : null}
      {disabled ? (
        <p className="text-[11px] text-zinc-500">
          No puedes modificar tu propia cuenta.
        </p>
      ) : null}
    </div>
  );
}

function ActionButton({
  label,
  tone,
  disabled,
  onClick,
}: {
  label: string;
  tone: "primary" | "danger" | "default";
  disabled?: boolean;
  onClick: () => void;
}) {
  const tones: Record<typeof tone, string> = {
    primary: "border-success/30 bg-success/[0.06] text-success hover:bg-success/[0.12]",
    danger: "border-amber-500/30 bg-amber-500/[0.06] text-amber-200 hover:bg-amber-500/[0.12]",
    default: "border-white/[0.08] text-zinc-300 hover:bg-white/[0.03]",
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`rounded-md border px-2 py-1 text-[11px] transition disabled:opacity-50 ${tones[tone]}`}
    >
      {label}
    </button>
  );
}
