"use client";

import { useState, useEffect, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from "@/components/app-sidebar"
import { CalendarRange } from "@/components/calendar-range"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Calendar as CalendarIcon, RefreshCw } from "lucide-react"
import { type DateRange } from "react-day-picker"

type Filter = 'all' | 'expired' | '7days' | '15days' | '30days'

const FILTERS: [Filter, string][] = [
  ['all', 'All'], ['expired', 'Expired'], ['7days', '7 days'], ['15days', '15 days'], ['30days', '30 days'],
]

const panel = "rounded-2xl border border-[#1c1c1c] bg-[#0c0c0c] p-6"
const primary = "h-11 rounded-[10px] bg-[#a3cf5c] px-4 font-semibold text-[#0c1204] hover:bg-[#b5dc74]"
const ghost = "h-11 rounded-[10px] border border-[#262626] bg-transparent px-4 text-[#f4f4f4] hover:bg-white/5 hover:text-white"

function Panel({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={`${panel} flex flex-col gap-4 ${className}`}>
      <h2 className="text-sm font-medium text-[#a0a0a0]">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, value, warn }: { label: string; value: ReactNode; warn?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 text-sm ${warn ? 'text-[#f0a04b]' : ''}`}>
      <span className={warn ? '' : 'text-[#8a8a8a]'}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  )
}

// Local date as YYYY-MM-DD (toISOString shifts the day in UTC+ timezones)
const toDateParam = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function MembershipDashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [stats, setStats] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [expiryFilter, setExpiryFilter] = useState<Filter>('all')
  const [expiringMembers, setExpiringMembers] = useState<any>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Set default date range to last 30 days
  useEffect(() => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(today.getDate() - 30)
    thirtyDaysAgo.setHours(0, 0, 0, 0)
    setDateRange({ from: thirtyDaysAgo, to: today })
  }, [])

  // Fetch membership stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!dateRange?.from || !dateRange?.to) return

      setIsLoading(true)
      try {
        const params = new URLSearchParams({
          dateFrom: toDateParam(dateRange.from),
          dateTo: toDateParam(dateRange.to),
        })
        const response = await fetch(`/api/dashboard/membership-stats?${params}`)
        if (!response.ok) throw new Error('Failed to fetch stats')
        setStats(await response.json())
      } catch (error) {
        console.error('Error fetching stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [dateRange])

  // Fetch expiring members for the bottom section
  useEffect(() => {
    const fetchExpiringMembers = async () => {
      try {
        const response = await fetch('/api/memberships/expiring?days=30')
        if (!response.ok) throw new Error('Failed to fetch expiring members')
        setExpiringMembers(await response.json())
      } catch (error) {
        console.error('Error fetching expiring members:', error)
      }
    }

    fetchExpiringMembers()
  }, [])

  const getMembers = (filter: Filter): any[] => {
    const e = expiringMembers
    if (!e) return []
    const lists = {
      expired: e.expired || [],
      '7days': e.expiringIn7Days || [],
      '15days': e.expiringIn15Days || [],
      '30days': e.expiringIn30Days || [],
    }
    if (filter !== 'all') return lists[filter]
    // The day ranges can overlap, so keep each membership once
    return Array.from(new Map(Object.values(lists).flat().map((m: any) => [m.id, m])).values())
  }

  const getDaysUntilExpiry = (endDate: string) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return Math.ceil((new Date(endDate).getTime() - today.getTime()) / 86_400_000)
  }

  const showAlerts = (filter: Filter) => {
    setExpiryFilter(filter)
    document.getElementById('expiry-alerts')?.scrollIntoView({ behavior: 'smooth' })
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
      </div>
    )
  }

  const members = getMembers(expiryFilter)
  const due7 = stats?.expiringIn7Days ?? 0
  const due15 = stats?.expiringIn15Days ?? 0
  const due30 = stats?.expiringIn30Days ?? 0
  const segments = [
    { count: due7, label: 'within 7 days', color: '#e5604d' },
    { count: Math.max(due15 - due7, 0), label: 'in 8–15 days', color: '#f0a04b' },
    { count: Math.max(due30 - due15, 0), label: 'in 16–30 days', color: '#4d6427' },
  ]

  const toNumber = (v: unknown) => Number(String(v ?? '').replace(/[^0-9.-]/g, ''))
  const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
  const revenue = toNumber(stats?.totalRevenue)
  const sales = stats?.totalSales != null ? toNumber(stats.totalSales) : null

  const plans: any[] = stats?.membershipDistribution ?? []
  const planTotal = plans.reduce((sum, p) => sum + p.count, 0) || 1

  const shortDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="bg-black text-[#f4f4f4]">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#1c1c1c] px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin/memberships">Memberships</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>Dashboard</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 py-6 tabular-nums md:px-10 md:py-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[28px] font-bold tracking-tight">Memberships</h1>
            <Popover>
              <PopoverTrigger>
                <Button variant="outline" className={ghost}>
                  <CalendarIcon size={16} className="mr-2" />
                  {dateRange?.from
                    ? dateRange.to
                      ? `${shortDate(dateRange.from)} – ${shortDate(dateRange.to)}, ${dateRange.to.getFullYear()}`
                      : shortDate(dateRange.from)
                    : 'Pick a date range'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto border-[#262626] bg-[#0c0c0c] p-0" align="end">
                <CalendarRange dateRange={dateRange} setDateRange={setDateRange} />
              </PopoverContent>
            </Popover>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
            </div>
          ) : !stats ? (
            <p className="py-12 text-center text-[#8a8a8a]">No data available for the selected period</p>
          ) : (
            <>
              <div className="grid gap-4 xl:grid-cols-5">
                <Panel title="Renewals due in the next 30 days" className="xl:col-span-3">
                  <div className="text-[56px] font-semibold leading-none tracking-tighter text-[#c4e88a]">{due30}</div>
                  <div className="flex h-2 gap-[3px] overflow-hidden rounded-full bg-[#1c1c1c]">
                    {segments.filter(s => s.count > 0).map(s => (
                      <div key={s.label} style={{ flex: s.count, background: s.color }} />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-[#8a8a8a]">
                    {segments.map(s => (
                      <span key={s.label} className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                        {s.count} {s.label}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button className={primary} onClick={() => showAlerts('30days')}>Start renewal outreach</Button>
                    <Button variant="outline" className={ghost} onClick={() => router.push('/dashboard/admin/memberships/expiry-alerts')}>
                      View expired members
                    </Button>
                  </div>
                </Panel>

                <Panel title="Total revenue" className="xl:col-span-2">
                  <div className="text-[56px] font-semibold leading-none tracking-tighter">{money(revenue)}</div>
                  {sales !== null && (
                    <>
                      <Row label="Memberships" value={money(sales)} />
                      <Row label="Other sources" value={money(revenue - sales)} />
                    </>
                  )}
                  <Row label="Card / cash payments" value={`${stats.cardPayments} / ${stats.cashPayments}`} />
                </Panel>
              </div>

              <section className={`${panel} grid grid-cols-2 gap-4 md:grid-cols-4`}>
                {[
                  ['Active members', stats.totalActiveMembers],
                  ['New members', stats.newMembers],
                  ['Expired, not renewed', stats.expiredMemberships],
                  ['Renewed', stats.renewedMemberships],
                ].map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <h2 className="text-sm font-medium text-[#a0a0a0]">{label}</h2>
                    <span className="text-[32px] font-semibold tracking-tight">{value}</span>
                  </div>
                ))}
              </section>

              <div className="grid gap-4 lg:grid-cols-3">
                <Panel title="Plans">
                  {plans.filter(p => p.count > 0).map(p => (
                    <div key={p.type} className="flex flex-col gap-2">
                      <Row label={p.type.replaceAll('_', ' ').toLowerCase().replace(/^./, (c: string) => c.toUpperCase())} value={p.count} />
                      <div className="h-2 overflow-hidden rounded-full bg-[#1c1c1c]">
                        <div className="h-full bg-[#a3cf5c]" style={{ width: `${(p.count / planTotal) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </Panel>
                <Panel title="Attendance">
                  <Row label="Total visits" value={stats.totalVisits} />
                  <Row label="Unique visitors" value={stats.uniqueVisitors} />
                  <Row label="Average visits per member" value={stats.avgVisitsPerMember} />
                  <Row label="No visit in 30 days" value={stats.inactiveMembers} warn />
                </Panel>
                <Panel title="Retention">
                  <Row label="Retention rate" value={stats.retentionRate} />
                  <Row label="Churn rate" value={stats.churnRate} />
                  <Row label="Average duration" value={stats.avgMembershipDuration} />
                  <Row label="Cancelled" value={stats.cancelledMemberships} />
                </Panel>
              </div>

              <section id="expiry-alerts" className={`${panel} flex flex-col gap-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-medium text-[#a0a0a0]">Expiry alerts</h2>
                  <div className="flex flex-wrap gap-1.5">
                    {FILTERS.map(([key, label]) => (
                      <Button key={key} variant="ghost" aria-pressed={expiryFilter === key}
                        className={expiryFilter === key ? primary : ghost} onClick={() => setExpiryFilter(key)}>
                        {label} ({getMembers(key).length})
                      </Button>
                    ))}
                  </div>
                </div>
                {members.length === 0 ? (
                  <p className="text-sm text-[#8a8a8a]">No memberships match this filter. Try another range.</p>
                ) : (
                  <ul className="divide-y divide-[#1c1c1c]">
                    {members.slice(0, 5).map((m: any) => {
                      const days = getDaysUntilExpiry(m.endDate)
                      return (
                        <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <div className="font-medium">{m.firstName} {m.lastName}</div>
                            <div className="truncate text-sm text-[#8a8a8a]">{m.email}</div>
                          </div>
                          <span className={`shrink-0 text-sm font-medium ${days < 0 ? 'text-[#e5604d]' : days <= 15 ? 'text-[#f0a04b]' : 'text-[#c4e88a]'}`}>
                            {days < 0 ? `${-days} days ago` : `${days} days left`}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}