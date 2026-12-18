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

    const { id: saleId } = await params;

    if (!saleId) {
      return NextResponse.json({ error: 'Sale ID is required' }, { status: 400 });
    }

    // Find the sale by ID
    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        product: {
          include: {
            category: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        paymentMethod: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!sale) {
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    }

    // Category check removed - allow all sales

    // Generate order number if not present
    const orderNumber = sale.orderId || `ORD-${sale.id.slice(0, 8)}`;

    // Return formatted sale detail
    return NextResponse.json({
      id: sale.id,
      orderNumber,
      productName: sale.product.name,
      productSku: sale.product.sku,
      qty: sale.quantity,
      unitPrice: sale.unitPrice || sale.product.sellingPrice || 0,
      total: sale.totalAmount || sale.totalPrice || sale.lineTotal || 0,
      tax: sale.taxAmount || 0,
      discount: sale.discountAmount || 0,
      returned: sale.returnedQuantity || 0,
      date: sale.saleDate.toISOString(),
      category: sale.product.category?.name || 'Apparel',
      staff: sale.user?.name || null,
      customer: sale.customer?.name || sale.customer?.email || 'Walk-in',
    });
  } catch (error) {
    console.error('Mobile apparel sale detail error:', error);
    return NextResponse.json(
      { message: 'Server error fetching sale detail' },
      { status: 500 }
    );
  }
}
