import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Front Desk Recent Sales] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Front Desk Recent Sales] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('[Front Desk Recent Sales] Fetching sales...');

    // Get Burn Box sales
    const burnBoxSales = await prisma.burnBoxSale.findMany({
      orderBy: { saleDate: 'desc' },
      take: 50
    }) as any[];

    // Get regular sales (apparel/products)
    const regularSales = await prisma.sale.findMany({
      include: {
        product: true,
      },
      orderBy: { saleDate: 'desc' },
      take: 50
    }) as any[];

    // Combine and transform to mobile format
    const allSales = [
      ...burnBoxSales.map(s => ({
        id: s.id,
        productName: s.recipeName,
        quantity: s.quantity,
        totalAmount: s.totalPrice,
        unitPrice: s.unitPrice,
        createdAt: s.saleDate,
        color: null,
      })),
      ...regularSales.map(s => ({
        id: s.id,
        productName: s.product?.name || 'Unknown product',
        product: s.product,
        quantity: s.quantity,
        totalAmount: s.totalAmount,
        unitPrice: s.unitPrice,
        createdAt: s.saleDate,
        color: s.product?.color,
      }))
    ];

    // Sort by date (newest first)
    allSales.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    console.log('[Front Desk Recent Sales] Success:', { itemCount: allSales.length });

    return NextResponse.json({
      sales: allSales,
      total: allSales.length,
    });
  } catch (error) {
    console.error('[Front Desk Recent Sales] Error:', error);
    console.error('[Front Desk Recent Sales] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching recent sales', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
