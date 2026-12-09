import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { sendEmployeeInviteEmail } from '@/lib/email'
import crypto from 'crypto'

// Helper function to generate a random token
function generateToken(): string {
  return crypto.randomBytes(32).toString('hex')
}

// POST - Send employee invite (admin only)
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    // Check if user is authenticated and is an admin
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Only admins can send employee invites.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { email, role, name } = body

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Validate role if provided
    const validRoles = ['ADMIN', 'FRONT_DESK', 'INVENTORY', 'CUSTOMER']
    if (role && !validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be one of: ADMIN, FRONT_DESK, INVENTORY, CUSTOMER' },
        { status: 400 }
      )
    }

    // Default role to FRONT_DESK if not provided
    const userRole = role || 'FRONT_DESK'

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 400 }
      )
    }

    // Check if there's already an invite for this email
    const existingInvite = await prisma.employeeInvite.findUnique({
      where: { email }
    })

    if (existingInvite) {
      // Delete old invite (regardless of status) before creating a new one
      await prisma.employeeInvite.delete({
        where: { id: existingInvite.id }
      })
    }

    // Generate invite token
    const token = generateToken()

    // Set expiry to 5 days from now
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 5)

    // Create employee invite
    const invite = await prisma.employeeInvite.create({
      data: {
        email,
        token,
        invitedBy: session.user.id,
        role: userRole,
        name: name || null,
        status: 'PENDING',
        expiresAt
      }
    })

    // Generate invite link
    const inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/employee-setup?token=${token}`

    // Send email with invite link
    try {
      await sendEmployeeInviteEmail(email, inviteLink, session.user.name || undefined, userRole, name || undefined)
    } catch (emailError) {
      console.error('Failed to send invite email:', emailError)
      // Continue with the response even if email fails - invite is still created
    }

    return NextResponse.json({
      message: 'Employee invite sent successfully',
      inviteLink, // Include for testing purposes
      invite: {
        id: invite.id,
        email: invite.email,
        expiresAt: invite.expiresAt
      }
    })
  } catch (error) {
    console.error("Error sending employee invite:", error)
    return NextResponse.json(
      { error: "Failed to send employee invite", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// GET - List all employee invites (admin only)
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    // Check if user is authenticated and is an admin
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Only admins can view employee invites.' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    const where: any = {}
    if (status) {
      where.status = status
    }

    const invites = await prisma.employeeInvite.findMany({
      where,
      include: {
        invitedByUser: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ invites })
  } catch (error) {
    console.error("Error fetching employee invites:", error)
    return NextResponse.json(
      { error: "Failed to fetch employee invites", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// PATCH - Revoke an employee invite (admin only)
export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    // Check if user is authenticated and is an admin
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized. Only admins can revoke employee invites.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { inviteId, action } = body

    if (!inviteId) {
      return NextResponse.json(
        { error: 'Invite ID is required' },
        { status: 400 }
      )
    }

    if (action === 'revoke') {
      // Revoke the invite
      const invite = await prisma.employeeInvite.update({
        where: { id: inviteId },
        data: { status: 'REVOKED' }
      })

      return NextResponse.json({
        message: 'Invite revoked successfully',
        invite
      })
    } else if (action === 'resend') {
      // Resend the invite - generate new token and reset expiry
      const existingInvite = await prisma.employeeInvite.findUnique({
        where: { id: inviteId }
      })

      if (!existingInvite) {
        return NextResponse.json(
          { error: 'Invite not found' },
          { status: 404 }
        )
      }

      // Generate new token
      const token = generateToken()

      // Set new expiry to 5 days from now
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 5)

      // Update invite with new token and expiry
      const invite = await prisma.employeeInvite.update({
        where: { id: inviteId },
        data: {
          token,
          status: 'PENDING',
          expiresAt
        }
      })

      // Generate invite link
      const inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/employee-setup?token=${token}`

      // Send email with new invite link
      try {
        await sendEmployeeInviteEmail(
          existingInvite.email,
          inviteLink,
          session.user.name || undefined,
          (existingInvite as any).role || 'FRONT_DESK',
          (existingInvite as any).name || undefined
        )
      } catch (emailError) {
        console.error('Failed to send invite email:', emailError)
        // Continue with the response even if email fails
      }

      return NextResponse.json({
        message: 'Invite resent successfully',
        inviteLink,
        invite
      })
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "revoke" or "resend"' },
        { status: 400 }
      )
    }
  } catch (error) {
    console.error("Error updating employee invite:", error)
    return NextResponse.json(
      { error: "Failed to update employee invite", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
