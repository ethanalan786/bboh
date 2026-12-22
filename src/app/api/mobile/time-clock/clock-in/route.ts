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

    console.log('[Clock In] Attempting to clock in for user:', userId);

    // Check if user is already clocked in
    // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
    const recentClocks = await prisma.clockRecord.findMany({
      where: { userId },
      orderBy: { clockIn: 'desc' },
      take: 5,
    });

    console.log('[Clock In] Recent clock records:', recentClocks.length);
    console.log('[Clock In] Records with clockOut status:', recentClocks.map(r => ({ id: r.id, clockOut: r.clockOut })));

    const activeRecord = recentClocks.find((record) => !record.clockOut);

    if (activeRecord) {
      console.log('[Clock In] User already clocked in with record:', activeRecord.id);
      return NextResponse.json(
        { error: 'You are already clocked in' },
        { status: 400 }
      );
    }

    // Create new clock record
    const clockRecord = await prisma.clockRecord.create({
      data: {
        userId,
        clockIn: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      session: {
        id: clockRecord.id,
        type: 'work',
        start: clockRecord.clockIn.toISOString(),
        end: null,
      },
    });
  } catch (error) {
    console.error('Clock in error:', error);
    return NextResponse.json(
      { message: 'Server error clocking in' },
      { status: 500 }
    );
  }
}
