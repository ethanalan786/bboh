import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-sales - Get member's apparel sales
export async function GET(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  // Verify JWT token and get user ID
  const userId = verifyMobileToken(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Get sales for this user (customerId references User table)
    const sales = await prisma.sale.findMany({
      where: { customerId: userId },
      orderBy: {
        saleDate: 'desc'
      },
      take: 50,
      include: {
        product: {
          select: {
            name: true
          }
        }
      }
    });

    return NextResponse.json({
      sales: sales.map(sale => ({
        id: sale.id,
        productName: sale.product.name,
        quantity: sale.quantity,
        unitPrice: sale.unitPrice,
        totalAmount: sale.totalAmount,
        saleDate: sale.saleDate.toISOString()
      }))
    });
  } catch (error) {
    console.error('Error fetching member sales:', error);
    return NextResponse.json({ error: 'Failed to fetch member sales' }, { status: 500 });
  }
}
