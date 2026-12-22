import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;
    
    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user ID from query or header (for now, we'll use a simple approach)
    // In production, you'd decode the JWT token
    const userId = request.headers.get('x-user-id');
    
    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's clock records for the user
    const clockRecords = await prisma.clockRecord.findMany({
      where: {
        userId,
        clockIn: {
          gte: today,
          lt: tomorrow,
        },
      },
      include: {
        breaks: {
          orderBy: {
            breakStart: 'asc',
          },
        },
      },
      orderBy: {
        clockIn: 'asc',
      },
    });

    // Transform to sessions format
    const sessions = clockRecords.flatMap((record) => {
      const sessions = [];
      
      // Work session
      sessions.push({
        id: record.id,
        type: 'work',
        start: record.clockIn.toISOString(),
        end: record.clockOut ? record.clockOut.toISOString() : null,
      });

      // Break sessions
      record.breaks.forEach((breakRecord) => {
        sessions.push({
          id: breakRecord.id,
          type: 'break',
          start: breakRecord.breakStart.toISOString(),
          end: breakRecord.breakEnd ? breakRecord.breakEnd.toISOString() : null,
        });
      });

      return sessions;
    });

    // Get the latest note from today's records
    const latestRecord = clockRecords[clockRecords.length - 1];
    const note = latestRecord?.notes || null;

    return NextResponse.json({
      sessions,
      note,
    });
  } catch (error) {
    console.error('Time clock today error:', error);
    return NextResponse.json(
      { message: 'Server error fetching time clock data' },
      { status: 500 }
    );
  }
}
