import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Front Desk Stock History] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Front Desk Stock History] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('[Front Desk Stock History] Fetching ingredient adjustments...');

    // Get all ingredient adjustments (stock history for ingredients)
    const adjustments = await prisma.ingredientAdjustment.findMany({
      orderBy: { date: 'desc' }
    }) as any[];

    // Transform to mobile format
    const movements = adjustments.map(adj => ({
      id: adj.id,
      productName: adj.ingredientName,
      previousStock: adj.previousStock,
      newStock: adj.newStock,
      createdAt: adj.date,
      resolved: adj.resolved,
      status: adj.resolved ? 'RESOLVED' : 'UNRESOLVED',
    }));

    console.log('[Front Desk Stock History] Success:', { itemCount: movements.length });

    return NextResponse.json({
      movements,
      total: movements.length,
    });
  } catch (error) {
    console.error('[Front Desk Stock History] Error:', error);
    console.error('[Front Desk Stock History] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching stock history', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
