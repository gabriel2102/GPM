import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ErrorState, StatusBadge } from "@/components/ui";
import { UserRowActions } from "@/features/users/user-row-actions";
import {
  getCurrentUser,
  listManagedUsers,
  type ManagedUser,
} from "@/lib/api/client";
import { formatRelativeTime } from "@/lib/utils/format";

export default async function UsersPage() {
  const currentUserResponse = await getCurrentUser();
  if (currentUserResponse.data.role !== "admin") {
    redirect("/dashboard");
  }

  try {
    const response = await listManagedUsers();
    const users = response.data;

    return (
      <AppShell
        title="Usuarios"
        description="Gestiona quién puede ingresar a Grupi Price Monitor."
      >
        <section className="overflow-x-auto rounded-lg border border-white/[0.08]">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Último acceso</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUserResponse.data.id}
                />
              ))}
            </tbody>
          </table>
        </section>
      </AppShell>
    );
  } catch (error) {
    return (
      <AppShell title="Usuarios">
        <ErrorState
          title="No pudimos cargar los usuarios"
          description={
            error instanceof Error ? error.message : "Error desconocido"
          }
        />
      </AppShell>
    );
  }
}

function UserRow({ user, isSelf }: { user: ManagedUser; isSelf: boolean }) {
  return (
    <tr className="border-b border-white/[0.04] align-top last:border-b-0">
      <td className="px-4 py-4">
        <p className="text-sm font-medium text-white">{user.name}</p>
        <p className="mt-0.5 font-mono text-xs text-zinc-500">{user.email}</p>
      </td>
      <td className="px-4 py-4">
        <StatusBadge tone={user.role === "admin" ? "brand" : "default"}>
          {user.role}
        </StatusBadge>
      </td>
      <td className="px-4 py-4">
        <StatusBadge tone={statusTone(user.status)}>{user.status}</StatusBadge>
      </td>
      <td className="px-4 py-4 text-xs text-zinc-400">
        {user.lastLoginAt ? formatRelativeTime(user.lastLoginAt) : "—"}
      </td>
      <td className="px-4 py-4">
        <UserRowActions user={user} disabled={isSelf} />
      </td>
    </tr>
  );
}

function statusTone(status: ManagedUser["status"]) {
  if (status === "active") return "success" as const;
  if (status === "pending") return "warning" as const;
  return "danger" as const;
}
