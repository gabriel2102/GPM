"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils/cn";

const baseNavigation = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/monitored-products", label: "Productos" },
  { href: "/supermarkets", label: "Supermercados" },
  { href: "/history", label: "Historial" },
  { href: "/settings", label: "Configuración" },
];

const adminNavigation = [{ href: "/settings/users", label: "Usuarios" }];

export function SidebarNav({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const navigation = isAdmin
    ? [...baseNavigation, ...adminNavigation]
    : baseNavigation;

  return (
    <nav className="space-y-0.5">
      {navigation.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center rounded-md px-3 py-2 text-sm transition",
              isActive
                ? "bg-white/[0.06] text-white"
                : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-100",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
