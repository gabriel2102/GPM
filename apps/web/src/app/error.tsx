"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="max-w-xl rounded-lg border border-red-400/20 bg-red-400/[0.04] p-6">
        <p className="text-[11px] font-medium uppercase tracking-wider text-red-300">
          Error de aplicación
        </p>
        <h2 className="mt-2 text-base font-medium text-white">
          No pudimos cargar la interfaz
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400">
          {error.message}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white transition hover:bg-brand-soft"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
