import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import crypto from 'crypto'

// POST /api/members/request-portal-access - Request portal access for an existing member
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !['ADMIN', 'FRONT_DESK'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Find member by email
    const member = await prisma.member.findFirst({
      where: { email },
      include: {
        user: true,
        membership: true
      }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found with this email' }, { status: 404 })
    }

    // Check if member already has portal access
    if (member.hasPortalAccess) {
      return NextResponse.json({ error: 'Member already has portal access' }, { status: 400 })
    }

    // Check if member already has a user account
    if (member.userId) {
      // User exists but hasPortalAccess is false - just enable it
      await prisma.member.update({
        where: { id: member.id },
        data: { hasPortalAccess: true }
      })

      // Update user role to MEMBER if needed
      if (member.user && member.user.role !== 'MEMBER') {
        await prisma.user.update({
          where: { id: member.user.id },
          data: { role: 'MEMBER' }
        })
      }

      return NextResponse.json({
        success: true,
        message: 'Portal access enabled for existing user account',
        member: {
          id: member.id,
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          hasPortalAccess: true
        }
      })
    }

    // No user account exists - create one
    const user = await prisma.user.create({
      data: {
        email: member.email,
        name: `${member.firstName} ${member.lastName}`,
        phone: member.cellPhone,
        image: member.portraitPhoto,
        role: 'MEMBER',
        isActive: true,
        password: null // No password set yet
      }
    })

    // Update member with userId and enable portal access
    const updatedMember = await prisma.member.update({
      where: { id: member.id },
      data: {
        userId: user.id,
        hasPortalAccess: true
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'User account created and portal access enabled',
      member: {
        id: updatedMember.id,
        firstName: updatedMember.firstName,
        lastName: updatedMember.lastName,
        email: updatedMember.email,
        hasPortalAccess: true,
        user: updatedMember.user
      }
    })
  } catch (error) {
    console.error('Error requesting portal access:', error)
    return NextResponse.json(
      { error: 'Failed to request portal access', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
