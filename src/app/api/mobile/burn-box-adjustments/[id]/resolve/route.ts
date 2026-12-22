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

    console.log('[Resolve Burn Box Adjustment] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Resolve Burn Box Adjustment] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    console.log('[Resolve Burn Box Adjustment] Resolving adjustment:', id);

    // Find the adjustment
    const adjustment = await prisma.ingredientAdjustment.findUnique({
      where: { id }
    }) as any;

    if (!adjustment) {
      console.error('[Resolve Burn Box Adjustment] Adjustment not found:', id);
      return NextResponse.json({ error: 'Adjustment not found' }, { status: 404 });
    }

    // Update the adjustment as resolved
    const updatedAdjustment = await prisma.ingredientAdjustment.update({
      where: { id },
      data: {
        resolved: true,
      },
    });

    console.log('[Resolve Burn Box Adjustment] Updated successfully:', { id });

    return NextResponse.json({
      success: true,
      adjustment: {
        id: updatedAdjustment.id,
        status: 'resolved',
      },
    });
  } catch (error) {
    console.error('[Resolve Burn Box Adjustment] Error:', error);
    console.error('[Resolve Burn Box Adjustment] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error resolving adjustment', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
