import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-burnbox-sales - Get member's BurnBox sales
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
    // Get BurnBox sales for this user (customerId references User table)
    const sales = await prisma.burnBoxSale.findMany({
      where: { customerId: userId },
      orderBy: {
        saleDate: 'desc'
      },
      take: 50
    });

    return NextResponse.json({
      sales: sales.map(sale => ({
        id: sale.id,
        recipeName: sale.recipeName,
        quantity: sale.quantity,
        totalPrice: sale.totalPrice,
        saleDate: sale.saleDate.toISOString()
      }))
    });
  } catch (error) {
    console.error('Error fetching member BurnBox sales:', error);
    return NextResponse.json({ error: 'Failed to fetch member BurnBox sales' }, { status: 500 });
  }
}
