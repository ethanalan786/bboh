import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

// GET - usage history for a single ingredient:
// sale deductions (from BurnBoxSale.ingredientsDeducted) + manual adjustments
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const ingredient = await prisma.ingredient.findUnique({
      where: { id },
      select: { id: true, name: true, sku: true, unit: true, costPerUnit: true }
    })

    if (!ingredient) {
      return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 })
    }

    const [adjustments, sales] = await Promise.all([
      prisma.ingredientAdjustment.findMany({
        where: { ingredientId: id },
        orderBy: { date: 'desc' },
        take: 100
      }),
      prisma.burnBoxSale.findMany({
        orderBy: { saleDate: 'desc' },
        take: 300
      })
    ])

    interface DeductedIngredient {
      ingredientId?: string
      quantity?: number
      unit?: string
      cost?: number
    }

    const saleEntries = sales.flatMap((sale) => {
      const deducted: DeductedIngredient[] = Array.isArray(sale.ingredientsDeducted)
        ? (sale.ingredientsDeducted as DeductedIngredient[])
        : []
      return deducted
        .filter((d) => d?.ingredientId === id)
        .map((d) => ({
          id: `${sale.id}-${d.ingredientId}`,
          date: sale.saleDate,
          kind: 'SALE' as const,
          label: `${sale.quantity}× ${sale.recipeName}`,
          reference: sale.orderId,
          quantity: -(d.quantity ?? 0),
          unit: d.unit || ingredient.unit,
          cost: d.cost ?? 0,
          userName: sale.userName,
          detail: null as string | null
        }))
    })

    const adjustmentEntries = adjustments.map((a) => ({
      id: a.id,
      date: a.date,
      kind: 'ADJUSTMENT' as const,
      label: a.adjustmentType,
      reference: a.ingredientSku,
      quantity: a.quantity,
      unit: a.unit,
      cost: a.costImpact,
      userName: a.userName,
      detail: `${a.reason} (stock ${a.previousStock} → ${a.newStock})`
    }))

    const history = [...saleEntries, ...adjustmentEntries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 100)

    return NextResponse.json({ ingredient, history })
  } catch (error) {
    console.error("Error fetching ingredient history:", error)
    return NextResponse.json(
      { error: "Failed to fetch ingredient history", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
