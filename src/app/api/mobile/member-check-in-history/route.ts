import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-check-in-history - Get member's check-in history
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
    // Find member record for the user
    const member = await prisma.member.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Get check-in history
    const checkIns = await prisma.checkIn.findMany({
      where: { memberId: member.id },
      orderBy: {
        checkInTime: 'desc'
      },
      take: 50
    });

    return NextResponse.json(checkIns.map(checkIn => ({
      id: checkIn.id,
      checkInTime: checkIn.checkInTime.toISOString(),
      checkOutTime: checkIn.checkOutTime?.toISOString() || null,
      location: checkIn.location,
      notes: checkIn.notes
    })));
  } catch (error) {
    console.error('Error fetching check-in history:', error);
    return NextResponse.json({ error: 'Failed to fetch check-in history' }, { status: 500 });
  }
}
