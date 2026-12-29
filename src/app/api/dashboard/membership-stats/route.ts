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
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    const today = new Date()
    today.setHours(23, 59, 59, 999)
    
    const sevenDaysFromNow = new Date(today)
    sevenDaysFromNow.setDate(today.getDate() + 7)
    
    const fifteenDaysFromNow = new Date(today)
    fifteenDaysFromNow.setDate(today.getDate() + 15)
    
    const thirtyDaysFromNow = new Date(today)
    thirtyDaysFromNow.setDate(today.getDate() + 30)

    const startDate = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30))
    startDate.setHours(0, 0, 0, 0)
    
    const endDate = dateTo ? new Date(dateTo) : today

    // Active members
    const activeMembers = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today }
      }
    })

    // Expired memberships
    const expiredMemberships = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { lt: today }
      }
    })

    // Upcoming expirations (7, 15, 30 days)
    const expiringIn7Days = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today, lte: sevenDaysFromNow }
      }
    })

    const expiringIn15Days = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today, lte: fifteenDaysFromNow }
      }
    })

    const expiringIn30Days = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today, lte: thirtyDaysFromNow }
      }
    })

    // New members in period
    const newMembers = await prisma.member.count({
      where: {
        createdAt: { gte: startDate, lte: endDate }
      }
    })

    // Cancelled memberships (isActive = false)
    const cancelledMemberships = await prisma.member.count({
      where: {
        isActive: false,
        updatedAt: { gte: startDate, lte: endDate }
      }
    })

    // Renewed memberships (members with same email who renewed)
    const renewedMemberships = await prisma.member.groupBy({
      by: ['email'],
      having: {
        email: {
          _count: {
            gt: 1
          }
        }
      },
      where: {
        createdAt: { gte: startDate, lte: endDate }
      }
    })

    // Members on hold (if we add a status field later)
    const membersOnHold = 0 // Currently not implemented

    // Sales data
    const sales = await prisma.sale.findMany({
      where: {
        saleDate: { gte: startDate, lte: endDate }
      },
      include: {
        product: true
      }
    })

    const totalSales = sales.reduce((sum, sale) => {
      const price = sale.unitPrice || sale.product?.sellingPrice || 0
      return sum + (price * sale.quantity)
    }, 0)

    const totalRevenue = sales.reduce((sum, sale) => {
      return sum + (sale.totalAmount || 0)
    }, 0)

    // Payment method breakdown
    const paymentMethods = await prisma.paymentMethod.findMany({
      where: { isActive: true },
      include: {
        _count: {
          select: { sales: true }
        }
      }
    })

    const cashPayments = await prisma.sale.count({
      where: {
        saleDate: { gte: startDate, lte: endDate },
        paymentMethod: { name: { contains: 'cash', mode: 'insensitive' } }
      }
    })

    const cardPayments = await prisma.sale.count({
      where: {
        saleDate: { gte: startDate, lte: endDate },
        paymentMethod: { name: { contains: 'card', mode: 'insensitive' } }
      }
    })

    // Outstanding payments (would need payment tracking - placeholder)
    const outstandingPayments = 0

    // Member attendance
    const checkIns = await prisma.checkIn.findMany({
      where: {
        checkInTime: { gte: startDate, lte: endDate }
      }
    })

    const totalVisits = checkIns.length
    const uniqueVisitors = new Set(checkIns.map(c => c.memberId)).size

    // Members who haven't visited in 30 days
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(today.getDate() - 30)
    
    const inactiveMembers = await prisma.member.count({
      where: {
        isActive: true,
        endDate: { gte: today },
        checkIns: {
          none: {
            checkInTime: { gte: thirtyDaysAgo }
          }
        }
      }
    })

    // Average visits per member
    const avgVisitsPerMember = activeMembers > 0 ? (totalVisits / activeMembers).toFixed(1) : '0'

    // Membership retention (members who renewed / total expiring)
    const retentionRate = expiredMemberships > 0 
      ? ((renewedMemberships.length / expiredMemberships) * 100).toFixed(1)
      : '100'

    // Member churn (cancelled / total)
    const totalMembersInPeriod = await prisma.member.count({
      where: {
        createdAt: { lte: endDate }
      }
    })
    const churnRate = totalMembersInPeriod > 0
      ? ((cancelledMemberships / totalMembersInPeriod) * 100).toFixed(1)
      : '0'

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
        type: type.membershipType,
        count
      }
    })

    // Average membership duration
    const allMembers = await prisma.member.findMany({
      where: { isActive: true },
      select: { startDate: true, endDate: true }
    })

    const avgDuration = allMembers.length > 0
      ? (allMembers.reduce((sum, m) => {
          const duration = Math.ceil((m.endDate.getTime() - m.startDate.getTime()) / (1000 * 60 * 60 * 24))
          return sum + duration
        }, 0) / allMembers.length).toFixed(0)
      : '0'

    return NextResponse.json({
      totalActiveMembers: activeMembers,
      newMembers,
      expiredMemberships,
      expiringIn7Days,
      expiringIn15Days,
      expiringIn30Days,
      cancelledMemberships,
      membersOnHold,
      renewedMemberships: renewedMemberships.length,
      totalSales: `$${totalSales.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      totalRevenue: `$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      cashPayments,
      cardPayments,
      outstandingPayments,
      totalVisits,
      uniqueVisitors,
      inactiveMembers,
      avgVisitsPerMember,
      retentionRate: `${retentionRate}%`,
      churnRate: `${churnRate}%`,
      membershipDistribution,
      avgMembershipDuration: `${avgDuration} days`,
      period: {
        from: startDate.toISOString().split('T')[0],
        to: endDate.toISOString().split('T')[0]
      }
    })
  } catch (error) {
    console.error('Error fetching membership stats:', error)
    return NextResponse.json({ error: 'Failed to fetch membership stats' }, { status: 500 })
  }
}
