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

    const body = await request.json();
    const { note } = body;

    if (typeof note !== 'string') {
      return NextResponse.json(
        { error: 'Note must be a string' },
        { status: 400 }
      );
    }

    // Find active clock record first
    let record = await prisma.clockRecord.findFirst({
      where: {
        userId,
        clockOut: null,
      },
    });

    // If no active record, find the latest record from today
    if (!record) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      record = await prisma.clockRecord.findFirst({
        where: {
          userId,
          clockIn: {
            gte: today,
            lt: tomorrow,
          },
        },
        orderBy: {
          clockIn: 'desc',
        },
      });
    }

    if (!record) {
      return NextResponse.json(
        { error: 'No clock record found for today' },
        { status: 404 }
      );
    }

    // Update the note
    const updatedRecord = await prisma.clockRecord.update({
      where: {
        id: record.id,
      },
      data: {
        notes: note || null,
      },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error('Save note error:', error);
    return NextResponse.json(
      { message: 'Server error saving note' },
      { status: 500 }
    );
  }
}
