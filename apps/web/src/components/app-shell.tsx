import type { PropsWithChildren, ReactNode } from "react";

import { getCurrentUserSafe } from "@/lib/api/client";

import { SidebarNav } from "./sidebar-nav";
import { UserMenu } from "./user-menu";

export async function AppShell({
  title,
  description,
  actions,
  children,
}: PropsWithChildren<{
  title: string;
  description?: string;
  actions?: ReactNode;
}>) {
  const user = await getCurrentUserSafe();

  return (
    <div className="app-shell-grid">
      <aside className="flex flex-col border-r border-white/[0.08] bg-background px-5 py-6">
        <div className="px-2">
          <p className="text-sm font-semibold text-white">Grupi</p>
          <p className="mt-0.5 text-xs text-zinc-500">Price Monitor</p>
        </div>

        <div className="mt-8 flex-1">
          <SidebarNav isAdmin={user?.role === "admin"} />
        </div>

        {user ? <UserMenu user={user} /> : null}
      </aside>

      <div className="min-w-0">
        <header className="border-b border-white/[0.08] bg-background px-8 py-7">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-2xl font-medium tracking-tight text-white">
                {title}
              </h1>
              {description ? (
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-400">
                  {description}
                </p>
              ) : null}
            </div>
            {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
          </div>
        </header>

        <main className="px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
