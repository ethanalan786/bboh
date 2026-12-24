import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Edit Burn Box Ingredient] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Edit Burn Box Ingredient] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, unit, cost, minStock } = body;

    console.log('[Edit Burn Box Ingredient] Request:', { id, name, unit, cost, minStock });

    if (!id) {
      return NextResponse.json({ error: 'Ingredient ID is required' }, { status: 400 });
    }

    // Validate required fields
    if (!name || !unit || cost === undefined || cost === null) {
      return NextResponse.json({ error: 'Name, unit, and cost are required' }, { status: 400 });
    }

    // Find the ingredient
    const ingredient = await prisma.ingredient.findUnique({
      where: { id },
    });

    console.log('[Edit Burn Box Ingredient] Ingredient found:', !!ingredient);

    if (!ingredient) {
      console.error('[Edit Burn Box Ingredient] Ingredient not found:', id);
      return NextResponse.json({ error: 'Ingredient not found' }, { status: 404 });
    }

    console.log('[Edit Burn Box Ingredient] Original ingredient:', JSON.stringify(ingredient, null, 2));

    // Parse cost as number
    const costNum = parseFloat(cost);
    if (isNaN(costNum) || costNum < 0) {
      return NextResponse.json({ error: 'Invalid cost value' }, { status: 400 });
    }

    // Parse minStock as number if provided
    let minStockNum: number | undefined = undefined;
    if (minStock !== undefined && minStock !== null && minStock !== '') {
      minStockNum = parseInt(minStock);
      if (isNaN(minStockNum) || minStockNum < 0) {
        return NextResponse.json({ error: 'Invalid minStock value' }, { status: 400 });
      }
    }

    console.log('[Edit Burn Box Ingredient] Updating ingredient...');

    // Update the ingredient
    const updatedIngredient = await prisma.ingredient.update({
      where: { id },
      data: {
        name: name.trim(),
        unit: unit.trim(),
        costPerUnit: costNum,
        ...(minStockNum !== undefined && { minStockLevel: minStockNum }),
      },
    });

    console.log('[Edit Burn Box Ingredient] Updated successfully:', JSON.stringify(updatedIngredient, null, 2));

    return NextResponse.json({
      success: true,
      ingredient: {
        id: updatedIngredient.id,
        name: updatedIngredient.name,
        unit: updatedIngredient.unit,
        cost: updatedIngredient.costPerUnit,
        minStock: updatedIngredient.minStockLevel,
      },
    });
  } catch (error) {
    console.error('[Edit Burn Box Ingredient] Error:', error);
    console.error('[Edit Burn Box Ingredient] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error editing ingredient', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
