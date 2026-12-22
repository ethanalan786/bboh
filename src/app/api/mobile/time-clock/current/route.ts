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

    // Get user ID from header
    const userId = request.headers.get('x-user-id');

    console.log('[Current Session] User ID from header:', userId);

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Get the current active clock record (clocked in but not clocked out)
    // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
    const recentClocks = await prisma.clockRecord.findMany({
      where: { userId },
      orderBy: { clockIn: 'desc' },
      take: 5,
    });

    console.log('[Current Session] Recent clock records count:', recentClocks.length);
    console.log('[Current Session] Recent records:', recentClocks.map(r => ({ id: r.id, clockOut: r.clockOut })));

    const currentRecord = recentClocks.find((record) => !record.clockOut);

    console.log('[Current Session] Current record:', currentRecord ? currentRecord.id : 'none');

    if (!currentRecord) {
      return NextResponse.json({
        session: null,
        note: null,
      });
    }

    // Get active breaks (also filter in JS for MongoDB compatibility)
    const allBreaks = await prisma.breakRecord.findMany({
      where: { clockRecordId: currentRecord.id },
      orderBy: { breakStart: 'desc' },
    });
    const activeBreak = allBreaks.find((b) => !b.breakEnd);

    // Determine current status
    const status = activeBreak ? 'break' : 'working';

    return NextResponse.json({
      session: {
        id: currentRecord.id,
        type: 'work',
        start: currentRecord.clockIn.toISOString(),
        end: null,
        status,
        activeBreak: activeBreak ? {
          id: activeBreak.id,
          start: activeBreak.breakStart.toISOString(),
          end: null,
        } : null,
      },
      note: currentRecord.notes || null,
    });
  } catch (error) {
    console.error('Time clock current error:', error);
    return NextResponse.json(
      { message: 'Server error fetching current session' },
      { status: 500 }
    );
  }
}
