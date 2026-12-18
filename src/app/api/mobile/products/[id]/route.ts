import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get product with category
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Get sales data for this product
    const sales = await prisma.sale.findMany({
      where: {
        productId: id,
        paymentMethodId: { not: null } as any,
      },
    }) as any[];

    // Calculate sales statistics
    let soldQty = 0;
    let soldAmount = 0;
    let returned = 0;

    sales.forEach((sale) => {
      const quantity = sale.quantity || 0;
      const returnedQuantity = sale.returnedQuantity || 0;
      const totalPrice = sale.totalPrice || 0;

      soldQty += quantity;
      soldAmount += totalPrice;
      returned += returnedQuantity;
    });

    // Transform to mobile format
    return NextResponse.json({
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: product.sellingPrice || 0,
      cost: product.costPrice || 0,
      category: product.category?.name || 'Uncategorized',
      variant: product.variant || null,
      stock: product.stock,
      soldQty,
      soldAmount,
      returned,
    });
  } catch (error) {
    console.error('Mobile product detail error:', error);
    return NextResponse.json(
      { message: 'Server error fetching product detail data' },
      { status: 500 }
    );
  }
}
