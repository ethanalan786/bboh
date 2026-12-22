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

    console.log('[Edit Burn Box Adjustment] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Edit Burn Box Adjustment] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { reason, note } = body;

    console.log('[Edit Burn Box Adjustment] Request:', { id, reason, note });

    if (!id) {
      return NextResponse.json({ error: 'Adjustment ID is required' }, { status: 400 });
    }

    // Validate required fields
    if (!reason || reason.trim() === '') {
      return NextResponse.json({ error: 'Reason is required' }, { status: 400 });
    }

    // Find the adjustment
    const adjustment = await prisma.ingredientAdjustment.findUnique({
      where: { id },
    }) as any;

    console.log('[Edit Burn Box Adjustment] Adjustment found:', !!adjustment);

    if (!adjustment) {
      console.error('[Edit Burn Box Adjustment] Adjustment not found:', id);
      return NextResponse.json({ error: 'Adjustment not found' }, { status: 404 });
    }

    console.log('[Edit Burn Box Adjustment] Original adjustment:', JSON.stringify(adjustment, null, 2));

    console.log('[Edit Burn Box Adjustment] Updating adjustment...');

    // Update the adjustment
    const updatedAdjustment = await prisma.ingredientAdjustment.update({
      where: { id },
      data: {
        reason: reason.trim(),
        note: note ? note.trim() : null,
      },
    });

    console.log('[Edit Burn Box Adjustment] Updated successfully:', JSON.stringify(updatedAdjustment, null, 2));

    return NextResponse.json({
      success: true,
      adjustment: {
        id: updatedAdjustment.id,
        reason: updatedAdjustment.reason,
        note: updatedAdjustment.note,
      },
    });
  } catch (error) {
    console.error('[Edit Burn Box Adjustment] Error:', error);
    console.error('[Edit Burn Box Adjustment] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error editing adjustment', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
