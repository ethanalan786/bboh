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
    const days = parseInt(searchParams.get('days') || '30')

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const futureDate = new Date(today)
    futureDate.setDate(today.getDate() + days)

    const pastDate = new Date(today)
    pastDate.setDate(today.getDate() - 30)

    const expiringMembers = await prisma.member.findMany({
      where: {
        endDate: { gte: pastDate, lte: futureDate }
      },
      include: {
        membership: true
      },
      orderBy: {
        endDate: 'asc'
      }
    })

    // Group by expiry status
    const expired = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate)
      endDate.setHours(0, 0, 0, 0)
      return endDate < today
    })
    const expiringIn7Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate)
      endDate.setHours(0, 0, 0, 0)
      const sevenDays = new Date(today)
      sevenDays.setDate(today.getDate() + 7)
      return endDate >= today && endDate <= sevenDays
    })
    const expiringIn15Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate)
      endDate.setHours(0, 0, 0, 0)
      const sevenDays = new Date(today)
      sevenDays.setDate(today.getDate() + 7)
      const fifteenDays = new Date(today)
      fifteenDays.setDate(today.getDate() + 15)
      return endDate > sevenDays && endDate <= fifteenDays
    })
    const expiringIn30Days = expiringMembers.filter(m => {
      const endDate = new Date(m.endDate)
      endDate.setHours(0, 0, 0, 0)
      const fifteenDays = new Date(today)
      fifteenDays.setDate(today.getDate() + 15)
      const thirtyDays = new Date(today)
      thirtyDays.setDate(today.getDate() + 30)
      return endDate > fifteenDays && endDate <= thirtyDays
    })

    return NextResponse.json({
      expired,
      expiringIn7Days,
      expiringIn15Days,
      expiringIn30Days,
      total: expiringMembers.length
    })
  } catch (error) {
    console.error('Error fetching expiring memberships:', error)
    return NextResponse.json({ error: 'Failed to fetch expiring memberships' }, { status: 500 })
  }
}
