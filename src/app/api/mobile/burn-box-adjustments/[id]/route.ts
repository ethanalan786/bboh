import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Get Burn Box Adjustment Detail] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Get Burn Box Adjustment Detail] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    console.log('[Get Burn Box Adjustment Detail] Fetching adjustment:', id);

    // Get the adjustment
    const adjustment = await prisma.ingredientAdjustment.findUnique({
      where: { id }
    }) as any;

    if (!adjustment) {
      console.error('[Get Burn Box Adjustment Detail] Adjustment not found:', id);
      return NextResponse.json({ error: 'Adjustment not found' }, { status: 404 });
    }

    // Format response
    const response = {
      id: adjustment.id,
      ingredientName: adjustment.ingredientName,
      ingredientSku: adjustment.ingredientSku || '',
      reason: adjustment.reason || adjustment.adjustmentType || 'Adjustment',
      note: adjustment.note || null,
      date: adjustment.date?.toISOString() || adjustment.createdAt?.toISOString(),
      quantity: adjustment.quantity,
      unit: adjustment.unit || 'unit',
      previousStock: adjustment.previousStock,
      newStock: adjustment.newStock,
      costImpact: adjustment.costImpact,
      status: adjustment.resolved ? 'resolved' : 'unresolved',
      userId: adjustment.userId,
      userName: adjustment.userName,
      isDiscrepancy: adjustment.isDiscrepancy,
    };

    console.log('[Get Burn Box Adjustment Detail] Success:', { id, name: response.ingredientName });

    return NextResponse.json(response);
  } catch (error) {
    console.error('[Get Burn Box Adjustment Detail] Error:', error);
    console.error('[Get Burn Box Adjustment Detail] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error fetching adjustment', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
