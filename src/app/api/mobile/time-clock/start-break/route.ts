import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;
    
    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Find active clock record
    // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
    const recentClocks = await prisma.clockRecord.findMany({
      where: { userId },
      orderBy: { clockIn: 'desc' },
      take: 5,
      include: {
        breaks: true,
      },
    });
    const activeRecord = recentClocks.find((record) => !record.clockOut);

    if (!activeRecord) {
      return NextResponse.json(
        { error: 'Please clock in before taking a break' },
        { status: 400 }
      );
    }

    // Check if already on break
    const activeBreak = activeRecord.breaks.find((b) => !b.breakEnd);
    if (activeBreak) {
      return NextResponse.json(
        { error: 'Already on break' },
        { status: 400 }
      );
    }

    // Create break record
    const breakRecord = await prisma.breakRecord.create({
      data: {
        clockRecordId: activeRecord.id,
        breakStart: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      session: {
        id: breakRecord.id,
        type: 'break',
        start: breakRecord.breakStart.toISOString(),
        end: null,
      },
    });
  } catch (error) {
    console.error('Start break error:', error);
    return NextResponse.json(
      { message: 'Server error starting break' },
      { status: 500 }
    );
  }
}
