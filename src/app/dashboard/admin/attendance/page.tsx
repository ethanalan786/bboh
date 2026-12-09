"use client"

import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatClock, formatHours, startOfDay } from "@/lib/attendance-utils"
import { ChevronDown, ChevronRight, RefreshCw, Search, Timeline } from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from "react"

interface Employee {
  id: string
  name: string
  email: string
  role: string
  phone?: string
}

interface AttendanceRecord {
  id: string
  userId: string
  user: Employee
  clockIn: string
  clockOut: string | null
  isLate: boolean
  totalWorkedHours: number
  totalBreakHours: number
  breaks: Array<{ id: string; breakStart: string; breakEnd: string | null }>
}

type State = 'working' | 'on-break' | 'clocked-out'
type Filter = 'all' | State

const STATE_META: Record<State, { label: string; dot: string; text: string; rank: number }> = {
  working: { label: 'Working', dot: 'bg-emerald-400', text: 'text-white', rank: 0 },
  'on-break': { label: 'On break', dot: 'bg-amber-400', text: 'text-white', rank: 1 },
  'clocked-out': { label: 'Clocked out', dot: 'bg-white/20', text: 'text-white/50', rank: 2 },
}

const REFRESH_MS = 30_000
const TICK_MS = 15_000

const ts = (value: string) => new Date(value).getTime()
const msToHours = (ms: number) => ms / 3_600_000

const getState = (record: AttendanceRecord): State => {
  if (record.clockOut) return 'clocked-out'
  return record.breaks.some(b => !b.breakEnd) ? 'on-break' : 'working'
}

// An open break counts until clock-out (or now)
const breakMsOf = (record: AttendanceRecord, now: number) => {
  const end = record.clockOut ? ts(record.clockOut) : now
  return record.breaks.reduce(
    (sum, b) => sum + Math.max(0, (b.breakEnd ? ts(b.breakEnd) : end) - ts(b.breakStart)),
    0
  )
}

const workedMsOf = (record: AttendanceRecord, now: number) => {
  const end = record.clockOut ? ts(record.clockOut) : now
  return Math.max(0, end - ts(record.clockIn) - breakMsOf(record, now))
}

function Stat({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="px-5 py-4">
      <p className="flex items-center gap-2 text-xs text-white/40">
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
        {label}
      </p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{value}</p>
    </div>
  )
}

