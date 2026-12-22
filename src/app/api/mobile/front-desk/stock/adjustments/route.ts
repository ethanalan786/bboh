import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Front Desk Stock Adjustments] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Front Desk Stock Adjustments] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('[Front Desk Stock Adjustments] Fetching adjustments...');

    // Get all ingredient adjustments
    const adjustments = await prisma.ingredientAdjustment.findMany({
      orderBy: { date: 'desc' }
    }) as any[];

    // Transform to mobile format
    const formattedAdjustments = adjustments.map(adj => ({
      id: adj.id,
      ingredientName: adj.ingredientName,
      previousStock: adj.previousStock,
      newStock: adj.newStock,
      createdAt: adj.date,
      resolved: adj.resolved,
      isDiscrepancy: adj.isDiscrepancy,
    }));

    console.log('[Front Desk Stock Adjustments] Success:', { itemCount: formattedAdjustments.length });

    return NextResponse.json({
      adjustments: formattedAdjustments,
      total: formattedAdjustments.length,
    });
  } catch (error) {
    console.error('[Front Desk Stock Adjustments] Error:', error);
    console.error('[Front Desk Stock Adjustments] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching stock adjustments', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
