import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// POST - Clock in, out, break start, break end
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { action, notes } = body

    if (action === 'clock-in') {
      // Check if user already has an active clock-in (no clock-out)
      // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
      const recentClocks = await prisma.clockRecord.findMany({
        where: { userId: session.user.id },
        orderBy: { clockIn: 'desc' },
        take: 5
      })
      const activeClock = recentClocks.find(record => record.clockOut === null)

      if (activeClock) {
        return NextResponse.json(
          { error: 'You are already clocked in', activeClock },
          { status: 400 }
        )
      }

      // Check if user has a scheduled shift for today
      const today = new Date()
      const dayOfWeek = today.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
      
      const scheduledShift = await prisma.scheduledShift.findFirst({
        where: {
          userId: session.user.id,
          isActive: true,
          effectiveFrom: { lte: today },
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: today } }
          ],
          daysOfWeek: { has: dayOfWeek }
        }
      })

      const clockInTime = new Date()
      let isLate = false

      // Check if late (if scheduled shift exists)
      if (scheduledShift) {
        const [shiftHours, shiftMinutes] = scheduledShift.startTime.split(':').map(Number)
        const shiftStartTime = new Date(today)
        shiftStartTime.setHours(shiftHours, shiftMinutes, 0, 0)
        
        // Allow 5 minute grace period
        const gracePeriod = 5 * 60 * 1000 // 5 minutes in ms
        if (clockInTime.getTime() > shiftStartTime.getTime() + gracePeriod) {
          isLate = true
        }
      }

      // Create new clock record
      const clockRecord = await prisma.clockRecord.create({
        data: {
          userId: session.user.id,
          clockIn: clockInTime,
          scheduledShiftId: scheduledShift?.id || null,
          notes: notes || null,
          isLate
        }
      })

      return NextResponse.json({
        message: 'Clocked in successfully',
        clockRecord
      })
    } else if (action === 'clock-out') {
      // Find active clock record
      // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
      const recentClocks = await prisma.clockRecord.findMany({
        where: { userId: session.user.id },
        include: { breaks: true },
        orderBy: { clockIn: 'desc' },
        take: 5
      })
      const activeClock = recentClocks.find(record => record.clockOut === null)

      if (!activeClock) {
        return NextResponse.json(
          { error: 'No active clock-in found' },
          { status: 400 }
        )
      }

      // Check if there's an active break
      const activeBreak = activeClock.breaks.find(b => !b.breakEnd)
      if (activeBreak) {
        return NextResponse.json(
          { error: 'Please end your break before clocking out' },
          { status: 400 }
        )
      }

      const clockOutTime = new Date()

      // Calculate total worked hours (excluding breaks)
      let totalWorkedHours = 0
      let totalBreakHours = 0

      const totalDuration = clockOutTime.getTime() - activeClock.clockIn.getTime()
      totalWorkedHours = totalDuration / (1000 * 60 * 60)

      // Subtract break time
      activeClock.breaks.forEach(breakRecord => {
        if (breakRecord.breakEnd) {
          const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime()
          totalBreakHours += breakDuration / (1000 * 60 * 60)
        }
      })

      totalWorkedHours -= totalBreakHours

      // Update clock record with clock-out time and calculated hours
      const clockRecord = await prisma.clockRecord.update({
        where: { id: activeClock.id },
        data: {
          clockOut: clockOutTime,
          notes: notes || activeClock.notes,
          totalWorkedHours: parseFloat(totalWorkedHours.toFixed(2)),
          totalBreakHours: parseFloat(totalBreakHours.toFixed(2))
        }
      })

      return NextResponse.json({
        message: 'Clocked out successfully',
        clockRecord
      })
    } else if (action === 'break-start') {
      // Find active clock record
      // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
      const recentClocks = await prisma.clockRecord.findMany({
        where: { userId: session.user.id },
        orderBy: { clockIn: 'desc' },
        take: 5
      })
      const activeClock = recentClocks.find(record => record.clockOut === null)

      if (!activeClock) {
        return NextResponse.json(
          { error: 'You must be clocked in to start a break' },
          { status: 400 }
        )
      }

      // Check if there's already an active break
      // Note: Prisma+MongoDB doesn't support breakEnd: null in where clause, so we filter in JS
      const recentBreaks = await prisma.breakRecord.findMany({
        where: { clockRecordId: activeClock.id },
        orderBy: { breakStart: 'desc' },
        take: 5
      })
      const activeBreak = recentBreaks.find(br => br.breakEnd === null)

      if (activeBreak) {
        return NextResponse.json(
          { error: 'You are already on a break' },
          { status: 400 }
        )
      }

      // Create new break record
      const breakRecord = await prisma.breakRecord.create({
        data: {
          clockRecordId: activeClock.id,
          breakStart: new Date(),
          notes: notes || null
        }
      })

      return NextResponse.json({
        message: 'Break started successfully',
        breakRecord
      })
    } else if (action === 'break-end') {
      // Find active clock record
      // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
      const recentClocks = await prisma.clockRecord.findMany({
        where: { userId: session.user.id },
        orderBy: { clockIn: 'desc' },
        take: 5
      })
      const activeClock = recentClocks.find(record => record.clockOut === null)

      if (!activeClock) {
        return NextResponse.json(
          { error: 'No active clock-in found' },
          { status: 400 }
        )
      }

      // Find active break
      // Note: Prisma+MongoDB doesn't support breakEnd: null in where clause, so we filter in JS
      const recentBreaks = await prisma.breakRecord.findMany({
        where: { clockRecordId: activeClock.id },
        orderBy: { breakStart: 'desc' },
        take: 5
      })
      const activeBreak = recentBreaks.find(br => br.breakEnd === null)

      if (!activeBreak) {
        return NextResponse.json(
          { error: 'No active break found' },
          { status: 400 }
        )
      }

      const breakEndTime = new Date()
      const breakDuration = breakEndTime.getTime() - activeBreak.breakStart.getTime()
      const durationHours = breakDuration / (1000 * 60 * 60)

      // Update break record with end time and duration
      const breakRecord = await prisma.breakRecord.update({
        where: { id: activeBreak.id },
        data: {
          breakEnd: breakEndTime,
          duration: parseFloat(durationHours.toFixed(2)),
          notes: notes || activeBreak.notes
        }
      })

      return NextResponse.json({
        message: 'Break ended successfully',
        breakRecord
      })
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "clock-in", "clock-out", "break-start", or "break-end"' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error('Error clock action:', error)
    return NextResponse.json(
      { error: 'Failed to process clock action' },
      { status: 500 }
    )
  }
}

