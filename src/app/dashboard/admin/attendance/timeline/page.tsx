"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { DateButton } from "@/components/date-button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { endOfDay, formatClock, formatHours, startOfDay } from "@/lib/attendance-utils"
import { ChevronDown, ChevronLeft, ChevronRight, RefreshCw, MoreHorizontal } from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect, useMemo, useState } from "react"

interface Employee {
  id: string
  name: string
  email: string
  role: string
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
type Segment = { type: 'work' | 'break'; start: number; end: number; ongoing: boolean }

const STATE_META: Record<State, { label: string; dot: string; text: string }> = {
  working: { label: 'Working', dot: 'bg-emerald-400', text: 'text-white' },
  'on-break': { label: 'On break', dot: 'bg-amber-400', text: 'text-white' },
  'clocked-out': { label: 'Clocked out', dot: 'bg-white/20', text: 'text-white/50' },
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'working', label: 'Working' },
  { key: 'on-break', label: 'On break' },
  { key: 'clocked-out', label: 'Clocked out' },
]

const ts = (value: string) => new Date(value).getTime()
const msToHours = (ms: number) => ms / 3_600_000
const clock = (ms: number) => formatClock(new Date(ms).toISOString())

const getState = (r: AttendanceRecord): State => {
  if (r.clockOut) return 'clocked-out'
  return r.breaks.some(b => !b.breakEnd) ? 'on-break' : 'working'
}

// Splits a shift into work and break segments, so work time never overlaps a break
const buildSegments = (r: AttendanceRecord, now: number): Segment[] => {
  const start = ts(r.clockIn)
  const end = r.clockOut ? ts(r.clockOut) : now
  const breaks = [...r.breaks].sort((a, b) => ts(a.breakStart) - ts(b.breakStart))
  const segs: Segment[] = []
  let cursor = start

  for (const b of breaks) {
    const bs = Math.max(ts(b.breakStart), cursor)
    const be = b.breakEnd ? Math.min(ts(b.breakEnd), end) : end
    if (be <= bs) continue
    if (bs > cursor) segs.push({ type: 'work', start: cursor, end: bs, ongoing: false })
    segs.push({ type: 'break', start: bs, end: be, ongoing: !b.breakEnd && !r.clockOut })
    cursor = be
  }
  if (end > cursor) segs.push({ type: 'work', start: cursor, end, ongoing: !r.clockOut })
  return segs
}

const sumMs = (segs: Segment[], type: Segment['type']) =>
  segs.filter(s => s.type === type).reduce((sum, s) => sum + (s.end - s.start), 0)

// Finished shifts use the stored totals; open shifts are computed live
const workedHoursOf = (r: AttendanceRecord, now: number) =>
  r.clockOut ? r.totalWorkedHours || 0 : msToHours(sumMs(buildSegments(r, now), 'work'))

