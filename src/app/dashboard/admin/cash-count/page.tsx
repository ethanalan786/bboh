"use client";

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { CalendarRange } from "@/components/calendar-range"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Loader2, RefreshCw, ChevronRight, Calendar as CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'
import { type DateRange } from "react-day-picker"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"

const panel = "rounded-[22px] border border-[#1c1c1c] bg-[#0c0c0c] p-6"
const primary = "h-11 rounded-xl bg-[#a3cf5c] px-4 font-semibold text-[#0c1204] hover:bg-[#b5dc74] hover:text-[#0c1204]"
const ghost = "h-11 rounded-xl border border-[#262626] bg-transparent px-4 text-[#f4f4f4] hover:bg-white/5 hover:text-white"

const money = (n: number = 0) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// "$100" -> 100, "10¢" -> 0.1, used to sort denominations
const faceValue = (name: string) => {
  const n = parseFloat(name.replace(/[^0-9.]/g, '')) || 0
  return name.includes('¢') ? n / 100 : n
}

function Stat({ title, value, note }: { title: string; value: string; note?: string }) {
  return (
    <div className={`${panel} flex flex-col gap-2`}>
      <h2 className="text-sm font-medium text-[#a0a0a0]">{title}</h2>
      <p className="text-3xl font-bold">{value}</p>
      {note && <p className="text-sm text-[#8a8a8a]">{note}</p>}
    </div>
  )
}

