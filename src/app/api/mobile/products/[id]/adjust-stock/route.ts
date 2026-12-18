import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function POST(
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

    const body = await request.json();
    const { quantity, reason } = body;

    if (quantity === undefined || quantity < 0) {
      return NextResponse.json({ error: 'Invalid quantity' }, { status: 400 });
    }

    // Get current product
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const previousStock = product.stock;
    const newStock = quantity;

    // Determine transaction type
    const transactionType = previousStock === 0 ? 'OPENING_STOCK' : 'STOCK_ADJUSTED';

    // Update product stock
    const updatedProduct = await prisma.product.update({
      where: { id },
      data: { stock: newStock },
    });

    // Skip stock history for mobile API (requires userId which we don't have)
    // Stock history is still created through the web dashboard

    return NextResponse.json({
      success: true,
      product: {
        id: updatedProduct.id,
        name: updatedProduct.name,
        sku: updatedProduct.sku,
        stock: updatedProduct.stock,
      },
      previousStock,
      newStock,
    });
  } catch (error) {
    console.error('Mobile adjust stock error:', error);
    return NextResponse.json(
      { message: 'Server error adjusting stock' },
      { status: 500 }
    );
  }
}