const breakHoursOf = (r: AttendanceRecord, now: number) =>
  r.clockOut ? r.totalBreakHours || 0 : msToHours(sumMs(buildSegments(r, now), 'break'))

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="px-5 py-4">
      <p className="text-xs text-white/40">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${accent ? 'text-amber-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

function Timeline({ record, now }: { record: AttendanceRecord; now: number }) {
  const segs = buildSegments(record, now)
  const total = segs.reduce((sum, s) => sum + (s.end - s.start), 0) || 1

  return (
    <div className="space-y-4">
      <div className="flex h-2 gap-px overflow-hidden rounded-full bg-white/5">
        {segs.map((s, i) => (
          <div
            key={i}
            title={`${s.type === 'work' ? 'Work' : 'Break'} · ${clock(s.start)} – ${s.ongoing ? 'now' : clock(s.end)}`}
            style={{ width: `${((s.end - s.start) / total) * 100}%`, minWidth: 2 }}
            className={s.type === 'work' ? 'bg-emerald-400/80' : 'bg-amber-400/80'}
          />
        ))}
      </div>
      <ul className="space-y-2">
        {segs.map((s, i) => (
          <li key={i} className="flex items-center gap-3 text-sm">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${s.type === 'work' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span className="w-14 text-white/80">{s.type === 'work' ? 'Work' : 'Break'}</span>
            <span className="tabular-nums text-white/50">
              {clock(s.start)} – {s.ongoing ? <span className="text-white/80">now</span> : clock(s.end)}
            </span>
            <span className="ml-auto tabular-nums text-white/40">{formatHours(msToHours(s.end - s.start))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function AttendanceTimelinePage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [initialLoad, setInitialLoad] = useState(true)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedDate, setSelectedDate] = useState<Date | undefined>()
  const [selectedUserId, setSelectedUserId] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [now, setNow] = useState(() => Date.now())

  const isAdmin = status === "authenticated" && session?.user?.role === 'ADMIN'

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Default date: today
  useEffect(() => {
    setSelectedDate(new Date())
  }, [])

  // Keeps ongoing shifts moving
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(tick)
  }, [])

  // Load the day. Aborts stale requests and keeps old rows visible while reloading.
  useEffect(() => {
    console.debug('[timeline] useEffect triggered', { isAdmin, selectedDate: selectedDate?.toISOString(), reloadKey })
    if (!isAdmin || !selectedDate) return
    const controller = new AbortController()

    ;(async () => {
      setFetching(true)
      setError(null)
      try {
        const params = new URLSearchParams({
          startDate: startOfDay(selectedDate).toISOString(),
          endDate: endOfDay(selectedDate).toISOString(),
        })
        console.debug('[timeline] fetch', params.toString())
        const response = await fetch(`/api/admin/attendance?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load attendance records')
        const data = await response.json()
        const list: AttendanceRecord[] = data.attendanceRecords || []
        console.debug('[timeline] loaded', list.length)
        setRecords(list)
        setNow(Date.now())
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        console.error('[timeline] fetch failed', err)
        setError(err instanceof Error ? err.message : 'Could not load attendance records')
      } finally {
        if (!controller.signal.aborted) {
          setFetching(false)
          setInitialLoad(false)
        }
      }
    })()

    return () => controller.abort()
  }, [isAdmin, selectedDate, reloadKey])

  const employees = useMemo(() => {
    const map = new Map<string, Employee>()
    records.forEach(r => { if (!map.has(r.userId)) map.set(r.userId, r.user) })
    return Array.from(map.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  }, [records])

  // If the chosen employee has no records on this day, fall back to the first one
  const activeUserId = employees.some(e => e.id === selectedUserId)
    ? selectedUserId
    : employees[0]?.id ?? ''

  const userRecords = useMemo(
    () => records.filter(r => r.userId === activeUserId).sort((a, b) => ts(b.clockIn) - ts(a.clockIn)),
    [records, activeUserId]
  )

  const visibleRecords = useMemo(
    () => userRecords.filter(r => filter === 'all' || getState(r) === filter),
    [userRecords, filter]
  )

  const stats = useMemo(() => ({
    shifts: userRecords.length,
    worked: userRecords.reduce((sum, r) => sum + workedHoursOf(r, now), 0),
    breaks: userRecords.reduce((sum, r) => sum + breakHoursOf(r, now), 0),
    late: userRecords.filter(r => r.isLate).length,
  }), [userRecords, now])

  const toggle = (id: string) =>
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const shiftDay = (delta: number) => {
    if (!selectedDate) return
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + delta)
    console.debug('[timeline] day', delta > 0 ? 'next' : 'previous', d)
    setSelectedDate(d)
  }

  const handleDateChange = (date: Date | undefined) => {
    console.debug('[timeline] date changed', date, 'timestamp:', date?.getTime())
    setSelectedDate(date)
  }

  const isToday = !!selectedDate && selectedDate.toDateString() === new Date().toDateString()
  const dash = initialLoad ? '–' : undefined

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
                    <BreadcrumbLink href="/dashboard/admin/attendance">Attendance</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Timeline</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Attendance timeline</h1>
                <p className="mt-1 text-sm text-white/40">Work and break periods for each shift</p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => shiftDay(-1)}
                  title="Previous day"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <ChevronLeft size={16} />
                </Button>
                <DateButton value={selectedDate} onChange={handleDateChange} />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => shiftDay(1)}
                  disabled={isToday}
                  title="Next day"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <ChevronRight size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setReloadKey(k => k + 1)}
                  disabled={fetching}
                  title="Refresh"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <RefreshCw size={16} className={fetching ? 'animate-spin' : ''} />
                </Button>
              </div>
            </div>

            {/* Employee + status filter */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Select className="max-w-60" value={activeUserId} onValueChange={(v) => { console.debug('[timeline] employee', v); setSelectedUserId(v) }}>
                <SelectTrigger className="w-fit border-white/10 bg-transparent text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-white/10 bg-[#0a0a0a] text-white">
                  {employees.map(emp => (
                    <SelectItem key={emp.id} value={emp.id}>{emp.name || emp.email || 'Unknown'}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <Button variant="ghost" size="sm" className="gap-2 text-white/80 hover:bg-white/5 hover:text-white">
                    {FILTERS.find(f => f.key === filter)?.label || 'Filter'}
                    <ChevronDown size={14} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="border-white/10 bg-[#0a0a0a] text-white min-w-40" align="end">
                  <DropdownMenuRadioGroup value={filter} onValueChange={(v) => setFilter(v as Filter)}>
                    {FILTERS.map(f => (
                      <DropdownMenuRadioItem key={f.key} value={f.key}>
                        {f.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 divide-white/6 rounded-xl border border-white/6 bg-[#0a0a0a] sm:grid-cols-4 sm:divide-x">
              <Stat label="Shifts" value={dash ?? String(stats.shifts)} />
              <Stat label="Hours worked" value={dash ?? formatHours(stats.worked)} />
              <Stat label="Break time" value={dash ?? formatHours(stats.breaks)} />
              <Stat label="Late arrivals" value={dash ?? String(stats.late)} accent={stats.late > 0} />
            </div>

            {/* Table */}
            <div className="rounded-xl border border-white/6 bg-[#0a0a0a]">
              {initialLoad ? (
                <p className="py-16 text-center text-sm text-white/40">Loading…</p>
              ) : error && records.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                  <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="mt-3 text-white/70">
                    Try again
                  </Button>
                </div>
              ) : employees.length === 0 ? (
                <p className="py-16 text-center text-sm text-white/40">Nobody clocked in on this day.</p>
              ) : visibleRecords.length === 0 ? (
                <p className="py-16 text-center text-sm text-white/40">No shifts match this filter.</p>
              ) : (
                <div className={`overflow-x-auto transition-opacity ${fetching ? 'opacity-50' : ''}`}>
                  {error && <p className="px-5 pt-4 text-xs text-red-400">{error} — showing the last loaded data.</p>}
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/6 hover:bg-transparent">
                        <TableHead className="w-10 pl-5" />
                        <TableHead className="text-xs font-normal text-white/40">Clock in</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Clock out</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Worked</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Break</TableHead>
                        <TableHead className="pr-5 text-right text-xs font-normal text-white/40">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleRecords.map(record => {
                        const isOpen = expanded.has(record.id)
                        const state = getState(record)
                        const meta = STATE_META[state]
                        const breakHours = breakHoursOf(record, now)
                        return (
                          <Fragment key={record.id}>
                            <TableRow
                              className="cursor-pointer border-white/6 hover:bg-white/3"
                              onClick={() => toggle(record.id)}
                            >
                              <TableCell className="w-10 py-4 pl-5">
                                <button
                                  aria-expanded={isOpen}
                                  aria-label={isOpen ? 'Hide timeline' : 'Show timeline'}
                                  className="text-white/40 transition-colors hover:text-white"
                                >
                                  <ChevronDown size={16} className={`transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                                </button>
                              </TableCell>
                              <TableCell className="text-sm text-white/70">{formatClock(record.clockIn)}</TableCell>
                              <TableCell className="text-sm text-white/70">
                                {record.clockOut ? formatClock(record.clockOut) : '–'}
                              </TableCell>
                              <TableCell className="text-right text-sm font-medium tabular-nums text-white">
                                {formatHours(workedHoursOf(record, now))}
                              </TableCell>
                              <TableCell className="text-right text-sm tabular-nums text-white/50">
                                {breakHours > 0 ? formatHours(breakHours) : '–'}
                              </TableCell>
                              <TableCell className="pr-5 text-right">
                                <span className={`inline-flex items-center gap-2 text-sm ${meta.text}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${state !== 'clocked-out' ? 'animate-pulse' : ''}`} />
                                  {meta.label}
                                </span>
                                {record.isLate && <p className="mt-0.5 text-xs text-amber-400">Late</p>}
                              </TableCell>
                            </TableRow>
                            {isOpen && (
                              <TableRow className="border-white/6 hover:bg-transparent">
                                <TableCell colSpan={6} className="bg-white/2 px-5 py-5 sm:pl-14">
                                  <Timeline record={record} now={now} />
                                </TableCell>
                              </TableRow>
                            )}
                          </Fragment>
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