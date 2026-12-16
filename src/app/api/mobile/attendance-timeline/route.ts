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
    const date = searchParams.get('date') || new Date().toISOString().split('T')[0];
    const employeeId = searchParams.get('employeeId');

    // Parse date and get the full day range
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    // Get all users who have clock records
    const employees = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'FRONT_DESK', 'INVENTORY'] },
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Get clock records for the specific date and optionally employee
    const where: any = {
      clockIn: {
        gte: startDate,
        lt: endDate,
      },
    };

    if (employeeId) {
      where.userId = employeeId;
    }

    const clockRecords = await prisma.clockRecord.findMany({
      where,
      include: {
        breaks: true,
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        clockIn: 'asc',
      },
    });

    // Select default employee if none specified
    const selectedEmployeeId = employeeId || (clockRecords.length > 0 ? clockRecords[0].userId : employees[0]?.id || '');

    // Filter shifts by selected employee
    const filteredShifts = employeeId 
      ? clockRecords.filter((r: any) => r.userId === employeeId)
      : clockRecords;

    // Transform to mobile format
    const shifts = filteredShifts.map((record: any) => {
      // Calculate worked minutes
      let workedMinutes = 0;
      if (record.clockOut) {
        workedMinutes = (record.clockOut.getTime() - record.clockIn.getTime()) / (1000 * 60);
      } else {
        // For active shifts, calculate from clockIn to now
        workedMinutes = (new Date().getTime() - record.clockIn.getTime()) / (1000 * 60);
      }

      // Calculate break minutes and create break segments
      let totalBreakMinutes = 0;
      const breaks = record.breaks?.map((b: any) => {
        const breakEnd = b.breakEnd || new Date();
        const breakMins = (breakEnd.getTime() - b.breakStart.getTime()) / (1000 * 60);
        totalBreakMinutes += breakMins;
        return {
          start: b.breakStart.toISOString(),
          end: breakEnd.toISOString(),
        };
      }) || [];

      // Ensure breaks are within the shift's clock-in/clock-out range
      const validBreaks = breaks.filter((b: any) => {
        const breakStart = new Date(b.start);
        const breakEnd = new Date(b.end);
        const shiftStart = record.clockIn;
        const shiftEnd = record.clockOut || new Date();
        return breakStart >= shiftStart && breakEnd <= shiftEnd;
      });

      return {
        id: record.id,
        clockIn: record.clockIn.toISOString(),
        clockOut: record.clockOut ? record.clockOut.toISOString() : null,
        workedMinutes: Math.round(workedMinutes - totalBreakMinutes),
        breakMinutes: Math.round(totalBreakMinutes),
        breaks: validBreaks,
      };
    });

    return NextResponse.json({
      employees,
      selectedEmployeeId,
      shifts,
    });
  } catch (error) {
    console.error('Attendance timeline error:', error);
    return NextResponse.json(
      { message: 'Server error fetching attendance timeline data' },
      { status: 500 }
    );
  }
}
