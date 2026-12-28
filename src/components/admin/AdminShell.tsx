"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Pill,
  FileSpreadsheet,
  UserCheck,
  FileBadge2,
  Settings,
  CalendarClock,
  QrCode,
  Users,
  ScrollText,
  BarChart3,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";
import type { AdminRole } from "@/lib/constants";

export interface CurrentAdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles: AdminRole[];
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
    roles: ["SUPERADMIN", "INVENTORY_MANAGER", "CONTENT_MANAGER"],
  },
  {
    label: "Medicines",
    href: "/admin/medicines",
    icon: Pill,
    roles: ["SUPERADMIN", "INVENTORY_MANAGER"],
  },
  {
    label: "Bulk Upload",
    href: "/admin/inventory",
    icon: FileSpreadsheet,
    roles: ["SUPERADMIN", "INVENTORY_MANAGER"],
  },
  {
    label: "Weekly Stock",
    href: "/admin/stock-history",
    icon: CalendarClock,
    roles: ["SUPERADMIN", "INVENTORY_MANAGER"],
  },
  {
    label: "Pharmacist",
    href: "/admin/pharmacist",
    icon: UserCheck,
    roles: ["SUPERADMIN", "CONTENT_MANAGER"],
  },
  {
    label: "Licences",
    href: "/admin/licences",
    icon: FileBadge2,
    roles: ["SUPERADMIN", "CONTENT_MANAGER"],
  },
  {
    label: "Store Settings",
    href: "/admin/store-settings",
    icon: Settings,
    roles: ["SUPERADMIN", "CONTENT_MANAGER"],
  },
  {
    label: "QR Code",
    href: "/admin/qr-code",
    icon: QrCode,
    roles: ["SUPERADMIN", "INVENTORY_MANAGER", "CONTENT_MANAGER"],
  },
  {
    label: "Admin Users",
    href: "/admin/users",
    icon: Users,
    roles: ["SUPERADMIN"],
  },
  {
    label: "Audit Logs",
    href: "/admin/audit-logs",
    icon: ScrollText,
    roles: ["SUPERADMIN"],
  },
  {
    label: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
    roles: ["SUPERADMIN"],
  },
];

export default function AdminShell({
  title,
  subtitle,
  allowedRoles,
  children,
}: {
  title: string;
  subtitle?: string;
  allowedRoles?: AdminRole[];
  children: ReactNode | ((user: CurrentAdminUser) => ReactNode);
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<CurrentAdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          if (active) setAuthError(json.error || "Unable to verify session.");
          return;
        }
        if (active) setUser(json.user as CurrentAdminUser);
      } catch {
        if (active) setAuthError("Network error while verifying admin session.");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadMe();
    return () => {
      active = false;
    };
  }, [pathname, router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-400">
            Verifying admin session...
          </p>
        </div>
      </div>
    );
  }

  if (authError || !user) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4 shadow-lg">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Admin Panel Unavailable
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {authError || "Please sign in to access the admin dashboard."}
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/admin/login"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              Go to Login
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
            >
              Public Site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const permitted = !allowedRoles || allowedRoles.includes(user.role);
  const visibleNav = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-slate-950 text-slate-200 flex flex-col shrink-0 transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="p-5 border-b border-slate-800 flex items-center justify-between gap-2">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
              <Image
                src="/logo.jpg"
                alt="Pal Medical Store"
                width={32}
                height={32}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-white truncate">
                Pal Medical Admin
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                Compliance Portal
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-900">
            <div className="text-xs font-bold text-white truncate">{user.name}</div>
            <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
              {user.role.replace("_", " ")}
            </span>
          </div>
          <Link
            href="/"
            target="_blank"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View Live Website
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-600/80 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <Link
            href="/compliance"
            target="_blank"
            className="shrink-0 hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Compliance Page
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!permitted ? (
            <div className="rounded-2xl bg-white border border-rose-200 p-8 text-center max-w-lg mx-auto mt-10 space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
              <p className="text-sm text-slate-600">
                Your role (<strong>{user.role}</strong>) does not have permission
                to access this section.
              </p>
              <Link
                href="/admin/dashboard"
                className="inline-block mt-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Return to Dashboard
              </Link>
            </div>
          ) : typeof children === "function" ? (
            children(user)
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
