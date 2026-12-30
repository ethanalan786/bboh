import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Build filter for raw MongoDB query
    const filter: any = {};
    if (dateFrom || dateTo) {
      filter.date = {};
      if (dateFrom) filter.date.$gte = new Date(dateFrom);
      if (dateTo) filter.date.$lte = new Date(dateTo);
    }

    // Use raw MongoDB query since Prisma client needs regeneration
    const result = await prisma.$runCommandRaw({
      find: 'BistroStockTransaction',
      filter: filter,
      sort: { date: -1 },
    }) as any;

    const transactions = result.cursor?.firstBatch || [];

    const formattedTransactions = transactions.map((t: any) => ({
      id: t._id?.$oid || t._id,
      productId: typeof t.productId === 'object' ? t.productId.$oid : t.productId,
      productName: t.productName,
      productSku: t.productSku,
      stockLevel: t.stockLevel,
      date: t.date?.$date ? new Date(t.date.$date) : new Date(t.date),
      userId: typeof t.userId === 'object' ? t.userId.$oid : t.userId,
      userName: t.userName,
      reason: t.reason,
      transactionType: t.transactionType,
      previousStock: t.previousStock,
      newStock: t.newStock,
      createdAt: t.createdAt?.$date ? new Date(t.createdAt.$date) : new Date(t.createdAt),
    }));

    return NextResponse.json({ transactions: formattedTransactions });
  } catch (error) {
    console.error("Error fetching bistro inventory transactions:", error);
    return NextResponse.json({ error: "Failed to fetch transactions" }, { status: 500 });
  }
}
