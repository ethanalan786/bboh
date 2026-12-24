import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

// POST /api/member-setup - Complete member setup
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { token, name, password, phone, emergencyContactName, emergencyContactPhone, medicalConditions } = body

    if (!token || !name || !password) {
      return NextResponse.json({ error: 'Token, name, and password are required' }, { status: 400 })
    }

    // Split name into first and last name
    const nameParts = name.trim().split(' ')
    const firstName = nameParts[0] || ''
    const lastName = nameParts.slice(1).join(' ') || ''

    // Find invite by token
    const invite = await prisma.membershipInvite.findUnique({
      where: { token },
      include: { membership: true }
    })

    if (!invite) {
      return NextResponse.json({ error: 'Invalid invitation token' }, { status: 404 })
    }

    // Check if invite is expired
    if (invite.expiresAt < new Date()) {
      await prisma.membershipInvite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' }
      })
      return NextResponse.json({ error: 'Invitation has expired' }, { status: 400 })
    }

    // Check if invite is already accepted
    if (invite.status === 'ACCEPTED') {
      return NextResponse.json({ error: 'Invitation has already been accepted' }, { status: 400 })
    }

    // Check if user already exists with this email
    const existingUser = await prisma.user.findUnique({
      where: { email: invite.email }
    })

    let userId: string

    if (existingUser) {
      // Update existing user
      if (existingUser.role !== 'MEMBER') {
        return NextResponse.json({ error: 'This email is already associated with a staff account' }, { status: 400 })
      }
      
      const hashedPassword = await bcrypt.hash(password, 10)
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          name,
          password: hashedPassword,
          phone: phone || existingUser.phone,
          isActive: true
        }
      })
      userId = existingUser.id
    } else {
      // Create new user
      const hashedPassword = await bcrypt.hash(password, 10)
      const user = await prisma.user.create({
        data: {
          email: invite.email,
          name,
          password: hashedPassword,
          phone,
          role: 'MEMBER',
          isActive: true
        }
      })
      userId = user.id
    }

    // Calculate membership dates
    const startDate = new Date()
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + invite.membership.durationDays)

    // Create member record
    const member = await prisma.member.create({
      data: {
        userId,
        membershipId: invite.membershipId,
        startDate,
        endDate,
        joiningDate: startDate,
        firstName,
        lastName,
        email: invite.email,
        emergencyContactName,
        emergencyContactPhone,
        notes: medicalConditions
      }
    })

    // Update invite status
    await prisma.membershipInvite.update({
      where: { id: invite.id },
      data: {
        status: 'ACCEPTED',
        acceptedAt: new Date()
      }
    })

    return NextResponse.json({ success: true, member })
  } catch (error) {
    console.error('Error completing member setup:', error)
    return NextResponse.json({ error: 'Failed to complete member setup' }, { status: 500 })
  }
}

// GET /api/member-setup - Validate token
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json({ error: 'Token is required' }, { status: 400 })
    }

    const invite = await prisma.membershipInvite.findUnique({
      where: { token },
      include: { membership: true }
    })

    if (!invite) {
      return NextResponse.json({ error: 'Invalid invitation token' }, { status: 404 })
    }

    if (invite.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Invitation has expired' }, { status: 400 })
    }

    if (invite.status === 'ACCEPTED') {
      return NextResponse.json({ error: 'Invitation has already been accepted' }, { status: 400 })
    }

    return NextResponse.json({
      valid: true,
      email: invite.email,
      membership: {
        type: invite.membership.membershipType,
        price: invite.membership.finalPrice,
        durationDays: invite.membership.durationDays
      }
    })
  } catch (error) {
    console.error('Error validating token:', error)
    return NextResponse.json({ error: 'Failed to validate token' }, { status: 500 })
  }
}
