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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Utensils,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { type DateRange } from "react-day-picker";
import { format } from "date-fns";
import { CalendarRange } from "@/components/calendar-range";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Sale = { id: string; productName: string; quantity: number; totalAmount: number; saleDate: string };

export default function BistroReportsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role");
    }
  }, [status, session, router]);

  useEffect(() => {
    async function fetchSales() {
      if (!dateRange?.from || !dateRange?.to) return;

      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("dateFrom", dateRange.from.toISOString());
        params.set("dateTo", dateRange.to.toISOString());

        const response = await fetch(`/api/bistro/sales?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          setSales(data);
        }
      } catch (error) {
        console.error("Failed to fetch bistro sales:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchSales();
  }, [dateRange]);

  // Calculate metrics
  const totalSales = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalItems = sales.reduce((sum, s) => sum + s.quantity, 0);
  const avgOrderValue = sales.length > 0 ? totalSales / sales.length : 0;

  // Group sales by date for chart
  const salesByDate = sales.reduce((acc, sale) => {
    const date = new Date(sale.saleDate).toLocaleDateString();
    acc[date] = (acc[date] || 0) + sale.totalAmount;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(salesByDate)
    .map(([date, sales]) => ({ date, sales }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  // Top products
  const productSales = sales.reduce((acc, sale) => {
    acc[sale.productName] = (acc[sale.productName] || 0) + sale.totalAmount;
    return acc;
  }, {} as Record<string, number>);

  const topProducts = Object.entries(productSales)
    .map(([name, sales]) => ({ name, sales }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);

  const salesConfig = {
    sales: {
      label: "Total Sales",
      color: "#f97316",
    },
  } satisfies ChartConfig;

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-neutral-300 dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") return null;

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/admin/reports">Reports</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Bistro</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <main className="flex-1 space-y-6 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">Bistro Reports</h1>
              <p className="text-neutral-500 dark:text-neutral-400">View bistro sales and performance metrics</p>
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <button className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0a0a0a] text-sm">
                  {dateRange?.from ? [dateRange.from, dateRange.to].filter(Boolean).map((d) => d!.toLocaleDateString()).join(" to ") : "Pick dates"}
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0a0a0a] p-0">
                <CalendarRange dateRange={dateRange} setDateRange={setDateRange} />
              </PopoverContent>
            </Popover>
          </div>

          {/* Stat Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600 dark:text-neutral-400">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-neutral-600 dark:text-neutral-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  ${totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600 dark:text-neutral-400">Items Sold</CardTitle>
                <ShoppingCart className="h-4 w-4 text-neutral-600 dark:text-neutral-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">{totalItems}</div>
              </CardContent>
            </Card>
            <Card className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-neutral-600 dark:text-neutral-400">Avg Order Value</CardTitle>
                <TrendingUp className="h-4 w-4 text-neutral-600 dark:text-neutral-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
                  ${avgOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800">
              <CardHeader>
                <CardTitle className="text-neutral-900 dark:text-neutral-100">Sales Over Time</CardTitle>
                <CardDescription className="text-neutral-500 dark:text-neutral-400">Daily revenue</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="w-6 h-6 border-2 border-neutral-300 dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-neutral-500 dark:text-neutral-400">
                    No data available
                  </div>
                ) : (
                  <ChartContainer config={salesConfig} className="h-48 w-full">
                    <ComposedChart accessibilityLayer data={chartData}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        tickMargin={10}
                        axisLine={false}
                        tick={{ fill: 'rgba(0,0,0,0.5)', fontSize: 12 }}
                      />
                      <YAxis
                        tick={{ fill: 'rgba(0,0,0,0.5)', fontSize: 10 }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `$${value}`}
                      />
                      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                      <Line
                        dataKey="sales"
                        stroke="#f97316"
                        strokeWidth={3}
                        dot={{ fill: "#f97316", r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </ComposedChart>
                  </ChartContainer>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-neutral-800">
              <CardHeader>
                <CardTitle className="text-neutral-900 dark:text-neutral-100">Top Products</CardTitle>
                <CardDescription className="text-neutral-500 dark:text-neutral-400">Best selling items</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="w-6 h-6 border-2 border-neutral-300 dark:border-white border-t-transparent dark:border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : topProducts.length === 0 ? (
                  <div className="flex items-center justify-center h-48 text-neutral-500 dark:text-neutral-400">
                    No data available
                  </div>
                ) : (
                  <div className="space-y-3">
                    {topProducts.map((product, index) => (
                      <div key={product.name} className="flex items-center justify-between py-2 border-b border-neutral-200 dark:border-neutral-800 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-orange-100 dark:bg-orange-900/60 flex items-center justify-center text-orange-600 dark:text-orange-400 text-xs font-medium">
                            {index + 1}
                          </div>
                          <p className="text-neutral-900 dark:text-neutral-100 text-sm font-medium">{product.name}</p>
                        </div>
                        <span className="text-neutral-900 dark:text-neutral-100 font-medium text-sm">${product.sales.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
