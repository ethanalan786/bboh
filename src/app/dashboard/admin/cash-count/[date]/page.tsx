"use client";

import { useState, useEffect, use } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Loader2, Edit, ChevronRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { AppSidebar } from "@/components/app-sidebar"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"

const panel = "rounded-2xl border border-[#1c1c1c] bg-[#0c0c0c] p-6"
const primary = "h-11 rounded-[10px] bg-[#a3cf5c] px-4 font-semibold text-[#0c1204] hover:bg-[#b5dc74] hover:text-[#0c1204]"
const ghost = "h-11 rounded-[10px] border border-[#262626] bg-transparent px-4 text-[#f4f4f4] hover:bg-white/5 hover:text-white"
const MUTED = "text-[#8a8a8a]"

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const name = (v: number) => (v >= 1 ? `$${v}` : `${Math.round(v * 100)}¢`)

const BILLS = [100, 50, 40, 20, 10, 5, 2, 1]
const COINS = [0.5, 0.25, 0.1, 0.05, 0.01]

export default function CashCountDetailPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = use(params)
  const { data: session, status } = useSession()
  const router = useRouter()
  const [cashCount, setCashCount] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  const fetchCashCount = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/cash-count?date=${date}`)
      if (response.ok) {
        setCashCount(await response.json())
      }
    } catch (error) {
      console.error('Error fetching cash count:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchCashCount()
  }, [date])

  const handleEdit = () => {
    router.push(`/dashboard/admin/cash-count/${date}/edit`)
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <Loader2 className="h-8 w-8 animate-spin text-[#a3cf5c]" aria-label="Loading" />
      </div>
    )
  }

  const counts = cashCount?.counts as Record<string, number> || {}
  const billTotal = BILLS.reduce((sum, v) => sum + (counts[v] || 0) * v, 0)
  const coinTotal = COINS.reduce((sum, v) => sum + (counts[v] || 0) * v, 0)
  const total = billTotal + coinTotal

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
              <BreadcrumbItem><BreadcrumbLink href="/dashboard/admin/cash-count">Daily Cash Count</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>{format(parseISO(date), 'MMMM d, yyyy')}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 py-6 md:px-10 md:py-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[28px] font-bold tracking-tight">Daily cash count</h1>
              <p className="mt-1 text-sm text-[#8a8a8a]">
                {format(parseISO(date), 'MMMM d, yyyy')}
                {cashCount && ` • Counted by ${cashCount.user?.name || 'Unknown'}`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => router.push('/dashboard/admin/cash-count')} className={ghost}>
                Back to report
              </Button>
              <Button onClick={handleEdit} className={primary}>
                <Edit className="mr-2 h-4 w-4" />
                Edit count
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-[#a3cf5c]" />
            </div>
          ) : cashCount ? (
            <>
              {/* Total Counted Section */}
              <div className="grid gap-4 lg:grid-cols-3">
                {/* Total Counted - Large Green Card */}
                <div className="col-span-2 rounded-2xl bg-[#a3cf5c] p-6 text-[#121a06]">
                  <p className="font-semibold">Total counted</p>
                  <p className="mt-2 text-5xl font-extrabold tabular-nums">{money(total)}</p>
                </div>

                {/* Bills */}
                <div className={panel}>
                  <p className="text-sm font-medium text-[#a0a0a0]">Bills</p>
                  <p className="mt-2 text-3xl font-bold tabular-nums">{money(billTotal)}</p>
                </div>
              </div>

              {/* Coins */}
              <div className={panel}>
                <p className="text-sm font-medium text-[#a0a0a0]">Coins</p>
                <p className="mt-2 text-3xl font-bold tabular-nums">{money(coinTotal)}</p>
              </div>

              {/* Denominations Table */}
              <div className={panel}>
                <p className="text-sm font-medium text-[#a0a0a0]">Denominations</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-[#1c1c1c]">
                        <th className="py-3 text-left text-sm font-medium text-[#8a8a8a]">Denomination</th>
                        <th className="py-3 text-right text-sm font-medium text-[#8a8a8a]">Pieces</th>
                        <th className="py-3 text-right text-sm font-medium text-[#8a8a8a]">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {BILLS.map(v => {
                        const count = counts[v] || 0
                        if (count === 0) return null
                        return (
                          <tr key={v} className="border-b border-[#1c1c1c]">
                            <td className="py-3 text-sm">{name(v)}</td>
                            <td className="py-3 text-right text-sm tabular-nums">{count}</td>
                            <td className="py-3 text-right text-sm font-semibold tabular-nums">{money(count * v)}</td>
                          </tr>
                        )
                      })}
                      {COINS.map(v => {
                        const count = counts[v] || 0
                        if (count === 0) return null
                        return (
                          <tr key={v} className="border-b border-[#1c1c1c]">
                            <td className="py-3 text-sm">{name(v)}</td>
                            <td className="py-3 text-right text-sm tabular-nums">{count}</td>
                            <td className="py-3 text-right text-sm font-semibold tabular-nums">{money(count * v)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* History Section */}
              <div className={panel}>
                <p className="text-sm font-medium text-[#a0a0a0]">History</p>
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-[#1c1c1c] bg-[#141613] p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#a3cf5c] text-[#121a06]">
                        ✓
                      </div>
                      <div>
                        <p className="font-semibold">Counted {cashCount.user?.name || 'Unknown'}</p>
                        <p className="text-sm text-[#8a8a8a]">
                          {format(parseISO(cashCount.date), 'MMMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold tabular-nums">{money(total)}</p>
                  </div>
                  <div className="rounded-xl border border-[#1c1c1c] bg-[#141613] p-4">
                    <p className="text-sm text-[#8a8a8a]">No admin changes yet</p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className="py-12 text-center text-[#8a8a8a]">No cash count data found for this date.</p>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