export default function AdminCashCountPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [analytics, setAnalytics] = useState<any>(null)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Set default date range to last 7 days
  useEffect(() => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    const sevenDaysAgo = new Date(today)
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    sevenDaysAgo.setHours(0, 0, 0, 0)
    setDateRange({ from: sevenDaysAgo, to: today })
  }, [])

  const fetchAnalytics = useCallback(async () => {
    if (!dateRange?.from || !dateRange?.to) return

    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('dateFrom', dateRange.from.toISOString().split('T')[0])
      params.append('dateTo', dateRange.to.toISOString().split('T')[0])

      const response = await fetch(`/api/cash-count/analytics?${params.toString()}`)
      if (!response.ok) throw new Error(`Failed to fetch analytics (${response.status})`)
      setAnalytics(await response.json())
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setAnalytics(null)
    } finally {
      setIsLoading(false)
    }
  }, [dateRange])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-[#a3cf5c]" aria-label="Loading" />
      </div>
    )
  }

  const kpis = analytics?.kpis
  const total: number = kpis?.totalCashCounted ?? 0
  const denominations: any[] = [...(analytics?.breakdownData ?? [])]
    .sort((a, b) => faceValue(b.name) - faceValue(a.name))

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-black text-[#f4f4f4]">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#1c1c1c] px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin/reports">Reports</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>Daily Cash Count</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 py-6 tabular-nums md:px-10 md:py-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[28px] font-bold tracking-tight">Daily cash count</h1>
              <p className="text-sm text-[#8a8a8a]">
                {dateRange?.from ? (
                  dateRange.to ? (
                    `${format(dateRange.from, 'MMM d')} - ${format(dateRange.to, 'MMM d, yyyy')}`
                  ) : (
                    format(dateRange.from, 'MMM d, yyyy')
                  )
                ) : (
                  'Select date range'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger>
                  <Button variant="outline" className={ghost}>
                    <CalendarIcon size={16} className="mr-2" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {format(dateRange.from, 'MMM d')} - {format(dateRange.to, 'MMM d')}
                        </>
                      ) : (
                        format(dateRange.from, 'MMM d')
                      )
                    ) : (
                      'Pick date range'
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-[#0c0c0c] border-[#1c1c1c]" align="end">
                  <CalendarRange
                    dateRange={dateRange}
                    setDateRange={setDateRange}
                  />
                </PopoverContent>
              </Popover>
              <Button variant="outline" className={ghost} onClick={fetchAnalytics} disabled={isLoading}>
                <RefreshCw size={16} className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button className={primary} onClick={() => router.push(`/dashboard/admin/cash-count/${format(new Date(), 'yyyy-MM-dd')}/edit`)}>
                {format(new Date(), 'MMM d')} count
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#a3cf5c]" />
            </div>
          ) : !kpis ? (
            <p className="py-12 text-center text-[#8a8a8a]">No analytics data available. Select Refresh to try again.</p>
          ) : (
            <>
              <div className="grid gap-4 xl:grid-cols-2">
                <div className="flex flex-col justify-between gap-6 rounded-[22px] bg-[#a3cf5c] p-6 text-[#121a06]">
                  <h2 className="text-sm font-semibold">Total cash counted</h2>
                  <p className="text-6xl font-extrabold leading-none tracking-tighter 2xl:text-7xl">{money(total)}</p>
                  <div className="flex flex-wrap gap-8 text-sm">
                    <span>Bills <strong>{money(kpis.billsTotal)}</strong></span>
                    <span>Coins <strong>{money(kpis.coinsTotal)}</strong></span>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Stat title="Average daily" value={money(kpis.averageDaily)} note="Per counted day" />
                  <Stat title="Days counted" value={`${kpis.daysCounted} of ${kpis.totalDays}`}
                    note={`${(kpis.completionRate ?? 0).toFixed(0)}% completion`} />
                  <Stat title="Highest day" value={kpis.highestDay ? money(kpis.highestDay.total) : '–'} note={kpis.highestDay?.date} />
                  <Stat title="Lowest day" value={kpis.lowestDay ? money(kpis.lowestDay.total) : '–'} note={kpis.lowestDay?.date} />
                </div>
              </div>

              <div className="grid items-start gap-4 xl:grid-cols-3">
                <section className={`${panel} min-w-0 xl:col-span-2`}>
                  <h2 className="mb-4 text-sm font-medium text-[#a0a0a0]">Denomination breakdown</h2>
                  {denominations.length === 0 ? (
                    <p className="text-sm text-[#8a8a8a]">No denomination data available</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-[#8a8a8a]">
                            <th className="pb-2 pr-4 font-semibold">Denomination</th>
                            <th className="pb-2 pr-4 font-semibold">Pieces</th>
                            <th className="w-full pb-2 pr-4 font-semibold">Share of total</th>
                            <th className="pb-2 text-right font-semibold">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {denominations.map(item => (
                            <tr key={item.name} className="border-t border-[#1c1c1c]">
                              <td className="py-2.5 pr-4 font-semibold">{item.name}</td>
                              <td className="py-2.5 pr-4 text-[#8a8a8a]">{item.value}</td>
                              <td className="py-2.5 pr-4">
                                <div className="h-2 min-w-16 overflow-hidden rounded-full bg-[#1c1c1c]">
                                  <div className="h-full bg-[#a3cf5c]"
                                    style={{ width: `${total > 0 ? (item.totalValue / total) * 100 : 0}%` }} />
                                </div>
                              </td>
                              <td className="py-2.5 text-right font-semibold">{money(item.totalValue)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className={`${panel} flex flex-col gap-3`}>
                  <h2 className="text-sm font-medium text-[#a0a0a0]">Daily counts</h2>
                  {!analytics.recentActivity?.length ? (
                    <p className="text-sm text-[#8a8a8a]">No recent activity</p>
                  ) : (
                    <div className="max-h-[400px] overflow-y-auto space-y-2">
                      {analytics.recentActivity.map((activity: any) => (
                        <button key={activity.fullDate}
                          onClick={() => router.push(`/dashboard/admin/cash-count/${activity.fullDate}`)}
                          className="flex w-full items-center justify-between gap-3 rounded-[14px] bg-[#1b1d17] p-4 text-left transition-colors hover:bg-[#23261d]">
                          <div className="min-w-0">
                            <p className="font-semibold">{activity.date}</p>
                            <p className="truncate text-sm text-[#8a8a8a]">By {activity.user}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <div className="text-right">
                              <p className="font-semibold">{money(activity.total)}</p>
                              <p className={`text-sm ${activity.isCashCounted ? 'text-[#a3cf5c]' : 'text-[#f0a04b]'}`}>
                                {activity.isCashCounted ? '✓ Counted' : 'Pending'}
                              </p>
                            </div>
                            <ChevronRight className="h-4 w-4 text-[#8a8a8a]" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}