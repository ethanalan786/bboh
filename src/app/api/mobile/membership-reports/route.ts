import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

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
    // Verify user is admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const reportType = searchParams.get('type') || 'all';
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const startDate = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30));
    startDate.setHours(0, 0, 0, 0);

    const endDate = dateTo ? new Date(dateTo) : today;

    let data: any = {};

    // Current Members
    if (reportType === 'all' || reportType === 'currentMembers') {
      data.currentMembers = await prisma.member.findMany({
        where: {
          isActive: true,
          endDate: { gte: today }
        },
        include: {
          membership: true
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Current Memberships
    if (reportType === 'all' || reportType === 'currentMemberships') {
      data.currentMemberships = await prisma.membership.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: { members: true }
          },
          members: {
            where: {
              isActive: true,
              endDate: { gte: today }
            }
          }
        }
      });
    }

    // Expiring Memberships
    if (reportType === 'all' || reportType === 'expiringMemberships') {
      const thirtyDaysFromNow = new Date(today);
      thirtyDaysFromNow.setDate(today.getDate() + 30);

      data.expiringMemberships = await prisma.member.findMany({
        where: {
          isActive: true,
          endDate: { gte: today, lte: thirtyDaysFromNow }
        },
        include: {
          membership: true
        },
        orderBy: { endDate: 'asc' }
      });
    }

    // New Members
    if (reportType === 'all' || reportType === 'newMembers') {
      data.newMembers = await prisma.member.findMany({
        where: {
          createdAt: { gte: startDate, lte: endDate }
        },
        include: {
          membership: true
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Cancelled Memberships
    if (reportType === 'all' || reportType === 'cancelledMemberships') {
      data.cancelledMemberships = await prisma.member.findMany({
        where: {
          isActive: false,
          updatedAt: { gte: startDate, lte: endDate }
        },
        include: {
          membership: true
        },
        orderBy: { updatedAt: 'desc' }
      });
    }

    // Sales Report
    if (reportType === 'all' || reportType === 'sales') {
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: startDate, lte: endDate }
        },
        include: {
          product: true,
          paymentMethod: true
        },
        orderBy: { saleDate: 'desc' }
      });

      data.sales = {
        totalSales: sales.reduce((sum, sale) => {
          const price = sale.unitPrice || sale.product?.sellingPrice || 0;
          return sum + (price * sale.quantity);
        }, 0),
        totalRevenue: sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0),
        totalOrders: sales.length,
        sales: sales
      };
    }

    // Payments Report
    if (reportType === 'all' || reportType === 'payments') {
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: startDate, lte: endDate }
        },
        include: {
          paymentMethod: true
        }
      });

      const paymentMethods = await prisma.paymentMethod.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: { sales: true }
          }
        }
      });

      const cashPayments = sales.filter(s =>
        s.paymentMethod?.name.toLowerCase().includes('cash')
      ).reduce((sum, s) => sum + (s.totalAmount || 0), 0);

      const cardPayments = sales.filter(s =>
        s.paymentMethod?.name.toLowerCase().includes('card')
      ).reduce((sum, s) => sum + (s.totalAmount || 0), 0);

      data.payments = {
        totalReceived: sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0),
        cashPayments,
        cardPayments,
        paymentMethods: paymentMethods.map(pm => ({
          name: pm.name,
          count: pm._count.sales,
          total: sales
            .filter(s => s.paymentMethodId === pm.id)
            .reduce((sum, s) => sum + (s.totalAmount || 0), 0)
        }))
      };
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching detailed reports:', error);
    return NextResponse.json({ error: 'Failed to fetch detailed reports' }, { status: 500 });
  }
}
