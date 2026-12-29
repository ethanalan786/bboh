import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = req.nextUrl.searchParams
    const months = parseInt(searchParams.get('months') || '12')

    const today = new Date()
    today.setHours(23, 59, 59, 999)
    
    const startDate = new Date(today)
    startDate.setMonth(today.getMonth() - months)
    startDate.setHours(0, 0, 0, 0)

    // Monthly membership growth data
    const monthlyData = []
    for (let i = 0; i < months; i++) {
      const monthStart = new Date(startDate)
      monthStart.setMonth(startDate.getMonth() + i)
      monthStart.setHours(0, 0, 0, 0)
      
      const monthEnd = new Date(monthStart)
      monthEnd.setMonth(monthStart.getMonth() + 1)
      monthEnd.setDate(0)
      monthEnd.setHours(23, 59, 59, 999)

      const newMembers = await prisma.member.count({
        where: {
          createdAt: { gte: monthStart, lte: monthEnd }
        }
      })

      const cancelledMembers = await prisma.member.count({
        where: {
          isActive: false,
          updatedAt: { gte: monthStart, lte: monthEnd }
        }
      })

      const activeMembers = await prisma.member.count({
        where: {
          isActive: true,
          endDate: { gte: monthEnd }
        }
      })

      monthlyData.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        newMembers,
        cancelledMembers,
        activeMembers
      })
    }

    // Membership status distribution
    const todayStart = new Date(today)
    todayStart.setHours(0, 0, 0, 0)

    const activeMembers = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today }
      }
    })

    const expiredMembers = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { lt: today }
      }
    })

    const cancelledMembers = await prisma.member.count({
      where: { isActive: false }
    })

    const membershipStatus = [
      { name: 'Active', value: activeMembers, color: '#22c55e' },
      { name: 'Expired', value: expiredMembers, color: '#f97316' },
      { name: 'Cancelled', value: cancelledMembers, color: '#ef4444' }
    ]

    // Revenue trend
    const revenueData = []
    for (let i = 0; i < months; i++) {
      const monthStart = new Date(startDate)
      monthStart.setMonth(startDate.getMonth() + i)
      monthStart.setHours(0, 0, 0, 0)
      
      const monthEnd = new Date(monthStart)
      monthEnd.setMonth(monthStart.getMonth() + 1)
      monthEnd.setDate(0)
      monthEnd.setHours(23, 59, 59, 999)

      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: monthStart, lte: monthEnd }
        },
        include: { product: true }
      })

      const revenue = sales.reduce((sum, sale) => {
        return sum + (sale.totalAmount || 0)
      }, 0)

      revenueData.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        revenue
      })
    }

    // Attendance trend
    const attendanceData = []
    for (let i = 0; i < months; i++) {
      const monthStart = new Date(startDate)
      monthStart.setMonth(startDate.getMonth() + i)
      monthStart.setHours(0, 0, 0, 0)
      
      const monthEnd = new Date(monthStart)
      monthEnd.setMonth(monthStart.getMonth() + 1)
      monthEnd.setDate(0)
      monthEnd.setHours(23, 59, 59, 999)

      const checkIns = await prisma.checkIn.findMany({
        where: {
          checkInTime: { gte: monthStart, lte: monthEnd }
        }
      })

      const uniqueVisitors = new Set(checkIns.map(c => c.memberId)).size

      attendanceData.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        totalVisits: checkIns.length,
        uniqueVisitors
      })
    }

    // Membership distribution by type
    const membershipsByType = await prisma.member.groupBy({
      by: ['membershipId'],
      _count: true,
      where: {
        isActive: true,
        endDate: { gte: today }
      }
    })

    const membershipTypes = await prisma.membership.findMany({
      where: { isActive: true }
    })

    const membershipDistribution = membershipTypes.map(type => {
      const count = membershipsByType.find(m => m.membershipId === type.id)?._count || 0
      return {
        name: type.membershipType.replace('_', ' '),
        value: count
      }
    }).filter(m => m.value > 0)

    // Retention vs Churn
    const retentionData = []
    for (let i = 0; i < months; i++) {
      const monthStart = new Date(startDate)
      monthStart.setMonth(startDate.getMonth() + i)
      monthStart.setHours(0, 0, 0, 0)
      
      const monthEnd = new Date(monthStart)
      monthEnd.setMonth(monthStart.getMonth() + 1)
      monthEnd.setDate(0)
      monthEnd.setHours(23, 59, 59, 999)

      const renewed = await prisma.member.groupBy({
        by: ['email'],
        having: {
          email: {
            _count: {
              gt: 1
            }
          }
        },
        where: {
          createdAt: { gte: monthStart, lte: monthEnd }
        }
      })

      const cancelled = await prisma.member.count({
        where: {
          isActive: false,
          updatedAt: { gte: monthStart, lte: monthEnd }
        }
      })

      retentionData.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        retained: renewed.length,
        churned: cancelled
      })
    }

    return NextResponse.json({
      membershipGrowth: monthlyData,
      membershipStatus,
      revenueTrend: revenueData,
      attendanceTrend: attendanceData,
      membershipDistribution,
      retentionVsChurn: retentionData
    })
  } catch (error) {
    console.error('Error fetching membership analytics:', error)
    return NextResponse.json({ error: 'Failed to fetch membership analytics' }, { status: 500 })
  }
}
