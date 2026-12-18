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

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: saleId } = await params;
    const body = await request.json();
    const { quantity, unitPrice } = body;

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
    }

    // Find the burn box sale
    const sale = await prisma.burnBoxSale.findUnique({
      where: { id: saleId },
    });

    if (!sale) {
      return NextResponse.json({ error: 'Burn Box sale not found' }, { status: 404 });
    }

    // Calculate new values
    const newQuantity = quantity !== undefined ? quantity : sale.quantity;
    const newUnitPrice = unitPrice !== undefined ? unitPrice : sale.unitPrice;
    const newTotalPrice = newQuantity * newUnitPrice;

    // For burn box sales, we keep the original ingredient cost and recalculate profit
    const newProfit = newTotalPrice - sale.ingredientCost;
    const newProfitMargin = newTotalPrice > 0 ? (newProfit / newTotalPrice) * 100 : 0;

    // Update the sale
    const updatedSale = await prisma.burnBoxSale.update({
      where: { id: saleId },
      data: {
        ...(quantity !== undefined && { quantity: newQuantity }),
        ...(unitPrice !== undefined && { unitPrice: newUnitPrice }),
        totalPrice: newTotalPrice,
        profit: newProfit,
        profitMargin: newProfitMargin,
        updatedAt: new Date(),
      },
    });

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
    console.error('Mobile edit burn box sale error:', error);
    return NextResponse.json(
      { message: 'Server error editing burn box sale' },
      { status: 500 }
    );
  }
}
