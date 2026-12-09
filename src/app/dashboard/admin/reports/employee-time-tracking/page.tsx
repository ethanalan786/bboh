"use client"

import { AppSidebar } from "@/components/app-sidebar"
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { CalendarRange } from "@/components/calendar-range"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
import {
    Calendar as CalendarIcon,
    ChevronDown,
    Download,
    RefreshCw,
} from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Fragment, useCallback, useEffect, useState } from "react"
import { type DateRange } from "react-day-picker"

const ROLE_LABELS: Record<string, string> = {
    ADMIN: 'Admin',
    FRONT_DESK: 'Front desk',
    INVENTORY: 'Inventory',
    CUSTOMER: 'Customer',
}

// Local YYYY-MM-DD (toISOString shifts the day for users ahead of/behind UTC)
const toDateParam = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const formatHours = (hours: number) => {
    const totalMinutes = Math.round(hours * 60)
    return `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, '0')}m`
}

const formatStamp = (value: string) =>
    new Date(value).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    })

const csvCell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="px-5 py-4">
            <p className="text-xs text-white/40">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{value}</p>
        </div>
    )
}

export default function EmployeeTimeTrackingReport() {
    const { data: session, status } = useSession()
    const router = useRouter()

    const [dateRange, setDateRange] = useState<DateRange | undefined>()
    const [employees, setEmployees] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [expanded, setExpanded] = useState<Set<string>>(new Set())

    const isAdmin = status === "authenticated" && session?.user?.role === 'ADMIN'

    const totalEmployees = employees.length
    const totalShifts = employees.reduce((sum, e) => sum + e.totalShifts, 0)
    const totalHours = employees.reduce((sum, e) => sum + e.totalHours, 0)
    const avgHours = totalEmployees > 0 ? totalHours / totalEmployees : 0

    // Default range: last 30 days
    useEffect(() => {
        const now = new Date()
        setDateRange({ from: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), to: now })
    }, [])

    // Redirects
    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/auth/login")
        } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
            router.push("/dashboard/front-desk-role")
        }
    }, [status, session, router])

    // One loader used by both the date range effect and the refresh button
    const load = useCallback(async () => {
        if (!dateRange?.from || !dateRange?.to) return
        setLoading(true)
        setError(null)
        try {
            const params = new URLSearchParams({
                startDate: toDateParam(dateRange.from),
                endDate: toDateParam(dateRange.to),
            })
            const response = await fetch(`/api/reports/employee-time-tracking?${params}`)
            if (!response.ok) throw new Error('Could not load time tracking data')
            const data = await response.json()
            setEmployees(data.employeeTimeTracking || [])
        } catch (err) {
            console.error('Error fetching employee time tracking:', err)
            setError(err instanceof Error ? err.message : 'Could not load time tracking data')
            setEmployees([])
        } finally {
            setLoading(false)
        }
    }, [dateRange])

    useEffect(() => {
        if (isAdmin) load()
    }, [isAdmin, load])

    const handleExport = () => {
        const rows = [["Employee", "Email", "Role", "Phone", "Status", "Shifts", "Hours", "Break hours", "Avg hours/shift"]]
        employees.forEach(emp => {
            rows.push([
                emp.employeeName,
                emp.employeeEmail,
                ROLE_LABELS[emp.employeeRole] || emp.employeeRole,
                emp.employeePhone || 'N/A',
                emp.isActive ? 'Active' : 'Inactive',
                emp.totalShifts,
                emp.totalHours.toFixed(2),
                (emp.totalBreakHours ?? 0).toFixed(2),
                emp.totalShifts > 0 ? (emp.totalHours / emp.totalShifts).toFixed(2) : "0",
            ] as any)
        })
        const csv = rows.map(r => r.map(csvCell).join(",")).join("\n")
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }))
        const link = document.createElement("a")
        link.href = url
        link.download = "employee-time-tracking.csv"
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }

    const toggleRow = (id: string) => {
        setExpanded(prev => {
            const next = new Set(prev)
            next.has(id) ? next.delete(id) : next.add(id)
            return next
        })
    }

    const rangeLabel = dateRange?.from
        ? dateRange.to
            ? `${dateRange.from.toLocaleDateString()} – ${dateRange.to.toLocaleDateString()}`
            : dateRange.from.toLocaleDateString()
        : 'Pick a date range'

    const dash = loading ? "–" : undefined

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
                                    <BreadcrumbItem className="hidden md:block">
                                        <BreadcrumbLink href="/dashboard/admin/reports">Reports</BreadcrumbLink>
                                    </BreadcrumbItem>
                                    <BreadcrumbSeparator className="hidden md:block" />
                                    <BreadcrumbItem>
                                        <BreadcrumbPage>Employee time tracking</BreadcrumbPage>
                                    </BreadcrumbItem>
                                </BreadcrumbList>
                            </Breadcrumb>
                        </div>
                    </header>

                    <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
                        {/* Header */}
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-semibold text-white">Employee time tracking</h1>
                                <p className="mt-1 text-sm text-white/40">Hours worked per employee, breaks excluded</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Popover>
                                    <PopoverTrigger>
                                        <Button
                                            variant="outline"
                                            className="border-white/10 bg-transparent font-normal text-white/80 hover:bg-white/5 hover:text-white"
                                        >
                                            <CalendarIcon size={16} className="mr-2 text-white/50" />
                                            {rangeLabel}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto border-white/10 bg-[#0a0a0a] p-0" align="end">
                                        <CalendarRange
                                            dateRange={dateRange}
                                            setDateRange={setDateRange}
                                            onApply={() => {
                                                // Data reloads automatically when dateRange changes
                                            }}
                                        />
                                    </PopoverContent>
                                </Popover>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={load}
                                    disabled={loading}
                                    title="Refresh"
                                    className="text-white/60 hover:bg-white/5 hover:text-white"
                                >
                                    <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleExport}
                                    disabled={employees.length === 0}
                                    title="Export CSV"
                                    className="text-white/60 hover:bg-white/5 hover:text-white"
                                >
                                    <Download size={16} />
                                </Button>
                            </div>
                        </div>

                        {/* Summary */}
                        <div className="grid grid-cols-2 divide-white/6 rounded-xl border border-white/6 bg-[#0a0a0a] sm:grid-cols-4 sm:divide-x">
                            <Stat label="Employees" value={dash ?? String(totalEmployees)} />
                            <Stat label="Shifts" value={dash ?? String(totalShifts)} />
                            <Stat label="Total hours" value={dash ?? formatHours(totalHours)} />
                            <Stat label="Avg per employee" value={dash ?? formatHours(avgHours)} />
                        </div>

                        {/* Table */}
                        <div className="rounded-xl border border-white/6 bg-[#0a0a0a]">
                            {loading ? (
                                <p className="py-16 text-center text-sm text-white/40">Loading…</p>
                            ) : error ? (
                                <div className="py-16 text-center">
                                    <p className="text-sm text-red-400">{error}</p>
                                    <Button variant="ghost" size="sm" onClick={load} className="mt-3 text-white/70">
                                        Try again
                                    </Button>
                                </div>
                            ) : employees.length === 0 ? (
                                <p className="py-16 text-center text-sm text-white/40">
                                    No clock records in this period. Try a wider date range.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-white/6 hover:bg-transparent">
                                                <TableHead className="pl-5 text-xs font-normal text-white/40">Employee</TableHead>
                                                <TableHead className="text-xs font-normal text-white/40">Role</TableHead>
                                                <TableHead className="text-right text-xs font-normal text-white/40">Shifts</TableHead>
                                                <TableHead className="text-right text-xs font-normal text-white/40">Hours</TableHead>
                                                <TableHead className="text-right text-xs font-normal text-white/40">Avg / shift</TableHead>
                                                <TableHead className="w-12" />
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {employees.map((emp) => {
                                                const isOpen = expanded.has(emp.employeeId)
                                                return (
                                                    <Fragment key={emp.employeeId}>
                                                        <TableRow
                                                            onClick={() => toggleRow(emp.employeeId)}
                                                            className="cursor-pointer border-white/6 hover:bg-white/3"
                                                        >
                                                            <TableCell className="py-4 pl-5">
                                                                <div className="flex items-center gap-2">
                                                                    <span
                                                                        className={`h-1.5 w-1.5 rounded-full ${emp.isActive ? 'bg-emerald-400' : 'bg-white/20'}`}
                                                                        title={emp.isActive ? 'Active' : 'Inactive'}
                                                                    />
                                                                    <span className="text-sm font-medium text-white">{emp.employeeName}</span>
                                                                </div>
                                                                <p className="mt-0.5 pl-3.5 text-xs text-white/40">{emp.employeeEmail}</p>
                                                            </TableCell>
                                                            <TableCell className="text-sm text-white/60">
                                                                {ROLE_LABELS[emp.employeeRole] || emp.employeeRole}
                                                            </TableCell>
                                                            <TableCell className="text-right text-sm tabular-nums text-white/80">
                                                                {emp.totalShifts}
                                                            </TableCell>
                                                            <TableCell className="text-right text-sm font-medium tabular-nums text-white">
                                                                {formatHours(emp.totalHours)}
                                                            </TableCell>
                                                            <TableCell className="text-right text-sm tabular-nums text-white/60">
                                                                {emp.totalShifts > 0 ? formatHours(emp.totalHours / emp.totalShifts) : '–'}
                                                            </TableCell>
                                                            <TableCell className="pr-4 text-right">
                                                                <ChevronDown
                                                                    size={16}
                                                                    className={`ml-auto text-white/40 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                                                />
                                                            </TableCell>
                                                        </TableRow>

                                                        {isOpen && (
                                                            <TableRow className="border-white/6 hover:bg-transparent">
                                                                <TableCell colSpan={6} className="bg-white/2 px-5 py-4">
                                                                    <Table>
                                                                        <TableHeader>
                                                                            <TableRow className="border-white/6 hover:bg-transparent">
                                                                                <TableHead className="text-xs font-normal text-white/40">Clock in</TableHead>
                                                                                <TableHead className="text-xs font-normal text-white/40">Clock out</TableHead>
                                                                                <TableHead className="text-right text-xs font-normal text-white/40">Break</TableHead>
                                                                                <TableHead className="text-right text-xs font-normal text-white/40">Worked</TableHead>
                                                                                <TableHead className="text-xs font-normal text-white/40">Note</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            {emp.clockRecords.map((record: any) => (
                                                                                <TableRow key={record.id} className="border-white/6 hover:bg-transparent">
                                                                                    <TableCell className="text-sm text-white/70">{formatStamp(record.clockIn)}</TableCell>
                                                                                    <TableCell className="text-sm text-white/70">
                                                                                        {record.clockOut ? formatStamp(record.clockOut) : <span className="text-amber-400">Still clocked in</span>}
                                                                                    </TableCell>
                                                                                    <TableCell className="text-right text-sm tabular-nums text-white/50">
                                                                                        {record.breakHours > 0 ? formatHours(record.breakHours) : '–'}
                                                                                    </TableCell>
                                                                                    <TableCell className="text-right text-sm tabular-nums text-white/80">
                                                                                        {formatHours(record.hours)}
                                                                                    </TableCell>
                                                                                    <TableCell className="text-sm text-white/50">{record.notes || '–'}</TableCell>
                                                                                </TableRow>
                                                                            ))}
                                                                        </TableBody>
                                                                    </Table>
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