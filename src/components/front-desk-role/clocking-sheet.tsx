"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { LogIn, LogOut, Coffee } from "lucide-react"

type BreakItem = { id: string; breakStart: string; breakEnd: string | null }

type ClockItem = {
  id: string
  clockIn: string
  clockOut: string | null
  notes: string | null
  isLate: boolean
  totalWorkedHours?: number | null
  totalBreakHours?: number | null
  breaks?: BreakItem[]
}

type ClockStatus = {
  isClockedIn: boolean
  isOnBreak: boolean
  activeClock: ClockItem | null
  activeBreak: BreakItem | null
  todayRecords: ClockItem[]
  totalHoursToday: string
  totalBreakHoursToday: string
}

type Action = 'clock-in' | 'clock-out' | 'break-start' | 'break-end'

const HOUR = 3_600_000

const ts = (value: string) => new Date(value).getTime()

const sumBreaks = (breaks: BreakItem[] = [], now: number) =>
  breaks.reduce((sum, b) => sum + ((b.breakEnd ? ts(b.breakEnd) : now) - ts(b.breakStart)), 0)

// 01:05:09
const formatClock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}

// 2h 05m
const formatShort = (ms: number) => {
  const totalMinutes = Math.max(0, Math.round(ms / 60000))
  return `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, '0')}m`
}

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

