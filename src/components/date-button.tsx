"use client"

import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarIcon } from "lucide-react"
import { useState } from "react"

const label = (d?: Date) => {
  if (!d) return 'Pick a date'
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function DateButton({
  value,
  onChange,
}: {
  value: Date | undefined
  onChange: (date: Date | undefined) => void
}) {
  const [open, setOpen] = useState(false)

  const handleDateChange = (date: Date | undefined) => {
    console.debug('[DateButton] date changed', date, 'timestamp:', date?.getTime())
    if (date) {
      onChange(date)
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger>
        <Button
          variant="outline"
          className="border-white/10 bg-transparent font-normal text-white/80 hover:bg-white/5 hover:text-white"
        >
          <CalendarIcon size={16} className="mr-2 text-white/50" />
          {label(value)}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto border-white/10 bg-[#0a0a0a] p-0" align="end">
        <Calendar
          mode="single"
          selected={value}
          onSelect={handleDateChange}
        />
      </PopoverContent>
    </Popover>
  )
}
