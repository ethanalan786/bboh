import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;
    
    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '1');

    // Calculate date range
    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Get clock records within the date range
    const clockRecords = await prisma.clockRecord.findMany({
      where: {
        clockIn: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        breaks: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
        scheduledShift: true,
      },
      orderBy: {
        clockIn: 'desc',
      },
    });

    // Transform to mobile format
    const records = clockRecords.map((record: any) => {
      // Calculate worked minutes
      let workedMinutes = 0;
      if (record.clockOut) {
        workedMinutes = (record.clockOut.getTime() - record.clockIn.getTime()) / (1000 * 60);
      } else {
        // For active shifts, calculate from clockIn to now
        workedMinutes = (new Date().getTime() - record.clockIn.getTime()) / (1000 * 60);
      }

      // Subtract break time
      let totalBreakMinutes = 0;
      record.breaks?.forEach((breakRecord: any) => {
        const breakEnd = breakRecord.breakEnd || new Date();
        totalBreakMinutes += (breakEnd.getTime() - breakRecord.breakStart.getTime()) / (1000 * 60);
      });

      return {
        id: record.id,
        name: record.user?.name || 'Unknown',
        clockIn: record.clockIn.toISOString(),
        clockOut: record.clockOut ? record.clockOut.toISOString() : null,
        workedMinutes: Math.round(workedMinutes - totalBreakMinutes),
        breakMinutes: Math.round(totalBreakMinutes),
        isLate: record.isLate || false,
        isEdited: record.manualAdjustment || false,
      };
    });

    return NextResponse.json({
      records,
    });
  } catch (error) {
    console.error('Attendance records error:', error);
    return NextResponse.json(
      { message: 'Server error fetching attendance records data' },
      { status: 500 }
    );
  }
}