export default function LiveAttendancePage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const isAdmin = status === "authenticated" && session?.user?.role === 'ADMIN'

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Always load today's records; filtering happens on the client so the counts stay correct
  const fetchAttendance = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true)
    try {
      const params = new URLSearchParams({ startDate: startOfDay(new Date()).toISOString() })
      console.debug('[live] fetch', params.toString(), silent ? '(silent)' : '')
      const response = await fetch(`/api/admin/attendance?${params}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Could not load attendance')
      const data = await response.json()
      const list: AttendanceRecord[] = data.attendanceRecords || []
      console.debug('[live] loaded', list.length)
      setRecords(list)
      setNow(Date.now())
      setUpdatedAt(Date.now())
      setError(null)
    } catch (err) {
      console.error('[live] fetch failed', err)
      setError(err instanceof Error ? err.message : 'Could not load attendance')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  // Poll every 30s, but only while the tab is visible; refresh immediately when it comes back
  useEffect(() => {
    if (!isAdmin) return
    fetchAttendance()

    let interval: ReturnType<typeof setInterval> | null = null
    const start = () => {
      if (!interval) interval = setInterval(() => fetchAttendance(true), REFRESH_MS)
    }
    const stop = () => {
      if (interval) clearInterval(interval)
      interval = null
    }
    const onVisibility = () => {
      if (document.hidden) {
        console.debug('[live] tab hidden, polling paused')
        stop()
      } else {
        console.debug('[live] tab visible, refreshing')
        fetchAttendance(true)
        start()
      }
    }

    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [isAdmin, fetchAttendance])

  // Keeps the "Worked" and "Break" timers moving between fetches
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(tick)
  }, [])

  // One row per employee: status from the latest record, totals across all of today's records
  const rows = useMemo(() => {
    const map = new Map<string, { user: Employee; latest: AttendanceRecord; workedMs: number; breakMs: number; late: boolean }>()
    // Sort newest first so the first record per user is always the latest
    const sorted = [...records].sort((a, b) => ts(b.clockIn) - ts(a.clockIn))
    sorted.forEach(record => {
      const existing = map.get(record.userId)
      if (!existing) {
        map.set(record.userId, {
          user: record.user,
          latest: record,
          workedMs: workedMsOf(record, now),
          breakMs: breakMsOf(record, now),
          late: record.isLate,
        })
      } else {
        existing.workedMs += workedMsOf(record, now)
        existing.breakMs += breakMsOf(record, now)
        existing.late = existing.late || record.isLate
      }
    })
    return Array.from(map.values())
  }, [records, now])

  const counts = useMemo(() => {
    const c = { working: 0, 'on-break': 0, 'clocked-out': 0 }
    rows.forEach(r => { c[getState(r.latest)] += 1 })
    return c
  }, [rows])

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return rows
      .filter(r => {
        if (filter !== 'all' && getState(r.latest) !== filter) return false
        if (!q) return true
        return r.user.name?.toLowerCase().includes(q) || r.user.email?.toLowerCase().includes(q)
      })
      .sort((a, b) =>
        STATE_META[getState(a.latest)].rank - STATE_META[getState(b.latest)].rank ||
        (a.user.name || '').localeCompare(b.user.name || '')
      )
  }, [rows, filter, searchQuery])

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: rows.length },
    { key: 'working', label: 'Working', count: counts.working },
    { key: 'on-break', label: 'On break', count: counts['on-break'] },
    { key: 'clocked-out', label: 'Clocked out', count: counts['clocked-out'] },
  ]

  const num = (n: number) => (loading ? '–' : String(n))

  const toggleRow = (userId: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev)
      if (next.has(userId)) {
        next.delete(userId)
      } else {
        next.add(userId)
      }
      return next
    })
  }

  return (
    <div className="font-archivo">
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Live attendance</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Live attendance</h1>
                <p className="mt-1 text-sm text-white/40">
                  Today{updatedAt ? ` · updated ${formatClock(new Date(updatedAt).toISOString())}` : ''}
                  {error && !loading && <span className="ml-2 text-red-400">Couldn’t refresh</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/dashboard/admin/attendance/timeline')}
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <Timeline size={16} className="mr-2" />
                  Timeline
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => fetchAttendance(true)}
                  disabled={loading || refreshing}
                  title="Refresh"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                </Button>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 divide-white/6 rounded-xl border border-white/6 bg-[#0a0a0a] sm:grid-cols-4 sm:divide-x">
              <Stat label="Employees today" value={num(rows.length)} />
              <Stat label="Working" value={num(counts.working)} dot={STATE_META.working.dot} />
              <Stat label="On break" value={num(counts['on-break'])} dot={STATE_META['on-break'].dot} />
              <Stat label="Clocked out" value={num(counts['clocked-out'])} dot={STATE_META['clocked-out'].dot} />
            </div>

            {/* Filters */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1">
                {filters.map(f => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                      filter === f.key
                        ? 'bg-white/10 text-white'
                        : 'text-white/50 hover:bg-white/5 hover:text-white/80'
                    }`}
                  >
                    {f.label}
                    <span className="ml-1.5 tabular-nums text-white/40">{f.count}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 sm:w-72">
                <Search size={15} className="shrink-0 text-white/40" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or email"
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
                />
              </div>
            </div>

            {/* Table */}
            <div className="rounded-xl border border-white/6 bg-[#0a0a0a]">
              {loading ? (
                <p className="py-16 text-center text-sm text-white/40">Loading…</p>
              ) : error && rows.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                  <Button variant="ghost" size="sm" onClick={() => fetchAttendance()} className="mt-3 text-white/70">
                    Try again
                  </Button>
                </div>
              ) : visibleRows.length === 0 ? (
                <p className="py-16 text-center text-sm text-white/40">
                  {rows.length === 0 ? 'Nobody has clocked in today yet.' : 'No employees match this filter.'}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/6 hover:bg-transparent">
                        <TableHead className="pl-5 text-xs font-normal text-white/40 w-8"></TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Employee</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Status</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Clock in</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Clock out</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Worked</TableHead>
                        <TableHead className="pr-5 text-right text-xs font-normal text-white/40">Break</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleRows.map(({ user, latest, workedMs, breakMs, late }) => {
                        const state = getState(latest)
                        const meta = STATE_META[state]
                        const isExpanded = expandedRows.has(latest.userId)
                        const hasBreaks = latest.breaks.length > 0
                        return (
                          <>
                            <TableRow key={latest.userId} className="border-white/6 hover:bg-white/3 cursor-pointer" onClick={() => hasBreaks && toggleRow(latest.userId)}>
                              <TableCell className="py-4 pl-5 w-8">
                                {hasBreaks && (
                                  <button className="text-white/40 hover:text-white transition-colors">
                                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                                  </button>
                                )}
                              </TableCell>
                              <TableCell className="py-4">
                                <p className="text-sm font-medium text-white">{user.name || 'Unknown'}</p>
                                <p className="mt-0.5 text-xs text-white/40">{user.email}</p>
                              </TableCell>
                              <TableCell>
                                <span className={`inline-flex items-center gap-2 text-sm ${meta.text}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${state !== 'clocked-out' ? 'animate-pulse' : ''}`} />
                                  {meta.label}
                                </span>
                                {late && <p className="mt-0.5 pl-3.5 text-xs text-amber-400">Late</p>}
                              </TableCell>
                              <TableCell className="text-sm text-white/70">{formatClock(latest.clockIn)}</TableCell>
                              <TableCell className="text-sm text-white/70">
                                {latest.clockOut ? formatClock(latest.clockOut) : '–'}
                              </TableCell>
                              <TableCell className="text-right text-sm tabular-nums text-white">
                                {formatHours(msToHours(workedMs))}
                              </TableCell>
                              <TableCell className="pr-5 text-right text-sm tabular-nums text-white/50">
                                {breakMs > 0 ? formatHours(msToHours(breakMs)) : '–'}
                              </TableCell>
                            </TableRow>
                            {isExpanded && hasBreaks && (
                              <TableRow key={`${latest.userId}-breaks`}>
                                <TableCell colSpan={7} className="bg-white/2 py-3 px-5">
                                  <div className="space-y-2">
                                    <p className="text-xs font-medium text-white/60">Breaks ({latest.breaks.length})</p>
                                    <div className="space-y-1.5">
                                      {latest.breaks.map((b, i) => (
                                        <div key={b.id} className="flex items-center gap-3 text-xs">
                                          <span className="text-white/30 w-4">{i + 1}.</span>
                                          <span className="text-white/70">{formatClock(b.breakStart)}</span>
                                          <span className="text-white/30">→</span>
                                          <span className={b.breakEnd ? "text-white/70" : "text-amber-400"}>
                                            {b.breakEnd ? formatClock(b.breakEnd) : 'ongoing'}
                                          </span>
                                          <span className="text-white/40">
                                            ({formatHours(msToHours((b.breakEnd ? ts(b.breakEnd) : now) - ts(b.breakStart)))})
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}