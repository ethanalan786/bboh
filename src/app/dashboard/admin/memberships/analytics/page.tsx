"use client";

import { useState, useEffect, type ReactElement, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { RefreshCw } from "lucide-react"

const RANGES = [6, 12, 24]

const panel = "rounded-2xl border border-[#1c1c1c] bg-[#0c0c0c] p-6"
const primary = "h-11 rounded-[10px] bg-[#a3cf5c] px-4 font-semibold text-[#0c1204] hover:bg-[#b5dc74] hover:text-[#0c1204]"
const ghost = "h-11 rounded-[10px] border border-[#262626] bg-transparent px-4 text-[#f4f4f4] hover:bg-white/5 hover:text-white"

const axis = { stroke: '#8a8a8a', fontSize: 12, tickLine: false, axisLine: false }
const tooltip = {
  contentStyle: { background: '#0c0c0c', border: '1px solid #262626', borderRadius: 10 },
  labelStyle: { color: '#a0a0a0' },
  itemStyle: { color: '#f4f4f4' },
}

function Panel({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <section className={`${panel} flex min-w-0 flex-col gap-4 ${className}`}>
      <h2 className="text-sm font-medium text-[#a0a0a0]">{title}</h2>
      {children}
    </section>
  )
}

function Chart({ children }: { children: ReactElement }) {
  return <ResponsiveContainer width="100%" height={300}>{children}</ResponsiveContainer>
}

function Breakdown({ items = [] }: { items?: { name: string; value: number }[] }) {
  const total = items.reduce((sum, i) => sum + i.value, 0)
  if (!total) return <p className="text-sm text-[#8a8a8a]">No memberships in this period.</p>
  return (
    <>
      {items.map(i => (
        <div key={i.name} className="flex flex-col gap-2">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-[#8a8a8a]">{i.name.replaceAll('_', ' ')}</span>
            <span className="font-semibold">{i.value} ({Math.round((i.value / total) * 100)}%)</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#1c1c1c]">
            <div className="h-full bg-[#a3cf5c]" style={{ width: `${(i.value / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </>
  )
}

export default function MembershipAnalyticsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [analytics, setAnalytics] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [months, setMonths] = useState(12)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  const fetchAnalytics = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/memberships/analytics?months=${months}`)
      if (!response.ok) throw new Error(`Failed to fetch analytics (${response.status})`)
      setAnalytics(await response.json())
    } catch (error) {
      console.error('Error fetching analytics:', error)
      setAnalytics(null)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [months])

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
      </div>
    )
  }

  const grid = <CartesianGrid vertical={false} stroke="#1c1c1c" />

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
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin/memberships">Memberships</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>Analytics</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 py-6 tabular-nums md:px-10 md:py-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[28px] font-bold tracking-tight">Analytics</h1>
            <div className="flex flex-wrap gap-1.5">
              {RANGES.map(r => (
                <Button key={r} variant="ghost" aria-pressed={months === r}
                  className={months === r ? primary : ghost} onClick={() => setMonths(r)}>
                  {r} months
                </Button>
              ))}
              <Button variant="outline" className={ghost} onClick={fetchAnalytics} disabled={isLoading}>
                <RefreshCw size={16} className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
            </div>
          ) : !analytics ? (
            <p className="py-12 text-center text-[#8a8a8a]">No analytics data available. Select Refresh to try again.</p>
          ) : (
            <>
              <Panel title="Membership growth">
                <Chart>
                  <BarChart data={analytics.membershipGrowth}>
                    {grid}
                    <XAxis dataKey="month" {...axis} />
                    <YAxis {...axis} />
                    <Tooltip {...tooltip} cursor={{ fill: '#ffffff08' }} />
                    <Legend />
                    <Bar dataKey="newMembers" name="New members" fill="#a3cf5c" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="cancelledMembers" name="Cancelled" fill="#e5604d" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="activeMembers" name="Active" fill="#4d6427" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </Chart>
              </Panel>

              <div className="grid gap-4 lg:grid-cols-2">
                <Panel title="Membership status">
                  <Breakdown items={analytics.membershipStatus} />
                </Panel>
                <Panel title="Membership types">
                  <Breakdown items={analytics.membershipDistribution} />
                </Panel>
              </div>

              <Panel title="Revenue trend">
                <Chart>
                  <LineChart data={analytics.revenueTrend}>
                    {grid}
                    <XAxis dataKey="month" {...axis} />
                    <YAxis {...axis} tickFormatter={(v: any) => v ? `$${Number(v).toLocaleString('en-US')}` : ''} />
                    <Tooltip {...tooltip} formatter={(v: any) => v ? `$${Number(v).toLocaleString('en-US')}` : ''} />
                    <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#a3cf5c" strokeWidth={2} dot={false} />
                  </LineChart>
                </Chart>
              </Panel>

              <div className="grid gap-4 xl:grid-cols-2">
                <Panel title="Attendance trend">
                  <Chart>
                    <BarChart data={analytics.attendanceTrend}>
                      {grid}
                      <XAxis dataKey="month" {...axis} />
                      <YAxis {...axis} />
                      <Tooltip {...tooltip} cursor={{ fill: '#ffffff08' }} />
                      <Legend />
                      <Bar dataKey="totalVisits" name="Total visits" fill="#4d6427" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="uniqueVisitors" name="Unique visitors" fill="#c4e88a" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </Chart>
                </Panel>
                <Panel title="Retention and churn">
                  <Chart>
                    <LineChart data={analytics.retentionVsChurn}>
                      {grid}
                      <XAxis dataKey="month" {...axis} />
                      <YAxis {...axis} />
                      <Tooltip {...tooltip} />
                      <Legend />
                      <Line type="monotone" dataKey="retained" name="Retained" stroke="#a3cf5c" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="churned" name="Churned" stroke="#e5604d" strokeWidth={2} dot={false} />
                    </LineChart>
                  </Chart>
                </Panel>
              </div>
            </>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}