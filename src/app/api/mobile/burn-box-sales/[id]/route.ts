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

    console.log('API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey, keyMatch: apiKey === mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('Unauthorized: API key missing or invalid');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    console.log('Fetching burn box sale with ID:', id);

    // Try using Prisma findFirst with ObjectId conversion
    const sale = await prisma.burnBoxSale.findFirst({
      where: { id }
    });

    console.log('Sale found:', !!sale);

    if (!sale) {
      console.error('Sale not found with ID:', id);
      return NextResponse.json(
        { message: 'Sale not found' },
        { status: 404 }
      );
    }

    console.log('Sale data:', JSON.stringify(sale, null, 2));

    // Transform sale data to match BurnBoxSaleDetail interface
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
      ingredients: (sale.ingredientsDeducted || []).map((ing: any) => ({
        name: ing.ingredientName,
        amount: `${ing.quantity} ${ing.unit}`
      })),
    };

    console.log('Transformed sale:', JSON.stringify(transformedSale, null, 2));

    return NextResponse.json(transformedSale);
  } catch (error) {
    console.error('Mobile burn box sale detail error:', error);
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      { message: 'Server error fetching burn box sale detail', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
