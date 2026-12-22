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
        { error: 'No active clock record found' },
        { status: 400 }
      );
    }

    // Find active break
    const activeBreak = activeRecord.breaks.find((b) => !b.breakEnd);
    if (!activeBreak) {
      return NextResponse.json(
        { error: 'You are not currently on a break' },
        { status: 400 }
      );
    }

    // End the break
    const updatedBreak = await prisma.breakRecord.update({
      where: {
        id: activeBreak.id,
      },
      data: {
        breakEnd: new Date(),
        duration: (new Date().getTime() - activeBreak.breakStart.getTime()) / (1000 * 60 * 60), // in hours
      },
    });

    return NextResponse.json({
      success: true,
      session: {
        id: updatedBreak.id,
        type: 'break',
        start: updatedBreak.breakStart.toISOString(),
        end: updatedBreak.breakEnd?.toISOString() || null,
      },
    });
  } catch (error) {
    console.error('End break error:', error);
    return NextResponse.json(
      { message: 'Server error ending break' },
      { status: 500 }
    );
  }
}
