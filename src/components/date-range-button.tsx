"use client"

import { CalendarRange } from "@/components/calendar-range"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "lucide-react"
import { useState } from "react"
import { type DateRange } from "react-day-picker"

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const daysAgo = (n: number) => {
  const d = day(new Date())
  d.setDate(d.getDate() - n)
  return d
}

const PRESETS: { label: string; get: () => DateRange }[] = [
  { label: 'Today', get: () => ({ from: day(new Date()), to: new Date() }) },
  { label: '7 days', get: () => ({ from: daysAgo(6), to: new Date() }) },
  { label: '30 days', get: () => ({ from: daysAgo(29), to: new Date() }) },
  {
    label: 'This month',
    get: () => {
      const n = new Date()
      return { from: new Date(n.getFullYear(), n.getMonth(), 1), to: n }
    },
  },
]

const label = (r?: DateRange) => {
  if (!r?.from) return 'Pick a date range'
  const from = r.from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  if (!r.to || r.to.toDateString() === r.from.toDateString()) return from
  return `${from} – ${r.to.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
}

export function DateRangeButton({
  value,
  onChange,
}: {
  value: DateRange | undefined
  onChange: (range: DateRange | undefined) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <Button
          variant="outline"
          className="border-white/10 bg-transparent font-normal text-white/80 hover:bg-white/5 hover:text-white"
        >
          <Calendar size={16} className="mr-2 text-white/50" />
          {label(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto border-white/10 bg-[#0a0a0a] p-0" align="end">
        <div className="flex flex-wrap gap-1 border-b border-white/6 p-2">
          {PRESETS.map(p => {
            const r = p.get()
            const active = value?.from?.getTime() === r.from?.getTime()
            return (
              <button
                key={p.label}
                onClick={() => {
                  console.debug('[range] preset', p.label)
                  onChange(r)
                  setOpen(false)
                }}
                className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                  active ? 'bg-white/10 text-white' : 'text-white/50 hover:bg-white/5 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            )
          })}
        </div>
        <CalendarRange
          dateRange={value}
          setDateRange={onChange}
          onApply={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  )
}