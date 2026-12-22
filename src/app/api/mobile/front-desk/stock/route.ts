import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Front Desk Stock] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Front Desk Stock] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('[Front Desk Stock] Fetching ingredients...');

    // Get all ingredients
    const ingredients = await prisma.ingredient.findMany({
      orderBy: { name: 'asc' }
    }) as any[];

    // Transform to front desk stock format
    const items = ingredients.map(ingredient => ({
      id: ingredient.id,
      name: ingredient.name,
      onHand: ingredient.currentStock || 0,
      unit: ingredient.unit || 'unit',
      minStock: ingredient.minStockLevel || null,
    }));

    console.log('[Front Desk Stock] Success:', { itemCount: items.length });

    return NextResponse.json({
      items,
    });
  } catch (error) {
    console.error('[Front Desk Stock] Error:', error);
    console.error('[Front Desk Stock] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching stock data', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
