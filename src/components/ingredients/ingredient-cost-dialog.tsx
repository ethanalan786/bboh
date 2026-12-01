"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Ingredient, UNIT_LABELS } from "@/types/ingredient-types"
import { format } from "date-fns"

const currency = (n: number) =>
  `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

interface IngredientUsageSummary {
  totalUsed: number
  totalCost: number
  recipeCount: number
  lastUsed: Date | string
}

interface IngredientCostDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  ingredient: Ingredient | null
  usage?: IngredientUsageSummary | null
}

function CostRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-neutral-200 dark:border-[#242424] last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium tabular-nums ${highlight ? "text-emerald-500" : ""}`}>{value}</span>
    </div>
  )
}

export function IngredientCostDialog({ open, onOpenChange, ingredient, usage }: IngredientCostDialogProps) {
  if (!ingredient) return null

  const unitLabel = UNIT_LABELS[ingredient.unit] || ingredient.unit
  const stockValue = ingredient.currentStock * ingredient.costPerUnit
  const usageCost = usage?.totalCost ?? 0
  const usageQty = usage?.totalUsed ?? 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-full sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Cost Analysis
            <Badge variant="outline" className="text-xs">{ingredient.sku}</Badge>
          </DialogTitle>
          <DialogDescription>{ingredient.name}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-neutral-200 dark:border-[#2a2a2a] px-4">
          <CostRow label="Cost per unit" value={`${currency(ingredient.costPerUnit)} / ${unitLabel}`} />
          <CostRow
            label="Stock on hand"
            value={`${ingredient.currentStock} ${unitLabel}`}
          />
          <CostRow label="Current stock value" value={currency(stockValue)} highlight />
          <CostRow label="Minimum stock level" value={`${ingredient.minStockLevel} ${unitLabel}`} />
          {usage && (
            <>
              <CostRow label="Total consumed" value={`${usageQty.toFixed(2)} ${unitLabel}`} />
              <CostRow label="Total usage cost" value={currency(usageCost)} />
              <CostRow label="Recipes using it" value={String(usage.recipeCount)} />
              <CostRow
                label="Last used"
                value={usage.lastUsed ? format(new Date(usage.lastUsed), "MMM d, yyyy") : "Never"}
              />
            </>
          )}
          {ingredient.supplier && <CostRow label="Supplier" value={ingredient.supplier} />}
          {ingredient.location && <CostRow label="Location" value={ingredient.location} />}
          {ingredient.expiryDate && (
            <CostRow
              label="Expiry date"
              value={format(new Date(ingredient.expiryDate), "MMM d, yyyy")}
            />
          )}
          {ingredient.bulkQuantity && ingredient.bulkUnit && (
            <CostRow
              label="Bulk pack"
              value={`${ingredient.bulkQuantity} ${UNIT_LABELS[ingredient.bulkUnit] || ingredient.bulkUnit}`}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
