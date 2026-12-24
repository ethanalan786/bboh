import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

// POST /api/members/setup-password - Set password for member portal access
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { password } = body

    if (!password) {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }

    // Find member by userId
    const member = await prisma.member.findUnique({
      where: { userId: session.user.id },
      include: {
        user: true
      }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    if (!member.user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Update user with password
    await prisma.user.update({
      where: { id: member.user.id },
      data: { password: hashedPassword }
    })

    return NextResponse.json({ success: true, message: 'Password set successfully' })
  } catch (error) {
    console.error('Error setting password:', error)
    return NextResponse.json(
      { error: 'Failed to set password', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// GET /api/members/setup-password - Check if user needs to set password
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find member by userId
    const member = await prisma.member.findUnique({
      where: { userId: session.user.id },
      include: {
        user: true
      }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    if (!member.user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    // Check if user has a password set
    const needsPassword = !member.user.password

    return NextResponse.json({ needsPassword })
  } catch (error) {
    console.error('Error checking password status:', error)
    return NextResponse.json(
      { error: 'Failed to check password status', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
