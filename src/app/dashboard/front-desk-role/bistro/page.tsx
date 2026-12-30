"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowUpRight, Package, RefreshCw, ShoppingCart, Users, Utensils } from "lucide-react";
import FdrSidebar from "@/components/front-desk-role/fdr-sidebar";
import { FdrDashboardHeader } from "@/components/front-desk-role/fdr-dashboard-header";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ITEMS = [
  { icon: ShoppingCart, label: "Sales", description: "View and manage bistro sales", href: "/dashboard/admin/bistro/sales", adminOnly: true },
  { icon: Utensils, label: "Products", description: "Manage bistro products and recipes", href: "/dashboard/admin/bistro/products", adminOnly: true },
  { icon: Package, label: "Inventory", description: "Track bistro inventory levels", href: "/dashboard/front-desk-role/bistro/inventory", adminOnly: false },
  { icon: Users, label: "Customers", description: "Manage bistro customers", href: "/dashboard/admin/bistro/customers", adminOnly: true },
  { icon: RefreshCw, label: "Square Sync", description: "Sync with Square POS", href: "/dashboard/admin/bistro/square-sync", adminOnly: true, disabled: true },
];

const MUTED = "text-neutral-500 dark:text-neutral-400";
const LINE = "border-neutral-200 dark:border-[#1e1e1e]";
const ROW = "group relative flex w-full items-center gap-5 py-6 pl-5 pr-2 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-[#0b0c0d]";

export default function BistroPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [squareOpen, setSquareOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
  }, [status, router]);

  if (status === "loading") {
    return (
      <div role="status" className={cn("flex h-screen items-center justify-center bg-white dark:bg-black", MUTED)}>
        Loading…
      </div>
    );
  }
  if (status === "unauthenticated") return null;

  const isAdmin = session?.user?.role === "ADMIN";
  const items = ITEMS.filter((i) => isAdmin || !i.adminOnly);

  return (
    <div className="flex h-screen overflow-hidden bg-white font-saprona text-neutral-900 dark:bg-black dark:text-neutral-100">
      <FdrSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <FdrDashboardHeader placeholder="Search..." />
        <main className="flex-1 overflow-y-auto px-5 py-10 sm:px-10">
          <div className="mx-auto max-w-4xl">
            <h1 className="text-5xl font-semibold tracking-tight">Bistro</h1>
            <p className={cn("mt-2", MUTED)}>Manage bistro operations</p>

            <ul className={cn("mt-10 divide-y divide-neutral-200 border-y dark:divide-[#1e1e1e]", LINE)}>
              {items.map((item) => {
                const content: ReactNode = (
                  <>
                    <span aria-hidden className={cn("absolute inset-y-5 left-0 w-0.5 bg-neutral-200 dark:bg-[#1e1e1e]", !item.disabled && "group-hover:bg-orange-500 group-focus-visible:bg-orange-500")} />
                    <item.icon className={cn("size-6 shrink-0", item.disabled ? MUTED : "text-orange-600 dark:text-orange-400")} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-2xl font-medium tracking-tight">{item.label}</span>
                      <span className={cn("block text-sm", MUTED)}>{item.description}</span>
                    </span>
                    {item.adminOnly && <span className={cn("text-xs", MUTED)}>Admin</span>}
                    {item.disabled ? (
                      <span className="text-xs text-amber-700 dark:text-amber-400">Unavailable</span>
                    ) : (
                      <ArrowUpRight className={cn("size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5", MUTED)} />
                    )}
                  </>
                );
                return (
                  <li key={item.label}>
                    {item.disabled ? (
                      <button type="button" onClick={() => setSquareOpen(true)} className={ROW}>{content}</button>
                    ) : (
                      <Link href={item.href} className={ROW}>{content}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </main>
      </div>

      <Dialog open={squareOpen} onOpenChange={setSquareOpen}>
        <DialogContent className={cn("max-w-md bg-white text-neutral-900 dark:bg-[#0b0c0d] dark:text-neutral-100", LINE)}>
          <DialogHeader>
            <DialogTitle>Square sync is unavailable</DialogTitle>
          </DialogHeader>
          <p className={cn("text-sm", MUTED)}>
            It is being reconfigured during system maintenance. Check back later or contact your administrator.
          </p>
          <button type="button" onClick={() => setSquareOpen(false)} className="h-10 w-full rounded-full bg-neutral-900 text-sm font-medium text-white dark:bg-white dark:text-black">
            Close
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}