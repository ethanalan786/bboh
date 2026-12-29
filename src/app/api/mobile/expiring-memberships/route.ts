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
    const days = parseInt(searchParams.get('days') || '30');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + days);

    const pastDate = new Date(today);
    pastDate.setDate(today.getDate() - 30);

    console.log('Fetching expiring memberships:', { today: today.toISOString(), pastDate: pastDate.toISOString(), futureDate: futureDate.toISOString() });

    const expiringMembers = await prisma.member.findMany({
      where: {
        endDate: { gte: pastDate, lte: futureDate }
      },
      include: {
        membership: {
          select: {
            membershipType: true
          }
        }
      },
      orderBy: {
        endDate: 'asc'
      }
    });

    console.log('Found expiring members:', expiringMembers.length);

    // Group by expiry status
    const expired = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate);
      endDate.setHours(0, 0, 0, 0);
      return endDate < today;
    });
    const expiringIn7Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate);
      endDate.setHours(0, 0, 0, 0);
      const sevenDays = new Date(today);
      sevenDays.setDate(today.getDate() + 7);
      return endDate >= today && endDate <= sevenDays;
    });
    const expiringIn15Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate);
      endDate.setHours(0, 0, 0, 0);
      const sevenDays = new Date(today);
      sevenDays.setDate(today.getDate() + 7);
      const fifteenDays = new Date(today);
      fifteenDays.setDate(today.getDate() + 15);
      return endDate > sevenDays && endDate <= fifteenDays;
    });
    const expiringIn30Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate);
      endDate.setHours(0, 0, 0, 0);
      const fifteenDays = new Date(today);
      fifteenDays.setDate(today.getDate() + 15);
      const thirtyDays = new Date(today);
      thirtyDays.setDate(today.getDate() + 30);
      return endDate > fifteenDays && endDate <= thirtyDays;
    });

    console.log('Grouped members:', { expired: expired.length, expiringIn7Days: expiringIn7Days.length, expiringIn15Days: expiringIn15Days.length, expiringIn30Days: expiringIn30Days.length });

    return NextResponse.json({
      expired,
      expiringIn7Days,
      expiringIn15Days,
      expiringIn30Days
    });
  } catch (error) {
    console.error('Error fetching expiring memberships:', error);
    return NextResponse.json({ error: 'Failed to fetch expiring memberships', details: String(error) }, { status: 500 });
  }
}
