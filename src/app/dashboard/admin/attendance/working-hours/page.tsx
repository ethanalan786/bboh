"use client"

import { AppSidebar } from "@/components/app-sidebar"
import { DateRangeButton } from "@/components/date-range-button"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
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
import { downloadCsv, endOfDay, formatHours, startOfDay } from "@/lib/attendance-utils"
import { Download, RefreshCw, Search } from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from "react"
import { type DateRange } from "react-day-picker"

interface EmployeeHours {
  employeeId: string
  employeeName: string
  employeeEmail: string
  totalShifts: number
  totalWorkedHours: number
  totalBreakHours: number
  lateArrivals: number
  averageHoursPerShift: number
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="px-5 py-4">
      <p className="text-xs text-white/40">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${accent ? 'text-amber-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

export default function WorkingHoursReportPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [employeeHours, setEmployeeHours] = useState<EmployeeHours[]>([])
  const [initialLoad, setInitialLoad] = useState(true)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [searchQuery, setSearchQuery] = useState('')

  const isAdmin = status === "authenticated" && session?.user?.role === 'ADMIN'

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Default range: last 7 days, including today
  useEffect(() => {
    const now = new Date()
    const from = startOfDay(now)
    from.setDate(from.getDate() - 6)
    setDateRange({ from, to: now })
  }, [])

  // Load and aggregate. Aborts stale requests; keeps old rows on screen while reloading.
  useEffect(() => {
    if (!isAdmin || !dateRange?.from || !dateRange?.to) return
    const controller = new AbortController()

    ;(async () => {
      setFetching(true)
      setError(null)
      try {
        const params = new URLSearchParams({
          startDate: startOfDay(dateRange.from!).toISOString(),
          endDate: endOfDay(dateRange.to!).toISOString(),
        })
        console.debug('[working-hours] fetch', params.toString())
        const response = await fetch(`/api/admin/attendance?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load working hours')
        const data = await response.json()
        const list: any[] = data.attendanceRecords || []
        console.debug('[working-hours] records', list.length)

        const map = new Map<string, EmployeeHours>()
        list.forEach(record => {
          const id = record.userId
          if (!map.has(id)) {
            map.set(id, {
              employeeId: id,
              employeeName: record.user?.name || 'Unknown',
              employeeEmail: record.user?.email || '',
              totalShifts: 0,
              totalWorkedHours: 0,
              totalBreakHours: 0,
              lateArrivals: 0,
              averageHoursPerShift: 0,
            })
          }
          const emp = map.get(id)!
          emp.totalShifts += 1
          emp.totalWorkedHours += record.totalWorkedHours || 0
          emp.totalBreakHours += record.totalBreakHours || 0
          if (record.isLate) emp.lateArrivals += 1
        })

        setEmployeeHours(
          Array.from(map.values())
            .map(emp => ({
              ...emp,
              averageHoursPerShift: emp.totalShifts > 0 ? emp.totalWorkedHours / emp.totalShifts : 0,
            }))
            .sort((a, b) => b.totalWorkedHours - a.totalWorkedHours)
        )
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        console.error('[working-hours] fetch failed', err)
        setError(err instanceof Error ? err.message : 'Could not load working hours')
      } finally {
        if (!controller.signal.aborted) {
          setFetching(false)
          setInitialLoad(false)
        }
      }
    })()

    return () => controller.abort()
  }, [isAdmin, dateRange, reloadKey])

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return employeeHours
    return employeeHours.filter(
      emp => emp.employeeName.toLowerCase().includes(q) || emp.employeeEmail.toLowerCase().includes(q)
    )
  }, [employeeHours, searchQuery])

  const totalShifts = employeeHours.reduce((sum, e) => sum + e.totalShifts, 0)
  const totalWorkedHours = employeeHours.reduce((sum, e) => sum + e.totalWorkedHours, 0)
  const totalLateArrivals = employeeHours.reduce((sum, e) => sum + e.lateArrivals, 0)

  const handleExport = () => {
    downloadCsv('working-hours-report.csv', [
      ["Employee", "Email", "Shifts", "Worked hours", "Break hours", "Late arrivals", "Avg hours/shift"],
      ...filteredEmployees.map(emp => [
        emp.employeeName,
        emp.employeeEmail,
        emp.totalShifts,
        emp.totalWorkedHours.toFixed(2),
        emp.totalBreakHours.toFixed(2),
        emp.lateArrivals,
        emp.averageHoursPerShift.toFixed(2),
      ]),
    ])
  }

  const dash = initialLoad ? "–" : undefined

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
                    <BreadcrumbPage>Working hours</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Working hours</h1>
                <p className="mt-1 text-sm text-white/40">Hours, breaks and late arrivals per employee</p>
              </div>
              <div className="flex items-center gap-2">
                <DateRangeButton value={dateRange} onChange={setDateRange} />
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
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleExport}
                  disabled={filteredEmployees.length === 0}
                  title="Export CSV"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <Download size={16} />
                </Button>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 divide-white/6 rounded-xl border border-white/6 bg-[#0a0a0a] sm:grid-cols-4 sm:divide-x">
              <Stat label="Employees" value={dash ?? String(employeeHours.length)} />
              <Stat label="Shifts" value={dash ?? String(totalShifts)} />
              <Stat label="Hours worked" value={dash ?? formatHours(totalWorkedHours)} />
              <Stat label="Late arrivals" value={dash ?? String(totalLateArrivals)} accent={totalLateArrivals > 0} />
            </div>

            {/* Search */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 sm:w-80">
              <Search size={15} className="shrink-0 text-white/40" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or email"
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>

            {/* Table */}
            <div className="rounded-xl border border-white/6 bg-[#0a0a0a]">
              {initialLoad ? (
                <p className="py-16 text-center text-sm text-white/40">Loading…</p>
              ) : error && employeeHours.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                  <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="mt-3 text-white/70">
                    Try again
                  </Button>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <p className="py-16 text-center text-sm text-white/40">
                  {employeeHours.length === 0
                    ? 'No records for this period. Try a wider date range.'
                    : 'No employees match your search.'}
                </p>
              ) : (
                <div className={`overflow-x-auto transition-opacity ${fetching ? 'opacity-50' : ''}`}>
                  {error && <p className="px-5 pt-4 text-xs text-red-400">{error} — showing the last loaded data.</p>}
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/6 hover:bg-transparent">
                        <TableHead className="pl-5 text-xs font-normal text-white/40">Employee</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Shifts</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Worked</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Break</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Avg / shift</TableHead>
                        <TableHead className="pr-5 text-right text-xs font-normal text-white/40">Late</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEmployees.map((emp) => (
                        <TableRow key={emp.employeeId} className="border-white/6 hover:bg-white/3">
                          <TableCell className="py-4 pl-5">
                            <p className="text-sm font-medium text-white">{emp.employeeName}</p>
                            <p className="mt-0.5 text-xs text-white/40">{emp.employeeEmail}</p>
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-white/70">{emp.totalShifts}</TableCell>
                          <TableCell className="text-right text-sm font-medium tabular-nums text-white">
                            {formatHours(emp.totalWorkedHours)}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-white/50">
                            {emp.totalBreakHours > 0 ? formatHours(emp.totalBreakHours) : '–'}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-white/60">
                            {formatHours(emp.averageHoursPerShift)}
                          </TableCell>
                          <TableCell className="pr-5 text-right text-sm tabular-nums">
                            {emp.lateArrivals > 0 ? (
                              <span className="text-amber-400">{emp.lateArrivals}</span>
                            ) : (
                              <span className="text-white/30">0</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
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