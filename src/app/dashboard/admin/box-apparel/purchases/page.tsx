"use client";

import { AppSidebar } from "@/components/app-sidebar";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import {
    ArrowUpRight,
    DollarSign,
    FileText,
    Package,
    Plus,
    TrendingUp,
    Truck,
    type LucideIcon,
} from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const BASE = "/dashboard/admin/purchases";

const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fbf52] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]";

const cardMotion = "group transition duration-200 motion-safe:hover:-translate-y-0.5";

const INSIGHTS: Array<{ title: string; description: string; href: string; icon: LucideIcon; color: string }> = [
    {
        title: "Purchase history",
        description: "View all apparel purchases and their costs.",
        href: "/dashboard/admin/reports/purchase-history",
        icon: Package,
        color: "text-[#8fbf52]",
    },
    {
        title: "Landed cost",
        description: "Breakdown of shipping, customs and other costs.",
        href: "/dashboard/admin/reports/landed-cost",
        icon: DollarSign,
        color: "text-[#8fbf52]",
    },
];

function Arrow({ className = "" }: { className?: string }) {
    return (
        <ArrowUpRight
            aria-hidden
            className={`size-5 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 ${className}`}
        />
    );
}

export default function BoxApparelPurchasesPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const isAdmin = session?.user?.role === "ADMIN";

    useEffect(() => {
        if (status === "unauthenticated") {
            router.replace("/auth/login");
        } else if (status === "authenticated" && !isAdmin) {
            router.replace("/dashboard/front-desk-role");
        }
    }, [status, isAdmin, router]);

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset className="bg-[#141414] text-[#f4f4f2]">
                <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#242424] px-4">
                    <SidebarTrigger className="-ml-1" />
                    <Breadcrumb>
                        <BreadcrumbList>
                            <BreadcrumbItem className="hidden md:block">
                                <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator className="hidden md:block" />
                            <BreadcrumbItem className="hidden md:block">
                                <BreadcrumbLink href="/dashboard/admin/box-apparel">Box Apparel</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator className="hidden md:block" />
                            <BreadcrumbItem>
                                <BreadcrumbPage>Purchases</BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                </header>

                {status !== "authenticated" || !isAdmin ? (
                    <div role="status" aria-label="Loading" className="flex flex-1 items-center justify-center">
                        <div className="size-8 animate-spin rounded-full border-2 border-[#6b9a32] border-t-transparent" />
                    </div>
                ) : (
                    <div className="mx-auto flex w-full max-w-300 flex-col gap-4 px-4 py-8 sm:px-8 sm:py-12">
                        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <h1 className="text-3xl font-bold sm:text-[40px] sm:leading-11.5">Purchases</h1>
                                <p className="mt-1.5 text-[15px] text-[#9b9b97]">
                                    Apparel purchases, invoices and supplier management.
                                </p>
                            </div>
                            <Link
                                href="/dashboard/admin/purchases/invoices/create"
                                className={`flex h-12 items-center gap-2 rounded-[14px] bg-[#6b9a32] px-5 text-[15px] font-bold text-[#141414] hover:brightness-110 ${focusRing}`}
                            >
                                <Plus aria-hidden className="size-4.5" strokeWidth={2.5} />
                                Add invoice
                            </Link>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            <Link
                                href={`${BASE}/invoices`}
                                className={`flex min-h-70 flex-col justify-between rounded-[28px] bg-[#6b9a32] p-8 text-[#141414] md:col-span-2 ${cardMotion} ${focusRing}`}
                            >
                                <div className="flex justify-between">
                                    <FileText aria-hidden className="size-8" />
                                    <Arrow />
                                </div>
                                <div>
                                    <h2 className="text-[40px] font-bold leading-tight">Invoices</h2>
                                    <p className="mt-1 font-semibold">Upload, review and approve purchase invoices.</p>
                                </div>
                            </Link>

                            <Link
                                href={`${BASE}/suppliers`}
                                className={`flex min-h-55 flex-col justify-between rounded-[28px] bg-[#f4f4f2] p-8 text-[#141414] ${cardMotion} ${focusRing}`}
                            >
                                <div className="flex justify-between">
                                    <Truck aria-hidden className="size-16" strokeWidth={1.5} />
                                    <Arrow />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold">Suppliers</h2>
                                    <p className="mt-1 text-sm">Manage supplier contacts and details.</p>
                                </div>
                            </Link>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            {INSIGHTS.map(({ title, description, href, icon: Icon, color }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className={`flex min-h-50 flex-col justify-between gap-8 rounded-3xl bg-[#1c1c1c] p-6 hover:bg-[#222222] ${cardMotion} ${focusRing}`}
                                >
                                    <div className="flex justify-between">
                                        <Icon aria-hidden className={`size-6 ${color}`} />
                                        <Arrow className="text-[#9b9b97]" />
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-bold">{title}</h2>
                                        <p className="mt-1.5 text-sm leading-5 text-[#9b9b97]">{description}</p>
                                    </div>
                                </Link>
                            ))}
                        </div>

                        <Link
                            href="/dashboard/admin/reports/supplier-purchases"
                            className={`group flex min-h-20 items-center gap-4 rounded-[20px] border border-[#2c2c2c] px-6 py-4 transition-colors hover:border-[#4a4a4a] ${focusRing}`}
                        >
                            <TrendingUp aria-hidden className="size-6 shrink-0 text-[#8fbf52]" />
                            <div className="flex-1">
                                <h2 className="font-bold">Supplier purchases</h2>
                                <p className="text-sm text-[#9b9b97]">Total spend per supplier by period.</p>
                            </div>
                            <Arrow className="text-[#9b9b97]" />
                        </Link>
                    </div>
                )}
            </SidebarInset>
        </SidebarProvider>
    );
}
