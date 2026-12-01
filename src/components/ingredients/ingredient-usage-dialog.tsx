"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Ingredient, UNIT_LABELS } from "@/types/ingredient-types"
import { format } from "date-fns"

const currency = (n: number) =>
  `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

interface HistoryEntry {
  id: string
  date: string
  kind: "SALE" | "ADJUSTMENT"
  label: string
  reference: string | null
  quantity: number
  unit: string
  cost: number
  userName: string
  detail: string | null
}

interface IngredientUsageDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredient: Ingredient | null
}

export function IngredientUsageDialog({ open, onOpenChange, ingredient }: IngredientUsageDialogProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleOpenChange = (o: boolean) => {
    if (o && ingredient) {
      setLoading(true)
      setError(null)
      setHistory([])
      fetch(`/api/ingredients/${ingredient.id}/history`)
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return res.json()
        })
        .then((data) => setHistory(data.history || []))
        .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
        .finally(() => setLoading(false))
    } else {
      setHistory([])
      setError(null)
    }
    onOpenChange(o)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-full sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Usage History</DialogTitle>
          <DialogDescription>
            {ingredient?.name}
            {ingredient?.sku ? ` (${ingredient.sku})` : ""} — sales deductions and manual adjustments
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-neutral-200 dark:border-[#2a2a2a] overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Type</TableHead>
                <TableHead className="text-xs">Details</TableHead>
                <TableHead className="text-xs text-right">Quantity</TableHead>
                <TableHead className="text-xs text-right">Cost</TableHead>
                <TableHead className="text-xs">By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">
                    Loading history…
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-sm text-red-400">
                    Failed to load usage history ({error})
                  </TableCell>
                </TableRow>
              ) : history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">
                    No usage recorded for this ingredient yet
                  </TableCell>
                </TableRow>
              ) : (
                history.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {format(new Date(entry.date), "MMM d, yyyy h:mm a")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          entry.kind === "SALE"
                            ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                        }
                      >
                        {entry.kind === "SALE" ? "Sale" : entry.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm max-w-56">
                      <div className="truncate">{entry.kind === "SALE" ? entry.label : entry.detail || entry.label}</div>
                      {entry.reference && (
                        <div className="text-xs text-muted-foreground">{entry.reference}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums whitespace-nowrap">
                      {entry.quantity > 0 ? "+" : ""}
                      {entry.quantity} {UNIT_LABELS[entry.unit as keyof typeof UNIT_LABELS] || entry.unit}
                    </TableCell>
                    <TableCell className="text-sm text-right tabular-nums whitespace-nowrap">
                      {entry.cost ? currency(entry.cost) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                      {entry.userName}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
