import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Recipes] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Recipes] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse date range from query params
    const searchParams = request.nextUrl.searchParams;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    console.log('[Get Burn Box Recipes] Date range:', { startDate, endDate });

    // Build where clause
    const whereClause: any = {
      isActive: true,
    };

    // Add date range filter if provided
    if (startDate && endDate) {
      whereClause.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      };
    }

    console.log('[Get Burn Box Recipes] Fetching recipes...');

    // Fetch recipes with optional date filter
    const recipes = await prisma.recipe.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        sku: true,
        category: true,
        description: true,
        ingredients: true,
        totalCost: true,
        sellingPrice: true,
        profitMargin: true,
        profitPerUnit: true,
        preparationTime: true,
        servings: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    console.log('[Get Burn Box Recipes] Found recipes:', recipes.length);

    // Calculate statistics
    const activeRecipes = recipes.filter(r => r.isActive);
    const recipeCount = recipes.length;
    const activeCount = activeRecipes.length;

    // Calculate average margin
    const validMargins = activeRecipes
      .map(r => r.profitMargin)
      .filter((m): m is number => m !== null && m !== undefined);
    const averageMargin = validMargins.length > 0
      ? validMargins.reduce((sum, m) => sum + m, 0) / validMargins.length
      : 0;

    // Calculate average cost
    const validCosts = activeRecipes
      .map(r => r.totalCost)
      .filter((c): c is number => c !== null && c !== undefined);
    const averageCost = validCosts.length > 0
      ? validCosts.reduce((sum, c) => sum + c, 0) / validCosts.length
      : 0;

    // Calculate total value (selling price * servings for active recipes)
    const totalValue = activeRecipes.reduce((sum, r) => {
      const price = r.sellingPrice || 0;
      const servings = r.servings || 1;
      return sum + (price * servings);
    }, 0);

    // Transform recipes to match mobile format
    const transformedRecipes = recipes.map(recipe => ({
      id: recipe.id,
      name: recipe.name,
      category: recipe.category || 'Uncategorized',
      ingredientCount: Array.isArray(recipe.ingredients) ? recipe.ingredients.length : 0,
      price: recipe.sellingPrice || 0,
      marginPercent: recipe.profitMargin,
      color: null, // Can be assigned later if needed
    }));

    console.log('[Get Burn Box Recipes] Stats:', {
      recipeCount,
      activeCount,
      averageMargin,
      averageCost,
      totalValue,
    });

    return NextResponse.json({
      averageMargin,
      recipeCount,
      activeCount,
      averageCost,
      totalValue,
      recipes: transformedRecipes,
    });
  } catch (error) {
    console.error('[Get Burn Box Recipes] Error:', error);
    console.error('[Get Burn Box Recipes] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching burn box recipes', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
