import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { format, startOfDay, endOfDay, parseISO } from 'date-fns'

// GET - Get cash count analytics data
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    if (!dateFrom || !dateTo) {
      return NextResponse.json({ error: 'dateFrom and dateTo are required' }, { status: 400 })
    }

    const startDate = startOfDay(new Date(dateFrom))
    const endDate = endOfDay(new Date(dateTo))

    // Fetch cash counts for the date range
    const cashCounts = await prisma.cashCount.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        date: 'asc'
      }
    })

    // Calculate KPIs
    const totalCashCounted = cashCounts.reduce((sum, cc) => sum + cc.total, 0)
    const averageDaily = cashCounts.length > 0 ? totalCashCounted / cashCounts.length : 0
    const daysCounted = cashCounts.filter(cc => cc.isCashCounted).length
    const totalDays = cashCounts.length
    const completionRate = totalDays > 0 ? (daysCounted / totalDays) * 100 : 0

    // Calculate bills and coins totals
    let billsTotal = 0
    let coinsTotal = 0
    cashCounts.forEach(cc => {
      const counts = cc.counts as Record<string, number>
      Object.entries(counts).forEach(([denom, count]) => {
        const value = parseFloat(denom)
        if (value >= 1) {
          billsTotal += count * value
        } else {
          coinsTotal += count * value
        }
      })
    })

    // Find highest and lowest days
    const highestDay = cashCounts.length > 0
      ? cashCounts.reduce((max, cc) => cc.total > max.total ? cc : max, cashCounts[0])
      : null
    const lowestDay = cashCounts.length > 0
      ? cashCounts.reduce((min, cc) => cc.total < min.total ? cc : min, cashCounts[0])
      : null

    // Prepare trend data for charts
    const trendData = cashCounts.map(cc => ({
      date: format(cc.date, 'MMM dd'),
      fullDate: format(cc.date, 'yyyy-MM-dd'),
      total: cc.total,
      isCashCounted: cc.isCashCounted,
      bills: Object.entries(cc.counts as Record<string, number>)
        .filter(([key]) => parseFloat(key) >= 1)
        .reduce((sum, [key, val]) => sum + (val * parseFloat(key)), 0),
      coins: Object.entries(cc.counts as Record<string, number>)
        .filter(([key]) => parseFloat(key) < 1)
        .reduce((sum, [key, val]) => sum + (val * parseFloat(key)), 0)
    }))

    // Calculate denomination breakdown
    const denominationBreakdown: Record<string, number> = {}
    cashCounts.forEach(cc => {
      const counts = cc.counts as Record<string, number>
      Object.entries(counts).forEach(([denom, count]) => {
        if (!denominationBreakdown[denom]) {
          denominationBreakdown[denom] = 0
        }
        denominationBreakdown[denom] += count
      })
    })

    const breakdownData = Object.entries(denominationBreakdown)
      .map(([denom, count]) => ({
        name: parseFloat(denom) >= 1 ? `$${denom}` : `${Math.round(parseFloat(denom) * 100)}¢`,
        value: count,
        totalValue: count * parseFloat(denom)
      }))
      .sort((a, b) => b.totalValue - a.totalValue)

    // Recent activity - return all records in date range, reversed to show newest first
    const recentActivity = cashCounts
      .slice()
      .reverse()
      .map(cc => ({
        date: format(cc.date, 'PPP'),
        fullDate: format(cc.date, 'yyyy-MM-dd'),
        total: cc.total,
        isCashCounted: cc.isCashCounted,
        user: cc.user.name,
        updatedAt: format(cc.updatedAt, 'PPP p')
      }))

    return NextResponse.json({
      kpis: {
        totalCashCounted,
        billsTotal,
        coinsTotal,
        averageDaily,
        daysCounted,
        totalDays,
        completionRate,
        highestDay: highestDay ? {
          date: format(highestDay.date, 'PPP'),
          total: highestDay.total
        } : null,
        lowestDay: lowestDay ? {
          date: format(lowestDay.date, 'PPP'),
          total: lowestDay.total
        } : null
      },
      trendData,
      breakdownData,
      recentActivity
    })
  } catch (error) {
    console.error('Error fetching cash count analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
