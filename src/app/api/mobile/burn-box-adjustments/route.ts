import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Adjustments] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Adjustments] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    console.log('[Get Burn Box Adjustments] Fetching adjustments with date range:', { startDate, endDate });

    // Build date filter
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.gte = new Date(startDate);
    }
    if (endDate) {
      dateFilter.lte = new Date(endDate);
    }

    // Get adjustments with optional date filter
    const adjustments = await prisma.ingredientAdjustment.findMany({
      where: Object.keys(dateFilter).length > 0 ? { date: dateFilter } : undefined,
      orderBy: { date: 'desc' }
    }) as any[];

    // Calculate stats
    const totalAdjustments = adjustments.length;
    const totalWastage = adjustments
      .filter(a => a.adjustmentType === 'WASTAGE')
      .reduce((sum, a) => sum + a.costImpact, 0);
    const totalDamage = adjustments
      .filter(a => a.adjustmentType === 'DAMAGE')
      .reduce((sum, a) => sum + a.costImpact, 0);
    const unresolved = adjustments.filter(a => !a.resolved).length;
    const totalCostImpact = adjustments.reduce((sum, a) => sum + a.costImpact, 0);

    // Format adjustments for mobile
    const formattedAdjustments = adjustments.map((adjustment: any) => {
      const isGain = adjustment.quantity > 0;
      return {
        id: adjustment.id,
        ingredientName: adjustment.ingredientName,
        reason: adjustment.reason || adjustment.adjustmentType || 'Adjustment',
        date: adjustment.date?.toISOString() || adjustment.createdAt?.toISOString(),
        quantity: adjustment.quantity,
        unit: adjustment.unit || 'unit',
        status: adjustment.resolved ? 'resolved' : isGain ? 'gain' : 'unresolved',
        color: null,
      };
    });

    console.log('[Get Burn Box Adjustments] Success:', { count: formattedAdjustments.length });

    return NextResponse.json({
      totalCostImpact,
      adjustmentCount: totalAdjustments,
      wastage: totalWastage,
      damage: totalDamage,
      unresolved,
      adjustments: formattedAdjustments,
    });
  } catch (error) {
    console.error('[Get Burn Box Adjustments] Error:', error);
    console.error('[Get Burn Box Adjustments] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching adjustments', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
