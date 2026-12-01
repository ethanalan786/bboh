"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Ingredient, UNIT_LABELS } from "@/types/ingredient-types"

interface UnitConversionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredient: Ingredient | null
}

const fmt = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 4 })

export function UnitConversionDialog({ open, onOpenChange, ingredient }: UnitConversionDialogProps) {
  const [amount, setAmount] = useState("")
  const [fromUnit, setFromUnit] = useState<"base" | "bulk">("base")

  if (!ingredient) return null

  const hasBulk = !!(ingredient.bulkUnit && ingredient.conversionFactor && ingredient.conversionFactor > 0)
  const baseLabel = UNIT_LABELS[ingredient.unit] || ingredient.unit
  const bulkLabel = ingredient.bulkUnit ? UNIT_LABELS[ingredient.bulkUnit] || ingredient.bulkUnit : ""
  const factor = ingredient.conversionFactor || 0 // base units per 1 bulk unit

  const numericAmount = parseFloat(amount)
  const canConvert = hasBulk && !isNaN(numericAmount)
  const result = !canConvert
    ? null
    : fromUnit === "bulk"
      ? numericAmount * factor
      : numericAmount / factor

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-full sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unit Conversion</DialogTitle>
          <DialogDescription>
            {ingredient.name} ({ingredient.sku})
          </DialogDescription>
        </DialogHeader>

        {hasBulk ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-neutral-200 dark:border-[#2a2a2a] px-4 py-3 text-sm">
              <p className="text-muted-foreground">Bulk pack</p>
              <p className="font-medium">
                {ingredient.bulkQuantity} {bulkLabel} ={" "}
                {fmt((ingredient.bulkQuantity || 0) * factor)} {baseLabel}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                1 {bulkLabel} = {fmt(factor)} {baseLabel}
              </p>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
              <div className="space-y-2">
                <Label htmlFor="conv-amount">Amount</Label>
                <Input
                  id="conv-amount"
                  type="number"
                  step="any"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Unit</Label>
                <Select value={fromUnit} onValueChange={(v) => setFromUnit(v as "base" | "bulk")}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="base">{baseLabel}</SelectItem>
                    <SelectItem value="bulk">{bulkLabel}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-lg bg-neutral-100 dark:bg-[#111] px-4 py-3">
              <p className="text-xs text-muted-foreground">Converted</p>
              <p className="text-lg font-semibold tabular-nums">
                {result !== null ? `${fmt(result)} ${fromUnit === "bulk" ? baseLabel : bulkLabel}` : "—"}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-2">
            This ingredient has no bulk unit or conversion factor configured. Edit the
            ingredient and fill in &quot;Bulk Tracking &amp; Unit Conversions&quot; to enable
            conversion.
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
