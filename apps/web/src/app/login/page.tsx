const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const REASON_MESSAGES: Record<string, { title: string; description: string }> = {
  pending: {
    title: "Cuenta pendiente de activación",
    description:
      "Tu correo fue registrado, pero un administrador todavía debe activarlo.",
  },
  disabled: {
    title: "Cuenta deshabilitada",
    description:
      "Tu acceso fue desactivado. Contacta a un administrador si crees que es un error.",
  },
  not_workspace: {
    title: "Cuenta fuera de grupi.cl",
    description: "Solo cuentas del Workspace grupi.cl pueden ingresar.",
  },
  email_not_verified: {
    title: "Correo no verificado",
    description: "Verifica tu correo en Google y vuelve a intentar.",
  },
  expired: {
    title: "Sesión expirada",
    description: "Tu sesión caducó. Inicia sesión nuevamente.",
  },
  unauthorized: {
    title: "No pudimos iniciar sesión",
    description: "Ocurrió un error al iniciar sesión. Intenta de nuevo.",
  },
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const reasonRaw = typeof params.reason === "string" ? params.reason : null;
  const reason = reasonRaw ? REASON_MESSAGES[reasonRaw] : null;
  const from = typeof params.from === "string" ? params.from : null;

  const startUrl = new URL(`${API_BASE}/auth/google`);
  if (from) {
    startUrl.searchParams.set("from", from);
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-6 py-12">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="size-96 rounded-full bg-brand opacity-[0.07] blur-3xl" />
      </div>

      <div className="relative w-full max-w-2xl">
        <div className="relative flex min-h-[560px] flex-col justify-center overflow-hidden rounded-2xl border border-white/10 bg-surface px-6 py-20 shadow-2xl shadow-black/40">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
          />

          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-2 text-sm">
              <span className="size-2 rounded-full bg-brand shadow-[0_0_12px_2px_rgba(236,91,19,0.5)]" />
              <span className="font-medium tracking-tight text-zinc-100">
                Grupi
              </span>
              <span className="text-zinc-600">/</span>
              <span className="text-zinc-500">Price Monitor</span>
            </div>

            <h1 className="mt-8 text-xl font-medium tracking-tight text-white">
              Acceso interno
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
              Inicia sesión con la cuenta de tu Workspace
              <br />
              <span className="font-mono text-zinc-300">grupi.cl</span>
            </p>
          </div>

          {reason ? (
            <div
              role="alert"
              className="mt-6 rounded-md border border-amber-400/20 bg-amber-400/5 px-3 py-2.5"
            >
              <p className="text-xs font-medium text-amber-200">
                {reason.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-amber-100/70">
                {reason.description}
              </p>
            </div>
          ) : null}

          <a
            href={startUrl.toString()}
            className="mt-8 inline-flex w-fit items-center justify-center gap-2.5 self-center rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-white shadow-[0_8px_24px_-12px_rgba(236,91,19,0.6)] transition hover:bg-brand-soft"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-white">
              <GoogleIcon />
            </span>
            Continuar con Google
          </a>

          <p className="mt-7 text-center text-[11px] leading-relaxed text-zinc-500">
            Solo cuentas autorizadas pueden acceder
          </p>
        </div>
      </div>

      <p className="absolute bottom-6 text-[10px] uppercase tracking-[0.2em] text-zinc-700">
        Grupi · Internal Tools
      </p>
    </main>
  );
}

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      width="11"
      height="11"
      viewBox="0 0 18 18"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill="#4285F4"
        d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.614z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}
