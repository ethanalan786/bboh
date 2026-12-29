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
    const months = parseInt(searchParams.get('months') || '12');

    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const startDate = new Date(today);
    startDate.setMonth(startDate.getMonth() - months);
    startDate.setDate(1);
    startDate.setHours(0, 0, 0, 0);

    // Generate monthly data
    const monthlyData = [];
    for (let i = 0; i < 6; i++) {
      const monthStart = new Date(startDate);
      monthStart.setMonth(monthStart.getMonth() + i);
      
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      monthEnd.setDate(0);
      monthEnd.setHours(23, 59, 59, 999);

      // New members this month
      const newMembers = await prisma.member.count({
        where: {
          createdAt: { gte: monthStart, lte: monthEnd }
        }
      });

      // Cancelled memberships this month
      const cancelledMembers = await prisma.member.count({
        where: {
          isActive: false,
          updatedAt: { gte: monthStart, lte: monthEnd }
        }
      });

      // Active members at end of month
      const activeMembers = await prisma.member.count({
        where: {
          isActive: true,
          endDate: { gte: monthEnd }
        }
      });

      // Revenue this month
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: monthStart, lte: monthEnd }
        }
      });

      const revenue = sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);

      // Attendance this month
      const checkIns = await prisma.checkIn.findMany({
        where: {
          checkInTime: { gte: monthStart, lte: monthEnd }
        }
      });

      const totalVisits = checkIns.length;
      const uniqueVisitors = new Set(checkIns.map(c => c.memberId)).size;

      // Retained (members who didn't cancel)
      const retained = activeMembers - cancelledMembers;
      const churned = cancelledMembers;

      monthlyData.push({
        new: newMembers,
        cancelled: cancelledMembers,
        active: activeMembers,
        revenue,
        totalVisits,
        uniqueVisitors,
        retained,
        churned
      });
    }

    // Current membership status
    const activeCount = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today }
      }
    });

    const expiredCount = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { lt: today }
      }
    });

    const cancelledCount = await prisma.member.count({
      where: {
        isActive: false
      }
    });

    // Membership distribution
    const membershipsByType = await prisma.member.groupBy({
      by: ['membershipId'],
      _count: true,
      where: {
        isActive: true,
        endDate: { gte: today }
      }
    });

    const membershipTypes = await prisma.membership.findMany({
      where: { isActive: true }
    });

    const membershipDistribution = membershipTypes.map(type => {
      const count = membershipsByType.find(m => m.membershipId === type.id)?._count || 0;
      return {
        type: type.membershipType,
        count
      };
    });

    return NextResponse.json({
      membershipGrowth: monthlyData.map(d => ({
        new: d.new,
        cancelled: d.cancelled,
        active: d.active
      })),
      membershipStatus: {
        active: activeCount,
        expired: expiredCount,
        cancelled: cancelledCount
      },
      revenueTrend: monthlyData.map(d => ({
        revenue: d.revenue
      })),
      attendanceTrend: monthlyData.map(d => ({
        totalVisits: d.totalVisits,
        uniqueVisitors: d.uniqueVisitors
      })),
      retentionChurn: monthlyData.map(d => ({
        retained: d.retained,
        churned: d.churned
      })),
      membershipDistribution
    });
  } catch (error) {
    console.error('Error fetching membership analytics:', error);
    return NextResponse.json({ error: 'Failed to fetch membership analytics' }, { status: 500 });
  }
}
