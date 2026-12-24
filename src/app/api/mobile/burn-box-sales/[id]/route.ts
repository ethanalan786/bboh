import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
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

    const { id } = await params;

    // Try using Prisma findFirst with ObjectId conversion
    const sale = await prisma.burnBoxSale.findFirst({
      where: { id }
    });

    if (!sale) {
      return NextResponse.json(
        { message: 'Sale not found' },
        { status: 404 }
      );
    }

    // Transform sale data to match BurnBoxSaleDetail interface
    const ingredientsDeducted = sale.ingredientsDeducted as any;
    const transformedSale = {
      id: sale.id,
      productName: sale.recipeName,
      date: sale.saleDate.toISOString(),
      qty: sale.quantity,
      unitPrice: sale.unitPrice,
      total: sale.totalPrice,
      cost: sale.ingredientCost,
      orderId: sale.orderId,
      staff: sale.userName,
      customer: sale.customerName,
      refunded: false,
      ingredients: Array.isArray(ingredientsDeducted) ? ingredientsDeducted.map((ing: any) => ({
        name: ing.ingredientName,
        amount: `${ing.quantity} ${ing.unit}`
      })) : [],
    };

    return NextResponse.json(transformedSale);
  } catch (error) {
    console.error('Mobile burn box sale detail error:', error);
    return NextResponse.json(
      { message: 'Server error fetching burn box sale detail' },
      { status: 500 }
    );
  }
}
