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

    // Get stock history record
    const stockHistory = await prisma.stockHistory.findUnique({
      where: { id },
    });

    if (!stockHistory) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Get product info
    let product = null;
    const productId = typeof stockHistory.productId === 'object' && stockHistory.productId?.$oid
      ? stockHistory.productId.$oid
      : stockHistory.productId;

    if (productId) {
      product = await prisma.product.findUnique({
        where: { id: productId },
        include: { category: true },
      });
    }

    // Get user info
    let user = null;
    const userId = typeof stockHistory.userId === 'object' && stockHistory.userId?.$oid
      ? stockHistory.userId.$oid
      : stockHistory.userId;

    if (userId) {
      user = await prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, email: true },
      });
    }

    // Map transaction type
    const transactionType = stockHistory.transactionType;
    let type = 'adjusted';
    if (transactionType === 'STOCK_ADDED' || transactionType === 'OPENING_STOCK') {
      type = 'created';
    } else if (transactionType === 'STOCK_RETURN') {
      type = 'returned';
    }

    return NextResponse.json({
      id: stockHistory.id,
      productId: productId,
      productName: product?.name || 'Unknown Product',
      type,
      quantity: stockHistory.newStock - stockHistory.previousStock,
      before: stockHistory.previousStock,
      after: stockHistory.newStock,
      sku: product?.sku || null,
      date: stockHistory.date?.toISOString() || new Date().toISOString(),
      by: user?.name || user?.email || 'Unknown',
      note: stockHistory.reason || null,
    });
  } catch (error) {
    console.error('Mobile transaction detail error:', error);
    return NextResponse.json(
      { message: 'Server error fetching transaction detail' },
      { status: 500 }
    );
  }
}
