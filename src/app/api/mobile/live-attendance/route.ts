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

    // Get today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's clock records for all employees
    const todayClockRecords = await prisma.clockRecord.findMany({
      where: {
        clockIn: {
          gte: today,
          lt: tomorrow,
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

    // Determine status for each employee and calculate worked minutes
    const employees = todayClockRecords.map((record: any) => {
      const isClockedIn = !record.clockOut;
      const activeBreak = isClockedIn && record.breaks?.find((b: any) => !b.breakEnd);
      
      let status: 'working' | 'break' | 'out' = 'out';
      if (isClockedIn && activeBreak) {
        status = 'break';
      } else if (isClockedIn) {
        status = 'working';
      }

      // Calculate worked minutes
      let workedMinutes = 0;
      if (isClockedIn) {
        const now = new Date();
        workedMinutes = (now.getTime() - record.clockIn.getTime()) / (1000 * 60);
        
        // Subtract current break if on break
        if (activeBreak) {
          const breakMinutes = (now.getTime() - activeBreak.breakStart.getTime()) / (1000 * 60);
          workedMinutes -= breakMinutes;
        }
      } else if (record.clockOut) {
        // For completed shifts, use the stored total or calculate from clockIn/clockOut
        workedMinutes = (record.clockOut.getTime() - record.clockIn.getTime()) / (1000 * 60);
        
        // Subtract break time
        let totalBreakMinutes = 0;
        record.breaks?.forEach((breakRecord: any) => {
          if (breakRecord.breakEnd) {
            totalBreakMinutes += (breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime()) / (1000 * 60);
          }
        });
        workedMinutes -= totalBreakMinutes;
      }

      return {
        id: record.id,
        name: record.user?.name || 'Unknown',
        clockIn: record.clockIn.toISOString(),
        clockOut: record.clockOut ? record.clockOut.toISOString() : null,
        status,
        workedMinutes: Math.round(workedMinutes),
      };
    });

    return NextResponse.json({
      updatedAt: new Date().toISOString(),
      employees,
    });
  } catch (error) {
    console.error('Live attendance error:', error);
    return NextResponse.json(
      { message: 'Server error fetching live attendance data' },
      { status: 500 }
    );
  }
}
