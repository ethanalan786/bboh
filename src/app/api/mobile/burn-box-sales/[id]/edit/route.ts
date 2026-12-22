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

    console.log('[Edit Burn Box Sale] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Edit Burn Box Sale] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: saleId } = await params;
    const body = await request.json();
    const { quantity, unitPrice, discountPercent } = body;

    console.log('[Edit Burn Box Sale] Request:', { saleId, quantity, unitPrice, discountPercent });

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
    }

    // Find the burn box sale
    const sale = await prisma.burnBoxSale.findUnique({
      where: { id: saleId },
    });

    console.log('[Edit Burn Box Sale] Sale found:', !!sale);

    if (!sale) {
      console.error('[Edit Burn Box Sale] Sale not found:', saleId);
      return NextResponse.json({ error: 'Burn Box sale not found' }, { status: 404 });
    }

    console.log('[Edit Burn Box Sale] Original sale:', JSON.stringify(sale, null, 2));

    // Calculate new values
    const newQuantity = quantity !== undefined ? quantity : sale.quantity;
    const newUnitPrice = unitPrice !== undefined ? unitPrice : sale.unitPrice;
    const newDiscountPercent = discountPercent !== undefined ? discountPercent : (sale.discountPercent || 0);
    
    const baseTotal = newQuantity * newUnitPrice;
    const discountAmount = baseTotal * (newDiscountPercent / 100);
    const newTotalPrice = baseTotal - discountAmount;

    console.log('[Edit Burn Box Sale] Calculated values:', { newQuantity, newUnitPrice, newDiscountPercent, baseTotal, discountAmount, newTotalPrice });

    // For burn box sales, we keep the original ingredient cost and recalculate profit
    const newProfit = newTotalPrice - sale.ingredientCost;
    const newProfitMargin = newTotalPrice > 0 ? (newProfit / newTotalPrice) * 100 : 0;

    console.log('[Edit Burn Box Sale] Updating sale...');

    // Update the sale
    const updatedSale = await prisma.burnBoxSale.update({
      where: { id: saleId },
      data: {
        ...(quantity !== undefined && { quantity: newQuantity }),
        ...(unitPrice !== undefined && { unitPrice: newUnitPrice }),
        ...(discountPercent !== undefined && { discountPercent: newDiscountPercent }),
        totalPrice: newTotalPrice,
        profit: newProfit,
        profitMargin: newProfitMargin,
      },
    });

    console.log('[Edit Burn Box Sale] Updated successfully:', JSON.stringify(updatedSale, null, 2));

    return NextResponse.json({
      success: true,
      sale: {
        id: updatedSale.id,
        quantity: updatedSale.quantity,
        unitPrice: updatedSale.unitPrice,
        totalPrice: updatedSale.totalPrice,
        profit: updatedSale.profit,
        profitMargin: updatedSale.profitMargin,
      },
    });
  } catch (error) {
    console.error('[Edit Burn Box Sale] Error:', error);
    console.error('[Edit Burn Box Sale] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error editing burn box sale', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
