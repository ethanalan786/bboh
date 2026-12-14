import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

// POST - Accept employee invite and set password
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { token, email, password, name } = body

    if (!token || !email || !password) {
      return NextResponse.json(
        { error: 'Token, email, and password are required' },
        { status: 400 }
      )
    }

    // Find the invite by token
    const invite = await prisma.employeeInvite.findUnique({
      where: { token }
    })

    if (!invite) {
      return NextResponse.json(
        { error: 'Invalid invite token' },
        { status: 400 }
      )
    }

    // Check if invite is still pending
    if (invite.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'This invite has already been used or is no longer valid' },
        { status: 400 }
      )
    }

    // Check if invite has expired
    if (invite.expiresAt < new Date()) {
      await prisma.employeeInvite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' }
      })
      return NextResponse.json(
        { error: 'This invite has expired' },
        { status: 400 }
      )
    }

    // Verify email matches the invite
    if (invite.email.toLowerCase() !== email.toLowerCase()) {
      return NextResponse.json(
        { error: 'Email does not match the invite' },
        { status: 400 }
      )
    }

    // Check if user already exists (shouldn't happen, but safety check)
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 400 }
      )
    }

    // Hash the password before storing
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create the user with hashed password
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name: name || (invite as any).name || email.split('@')[0], // Use provided name, invite name, or default to email prefix
        role: (invite as any).role || 'FRONT_DESK', // Use role from invite (type assertion needed until Prisma regenerates)
        isActive: true
      }
    })

    // Update invite status to accepted
    await prisma.employeeInvite.update({
      where: { id: invite.id },
      data: {
        status: 'ACCEPTED',
        acceptedAt: new Date()
      }
    })

    return NextResponse.json({
      message: 'Account created successfully',
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    })
  } catch (error) {
    console.error("Error accepting employee invite:", error)
    return NextResponse.json(
      { error: "Failed to accept employee invite", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// GET - Validate invite token
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      )
    }

    // Find the invite by token
    const invite = await prisma.employeeInvite.findUnique({
      where: { token },
      include: {
        invitedByUser: {
          select: {
            name: true,
            email: true
          }
        }
      }
    })

    if (!invite) {
      return NextResponse.json(
        { error: 'Invalid invite token' },
        { status: 400 }
      )
    }

    // Check if invite is still pending
    if (invite.status !== 'PENDING') {
      return NextResponse.json(
        { error: 'This invite has already been used or is no longer valid' },
        { status: 400 }
      )
    }

    // Check if invite has expired
    if (invite.expiresAt < new Date()) {
      await prisma.employeeInvite.update({
        where: { id: invite.id },
        data: { status: 'EXPIRED' }
      })
      return NextResponse.json(
        { error: 'This invite has expired' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      valid: true,
      email: invite.email,
      name: (invite as any).name,
      invitedBy: invite.invitedByUser,
      expiresAt: invite.expiresAt
    })
  } catch (error) {
    console.error("Error validating employee invite:", error)
    return NextResponse.json(
      { error: "Failed to validate employee invite", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
