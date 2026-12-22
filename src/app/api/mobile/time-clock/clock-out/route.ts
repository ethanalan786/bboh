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
        { error: 'You are not currently clocked in' },
        { status: 400 }
      );
    }

    // Calculate total worked hours
    const clockInTime = activeRecord.clockIn.getTime();
    const clockOutTime = new Date().getTime();
    let totalWorkedHours = (clockOutTime - clockInTime) / (1000 * 60 * 60);

    // Calculate total break hours and collect breaks to update
    let totalBreakHours = 0;
    const breaksToUpdate: Array<{ id: string; breakEnd: Date; duration: number }> = [];
    
    if (activeRecord.breaks && activeRecord.breaks.length > 0) {
      for (const breakRecord of activeRecord.breaks) {
        if (breakRecord.breakEnd) {
          const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime();
          totalBreakHours += breakDuration / (1000 * 60 * 60);
        } else {
          // If break is still active, end it first
          const breakDuration = clockOutTime - breakRecord.breakStart.getTime();
          totalBreakHours += breakDuration / (1000 * 60 * 60);
          
          breaksToUpdate.push({
            id: breakRecord.id,
            breakEnd: new Date(clockOutTime),
            duration: breakDuration / (1000 * 60 * 60),
          });
        }
      }
    }

    // Update all active breaks
    for (const breakUpdate of breaksToUpdate) {
      await prisma.breakRecord.update({
        where: { id: breakUpdate.id },
        data: {
          breakEnd: breakUpdate.breakEnd,
          duration: breakUpdate.duration,
        },
      });
    }

    // Clock out
    const updatedRecord = await prisma.clockRecord.update({
      where: {
        id: activeRecord.id,
      },
      data: {
        clockOut: new Date(),
        totalWorkedHours: totalWorkedHours - totalBreakHours,
        totalBreakHours,
      },
    });

    return NextResponse.json({
      success: true,
      session: {
        id: updatedRecord.id,
        type: 'work',
        start: updatedRecord.clockIn.toISOString(),
        end: updatedRecord.clockOut?.toISOString() || null,
      },
    });
  } catch (error) {
    console.error('Clock out error:', error);
    return NextResponse.json(
      { message: 'Server error clocking out' },
      { status: 500 }
    );
  }
}
