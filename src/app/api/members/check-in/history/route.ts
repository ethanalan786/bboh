import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/members/check-in/history - Get check-in history for a member
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find member record for the user
    const member = await prisma.member.findUnique({
      where: { userId: session.user.id }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Get check-in history
    const checkIns = await prisma.checkIn.findMany({
      where: { memberId: member.id },
      orderBy: { checkInTime: 'desc' },
      take: 50 // Limit to last 50 check-ins
    })

    return NextResponse.json(checkIns)
  } catch (error) {
    console.error('Error fetching check-in history:', error)
    return NextResponse.json({ error: 'Failed to fetch check-in history' }, { status: 500 })
  }
}
