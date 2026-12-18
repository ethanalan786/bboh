import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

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

    console.log('Fetching burn box sale with ID:', id);

    // Fetch specific Burn Box sale by ID
    const saleResult = await prisma.$runCommandRaw({
      find: 'BurnBoxSale',
      filter: { _id: { $oid: id } },
      limit: 1
    }) as any;

    console.log('Sale result:', JSON.stringify(saleResult, null, 2));

    const sales = saleResult.cursor?.firstBatch || [];
    const sale = sales[0];

    if (!sale) {
      return NextResponse.json(
        { message: 'Sale not found' },
        { status: 404 }
      );
    }

    // Transform sale data to match BurnBoxSaleDetail interface
    const transformedSale = {
      id: sale._id?.$oid || sale._id,
      productName: sale.recipeName,
      date: sale.saleDate?.$date ? new Date(sale.saleDate.$date).toISOString() : new Date().toISOString(),
      qty: sale.quantity || 0,
      unitPrice: sale.unitPrice || 0,
      total: sale.totalPrice || 0,
      cost: sale.ingredientCost || 0,
      orderId: sale.orderId || null,
      staff: sale.userName || null,
      customer: sale.customerName || null,
      refunded: false,
      ingredients: sale.ingredientsDeducted || [],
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
