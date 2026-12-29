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
    const reportType = searchParams.get('type') || 'all'
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    const today = new Date()
    today.setHours(23, 59, 59, 999)
    
    const startDate = dateFrom ? new Date(dateFrom) : new Date(new Date().setDate(new Date().getDate() - 30))
    startDate.setHours(0, 0, 0, 0)
    
    const endDate = dateTo ? new Date(dateTo) : today

    let data: any = {}

    // Current Members
    if (reportType === 'all' || reportType === 'currentMembers') {
      data.currentMembers = await prisma.member.findMany({
        where: {
          isActive: true,
          endDate: { gte: today }
        },
        include: {
          membership: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    }

    // Current Memberships
    if (reportType === 'all' || reportType === 'currentMemberships') {
      data.currentMemberships = await prisma.membership.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: { members: true }
          },
          members: {
            where: {
              isActive: true,
              endDate: { gte: today }
            }
          }
        }
      })
    }

    // Expiring Memberships
    if (reportType === 'all' || reportType === 'expiringMemberships') {
      const thirtyDaysFromNow = new Date(today)
      thirtyDaysFromNow.setDate(today.getDate() + 30)

      data.expiringMemberships = await prisma.member.findMany({
        where: {
          isActive: true,
          endDate: { gte: today, lte: thirtyDaysFromNow }
        },
        include: {
          membership: true
        },
        orderBy: { endDate: 'asc' }
      })
    }

    // New Members
    if (reportType === 'all' || reportType === 'newMembers') {
      data.newMembers = await prisma.member.findMany({
        where: {
          createdAt: { gte: startDate, lte: endDate }
        },
        include: {
          membership: true
        },
        orderBy: { createdAt: 'desc' }
      })
    }

    // Cancelled Memberships
    if (reportType === 'all' || reportType === 'cancelledMemberships') {
      data.cancelledMemberships = await prisma.member.findMany({
        where: {
          isActive: false,
          updatedAt: { gte: startDate, lte: endDate }
        },
        include: {
          membership: true
        },
        orderBy: { updatedAt: 'desc' }
      })
    }

    // Membership Activity (new, renewed, expiring)
    if (reportType === 'all' || reportType === 'membershipActivity') {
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
          createdAt: { gte: startDate, lte: endDate }
        }
      })

      data.membershipActivity = {
        newMembers: await prisma.member.count({
          where: { createdAt: { gte: startDate, lte: endDate } }
        }),
        renewedMemberships: renewed.length,
        expiringMemberships: await prisma.member.count({
          where: {
            isActive: true,
            endDate: { gte: startDate, lte: endDate }
          }
        })
      }
    }

    // Sales Report
    if (reportType === 'all' || reportType === 'sales') {
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: startDate, lte: endDate }
        },
        include: {
          product: true,
          paymentMethod: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        },
        orderBy: { saleDate: 'desc' }
      })

      data.sales = {
        totalSales: sales.reduce((sum, sale) => {
          const price = sale.unitPrice || sale.product?.sellingPrice || 0
          return sum + (price * sale.quantity)
        }, 0),
        totalRevenue: sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0),
        totalOrders: sales.length,
        sales: sales
      }
    }

    // Payments Report
    if (reportType === 'all' || reportType === 'payments') {
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: startDate, lte: endDate }
        },
        include: {
          paymentMethod: true
        }
      })

      const paymentMethods = await prisma.paymentMethod.findMany({
        where: { isActive: true },
        include: {
          _count: {
            select: { sales: true }
          }
        }
      })

      const cashPayments = sales.filter(s => 
        s.paymentMethod?.name.toLowerCase().includes('cash')
      ).reduce((sum, s) => sum + (s.totalAmount || 0), 0)

      const cardPayments = sales.filter(s => 
        s.paymentMethod?.name.toLowerCase().includes('card')
      ).reduce((sum, s) => sum + (s.totalAmount || 0), 0)

      data.payments = {
        totalReceived: sales.reduce((sum, s) => sum + (s.totalAmount || 0), 0),
        cashPayments,
        cardPayments,
        paymentMethods: paymentMethods.map(pm => ({
          name: pm.name,
          count: pm._count.sales,
          total: sales
            .filter(s => s.paymentMethodId === pm.id)
            .reduce((sum, s) => sum + (s.totalAmount || 0), 0)
        }))
      }
    }

    // Debtors Report (members with outstanding payments - placeholder)
    if (reportType === 'all' || reportType === 'debtors') {
      // This would need a payment tracking system
      // For now, returning empty as debt tracking isn't implemented
      data.debtors = {
        totalOutstanding: 0,
        debtors: []
      }
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching detailed reports:', error)
    return NextResponse.json({ error: 'Failed to fetch detailed reports' }, { status: 500 })
  }
}
