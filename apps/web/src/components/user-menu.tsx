"use client";

import { useState, useTransition } from "react";

import { logout, type CurrentUser } from "@/lib/api/client";


export function UserMenu({ user }: { user: CurrentUser }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleLogout() {
    setError(null);
    startTransition(async () => {
      try {
        await logout();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al cerrar sesión");
        return;
      }
      window.location.href = "/login";
    });
  }

  return (
    <div className="border-t border-white/[0.08] px-2 py-4">
      <div className="flex items-center gap-2.5 px-2">
        <Avatar user={user} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-white">{user.name}</p>
          <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        className="mt-3 w-full rounded-md px-3 py-1.5 text-left text-xs text-zinc-400 transition hover:bg-white/[0.03] hover:text-white disabled:opacity-50"
      >
        {pending ? "Cerrando sesión…" : "Cerrar sesión"}
      </button>
      {error ? (
        <p className="mt-1 px-3 text-[11px] text-amber-300">{error}</p>
      ) : null}
    </div>
  );
}

function Avatar({ user }: { user: CurrentUser }) {
  const [failed, setFailed] = useState(false);
  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (user.picture && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.picture}
        alt=""
        width={28}
        height={28}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-7 rounded-full object-cover"
      />
    );
  }
  return (
    <div className="flex size-7 items-center justify-center rounded-full bg-white/[0.08] text-[10px] font-medium text-white">
      {initials || "?"}
    </div>
  );
}
