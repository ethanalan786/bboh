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
import {
    SidebarInset,
    SidebarProvider,
    SidebarTrigger,
} from "@/components/ui/sidebar";
import {
    FileText,
    Truck,
    ChevronRight,
} from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface PurchaseCardProps {
    number: string;
    icon: React.ReactNode;
    title: string;
    description: string;
    route: string;
    theme?: "blue" | "emerald" | "purple";
}

function PurchaseCard({ number, icon, title, description, route, theme = "blue" }: PurchaseCardProps) {
    const themeColors = {
        blue: { accent: "text-blue-400", bg: "bg-blue-500/5" },
        emerald: { accent: "text-emerald-400", bg: "bg-emerald-500/5" },
        purple: { accent: "text-purple-400", bg: "bg-purple-500/5" },
    };

    const colors = themeColors[theme];

    return (
        <Link href={route} className="block">
            <div className="group bg-[#0a0a0a] rounded-xl p-5 border border-white/6 hover:border-white/10 transition-all duration-200 flex flex-col gap-4">
                <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-lg ${colors.bg} flex items-center justify-center ${colors.accent} shrink-0`}>
                        {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-white mb-1">{title}</h3>
                        <p className="text-sm text-white/50 leading-relaxed">{description}</p>
                    </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-white/30">{number}</span>
                    <ChevronRight size={16} className="text-white/30 group-hover:text-white/60 transition-colors" />
                </div>
            </div>
        </Link>
    );
}

export default function BoxApparelPurchasesPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/auth/login");
        } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
            router.push("/dashboard/front-desk-role");
        }
    }, [status, session, router]);

    const purchasePages: Array<{
        number: string;
        icon: React.ReactNode;
        title: string;
        description: string;
        route: string;
        theme?: "blue" | "emerald" | "purple";
    }> = [
        {
            number: "01",
            icon: <FileText size={20} />,
            title: "Invoices",
            description: "Manage and track apparel purchase invoices and approvals.",
            route: "/dashboard/admin/purchases/invoices",
            theme: "blue",
        },
        {
            number: "02",
            icon: <Truck size={20} />,
            title: "Suppliers",
            description: "Manage apparel suppliers and their contact information.",
            route: "/dashboard/admin/purchases/suppliers",
            theme: "emerald",
        },
    ];

    if (status === "loading") {
        return (
            <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                    <div className="flex h-screen items-center justify-center">
                        <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
                    </div>
                </SidebarInset>
            </SidebarProvider>
        );
    }

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <header className="flex h-14 shrink-0 items-center gap-2 border-b">
                    <div className="flex items-center gap-2 px-4">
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
                    </div>
                </header>

                <div className="flex flex-1 flex-col gap-6 px-4 sm:px-6 py-6">
                    <div>
                        <h1 className="text-2xl font-bold text-white mb-1">Box Apparel Purchases</h1>
                        <p className="text-sm text-white/40">
                            Manage apparel purchases, invoices, and supplier relationships.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {purchasePages.map((page) => (
                            <PurchaseCard key={page.number} {...page} />
                        ))}
                    </div>
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
