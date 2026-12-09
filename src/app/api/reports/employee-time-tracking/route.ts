import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

const HOUR = 1000 * 60 * 60

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")

    const dateFilter: any = {}
    if (startDate) dateFilter.gte = new Date(startDate)
    if (endDate) dateFilter.lte = new Date(endDate + 'T23:59:59.999Z')

    const clockRecords = await prisma.clockRecord.findMany({
      where: Object.keys(dateFilter).length > 0 ? { clockIn: dateFilter } : {},
      include: {
        breaks: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            phone: true,
            isActive: true
          }
        }
      },
      orderBy: { clockIn: 'desc' }
    }) as any[]

    const now = Date.now()

    const employeeMap = new Map<string, {
      employeeId: string
      employeeName: string
      employeeEmail: string
      employeeRole: string
      employeePhone: string | null
      isActive: boolean
      totalShifts: number
      totalHours: number
      totalBreakHours: number
      clockRecords: Array<{
        id: string
        clockIn: string
        clockOut: string | null
        hours: number
        breakHours: number
        notes: string | null
      }>
    }>()

    clockRecords.forEach(record => {
      const userId = record.userId

      if (!employeeMap.has(userId)) {
        employeeMap.set(userId, {
          employeeId: userId,
          employeeName: record.user?.name || 'Unknown',
          employeeEmail: record.user?.email || '',
          employeeRole: record.user?.role || 'FRONT_DESK',
          employeePhone: record.user?.phone || null,
          isActive: record.user?.isActive !== false,
          totalShifts: 0,
          totalHours: 0,
          totalBreakHours: 0,
          clockRecords: []
        })
      }

      const emp = employeeMap.get(userId)!
      const end = record.clockOut ? new Date(record.clockOut).getTime() : now
      const start = new Date(record.clockIn).getTime()

      // Break time (an open break counts until now / clock-out)
      const breakMs = (record.breaks || []).reduce((sum: number, b: any) => {
        const breakEnd = b.breakEnd ? new Date(b.breakEnd).getTime() : end
        return sum + Math.max(0, breakEnd - new Date(b.breakStart).getTime())
      }, 0)

      const hours = Math.max(0, end - start - breakMs) / HOUR
      const breakHours = breakMs / HOUR

      emp.totalShifts += 1
      emp.totalHours += hours
      emp.totalBreakHours += breakHours
      emp.clockRecords.push({
        id: record.id,
        clockIn: record.clockIn,
        clockOut: record.clockOut,
        hours: parseFloat(hours.toFixed(2)),
        breakHours: parseFloat(breakHours.toFixed(2)),
        notes: record.notes
      })
    })

    const employeeTimeTracking = Array.from(employeeMap.values())
      .map(emp => ({
        ...emp,
        totalHours: parseFloat(emp.totalHours.toFixed(2)),
        totalBreakHours: parseFloat(emp.totalBreakHours.toFixed(2))
      }))
      .sort((a, b) => b.totalHours - a.totalHours)

    return NextResponse.json({ employeeTimeTracking })
  } catch (error) {
    console.error("Error fetching employee time tracking data:", error)
    return NextResponse.json(
      { error: "Failed to fetch employee time tracking data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
