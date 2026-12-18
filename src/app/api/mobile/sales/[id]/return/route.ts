import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function POST(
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
    const { quantity, reason } = body;

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
    }

    if (!quantity || quantity <= 0) {
      return NextResponse.json({ error: 'Valid quantity is required' }, { status: 400 });
    }

    // Find the sale
    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        product: true,
      },
    });

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    }

    // Check if quantity to return doesn't exceed sold quantity
    const alreadyReturned = sale.returnedQuantity || 0;
    const soldQuantity = sale.quantity;
    const newReturnedQuantity = alreadyReturned + quantity;

    if (newReturnedQuantity > soldQuantity) {
      return NextResponse.json(
        { error: `Cannot return more than sold. Already returned: ${alreadyReturned}, Sold: ${soldQuantity}` },
        { status: 400 }
      );
    }

    // Update the sale with returned quantity
    const updatedSale = await prisma.sale.update({
      where: { id: saleId },
      data: {
        returnedQuantity: newReturnedQuantity,
      },
    });

    // Add stock back to product
    const updatedProduct = await prisma.product.update({
      where: { id: sale.productId },
      data: {
        stock: {
          increment: quantity,
        },
      },
    });

    // Create stock history record
    await prisma.stockHistory.create({
      data: {
        productId: sale.productId,
        stockLevel: updatedProduct.stock,
        date: new Date(),
        userId: sale.userId,
        reason: reason || `Return processed for sale ${saleId}`,
        transactionType: 'STOCK_RETURN',
        previousStock: updatedProduct.stock - quantity,
        newStock: updatedProduct.stock,
        itemType: 'PRODUCT',
        itemName: sale.product.name,
        itemSku: sale.product.sku,
      },
    });

    return NextResponse.json({
      success: true,
      returnedQuantity: newReturnedQuantity,
      remainingQuantity: soldQuantity - newReturnedQuantity,
      productStock: updatedProduct.stock,
    });
  } catch (error) {
    console.error('Mobile process return error:', error);
    return NextResponse.json(
      { message: 'Server error processing return' },
      { status: 500 }
    );
  }
}
