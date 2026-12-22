import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Ingredients] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Ingredients] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse date range from query params
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    console.log('[Get Burn Box Ingredients] Date range:', { startDate, endDate });

    console.log('[Get Burn Box Ingredients] Fetching all ingredients...');

    // Build where clause for date range
    const whereClause: any = {};

    // Add date range filter if provided
    if (startDate && endDate) {
      whereClause.updatedAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    // Get all ingredients
    const ingredients = await prisma.ingredient.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' }
    }) as any[];

    // Calculate stats
    let totalValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let expiringCount = 0;

    const formattedIngredients = ingredients.map(ingredient => {
      const quantity = ingredient.currentStock || 0;
      const minStock = ingredient.minStockLevel || 0;
      const costPerUnit = ingredient.costPerUnit || 0;
      const value = quantity * costPerUnit;

      totalValue += value;

      // Determine status
      let status: 'IN_STOCK' | 'OUT_OF_STOCK' | 'LOW_STOCK' | 'EXPIRING' = 'IN_STOCK';
      if (quantity <= 0) {
        status = 'OUT_OF_STOCK';
        outOfStockCount++;
      } else if (minStock > 0 && quantity <= minStock) {
        status = 'LOW_STOCK';
        lowStockCount++;
      }

      // Check expiry (if expiryDate field exists)
      if (ingredient.expiryDate) {
        const expiryDate = new Date(ingredient.expiryDate);
        const today = new Date();
        const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (daysUntilExpiry <= 7 && daysUntilExpiry > 0) {
          status = 'EXPIRING';
          expiringCount++;
        }
      }

      return {
        id: ingredient.id,
        name: ingredient.name,
        category: ingredient.category || 'Uncategorized',
        sku: ingredient.sku || `ING-${ingredient.id.slice(0, 3).toUpperCase()}`,
        quantity,
        unit: ingredient.unit || 'unit',
        color: null, // Can be assigned later based on category or other logic
        status,
      };
    });

    console.log('[Get Burn Box Ingredients] Success:', {
      itemCount: formattedIngredients.length,
      totalValue,
      lowStockCount,
      outOfStockCount,
      expiringCount,
    });

    return NextResponse.json({
      itemCount: formattedIngredients.length,
      ingredients: formattedIngredients,
      totalValue,
      lowStockCount,
      expiringCount,
      outOfStockCount,
    });
  } catch (error) {
    console.error('[Get Burn Box Ingredients] Error:', error);
    console.error('[Get Burn Box Ingredients] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching ingredients', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
