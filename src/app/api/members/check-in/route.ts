import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/members/check-in - Check in a member
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { location = 'main', notes } = body

    // Find member record for the user
    const member = await prisma.member.findUnique({
      where: { userId: session.user.id },
      include: { membership: true }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Check if membership is active
    if (!member.isActive) {
      return NextResponse.json({ error: 'Membership is not active' }, { status: 400 })
    }

    // Check if membership has expired
    if (member.endDate < new Date()) {
      return NextResponse.json({ error: 'Membership has expired' }, { status: 400 })
    }

    // Check if there's an active check-in (not checked out)
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      }
    })

    if (activeCheckIn) {
      return NextResponse.json({ error: 'Already checked in. Please check out first.' }, { status: 400 })
    }

    // Create check-in record
    const checkIn = await prisma.checkIn.create({
      data: {
        memberId: member.id,
        location,
        notes
      }
    })

    return NextResponse.json({ success: true, checkIn })
  } catch (error) {
    console.error('Error checking in member:', error)
    return NextResponse.json({ error: 'Failed to check in' }, { status: 500 })
  }
}

// PUT /api/members/check-in - Check out a member
export async function PUT(req: NextRequest) {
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

    // Find active check-in
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      }
    })

    if (!activeCheckIn) {
      return NextResponse.json({ error: 'No active check-in found' }, { status: 400 })
    }

    // Update check-in with check-out time
    const checkOut = await prisma.checkIn.update({
      where: { id: activeCheckIn.id },
      data: {
        checkOutTime: new Date()
      }
    })

    return NextResponse.json({ success: true, checkOut })
  } catch (error) {
    console.error('Error checking out member:', error)
    return NextResponse.json({ error: 'Failed to check out' }, { status: 500 })
  }
}

// GET /api/members/check-in - Get current check-in status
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

    // Find active check-in
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      }
    })

    return NextResponse.json({ 
      checkedIn: !!activeCheckIn,
      checkIn: activeCheckIn 
    })
  } catch (error) {
    console.error('Error getting check-in status:', error)
    return NextResponse.json({ error: 'Failed to get check-in status' }, { status: 500 })
  }
}
