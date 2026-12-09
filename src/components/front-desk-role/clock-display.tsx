"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Coffee, LogIn, LogOut, Play } from "lucide-react"

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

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
  activeClock: ClockItem | null
  activeBreak: BreakItem | null
  todayRecords: ClockItem[]
}

type Action = "clock-in" | "clock-out" | "break-start" | "break-end"
type Mode = "off" | "working" | "break"

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const HOUR = 3_600_000
const DAY_GOAL_MS = 8 * HOUR

const ts = (value: string) => new Date(value).getTime()

const sumBreaks = (breaks: BreakItem[] = [], now: number) =>
  breaks.reduce(
    (sum, b) => sum + Math.max(0, (b.breakEnd ? ts(b.breakEnd) : now) - ts(b.breakStart)),
    0
  )

/** 01:05:09 */
const formatClock = (ms: number) => {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":")
}

/** 2h 05m */
const formatShort = (ms: number) => {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`
}

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })

/* ------------------------------------------------------------------ */
/* Progress ring (scales to its container)                             */
/* ------------------------------------------------------------------ */

const R = 94
const C = 2 * Math.PI * R

const RING_COLOR: Record<Mode, string> = {
  off: "stroke-neutral-300 dark:stroke-white/20",
  working: "stroke-[#668E2B]",
  break: "stroke-amber-500",
}

function Ring({ progress, mode }: { progress: number; mode: Mode }) {
  return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
      <circle cx="100" cy="100" r={R} fill="none" strokeWidth="3" className="stroke-neutral-200 dark:stroke-white/10" />
      <circle
        cx="100"
        cy="100"
        r={R}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - Math.min(1, Math.max(0, progress)))}
        className={`${RING_COLOR[mode]} transition-[stroke-dashoffset,stroke] duration-700 ease-out motion-reduce:transition-none`}
      />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Shared class strings                                                */
/* ------------------------------------------------------------------ */

const PRIMARY_BTN =
  "h-12 w-full rounded-full bg-[#668E2B] px-6 text-base font-medium text-white shadow-none hover:bg-[#5a7e25] focus-visible:ring-2 focus-visible:ring-[#668E2B] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-neutral-950"

const SECONDARY_BTN =
  "h-12 w-full rounded-full border-neutral-300 bg-transparent px-6 text-base font-normal text-neutral-800 shadow-none hover:bg-neutral-100 dark:border-white/15 dark:text-white/80 dark:hover:bg-white/5 dark:hover:text-white"

const MUTED = "text-neutral-500 dark:text-white/45"
const STRONG = "text-neutral-900 dark:text-white"
const ACCENT_TEXT = "text-[#4f7021] dark:text-[#9bc55a]"

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export function ClockDisplay() {
  const [status, setStatus] = useState<ClockStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState("")
  const [showNote, setShowNote] = useState(false)
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [dateLabel, setDateLabel] = useState("")

  const fetchIdRef = useRef(0)
  const mountedRef = useRef(true)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const fetchStatus = useCallback(async () => {
    const id = ++fetchIdRef.current
    try {
      const res = await fetch("/api/employee-clock", { cache: "no-store" })
      if (!res.ok) throw new Error(`Status ${res.status}`)
      const data: ClockStatus = await res.json()
      if (id === fetchIdRef.current && mountedRef.current) {
        setStatus(data)
        setLoadError(false)
        setNow(Date.now())
      }
    } catch (error) {
      console.error("Error fetching clock status:", error)
      if (id === fetchIdRef.current && mountedRef.current) setLoadError(true)
    } finally {
      if (id === fetchIdRef.current && mountedRef.current) setLoading(false)
    }
  }, [])

  const flash = useCallback((type: "success" | "error", text: string) => {
    if (feedbackTimer.current) clearTimeout(feedbackTimer.current)
    setFeedback({ type, text })
    feedbackTimer.current = setTimeout(() => setFeedback(null), 3500)
  }, [])

  // Initial load, 30s polling (visible tab only), refresh on focus
  useEffect(() => {
    mountedRef.current = true
    setDateLabel(
      new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
    )
    fetchStatus()
    const poll = setInterval(() => {
      if (document.visibilityState === "visible") fetchStatus()
    }, 30_000)
    const onFocus = () => fetchStatus()
    window.addEventListener("focus", onFocus)
    return () => {
      mountedRef.current = false
      clearInterval(poll)
      window.removeEventListener("focus", onFocus)
      if (feedbackTimer.current) clearTimeout(feedbackTimer.current)
    }
  }, [fetchStatus])

  const active = status?.activeClock ?? null
  const openBreak = status?.activeBreak ?? null
  const mode: Mode = openBreak ? "break" : active ? "working" : "off"

  // One-second tick while clocked in
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [active])

  const runAction = async (action: Action, successText: string) => {
    setBusy(true)
    setFeedback(null)
    try {
      const res = await fetch("/api/employee-clock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, notes: note.trim() || undefined }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "That didn't go through. Try again.")
      setNote("")
      setShowNote(false)
      flash("success", successText)
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "That didn't go through. Try again.")
    } finally {
      await fetchStatus()
      if (mountedRef.current) setBusy(false)
    }
  }

  /* ---- Derived time values ---------------------------------------- */
  // Today's totals come from the session records plus the live session,
  // so the running session is never counted twice.
  const sessions = status?.todayRecords ?? []

  const sessionBreakMs = active ? sumBreaks(active.breaks, now) : 0
  const workedMs = active ? Math.max(0, now - ts(active.clockIn) - sessionBreakMs) : 0
  const breakElapsedMs = openBreak ? Math.max(0, now - ts(openBreak.breakStart)) : 0

  const closed = sessions.filter((r) => r.clockOut)
  const workedTodayMs = closed.reduce((s, r) => s + (r.totalWorkedHours ?? 0) * HOUR, 0) + workedMs
  const breakTodayMs = closed.reduce((s, r) => s + (r.totalBreakHours ?? 0) * HOUR, 0) + sessionBreakMs
  const remainingMs = Math.max(0, DAY_GOAL_MS - workedTodayMs)

  const heroMs = mode === "break" ? breakElapsedMs : workedMs
  const progress = workedTodayMs / DAY_GOAL_MS

  const statusLabel = { off: "Off the clock", working: "Working", break: "On break" }[mode]
  const statusLine =
    mode === "break" && openBreak
      ? `Break began at ${formatTime(openBreak.breakStart)}. You've worked ${formatShort(workedMs)} this session.`
      : active
      ? `Clocked in at ${formatTime(active.clockIn)}${active.isLate ? " (late)" : ""}`
      : sessions.length > 0
      ? "Clock in to start another session."
      : "Clock in to start your day."

  const controlsDisabled = busy || loading || (loadError && !status)

  const rowDetail = (record: ClockItem) => {
    const isOpen = !record.clockOut
    const breakMs = isOpen ? sessionBreakMs : (record.totalBreakHours ?? 0) * HOUR
    const workMs = isOpen ? workedMs : (record.totalWorkedHours ?? 0) * HOUR
    return { isOpen, breakMs, workMs }
  }

  return (
    <div className="mx-auto w-full">
      <div className="overflow-hidden bg-white dark:bg-neutral-950 sm:rounded-3xl sm:border sm:border-neutral-200 sm:dark:border-white/10">
        {/* Connection problem */}
        {loadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 sm:px-8"
          >
            <span>Can&apos;t reach the server. The time shown may be out of date.</span>
            <button
              type="button"
              onClick={fetchStatus}
              className="shrink-0 rounded font-medium underline underline-offset-2 hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
            >
              Retry
            </button>
          </div>
        )}

        {/* Header */}
        <header className="flex items-baseline justify-between gap-4 px-5 pt-6 sm:px-8 sm:pt-8 lg:px-12 lg:pt-10">
          <h2 className={`text-base font-medium ${STRONG}`}>Time clock</h2>
          <p className={`min-h-5 text-sm ${MUTED}`}>{dateLabel}</p>
        </header>

        {/* Body: 1 col on mobile, 2 cols from tablet up */}
        <div className="grid gap-10 px-5 pb-8 pt-6 sm:px-8 sm:pb-10 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-20 lg:px-12 lg:pb-14 lg:pt-8">
          {/* ---------- Left: timer + actions ---------- */}
          <section aria-label="Current session" className="flex flex-col items-center md:justify-center">
            <div className="relative aspect-square w-full max-w-[16rem] sm:max-w-[18rem] lg:max-w-[22rem]">
              <Ring progress={progress} mode={mode} />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <p className={`flex items-center gap-2 text-sm ${MUTED}`}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      mode === "break"
                        ? "bg-amber-500"
                        : mode === "working"
                        ? "bg-[#668E2B] motion-safe:animate-pulse"
                        : "bg-neutral-300 dark:bg-white/25"
                    }`}
                  />
                  {statusLabel}
                </p>
                <p
                  role="timer"
                  aria-live="off"
                  className={`mt-2 text-4xl font-extralight tabular-nums tracking-tight sm:text-5xl lg:text-6xl ${STRONG}`}
                >
                  {loading ? "--:--:--" : formatClock(heroMs)}
                </p>
                <p className={`mt-2 text-xs ${MUTED}`}>{mode === "break" ? "break time" : "this session"}</p>
              </div>
            </div>

            <p className={`mt-6 min-h-10 max-w-xs text-center text-sm ${MUTED}`}>
              {loading ? "Loading your status…" : statusLine}
            </p>

            {/* Actions */}
            <div className="mt-4 w-full max-w-sm space-y-3">
              {mode === "off" && (
                <Button onClick={() => runAction("clock-in", "Clocked in")} disabled={controlsDisabled} className={PRIMARY_BTN}>
                  <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                  {busy ? "Clocking in…" : "Clock in"}
                </Button>
              )}

              {mode === "working" && (
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={() => runAction("break-start", "Break started")} disabled={controlsDisabled} className={PRIMARY_BTN}>
                    <Coffee className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{busy ? "Starting…" : "Start break"}</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => runAction("clock-out", "Clocked out")}
                    disabled={controlsDisabled}
                    className={SECONDARY_BTN}
                  >
                    <LogOut className="mr-2 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Clock out</span>
                  </Button>
                </div>
              )}

              {mode === "break" && (
                <Button onClick={() => runAction("break-end", "Back to work")} disabled={controlsDisabled} className={PRIMARY_BTN}>
                  <Play className="mr-2 h-4 w-4" aria-hidden="true" />
                  {busy ? "Resuming…" : "End break"}
                </Button>
              )}

              <div aria-live="polite" className="h-5 text-center text-sm">
                {feedback && (
                  <span className={feedback.type === "error" ? "text-red-600 dark:text-red-400" : ACCENT_TEXT}>
                    {feedback.text}
                  </span>
                )}
              </div>

              {showNote ? (
                <div>
                  <label htmlFor="clock-note" className="sr-only">
                    Note for this action
                  </label>
                  <Input
                    id="clock-note"
                    autoFocus
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a note to this action"
                    maxLength={200}
                    className="h-11 rounded-full border-neutral-300 bg-transparent px-5 placeholder:text-neutral-400 dark:border-white/15 dark:placeholder:text-white/30"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNote(true)}
                  className={`mx-auto block rounded text-sm transition-colors hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#668E2B] dark:hover:text-white ${MUTED}`}
                >
                  Add a note
                </button>
              )}
            </div>
          </section>

          {/* ---------- Right: today ---------- */}
          <section aria-label="Today" className="min-w-0 md:self-center">
            <dl className="grid grid-cols-3 gap-4 border-y border-neutral-200 py-5 dark:border-white/10 sm:gap-6 sm:py-6">
              {[
                { label: "Worked", value: formatShort(workedTodayMs) },
                { label: "Breaks", value: formatShort(breakTodayMs) },
                { label: "Left today", value: formatShort(remainingMs) },
              ].map((stat) => (
                <div key={stat.label} className="min-w-0">
                  <dt className={`text-xs ${MUTED}`}>{stat.label}</dt>
                  <dd className={`mt-1 truncate text-xl font-light tabular-nums sm:text-2xl lg:text-3xl ${STRONG}`}>
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {sessions.length > 0 ? (
              <div className="mt-2">
                {/* Column headers: desktop only */}
                <div className={`hidden grid-cols-[1.4fr_0.8fr_0.8fr_1.4fr] gap-4 py-3 text-xs lg:grid ${MUTED}`}>
                  <span>Time</span>
                  <span className="text-right">Worked</span>
                  <span className="text-right">Break</span>
                  <span>Note</span>
                </div>

                <ul className="divide-y divide-neutral-200 dark:divide-white/10">
                  {sessions.map((record) => {
                    const { isOpen, breakMs, workMs } = rowDetail(record)
                    const extras = [record.isLate ? "Late" : null, record.notes].filter(Boolean).join(", ")
                    return (
                      <li key={record.id} className="py-4 lg:grid lg:grid-cols-[1.4fr_0.8fr_0.8fr_1.4fr] lg:items-baseline lg:gap-4">
                        {/* Time */}
                        <div className="flex items-baseline justify-between gap-4 lg:block">
                          <p className={`text-sm ${STRONG}`}>
                            {formatTime(record.clockIn)}
                            <span className="text-neutral-400 dark:text-white/30"> to </span>
                            {record.clockOut ? formatTime(record.clockOut) : <span className={ACCENT_TEXT}>now</span>}
                          </p>
                          {/* Worked: mobile/tablet inline */}
                          <p className={`text-sm tabular-nums lg:hidden ${isOpen ? ACCENT_TEXT : "text-neutral-600 dark:text-white/60"}`}>
                            {formatShort(workMs)}
                          </p>
                        </div>

                        {/* Worked: desktop column */}
                        <p className={`hidden text-right text-sm tabular-nums lg:block ${isOpen ? ACCENT_TEXT : STRONG}`}>
                          {formatShort(workMs)}
                        </p>

                        {/* Break: desktop column */}
                        <p className={`hidden text-right text-sm tabular-nums lg:block ${MUTED}`}>
                          {breakMs >= 60_000 ? formatShort(breakMs) : "None"}
                        </p>

                        {/* Note: desktop column */}
                        <p className={`hidden truncate text-sm lg:block ${MUTED}`}>{extras || "None"}</p>

                        {/* Break + note: mobile/tablet subline */}
                        {(breakMs >= 60_000 || extras) && (
                          <p className={`mt-1 text-xs lg:hidden ${MUTED}`}>
                            {[breakMs >= 60_000 ? `${formatShort(breakMs)} break` : null, extras]
                              .filter(Boolean)
                              .join(", ")}
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : (
              !loading && (
                <p className={`mt-8 text-center text-sm md:text-left ${MUTED}`}>
                  No sessions yet today. Your sessions will show up here.
                </p>
              )
            )}
          </section>
        </div>
      </div>
    </div>
  )
}