export function ClockingSheet() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<ClockStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const [showNote, setShowNote] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const fetchIdRef = useRef(0)
  const mountedRef = useRef(true)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchStatus = useCallback(async () => {
    const id = ++fetchIdRef.current
    try {
      const res = await fetch('/api/employee-clock', { cache: 'no-store' })
      if (!res.ok) return
      const data: ClockStatus = await res.json()
      // Ignore stale responses and unmounted state updates
      if (id === fetchIdRef.current && mountedRef.current) {
        setStatus(data)
        setNow(Date.now())
      }
    } catch (error) {
      console.error('Error fetching clock status:', error)
    } finally {
      if (id === fetchIdRef.current && mountedRef.current) setLoading(false)
    }
  }, [])

  const flash = (type: 'success' | 'error', text: string) => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current)
    setFeedback({ type, text })
    feedbackTimer.current = setTimeout(() => setFeedback(null), 3500)
  }

  // Initial load + cleanup
  useEffect(() => {
    mountedRef.current = true
    fetchStatus()
    return () => {
      mountedRef.current = false
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current)
    }
  }, [fetchStatus])

  // While open: refresh on open, every 30s, and when the tab regains focus
  useEffect(() => {
    if (!open) return
    fetchStatus()
    const poll = setInterval(fetchStatus, 30_000)
    const onFocus = () => fetchStatus()
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(poll)
      window.removeEventListener('focus', onFocus)
    }
  }, [open, fetchStatus])

  const isClockedIn = !!status?.activeClock
  const isOnBreak = !!status?.activeBreak

  // One-second tick, only while the sheet is open and someone is clocked in
  useEffect(() => {
    if (!open || !isClockedIn) return
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [open, isClockedIn])

  const runAction = async (action: Action, successText: string) => {
    setBusy(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/employee-clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, notes: note.trim() || undefined }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.')
      setNote("")
      setShowNote(false)
      flash('success', successText)
    } catch (error) {
      flash('error', error instanceof Error ? error.message : 'Something went wrong. Try again.')
    } finally {
      await fetchStatus() // always re-sync with the server
      if (mountedRef.current) setBusy(false)
    }
  }

  // ---- Derived time values (all computed from timestamps, so they never drift) ----
  const active = status?.activeClock ?? null
  const openBreak = status?.activeBreak ?? null
  const sessionBreakMs = active ? sumBreaks(active.breaks, now) : 0
  const workedMs = active ? Math.max(0, now - ts(active.clockIn) - sessionBreakMs) : 0
  const breakElapsedMs = openBreak ? now - ts(openBreak.breakStart) : 0

  const workedTodayMs = parseFloat(status?.totalHoursToday ?? '0') * HOUR + workedMs
  const breakTodayMs = parseFloat(status?.totalBreakHoursToday ?? '0') * HOUR + sessionBreakMs

  const state = isOnBreak ? 'break' : isClockedIn ? 'working' : 'off'
  const dot = { break: 'bg-amber-400', working: 'bg-emerald-400', off: 'bg-white/20' }[state]
  const label = { break: 'On break', working: 'Working', off: 'Not clocked in' }[state]
  const heroMs = isOnBreak ? breakElapsedMs : workedMs
  const sessions = status?.todayRecords ?? []

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>
        <button
          type="button"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-white/5"
          title={isOnBreak ? "On break" : isClockedIn ? "Clock out" : "Clock in"}
        >
          {isOnBreak ? (
            <Coffee className="h-5 w-5 text-white/80" />
          ) : isClockedIn ? (
            <LogOut className="h-5 w-5 text-white/80" />
          ) : (
            <LogIn className="h-5 w-5 text-white/60" />
          )}
          {isClockedIn && (
            <span className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${dot}`} />
          )}
        </button>
      </SheetTrigger>

      <SheetContent className="w-full gap-0 border-white/6 bg-[#0a0a0a] p-0 sm:max-w-md">
        <SheetHeader className="px-6 pb-0 pt-6">
          <SheetTitle className="text-base font-medium text-white/60">Time clock</SheetTitle>
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-6">
          {/* Hero */}
          <section className="py-10 text-center">
            <div className="mb-4 inline-flex items-center gap-2 text-sm text-white/60">
              <span className={`h-2 w-2 rounded-full ${dot} ${isClockedIn ? 'animate-pulse' : ''}`} />
              {label}
            </div>
            <p className="text-6xl font-light tabular-nums tracking-tight text-white">
              {loading ? '--:--:--' : formatClock(heroMs)}
            </p>
            <p className="mt-3 h-5 text-sm text-white/40">
              {isOnBreak && openBreak
                ? `Break started at ${formatTime(openBreak.breakStart)} · Worked ${formatShort(workedMs)}`
                : active
                ? `Since ${formatTime(active.clockIn)}${active.isLate ? ' · Late arrival' : ''}`
                : 'Ready when you are'}
            </p>
          </section>

          {/* Actions */}
          <section className="space-y-2">
            {!isClockedIn ? (
              <Button
                onClick={() => runAction('clock-in', 'Clocked in')}
                disabled={busy || loading}
                className="h-12 w-full rounded-xl bg-white text-base font-medium text-black hover:bg-white/90"
              >
                {busy ? 'Clocking in…' : 'Clock in'}
              </Button>
            ) : (
              <>
                {isOnBreak ? (
                  <Button
                    onClick={() => runAction('break-end', 'Back to work')}
                    disabled={busy}
                    className="h-12 w-full rounded-xl bg-white text-base font-medium text-black hover:bg-white/90"
                  >
                    {busy ? 'Resuming…' : 'End break'}
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={() => runAction('break-start', 'Break started')}
                      disabled={busy}
                      className="h-12 w-full rounded-xl bg-white text-base font-medium text-black hover:bg-white/90"
                    >
                      {busy ? 'Starting break…' : 'Start break'}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => runAction('clock-out', 'Clocked out')}
                      disabled={busy}
                      className="h-12 w-full rounded-xl border border-white/10 text-base font-normal text-white/80 hover:bg-white/5 hover:text-white"
                    >
                      Clock out
                    </Button>
                  </>
                )}
              </>
            )}

            <div aria-live="polite" className="h-5 pt-1 text-center text-sm">
              {feedback && (
                <span className={feedback.type === 'error' ? 'text-red-400' : 'text-white/50'}>
                  {feedback.text}
                </span>
              )}
            </div>

            {/* Note */}
            {showNote ? (
              <Input
                autoFocus
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note for this action"
                maxLength={200}
                className="h-11 rounded-xl border-white/10 bg-transparent placeholder:text-white/30"
              />
            ) : (
              <button
                type="button"
                onClick={() => setShowNote(true)}
                className="mx-auto block text-sm text-white/40 transition-colors hover:text-white/70"
              >
                Add a note
              </button>
            )}
          </section>

          {/* Today */}
          <section className="mt-10">
            <div className="grid grid-cols-2 divide-x divide-white/6 border-y border-white/6 py-4">
              <div className="pr-4">
                <p className="text-xs text-white/40">Worked today</p>
                <p className="mt-1 text-xl tabular-nums text-white">{formatShort(workedTodayMs)}</p>
              </div>
              <div className="pl-4">
                <p className="text-xs text-white/40">Breaks</p>
                <p className="mt-1 text-xl tabular-nums text-white">{formatShort(breakTodayMs)}</p>
              </div>
            </div>

            {sessions.length > 0 ? (
              <ul className="divide-y divide-white/6">
                {sessions.map((record) => {
                  const breakHours = record.totalBreakHours ?? 0
                  return (
                    <li key={record.id} className="py-3.5">
                      <div className="flex items-baseline justify-between">
                        <p className="text-sm text-white">
                          {formatTime(record.clockIn)}
                          <span className="text-white/30"> – </span>
                          {record.clockOut ? formatTime(record.clockOut) : <span className="text-white/50">now</span>}
                        </p>
                        <p className="text-sm tabular-nums text-white/60">
                          {record.clockOut
                            ? formatShort((record.totalWorkedHours ?? 0) * HOUR)
                            : 'In progress'}
                        </p>
                      </div>
                      {(breakHours > 0 || record.notes) && (
                        <p className="mt-1 text-xs text-white/40">
                          {breakHours > 0 && `${formatShort(breakHours * HOUR)} break`}
                          {breakHours > 0 && record.notes && ' · '}
                          {record.notes}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            ) : (
              !loading && <p className="py-6 text-center text-sm text-white/30">No sessions yet today</p>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}