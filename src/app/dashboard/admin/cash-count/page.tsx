"use client";

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { CalendarIcon, Save, CheckCircle2, Loader2 } from 'lucide-react'
import { format } from 'date-fns'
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
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { Menu, Minus, Plus } from 'lucide-react'

const BILLS = [100, 50, 40, 20, 10, 5, 2, 1]
const COINS = [0.5, 0.25, 0.1, 0.05, 0.01]

const TILE = "rounded-3xl bg-neutral-100 dark:bg-[#141613]"
const COUNTED = "bg-lime-100 dark:bg-[#1b2412]"
const MUTED = "text-neutral-600 dark:text-neutral-400"
const STEP = "flex h-10 w-9 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 dark:bg-[#1c1f1a] hover:bg-neutral-200 dark:hover:bg-[#262a23] disabled:opacity-40"

const money = (n: number) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const name = (v: number) => (v >= 1 ? `$${v}` : `${Math.round(v * 100)}¢`)
const sumOf = (values: number[], counts: Record<number, number>) =>
  values.reduce((t, v) => t + (counts[v] || 0) * Math.round(v * 100), 0) / 100

function Stepper({ value, count, onChange }: { value: number; count: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-white p-1 dark:bg-[#090a09]">
      <button type="button" className={STEP} disabled={count === 0} onClick={() => onChange(count - 1)} aria-label={`Remove one ${name(value)}`}>
        <Minus className="h-4 w-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min="0"
        value={count || ''}
        placeholder="0"
        onChange={(e) => onChange(parseInt(e.target.value) || 0)}
        aria-label={`${name(value)} count`}
        className="w-full min-w-0 bg-transparent text-center text-lg font-bold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button type="button" className={STEP} onClick={() => onChange(count + 1)} aria-label={`Add one ${name(value)}`}>
        <Plus className="h-4 w-4 text-lime-700 dark:text-lime-400" />
      </button>
    </div>
  )
}

export default function AdminCashCountPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [counts, setCounts] = useState<Record<number, number>>({})
  const [isCashCounted, setIsCashCounted] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [isDateOpen, setIsDateOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [existingCount, setExistingCount] = useState<any>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  useEffect(() => {
    fetchCashCount()
  }, [selectedDate])

  const fetchCashCount = async () => {
    try {
      const dateStr = format(selectedDate, 'yyyy-MM-dd')
      const response = await fetch(`/api/cash-count?date=${dateStr}`)
      if (response.ok) {
        const data = await response.json()
        setExistingCount(data || null)
        setCounts(data?.counts || {})
        setIsCashCounted(data?.isCashCounted || false)
      }
    } catch (error) {
      console.error('Error fetching cash count:', error)
    }
  }

  const setCount = (value: number, n: number) =>
    setCounts(prev => ({ ...prev, [value]: Math.max(0, n) }))

  const billTotal = sumOf(BILLS, counts)
  const coinTotal = sumOf(COINS, counts)
  const total = sumOf([...BILLS, ...COINS], counts)
  const pieces = [...BILLS, ...COINS].reduce((t, v) => t + (counts[v] || 0), 0)

  const handleSave = async () => {
    setIsSaving(true)
    setSaveSuccess(false)
    try {
      const response = await fetch('/api/cash-count', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: format(selectedDate, 'yyyy-MM-dd'),
          counts,
          total,
          isCashCounted
        })
      })
      if (response.ok) {
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 3000)
        fetchCashCount()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save cash count')
      }
    } catch (error) {
      console.error('Error saving cash count:', error)
      alert('Failed to save cash count')
    } finally {
      setIsSaving(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-[#090a09]">
        <Loader2 className="h-8 w-8 animate-spin text-lime-600" aria-label="Loading" />
      </div>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Cash Count</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <main className="flex-1 overflow-y-auto p-3 sm:p-6">
          <div className="mx-auto max-w-6xl space-y-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold">Cash Count</h1>
                <p className={cn("text-sm mt-1", MUTED)}>Admin can view and edit cash counts for any date</p>
              </div>
              <Popover open={isDateOpen} onOpenChange={setIsDateOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-11 w-full justify-start sm:w-[240px]">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, "PPP")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date || new Date())
                      setIsDateOpen(false)
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-[repeat(4,minmax(0,1fr))_300px]">
              {/* Total */}
              <aside className="order-first col-span-full flex flex-col justify-between gap-6 rounded-3xl bg-[#a9d65c] p-6 text-[#121a06] xl:col-span-1 xl:col-start-5 xl:row-start-1 xl:row-span-2">
                <p className="font-semibold">Drawer total</p>
                <div>
                  <p className="break-words text-4xl sm:text-5xl font-extrabold tabular-nums">{money(total)}</p>
                  <p className="text-sm">{pieces} notes and coins</p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#5d7d27]">
                    <div className="h-full bg-[#121a06]" style={{ width: `${total ? (billTotal / total) * 100 : 0}%` }} />
                  </div>
                  <p className="flex justify-between"><span>Bills</span><strong>{money(billTotal)}</strong></p>
                  <p className="flex justify-between"><span>Coins</span><strong>{money(coinTotal)}</strong></p>
                </div>
                <div className="mt-4 p-3 bg-[#5d7d27]/30 rounded-xl text-xs">
                  <p className="font-medium">👑 Admin Mode</p>
                  <p>Full access to edit any date</p>
                </div>
              </aside>

              {BILLS.map((v) => {
                const count = counts[v] || 0
                return (
                  <section key={v} className={cn(TILE, "flex flex-col justify-between gap-4 p-3 sm:p-4", count > 0 && COUNTED)}>
                    <div>
                      <h2 className="text-3xl sm:text-4xl font-extrabold">{name(v)}</h2>
                      <p className={cn("mt-1 text-sm tabular-nums", MUTED)}>{money(count * v)}</p>
                    </div>
                    <Stepper value={v} count={count} onChange={(n) => setCount(v, n)} />
                  </section>
                )
              })}

              {/* Coins */}
              <section className={cn(TILE, "col-span-full p-4 xl:col-span-4 xl:col-start-1")}>
                <h2 className="mb-3 font-bold">Coins</h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {COINS.map((v) => {
                    const count = counts[v] || 0
                    return (
                      <div key={v} className={cn("space-y-2 rounded-2xl p-2 text-center", count > 0 && COUNTED)}>
                        <p className="text-xl font-extrabold">{name(v)}</p>
                        <p className={cn("text-xs tabular-nums", MUTED)}>{money(sumOf([v], counts))}</p>
                        <Stepper value={v} count={count} onChange={(n) => setCount(v, n)} />
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* Save */}
              <section className={cn(TILE, "col-span-full flex flex-col justify-between gap-4 p-5 xl:col-span-1 xl:col-start-5")}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium">
                  <Checkbox checked={isCashCounted} onCheckedChange={(c) => setIsCashCounted(c === true)} />
                  I've counted the cash
                </label>

                <div className={cn("text-sm", MUTED)} aria-live="polite">
                  {saveSuccess ? (
                    <p className="flex items-center gap-2 text-lime-700 dark:text-lime-400">
                      <CheckCircle2 className="h-4 w-4" /> Cash count saved
                    </p>
                  ) : existingCount ? (
                    <>
                      <p>Last saved: {money(existingCount.total || 0)}</p>
                      <p>{existingCount.isCashCounted ? 'Cash counted' : 'Not counted'}</p>
                      {existingCount.updatedAt && <p>{format(new Date(existingCount.updatedAt), 'PPP p')}</p>}
                      {existingCount.user && <p>By: {existingCount.user.name}</p>}
                    </>
                  ) : (
                    <p>Not saved yet for this date</p>
                  )}
                </div>

                <Button onClick={handleSave} disabled={isSaving} className="h-14 w-full gap-2 rounded-2xl text-base font-bold">
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save cash count
                </Button>
              </section>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
