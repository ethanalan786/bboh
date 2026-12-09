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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  downloadCsv,
  endOfDay,
  formatClock,
  formatDay,
  formatHours,
  startOfDay,
} from "@/lib/attendance-utils"
import { Download, Pencil, RefreshCw, Search, Timeline, Trash2 } from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from "react"
import { type DateRange } from "react-day-picker"

interface AttendanceRecord {
  id: string
  userId: string
  user: { id: string; name: string; email: string; role: string }
  clockIn: string
  clockOut: string | null
  isLate: boolean
  totalWorkedHours: number
  totalBreakHours: number
  manualAdjustment: boolean
  notes: string | null
  breaks: Array<{ id: string; breakStart: string; breakEnd: string | null; duration: number | null }>
}

type Filter = 'all' | 'active' | 'late' | 'edited'

// datetime-local needs LOCAL time, not UTC (toISOString shifts it)
const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="px-5 py-4">
      <p className="text-xs text-white/40">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${accent ? 'text-amber-400' : 'text-white'}`}>{value}</p>
    </div>
  )
}

export default function AttendanceRecordsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [initialLoad, setInitialLoad] = useState(true)
  const [fetching, setFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  // Edit dialog
  const [editing, setEditing] = useState<AttendanceRecord | null>(null)
  const [editClockIn, setEditClockIn] = useState('')
  const [editClockOut, setEditClockOut] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editReason, setEditReason] = useState('')
  const [editError, setEditError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Delete dialog
  const [deleting, setDeleting] = useState<AttendanceRecord | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)

  const isAdmin = status === "authenticated" && session?.user?.role === 'ADMIN'

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Default range: today
  useEffect(() => {
    const now = new Date()
    setDateRange({ from: startOfDay(now), to: now })
  }, [])

  // Load records. Aborts the previous request so a slow response never overwrites a newer one.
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
        console.debug('[records] fetch', params.toString())
        const response = await fetch(`/api/admin/attendance?${params}`, { signal: controller.signal })
        if (!response.ok) throw new Error('Could not load attendance records')
        const data = await response.json()
        const list: AttendanceRecord[] = data.attendanceRecords || []
        console.debug('[records] loaded', list.length)
        setRecords(list)
      } catch (err) {
        if ((err as Error).name === 'AbortError') return
        console.error('[records] fetch failed', err)
        setError(err instanceof Error ? err.message : 'Could not load attendance records')
      } finally {
        if (!controller.signal.aborted) {
          setFetching(false)
          setInitialLoad(false)
        }
      }
    })()

    return () => controller.abort()
  }, [isAdmin, dateRange, reloadKey])

  const counts = useMemo(() => ({
    all: records.length,
    active: records.filter(r => !r.clockOut).length,
    late: records.filter(r => r.isLate).length,
    edited: records.filter(r => r.manualAdjustment).length,
  }), [records])

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return records.filter(r => {
      if (filter === 'active' && r.clockOut) return false
      if (filter === 'late' && !r.isLate) return false
      if (filter === 'edited' && !r.manualAdjustment) return false
      if (!q) return true
      return r.user.name?.toLowerCase().includes(q) || r.user.email?.toLowerCase().includes(q)
    })
  }, [records, filter, searchQuery])

  const totalHours = records.reduce((sum, r) => sum + (r.totalWorkedHours || 0), 0)
  const dash = initialLoad ? '–' : undefined

  const openEdit = (record: AttendanceRecord) => {
    console.debug('[records] edit open', record.id)
    setEditing(record)
    setEditClockIn(toLocalInput(record.clockIn))
    setEditClockOut(record.clockOut ? toLocalInput(record.clockOut) : '')
    setEditNotes(record.notes || '')
    setEditReason('')
    setEditError(null)
  }

  const handleUpdate = async () => {
    if (!editing) return
    if (!editClockIn) return setEditError('Clock in is required.')
    if (editClockOut && new Date(editClockOut) <= new Date(editClockIn)) {
      return setEditError('Clock out must be after clock in.')
    }

    setSaving(true)
    setEditError(null)
    try {
      const body = {
        clockRecordId: editing.id,
        action: 'adjust',
        // Sent as full ISO (UTC) so the server never has to guess the timezone
        clockIn: new Date(editClockIn).toISOString(),
        clockOut: editClockOut ? new Date(editClockOut).toISOString() : null,
        notes: editNotes.trim() || null,
        reason: editReason.trim(),
      }
      console.debug('[records] update', body)
      const response = await fetch('/api/admin/attendance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Could not save changes')
      }
      setEditing(null)
      setReloadKey(k => k + 1)
    } catch (err) {
      console.error('[records] update failed', err)
      setEditError(err instanceof Error ? err.message : 'Could not save changes')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setRemoving(true)
    setDeleteError(null)
    try {
      console.debug('[records] delete', deleting.id)
      const response = await fetch('/api/admin/attendance', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clockRecordId: deleting.id, action: 'delete' }),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Could not delete record')
      }
      const id = deleting.id
      setRecords(prev => prev.filter(r => r.id !== id)) // instant removal, no reload flash
      setDeleting(null)
    } catch (err) {
      console.error('[records] delete failed', err)
      setDeleteError(err instanceof Error ? err.message : 'Could not delete record')
    } finally {
      setRemoving(false)
    }
  }

  const handleExport = () => {
    downloadCsv('attendance-records.csv', [
      ["Employee", "Email", "Date", "Clock in", "Clock out", "Worked hours", "Break hours", "Late", "Edited", "Notes"],
      ...visible.map(r => [
        r.user.name || 'Unknown',
        r.user.email,
        formatDay(r.clockIn),
        formatClock(r.clockIn),
        r.clockOut ? formatClock(r.clockOut) : '',
        (r.totalWorkedHours || 0).toFixed(2),
        (r.totalBreakHours || 0).toFixed(2),
        r.isLate ? 'Yes' : 'No',
        r.manualAdjustment ? 'Yes' : 'No',
        r.notes || '',
      ]),
    ])
  }

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'late', label: 'Late' },
    { key: 'edited', label: 'Edited' },
  ]

  const inputCls = "border-white/10 bg-transparent text-white [color-scheme:dark] focus-visible:ring-white/20"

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
                    <BreadcrumbPage>Records</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-6 px-4 pb-10 pt-6 sm:px-6">
            {/* Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-white">Attendance records</h1>
                <p className="mt-1 text-sm text-white/40">Review and correct clock-in history</p>
              </div>
              <div className="flex items-center gap-2">
                <DateRangeButton value={dateRange} onChange={setDateRange} />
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
                  disabled={visible.length === 0}
                  title="Export CSV"
                  className="text-white/60 hover:bg-white/5 hover:text-white"
                >
                  <Download size={16} />
                </Button>
              </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 divide-white/6 rounded-xl border border-white/6 bg-[#0a0a0a] sm:grid-cols-4 sm:divide-x">
              <Stat label="Records" value={dash ?? String(counts.all)} />
              <Stat label="Hours worked" value={dash ?? formatHours(totalHours)} />
              <Stat label="Late arrivals" value={dash ?? String(counts.late)} accent={counts.late > 0} />
              <Stat label="Manually edited" value={dash ?? String(counts.edited)} />
            </div>

            {/* Filters + search */}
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
                    <span className="ml-1.5 tabular-nums text-white/40">{counts[f.key]}</span>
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
              {initialLoad ? (
                <p className="py-16 text-center text-sm text-white/40">Loading…</p>
              ) : error && records.length === 0 ? (
                <div className="py-16 text-center">
                  <p className="text-sm text-red-400">{error}</p>
                  <Button variant="ghost" size="sm" onClick={() => setReloadKey(k => k + 1)} className="mt-3 text-white/70">
                    Try again
                  </Button>
                </div>
              ) : visible.length === 0 ? (
                <p className="py-16 text-center text-sm text-white/40">
                  {records.length === 0
                    ? 'No records for this period. Try a wider date range.'
                    : 'No records match this filter.'}
                </p>
              ) : (
                <div className={`overflow-x-auto transition-opacity ${fetching ? 'opacity-50' : ''}`}>
                  {error && <p className="px-5 pt-4 text-xs text-red-400">{error} — showing the last loaded data.</p>}
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/6 hover:bg-transparent">
                        <TableHead className="pl-5 text-xs font-normal text-white/40">Employee</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Date</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Clock in</TableHead>
                        <TableHead className="text-xs font-normal text-white/40">Clock out</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Worked</TableHead>
                        <TableHead className="text-right text-xs font-normal text-white/40">Break</TableHead>
                        <TableHead className="w-24 pr-5" />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visible.map(record => (
                        <TableRow key={record.id} className="group border-white/6 hover:bg-white/3">
                          <TableCell className="py-4 pl-5">
                            <p className="text-sm font-medium text-white">{record.user.name || 'Unknown'}</p>
                            <p className="mt-0.5 text-xs text-white/40">{record.user.email}</p>
                          </TableCell>
                          <TableCell className="text-sm text-white/70">{formatDay(record.clockIn)}</TableCell>
                          <TableCell className="text-sm text-white/70">
                            {formatClock(record.clockIn)}
                            {record.isLate && <span className="ml-2 text-xs text-amber-400">Late</span>}
                          </TableCell>
                          <TableCell className="text-sm text-white/70">
                            {record.clockOut ? (
                              formatClock(record.clockOut)
                            ) : (
                              <span className="inline-flex items-center gap-2 text-white">
                                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                Active
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm font-medium tabular-nums text-white">
                            {record.totalWorkedHours ? formatHours(record.totalWorkedHours) : '–'}
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-white/50">
                            {record.totalBreakHours ? formatHours(record.totalBreakHours) : '–'}
                          </TableCell>
                          <TableCell className="pr-5">
                            <div className="flex items-center justify-end gap-1">
                              {record.manualAdjustment && (
                                <span className="mr-1 text-xs text-white/30" title={record.notes || 'Manually edited'}>
                                  Edited
                                </span>
                              )}
                              <div className="flex gap-0.5 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => openEdit(record)}
                                  title="Edit"
                                  className="h-8 w-8 text-white/50 hover:bg-white/5 hover:text-white"
                                >
                                  <Pencil size={14} />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => { setDeleting(record); setDeleteError(null) }}
                                  title="Delete"
                                  className="h-8 w-8 text-white/50 hover:bg-red-500/10 hover:text-red-400"
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            </div>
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

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !saving) setEditing(null) }}>
        <DialogContent className="border-white/10 bg-[#0a0a0a] text-white">
          <DialogHeader>
            <DialogTitle>Edit record</DialogTitle>
            <DialogDescription className="text-white/40">
              {editing?.user.name || 'Employee'} · {editing ? formatDay(editing.clockIn) : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="clockIn" className="text-white/60">Clock in</Label>
                <Input id="clockIn" type="datetime-local" value={editClockIn}
                  onChange={(e) => setEditClockIn(e.target.value)} className={inputCls} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clockOut" className="text-white/60">Clock out</Label>
                <Input id="clockOut" type="datetime-local" value={editClockOut}
                  onChange={(e) => setEditClockOut(e.target.value)} className={inputCls} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-white/60">Notes</Label>
              <Input id="notes" value={editNotes} onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional" className={inputCls} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reason" className="text-white/60">Reason for change</Label>
              <Input id="reason" value={editReason} onChange={(e) => setEditReason(e.target.value)}
                placeholder="Required" className={inputCls} />
            </div>
            {editError && <p className="text-sm text-red-400">{editError}</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}
              className="text-white/60 hover:bg-white/5 hover:text-white">
              Cancel
            </Button>
            <Button onClick={handleUpdate} disabled={saving || !editReason.trim()}
              className="bg-white text-black hover:bg-white/90">
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete dialog */}
      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !removing) setDeleting(null) }}>
        <DialogContent className="border-white/10 bg-[#0a0a0a] text-white">
          <DialogHeader>
            <DialogTitle>Delete this record?</DialogTitle>
            <DialogDescription className="text-white/40">
              {deleting?.user.name || 'This employee'}'s record from {deleting ? formatDay(deleting.clockIn) : ''} will be
              removed permanently.
            </DialogDescription>
          </DialogHeader>
          {deleteError && <p className="text-sm text-red-400">{deleteError}</p>}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={removing}
              className="text-white/60 hover:bg-white/5 hover:text-white">
              Cancel
            </Button>
            <Button onClick={handleDelete} disabled={removing} className="bg-red-500 text-white hover:bg-red-600">
              {removing ? 'Deleting…' : 'Delete record'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}