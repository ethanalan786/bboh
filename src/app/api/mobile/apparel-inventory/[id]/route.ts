import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;
    
    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch product with category
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check if it's an apparel product
    const apparelCategory = await prisma.productCategory.findFirst({
      where: {
        name: {
          contains: 'apparel',
          mode: 'insensitive'
        }
      }
    });

    if (!apparelCategory || product.categoryId !== apparelCategory.id) {
      return NextResponse.json({ error: 'Not an apparel product' }, { status: 400 });
    }

    // Fetch stock history for this product
    const stockHistoryRecords = await prisma.stockHistory.findMany({
      where: {
        itemType: 'PRODUCT',
        productId: id,
      },
      orderBy: {
        date: 'desc'
      },
      take: 50
    }) as any;

    // Collect all unique user IDs
    const userIds = stockHistoryRecords
      .map((record: any) => {
        const userId = typeof record.userId === 'object' && record.userId?.$oid
          ? record.userId.$oid
          : record.userId;
        return userId;
      })
      .filter((id: string | null | undefined) => id != null);

    // Fetch all users in a single query
    const uniqueUserIds = Array.from(new Set(userIds));
    const users = await prisma.user.findMany({
      where: { id: { in: uniqueUserIds as string[] } },
      select: { id: true, name: true, email: true }
    });

    // Create a lookup map for users
    const userMap = new Map(users.map(u => [u.id, u]));

    // Transform stock history
    const history = stockHistoryRecords.map((record: any) => {
      const userId = typeof record.userId === 'object' && record.userId?.$oid
        ? record.userId.$oid
        : record.userId;

      let userName = 'System';
      if (userId) {
        const user = userMap.get(userId);
        userName = user?.name || user?.email || 'System';
      }

      const transactionType = record.transactionType;
      let type: 'created' | 'adjusted' | 'returned' = 'adjusted';
      let label: string | null = null;

      if (transactionType === 'STOCK_ADDED' || transactionType === 'OPENING_STOCK') {
        type = 'created';
        label = 'Stock added';
      } else if (transactionType === 'STOCK_ADJUSTED') {
        type = 'adjusted';
        label = 'Stock adjusted';
      } else if (transactionType === 'STOCK_RETURN') {
        type = 'returned';
        label = 'Return processed';
      } else if (transactionType === 'SALE') {
        type = 'created';
        label = 'Sale';
      } else {
        type = 'adjusted';
        label = record.reason || null;
      }

      const previousStock = record.previousStock || 0;
      const newStock = record.newStock || 0;
      const quantity = newStock - previousStock;

      const idStr = record._id
        ? (typeof record._id === 'object' && record._id.toString ? record._id.toString() : String(record._id))
        : '';

      return {
        id: idStr,
        type,
        label,
        date: record.date.toISOString(),
        previousStock,
        newStock,
        quantity,
        by: userName,
      };
    });

    // Calculate summary stats
    const currentStock = product.stock || 0;
    const previousStock = history.length > 0 ? history[0].previousStock : currentStock;
    const stockChange = currentStock - previousStock;
    
    // Calculate total added and sold
    const totalAdded = history
      .filter(h => h.type === 'created' && h.quantity > 0)
      .reduce((sum, h) => sum + h.quantity, 0);
    
    const totalSold = history
      .filter(h => h.label === 'Sale')
      .reduce((sum, h) => sum + Math.abs(h.quantity), 0);

    const totalReturns = history
      .filter(h => h.type === 'returned')
      .reduce((sum, h) => sum + Math.abs(h.quantity), 0);

    // Stock level status
    let stockLevel: 'low' | 'medium' | 'high' = 'medium';
    if (currentStock <= 5) stockLevel = 'low';
    else if (currentStock >= 20) stockLevel = 'high';

    return NextResponse.json({
      product: {
        id: product.id,
        name: product.name,
        sku: product.sku,
        variant: product.variant || null,
        color: product.color || null,
        category: product.category?.name || 'Apparel',
        costPrice: product.costPrice || 0,
        sellingPrice: product.sellingPrice || 0,
      },
      inventory: {
        currentStock,
        previousStock,
        stockChange,
        stockLevel,
        totalAdded,
        totalSold,
        totalReturns,
      },
      history,
    });
  } catch (error) {
    console.error('Mobile apparel product inventory error:', error);
    return NextResponse.json(
      { message: 'Server error fetching product inventory data' },
      { status: 500 }
    );
  }
}