// GET - Get current clock status and today's records
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get active clock record with breaks
    // Note: Prisma+MongoDB doesn't support clockOut: null in where clause, so we filter in JS
    const recentClocks = await prisma.clockRecord.findMany({
      where: { userId: session.user.id },
      include: {
        breaks: true,
        scheduledShift: true
      },
      orderBy: { clockIn: 'desc' },
      take: 5
    })
    const activeClock = recentClocks.find(record => record.clockOut === null)

    // Get active break
    const activeBreak = activeClock?.breaks.find(b => !b.breakEnd)

    // Get today's clock records
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const todayRecords = await prisma.clockRecord.findMany({
      where: {
        userId: session.user.id,
        clockIn: {
          gte: today,
          lt: tomorrow
        }
      },
      include: {
        breaks: true
      },
      orderBy: { clockIn: 'desc' }
    })

    // Calculate total hours worked today (excluding breaks)
    let totalHours = 0
    let totalBreakHours = 0

    todayRecords.forEach(record => {
      if (record.clockOut) {
        const totalDuration = record.clockOut.getTime() - record.clockIn.getTime()
        const workedHours = totalDuration / (1000 * 60 * 60)
        
        // Subtract break time
        let breakHours = 0
        record.breaks.forEach(breakRecord => {
          if (breakRecord.breakEnd) {
            const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime()
            breakHours += breakDuration / (1000 * 60 * 60)
          }
        })
        
        totalHours += workedHours - breakHours
        totalBreakHours += breakHours
      }
    })

    // If currently clocked in, calculate current session duration
    let currentSessionDuration = 0
    if (activeClock) {
      const now = new Date()
      currentSessionDuration = (now.getTime() - activeClock.clockIn.getTime()) / (1000 * 60 * 60)
      
      // Subtract current break if on break
      if (activeBreak) {
        const breakDuration = (now.getTime() - activeBreak.breakStart.getTime()) / (1000 * 60 * 60)
        currentSessionDuration -= breakDuration
      }
    }

    return NextResponse.json({
      isClockedIn: !!activeClock,
      isOnBreak: !!activeBreak,
      activeClock,
      activeBreak,
      todayRecords,
      totalHoursToday: totalHours.toFixed(2),
      totalBreakHoursToday: totalBreakHours.toFixed(2),
      currentSessionDuration: currentSessionDuration.toFixed(2)
    })
  } catch (error) {
    console.error('Error fetching clock status:', error)
    return NextResponse.json(
      { error: 'Failed to fetch clock status' },
      { status: 500 }
    )
  }
}
