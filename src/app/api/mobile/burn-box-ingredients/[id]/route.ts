import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Ingredient] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Ingredient] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('[Get Burn Box Ingredient] Fetching ingredient:', id);

    // Get the ingredient
    const ingredient = await prisma.ingredient.findUnique({
      where: { id }
    }) as any;

    if (!ingredient) {
      console.error('[Get Burn Box Ingredient] Ingredient not found:', id);
      return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 });
    }

    // Get all recipes to calculate usage
    const recipes = await prisma.recipe.findMany({
      where: { isActive: true }
    }) as any[];

    // Calculate usage from recipes
    let totalUsed = 0;
    let recipeCount = 0;
    let lastUsed = ingredient.updatedAt;

    recipes.forEach(recipe => {
      if (recipe.ingredients && Array.isArray(recipe.ingredients)) {
        const recipeIngredient = recipe.ingredients.find((ri: any) => ri.ingredientId === id);
        if (recipeIngredient) {
          totalUsed += recipeIngredient.quantity || 0;
          recipeCount += 1;
          if (new Date(recipe.updatedAt) > new Date(lastUsed)) {
            lastUsed = recipe.updatedAt;
          }
        }
      }
    });

    // Get the last adjustment (from ingredient adjustments if available)
    let lastAdjustment = null;
    try {
      const adjustments = await prisma.ingredientAdjustment.findMany({
        where: { ingredientId: id },
        orderBy: { createdAt: 'desc' },
        take: 1
      }) as any[];

      if (adjustments.length > 0) {
        const adj = adjustments[0];
        lastAdjustment = {
          date: adj.createdAt,
          quantity: adj.quantity,
          reason: adj.reason
        };
      }
    } catch (e) {
      // If ingredientAdjustment table doesn't exist, skip
      console.log('[Get Burn Box Ingredient] No adjustments table or error:', e);
    }

    // Calculate used cost
    const usedCost = totalUsed * (ingredient.costPerUnit || 0);

    // Calculate current value
    const quantity = ingredient.currentStock || 0;
    const costPerUnit = ingredient.costPerUnit || 0;
    const value = quantity * costPerUnit;

    // Determine status
    let status: 'IN_STOCK' | 'OUT_OF_STOCK' | 'LOW_STOCK' | 'EXPIRING' | null = null;
    const minStock = ingredient.minStockLevel || 0;
    if (quantity <= 0) {
      status = 'OUT_OF_STOCK';
    } else if (minStock > 0 && quantity <= minStock) {
      status = 'LOW_STOCK';
    } else {
      status = 'IN_STOCK';
    }

    // Check expiry (if expiryDate field exists)
    if (ingredient.expiryDate) {
      const expiryDate = new Date(ingredient.expiryDate);
      const today = new Date();
      const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (daysUntilExpiry <= 7 && daysUntilExpiry > 0) {
        status = 'EXPIRING';
      }
    }

    // Format response to match new mobile screen expectations
    const response = {
      id: ingredient.id,
      name: ingredient.name,
      sku: ingredient.sku || `ING-${ingredient.id.slice(0, 3).toUpperCase()}`,
      category: ingredient.category || 'Uncategorized',
      unit: ingredient.unit || 'unit',
      unitLabel: null, // Can be derived from unit
      baseUnit: null, // Can be added if needed
      quantity,
      minStock,
      costPerUnit,
      value,
      status,
      expiryDate: ingredient.expiryDate || null,
      usedQuantity: totalUsed,
      usedCost,
      recipeCount,
      lastUsed: lastUsed?.toISOString(),
      // Legacy fields for backward compatibility
      code: ingredient.sku || `ING-${ingredient.id.slice(0, 3).toUpperCase()}`,
      onHand: quantity,
      used: totalUsed,
      cost: costPerUnit,
      lastAdjustment,
    };

    console.log('[Get Burn Box Ingredient] Success:', { id, name: response.name });

    return NextResponse.json(response);
  } catch (error) {
    console.error('[Get Burn Box Ingredient] Error:', error);
    console.error('[Get Burn Box Ingredient] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching ingredient', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
