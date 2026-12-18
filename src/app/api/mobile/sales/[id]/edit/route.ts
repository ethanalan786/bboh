import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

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
    const { quantity, unitPrice, discountAmount, taxAmount } = body;

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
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

    // Calculate stock difference if quantity changed
    let stockAdjustment = 0;
    if (quantity !== undefined && quantity !== sale.quantity) {
      const oldQuantity = sale.quantity;
      const oldReturned = sale.returnedQuantity || 0;
      const newQuantity = quantity;

      // If increasing quantity, we need to reduce stock
      // If decreasing quantity, we need to add stock back
      stockAdjustment = oldQuantity - newQuantity;

      // Ensure new quantity doesn't go below returned quantity
      if (newQuantity < oldReturned) {
        return NextResponse.json(
          { error: `Cannot reduce quantity below returned quantity (${oldReturned})` },
          { status: 400 }
        );
      }
    }

    // Calculate new total
    const newUnitPrice = unitPrice !== undefined ? unitPrice : sale.unitPrice || sale.product.sellingPrice || 0;
    const newQuantity = quantity !== undefined ? quantity : sale.quantity;
    const newDiscount = discountAmount !== undefined ? discountAmount : (sale.discountAmount || 0);
    const newTax = taxAmount !== undefined ? taxAmount : (sale.taxAmount || 0);
    const newTotal = (newUnitPrice * newQuantity) - newDiscount + newTax;

    // Update the sale
    const updatedSale = await prisma.sale.update({
      where: { id: saleId },
      data: {
        ...(quantity !== undefined && { quantity }),
        ...(unitPrice !== undefined && { unitPrice }),
        ...(discountAmount !== undefined && { discountAmount }),
        ...(taxAmount !== undefined && { taxAmount }),
        totalAmount: newTotal,
        updatedAt: new Date(),
      },
    });

    // Adjust product stock if quantity changed
    if (stockAdjustment !== 0) {
      await prisma.product.update({
        where: { id: sale.productId },
        data: {
          stock: {
            increment: stockAdjustment,
          },
        },
      });

      // Create stock history record
      await prisma.stockHistory.create({
        data: {
          productId: sale.productId,
          stockLevel: sale.product.stock + stockAdjustment,
          date: new Date(),
          userId: sale.userId,
          reason: `Sale quantity adjusted from ${sale.quantity} to ${newQuantity}`,
          transactionType: 'STOCK_ADJUSTED',
          previousStock: sale.product.stock,
          newStock: sale.product.stock + stockAdjustment,
          itemType: 'PRODUCT',
          itemName: sale.product.name,
          itemSku: sale.product.sku,
        },
      });
    }

    return NextResponse.json({
      success: true,
      sale: {
        id: updatedSale.id,
        quantity: updatedSale.quantity,
        unitPrice: updatedSale.unitPrice,
        discountAmount: updatedSale.discountAmount,
        taxAmount: updatedSale.taxAmount,
        totalAmount: updatedSale.totalAmount,
      },
    });
  } catch (error) {
    console.error('Mobile edit sale error:', error);
    return NextResponse.json(
      { message: 'Server error editing sale' },
      { status: 500 }
    );
  }
}
