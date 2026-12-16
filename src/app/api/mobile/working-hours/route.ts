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
    const days = parseInt(searchParams.get('days') || '7');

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
      },
      orderBy: {
        clockIn: 'desc',
      },
    });

    // Group by employee and calculate totals
    const employeeMap = new Map<string, {
      id: string;
      name: string;
      shifts: number;
      workedMinutes: number;
      breakMinutes: number;
    }>();

    clockRecords.forEach((record: any) => {
      const userId = record.userId;
      const userName = record.user?.name || 'Unknown';

      if (!employeeMap.has(userId)) {
        employeeMap.set(userId, {
          id: userId,
          name: userName,
          shifts: 0,
          workedMinutes: 0,
          breakMinutes: 0,
        });
      }

      const emp = employeeMap.get(userId)!;
      emp.shifts += 1;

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

      emp.workedMinutes += workedMinutes - totalBreakMinutes;
      emp.breakMinutes += totalBreakMinutes;
    });

    // Convert to array and calculate average minutes per shift
    const employees = Array.from(employeeMap.values()).map((emp) => ({
      id: emp.id,
      name: emp.name,
      shifts: emp.shifts,
      workedMinutes: Math.round(emp.workedMinutes),
      breakMinutes: Math.round(emp.breakMinutes),
      avgMinutes: emp.shifts > 0 ? Math.round(emp.workedMinutes / emp.shifts) : 0,
    }));

    return NextResponse.json({
      employees,
    });
  } catch (error) {
    console.error('Working hours error:', error);
    return NextResponse.json(
      { message: 'Server error fetching working hours data' },
      { status: 500 }
    );
  }
}
