import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

// Format hours
const formatHours = (hours: number): string => {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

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
        scheduledShift: true,
      },
      orderBy: {
        clockIn: 'desc',
      },
    });

    // Determine status for each employee
    const employeeStatuses = todayClockRecords.map((record: any) => {
      const isClockedIn = !record.clockOut;
      const activeBreak = isClockedIn && record.breaks?.find((b: any) => !b.breakEnd);
      
      let status = 'clocked_out';
      if (isClockedIn && activeBreak) {
        status = 'on_break';
      } else if (isClockedIn) {
        status = 'working';
      }

      // Calculate current session duration
      let currentSessionDuration = 0;
      if (isClockedIn) {
        const now = new Date();
        currentSessionDuration = (now.getTime() - record.clockIn.getTime()) / (1000 * 60 * 60);
        
        // Subtract current break if on break
        if (activeBreak) {
          const breakDuration = (now.getTime() - activeBreak.breakStart.getTime()) / (1000 * 60 * 60);
          currentSessionDuration -= breakDuration;
        }
      }

      return {
        id: record.id,
        userId: record.userId,
        userName: record.user?.name || 'Unknown',
        userEmail: record.user?.email,
        userRole: record.user?.role,
        clockIn: record.clockIn,
        clockOut: record.clockOut,
        status,
        isLate: record.isLate,
        scheduledShift: record.scheduledShift,
        currentSessionDuration: currentSessionDuration.toFixed(2),
        totalWorkedHours: record.totalWorkedHours,
        totalBreakHours: record.totalBreakHours,
        notes: record.notes,
      };
    });

    // Count by status
    const working = employeeStatuses.filter((e: any) => e.status === 'working').length;
    const onBreak = employeeStatuses.filter((e: any) => e.status === 'on_break').length;
    const clockedOut = employeeStatuses.filter((e: any) => e.status === 'clocked_out').length;

    // Calculate total hours worked today
    let totalHoursToday = 0;
    todayClockRecords.forEach((record: any) => {
      if (record.clockOut) {
        const totalDuration = record.clockOut.getTime() - record.clockIn.getTime();
        let workedHours = totalDuration / (1000 * 60 * 60);
        
        // Subtract break time
        let breakHours = 0;
        record.breaks?.forEach((breakRecord: any) => {
          if (breakRecord.breakEnd) {
            const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime();
            breakHours += breakDuration / (1000 * 60 * 60);
          }
        });
        
        totalHoursToday += workedHours - breakHours;
      }
    });

    // Get this week's clock records for records/timeline
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week (Sunday)
    weekStart.setHours(0, 0, 0, 0);

    const weekClockRecords = await prisma.clockRecord.findMany({
      where: {
        clockIn: {
          gte: weekStart,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        clockIn: 'desc',
      },
      take: 50,
    });

    // Get total unique employees this week
    const uniqueEmployees = new Set(weekClockRecords.map((r: any) => r.userId)).size;
    const totalShifts = weekClockRecords.length;

    // Calculate bar chart data for records (last 7 days of shifts)
    const barChartData = [];
    for (let i = 6; i >= 0; i--) {
      const dayDate = new Date(today);
      dayDate.setDate(dayDate.getDate() - i);
      const dayStart = new Date(dayDate.setHours(0, 0, 0, 0));
      const dayEnd = new Date(dayDate.setHours(23, 59, 59, 999));

      const dayShifts = await prisma.clockRecord.findMany({
        where: {
          clockIn: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });

      let dayHours = 0;
      dayShifts.forEach((record: any) => {
        if (record.clockOut) {
          const totalDuration = record.clockOut.getTime() - record.clockIn.getTime();
          let workedHours = totalDuration / (1000 * 60 * 60);
          
          // Subtract break time
          let breakHours = 0;
          record.breaks?.forEach((breakRecord: any) => {
            if (breakRecord.breakEnd) {
              const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime();
              breakHours += breakDuration / (1000 * 60 * 60);
            }
          });
          
          dayHours += workedHours - breakHours;
        }
      });

      barChartData.push(Math.round(dayHours * 10)); // Scale for visual display
    }

    // Get latest shift for timeline
    const latestShift = weekClockRecords[0];
    let timelineData = {
      value: '0 shifts',
      caption: 'No recent activity',
      segments: [] as number[],
    };
    if (latestShift) {
      const shiftDate = new Date(latestShift.clockIn);
      const dateStr = shiftDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const hour = shiftDate.getHours();
      // Calculate timeline segments (show activity around the shift time)
      const segments = [];
      for (let i = Math.max(0, hour - 2); i <= Math.min(23, hour + 2); i++) {
        segments.push(i);
      }
      timelineData = {
        value: '1 shift',
        caption: `${dateStr} · ${latestShift.user?.name || 'Unknown'}`,
        segments,
      };
    }

    return NextResponse.json({
      live: {
        value: `${todayClockRecords.length} today`,
        caption: `${working} working · ${onBreak} on break · ${clockedOut} clocked out`,
        employees: employeeStatuses,
      },
      records: {
        value: weekClockRecords.length.toString(),
        caption: formatHours(totalHoursToday) + ' worked',
        barData: barChartData,
      },
      hours: {
        value: formatHours(totalHoursToday),
        caption: `${uniqueEmployees} employees · ${totalShifts} shifts`,
      },
      timeline: timelineData,
    });
  } catch (error) {
    console.error('Attendance stats error:', error);
    return NextResponse.json(
      { message: 'Server error fetching attendance data' },
      { status: 500 }
    );
  }
}
