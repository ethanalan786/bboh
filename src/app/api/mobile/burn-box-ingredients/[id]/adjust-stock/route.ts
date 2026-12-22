import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Adjust Burn Box Ingredient Stock] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Adjust Burn Box Ingredient Stock] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { quantity, reason } = body;

    console.log('[Adjust Burn Box Ingredient Stock] Request:', { id, quantity, reason });

    if (!id) {
      return NextResponse.json({ error: 'Ingredient ID is required' }, { status: 400 });
    }

    // Validate quantity
    if (quantity === undefined || quantity === null || quantity === 0) {
      return NextResponse.json({ error: 'Quantity is required and cannot be zero' }, { status: 400 });
    }

    const quantityNum = parseInt(quantity);
    if (isNaN(quantityNum)) {
      return NextResponse.json({ error: 'Invalid quantity value' }, { status: 400 });
    }

    // Find the ingredient
    const ingredient = await prisma.ingredient.findUnique({
      where: { id },
    });

    console.log('[Adjust Burn Box Ingredient Stock] Ingredient found:', !!ingredient);

    if (!ingredient) {
      console.error('[Adjust Burn Box Ingredient Stock] Ingredient not found:', id);
      return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 });
    }

    console.log('[Adjust Burn Box Ingredient Stock] Original ingredient:', JSON.stringify(ingredient, null, 2));

    const previousStock = ingredient.currentStock || 0;
    const newStock = previousStock + quantityNum;

    console.log('[Adjust Burn Box Ingredient Stock] Stock calculation:', { previousStock, quantity: quantityNum, newStock });

    // Create adjustment record
    let adjustment = null;
    try {
      // Determine adjustment type based on quantity
      const adjustmentType = quantityNum > 0 ? 'RESTOCK' : 'ADJUSTMENT';
      
      // Create ingredient adjustment record
      adjustment = await prisma.ingredientAdjustment.create({
        data: {
          ingredientId: id,
          ingredientName: ingredient.name,
          ingredientSku: ingredient.sku || `ING-${id.slice(0, 3).toUpperCase()}`,
          adjustmentType: adjustmentType as any,
          previousStock,
          newStock,
          quantity: quantityNum,
          unit: ingredient.unit || 'unit',
          reason: reason || (quantityNum > 0 ? 'Manual restock' : 'Manual adjustment'),
          userId: 'mobile-user', // Could be enhanced with actual user ID from auth
          userName: 'Mobile User',
          date: new Date(),
          costImpact: Math.abs(quantityNum) * (ingredient.costPerUnit || 0),
          isDiscrepancy: false,
          resolved: false,
        },
      });

      console.log('[Adjust Burn Box Ingredient Stock] Adjustment record created:', adjustment.id);
    } catch (e) {
      // If ingredientAdjustment table doesn't exist or fails, log but continue
      console.log('[Adjust Burn Box Ingredient Stock] Could not create adjustment record:', e);
    }

    // Update ingredient stock
    console.log('[Adjust Burn Box Ingredient Stock] Updating ingredient stock...');

    const updatedIngredient = await prisma.ingredient.update({
      where: { id },
      data: {
        currentStock: newStock,
        updatedAt: new Date(),
      },
    });

    console.log('[Adjust Burn Box Ingredient Stock] Updated successfully:', JSON.stringify(updatedIngredient, null, 2));

    // Format last adjustment for response
    const lastAdjustment = adjustment ? {
      date: adjustment.date.toISOString(),
      quantity: adjustment.quantity,
      reason: adjustment.reason,
    } : {
      date: new Date().toISOString(),
      quantity: quantityNum,
      reason: reason || (quantityNum > 0 ? 'Manual restock' : 'Manual adjustment'),
    };

    return NextResponse.json({
      success: true,
      ingredient: {
        id: updatedIngredient.id,
        onHand: updatedIngredient.currentStock || 0,
        lastAdjustment,
      },
    });
  } catch (error) {
    console.error('[Adjust Burn Box Ingredient Stock] Error:', error);
    console.error('[Adjust Burn Box Ingredient Stock] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error adjusting stock', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
