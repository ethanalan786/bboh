import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Inventory] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Inventory] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse date range from query params
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    console.log('[Get Burn Box Inventory] Date range:', { startDate, endDate });

    console.log('[Get Burn Box Inventory] Fetching data...');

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

    // Get all recipes to calculate usage
    const recipes = await prisma.recipe.findMany({
      where: { isActive: true }
    }) as any[];

    // Calculate ingredient usage from recipes
    const ingredientUsageMap = new Map<string, any>();

    recipes.forEach(recipe => {
      if (recipe.ingredients && Array.isArray(recipe.ingredients)) {
        recipe.ingredients.forEach((recipeIngredient: any) => {
          const ingredientId = recipeIngredient.ingredientId;
          if (!ingredientUsageMap.has(ingredientId)) {
            const ingredient = ingredients.find(i => i.id === ingredientId);
            if (ingredient) {
              ingredientUsageMap.set(ingredientId, {
                ingredientId: ingredient.id,
                ingredientName: ingredient.name,
                ingredientSku: ingredient.sku,
                unit: ingredient.unit,
                totalUsed: 0,
                totalCost: 0,
                recipeCount: 0,
                lastUsed: recipe.updatedAt,
                currentStock: ingredient.currentStock,
                minStockLevel: ingredient.minStockLevel,
                costPerUnit: ingredient.costPerUnit,
                lastRestocked: ingredient.updatedAt,
              });
            }
          }

          const usage = ingredientUsageMap.get(ingredientId);
          if (usage) {
            const ingredient = ingredients.find(i => i.id === ingredientId);
            usage.totalUsed += recipeIngredient.quantity || 0;
            usage.totalCost += (recipeIngredient.quantity || 0) * (recipeIngredient.costPerUnit || ingredient?.costPerUnit || 0);
            usage.recipeCount += 1;
            if (new Date(recipe.updatedAt) > new Date(usage.lastUsed)) {
              usage.lastUsed = recipe.updatedAt;
            }
          }
        });
      }
    });

    const ingredientUsage = Array.from(ingredientUsageMap.values());

    // Add ingredients that aren't used in any recipes but have stock
    ingredients.forEach(ingredient => {
      if (!ingredientUsageMap.has(ingredient.id) && ingredient.currentStock > 0) {
        ingredientUsageMap.set(ingredient.id, {
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          ingredientSku: ingredient.sku,
          unit: ingredient.unit,
          totalUsed: 0,
          totalCost: ingredient.currentStock * ingredient.costPerUnit,
          recipeCount: 0,
          lastUsed: ingredient.updatedAt,
          currentStock: ingredient.currentStock,
          minStockLevel: ingredient.minStockLevel,
          costPerUnit: ingredient.costPerUnit,
          lastRestocked: ingredient.updatedAt,
        });
      }
    });

    const allItems = Array.from(ingredientUsageMap.values());

    // Calculate stats
    const inventoryValue = allItems.reduce((sum, item) => sum + (item.currentStock * item.costPerUnit), 0);
    const totalCost = allItems.reduce((sum, item) => sum + item.totalCost, 0);
    const lowStockCount = allItems.filter(item => item.currentStock < item.minStockLevel).length;
    const highUseCount = allItems.filter(item => item.totalUsed > 5).length; // Threshold can be adjusted

    // Calculate monthly cost (simplified - using total cost / 12 as proxy)
    const monthlyCost = totalCost / 12;

    // Format last restocked date
    const formatDate = (date: Date | string) => {
      if (!date) return null;
      const d = new Date(date);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[d.getMonth()]} ${d.getDate()}`;
    };

    // Transform items to match mobile format
    const transformedItems = allItems.map(item => ({
      id: item.ingredientId,
      name: item.ingredientName,
      usedAmount: item.totalUsed,
      unit: item.unit || 'unit',
      recipeCount: item.recipeCount,
      cost: item.totalCost,
      lastRestocked: formatDate(item.lastRestocked),
      lowStock: item.currentStock < item.minStockLevel,
      color: null, // Can be assigned later if needed
    }));

    // Sort by most recently used
    transformedItems.sort((a, b) => {
      const aLast = ingredientUsageMap.get(a.id)?.lastUsed || new Date(0);
      const bLast = ingredientUsageMap.get(b.id)?.lastUsed || new Date(0);
      return new Date(bLast).getTime() - new Date(aLast).getTime();
    });

    console.log('[Get Burn Box Inventory] Stats:', {
      inventoryValue,
      totalCost,
      monthlyCost,
      lowStockCount,
      highUseCount,
      itemCount: transformedItems.length,
    });

    return NextResponse.json({
      inventoryValue,
      totalCost,
      monthly: monthlyCost,
      lowStock: lowStockCount,
      highUse: highUseCount,
      items: transformedItems,
    });
  } catch (error) {
    console.error('[Get Burn Box Inventory] Error:', error);
    console.error('[Get Burn Box Inventory] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching burn box inventory', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
