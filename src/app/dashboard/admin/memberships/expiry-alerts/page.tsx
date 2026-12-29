"use client";

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Mail, Phone, RefreshCw } from "lucide-react"

type Filter = 'all' | 'expired' | '7days' | '15days' | '30days'

const FILTERS: [Filter, string][] = [
  ['all', 'All'], ['expired', 'Expired'], ['7days', '7 days'], ['15days', '15 days'], ['30days', '30 days'],
]

interface Member {
  id: string
  firstName: string
  lastName: string
  email: string
  cellPhone?: string
  endDate: string
  membership?: { membershipType?: string; membershipSubtype?: string }
}

const panel = "rounded-2xl border border-[#1c1c1c] bg-[#0c0c0c] p-6"
const primary = "h-11 rounded-[10px] bg-[#a3cf5c] px-4 font-semibold text-[#0c1204] hover:bg-[#b5dc74] hover:text-[#0c1204]"
const ghost = "h-11 rounded-[10px] border border-[#262626] bg-transparent px-4 text-[#f4f4f4] hover:bg-white/5 hover:text-white"

const getDaysUntilExpiry = (endDate: string) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const expiry = new Date(endDate)
  expiry.setHours(0, 0, 0, 0)
  return Math.round((expiry.getTime() - today.getTime()) / 86_400_000)
}

const label = (v?: string) =>
  (v ?? '').replaceAll('_', ' ').toLowerCase().replace(/^./, c => c.toUpperCase())

const tone = (days: number) => (days < 0 ? '#e5604d' : days <= 15 ? '#f0a04b' : '#c4e88a')

const timing = (days: number) => {
  if (days === 0) return 'Expires today'
  const n = Math.abs(days)
  const unit = n === 1 ? 'day' : 'days'
  return days < 0 ? `${n} ${unit} ago` : `${n} ${unit} left`
}

export default function MembershipExpiryAlertsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [expiringMembers, setExpiringMembers] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  const fetchExpiringMembers = async () => {
    setIsLoading(true)
    setHasError(false)
    try {
      const response = await fetch('/api/memberships/expiring?days=30')
      if (!response.ok) throw new Error(`Failed to fetch expiring members (${response.status})`)
      setExpiringMembers(await response.json())
    } catch (error) {
      console.error('Error fetching expiring members:', error)
      setHasError(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchExpiringMembers()
  }, [])

  const getMembers = (key: Filter): Member[] => {
    const e = expiringMembers
    if (!e) return []
    const lists: Record<Exclude<Filter, 'all'>, Member[]> = {
      expired: e.expired || [],
      '7days': e.expiringIn7Days || [],
      '15days': e.expiringIn15Days || [],
      '30days': e.expiringIn30Days || [],
    }
    // The day ranges can overlap, so keep each membership once
    const list = key === 'all'
      ? Array.from(new Map(Object.values(lists).flat().map(m => [m.id, m])).values())
      : lists[key]
    return [...list].sort((a, b) => getDaysUntilExpiry(a.endDate) - getDaysUntilExpiry(b.endDate))
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
      </div>
    )
  }

  const all = getMembers('all')
  const members = getMembers(filter)
  const days = all.map(m => getDaysUntilExpiry(m.endDate))
  const segments = [
    { label: 'expired', color: '#e5604d', count: days.filter(d => d < 0).length },
    { label: 'within 7 days', color: '#f0a04b', count: days.filter(d => d >= 0 && d <= 7).length },
    { label: 'in 8–15 days', color: '#c4e88a', count: days.filter(d => d > 7 && d <= 15).length },
    { label: 'in 16–30 days', color: '#4d6427', count: days.filter(d => d > 15).length },
  ]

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
              <BreadcrumbItem><BreadcrumbPage>Expiry alerts</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-4 py-6 tabular-nums md:px-10 md:py-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[28px] font-bold tracking-tight">Expiry alerts</h1>
            <Button variant="outline" className={ghost} onClick={fetchExpiringMembers} disabled={isLoading}>
              <RefreshCw size={16} className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <RefreshCw className="h-8 w-8 animate-spin text-[#a3cf5c]" />
            </div>
          ) : hasError ? (
            <p className="py-12 text-center text-[#8a8a8a]">Couldn’t load memberships. Select Refresh to try again.</p>
          ) : (
            <>
              <section className={`${panel} flex flex-col gap-4`}>
                <h2 className="text-sm font-medium text-[#a0a0a0]">Memberships needing attention</h2>
                <div className="text-[56px] font-semibold leading-none tracking-tighter text-[#c4e88a]">{all.length}</div>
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
              </section>

              <section className={`${panel} flex flex-col gap-4`}>
                <div className="flex flex-wrap gap-1.5">
                  {FILTERS.map(([key, text]) => (
                    <Button key={key} variant="ghost" aria-pressed={filter === key}
                      className={filter === key ? primary : ghost} onClick={() => setFilter(key)}>
                      {text} ({getMembers(key).length})
                    </Button>
                  ))}
                </div>

                {members.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#8a8a8a]">No memberships match this filter. Try another range.</p>
                ) : (
                  <ul className="divide-y divide-[#1c1c1c]">
                    {members.map(m => {
                      const d = getDaysUntilExpiry(m.endDate)
                      const plan = [label(m.membership?.membershipType), label(m.membership?.membershipSubtype)]
                        .filter(Boolean).join(', ')
                      return (
                        <li key={m.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
                          <div className="min-w-0 flex-1 basis-56">
                            <div className="font-medium">{m.firstName} {m.lastName}</div>
                            <div className="truncate text-sm text-[#8a8a8a]">{m.email}</div>
                            {m.cellPhone && <div className="text-sm text-[#8a8a8a]">{m.cellPhone}</div>}
                          </div>
                          <div className="basis-48 text-sm text-[#8a8a8a]">{plan}</div>
                          <div className="basis-32 text-right">
                            <div className="text-sm font-semibold" style={{ color: tone(d) }}>{timing(d)}</div>
                            <div className="text-sm text-[#8a8a8a]">
                              {new Date(m.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <a href={`mailto:${m.email}`} aria-label={`Email ${m.firstName} ${m.lastName}`} className={ghost}>
                              <Mail size={16} />
                            </a>
                            {m.cellPhone && (
                              <a href={`tel:${m.cellPhone}`} aria-label={`Call ${m.firstName} ${m.lastName}`} className={ghost}>
                                <Phone size={16} />
                              </a>
                            )}
                          </div>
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