import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get attendance records with filters
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const status = searchParams.get("status") // "clocked-in", "on-break", "clocked-out"

    // Build date filter
    const dateFilter: any = {}
    if (startDate) {
      dateFilter.$gte = new Date(startDate) as any
    }
    if (endDate) {
      dateFilter.$lte = new Date(endDate + 'T23:59:59.999Z') as any
    }

    // Build where clause
    const where: any = {}
    if (userId) {
      where.userId = userId
    }
    if (dateFilter.clockIn) {
      where.clockIn = dateFilter
    }

    // Fetch clock records
    const clockRecords = await prisma.clockRecord.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true
          }
        },
        breaks: true,
        scheduledShift: true
      },
      orderBy: { clockIn: 'desc' }
    }) as any[]

    // Filter by status if specified
    let filteredRecords = clockRecords
    if (status) {
      const now = new Date()
      filteredRecords = clockRecords.filter(record => {
        if (status === 'clocked-in') {
          return !record.clockOut && !record.breaks.some((b: any) => !b.breakEnd)
        } else if (status === 'on-break') {
          return !record.clockOut && record.breaks.some((b: any) => !b.breakEnd)
        } else if (status === 'clocked-out') {
          return !!record.clockOut
        }
        return true
      })
    }

    return NextResponse.json({
      attendanceRecords: filteredRecords
    })
  } catch (error) {
    console.error("Error fetching attendance records:", error)
    return NextResponse.json(
      { error: "Failed to fetch attendance records", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// PATCH - Manual adjustment of clock records
export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { clockRecordId, action, ...adjustmentData } = body

    if (!clockRecordId) {
      return NextResponse.json({ error: 'Clock record ID is required' }, { status: 400 })
    }

    if (action === 'adjust') {
      // Manual adjustment of clock-in/out times
      const { clockIn, clockOut, notes, reason } = adjustmentData

      const clockRecord = await prisma.clockRecord.update({
        where: { id: clockRecordId },
        data: {
          clockIn: clockIn ? new Date(clockIn) : undefined,
          clockOut: clockOut ? new Date(clockOut) : undefined,
          notes: notes || undefined,
          manualAdjustment: true,
          adjustedBy: session.user.id,
          adjustedAt: new Date(),
          adjustmentReason: reason || 'Manual adjustment by admin'
        }
      })

      // Recalculate worked hours if both clock-in and clock-out are set
      if (clockRecord.clockIn && clockRecord.clockOut) {
        const totalDuration = clockRecord.clockOut.getTime() - clockRecord.clockIn.getTime()
        let totalWorkedHours = totalDuration / (1000 * 60 * 60)
        
        // Get breaks and subtract
        const breaks = await prisma.breakRecord.findMany({
          where: { clockRecordId }
        })
        
        let totalBreakHours = 0
        breaks.forEach(breakRecord => {
          if (breakRecord.breakEnd) {
            const breakDuration = breakRecord.breakEnd.getTime() - breakRecord.breakStart.getTime()
            totalBreakHours += breakDuration / (1000 * 60 * 60)
          }
        })
        
        totalWorkedHours -= totalBreakHours

        await prisma.clockRecord.update({
          where: { id: clockRecordId },
          data: {
            totalWorkedHours: parseFloat(totalWorkedHours.toFixed(2)),
            totalBreakHours: parseFloat(totalBreakHours.toFixed(2))
          }
        })
      }

      return NextResponse.json({
        message: 'Clock record adjusted successfully',
        clockRecord
      })
    } else if (action === 'delete') {
      // Delete a clock record (use with caution)
      await prisma.breakRecord.deleteMany({
        where: { clockRecordId }
      })

      await prisma.clockRecord.delete({
        where: { id: clockRecordId }
      })

      return NextResponse.json({
        message: 'Clock record deleted successfully'
      })
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "adjust" or "delete"' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error("Error adjusting attendance record:", error)
    return NextResponse.json(
      { error: "Failed to adjust attendance record", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
