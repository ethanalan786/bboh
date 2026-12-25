import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get a single member by ID
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const member = await prisma.member.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        membershipId: true,
        startDate: true,
        endDate: true,
        isActive: true,
        hasPortalAccess: true,
        // Details
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        gender: true,
        keyFoBOrToken: true,
        portraitPhoto: true,
        // Contact
        email: true,
        cellPhone: true,
        workPhone: true,
        club: true,
        tags: true,
        // Address
        street: true,
        city: true,
        postalCode: true,
        suburb: true,
        // Marketing
        sourcePromotionId: true,
        referredByMemberId: true,
        // Additional Details
        trainerName: true,
        joiningDate: true,
        occupation: true,
        organization: true,
        involvementTypeId: true,
        // Emergency Contact
        emergencyContactName: true,
        emergencyContactRelationship: true,
        emergencyContactPhone: true,
        emergencyContactEmail: true,
        medicalConditions: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        // Relations
        membership: {
          select: {
            id: true,
            membershipType: true,
            membershipSubtype: true,
            price: true,
            durationDays: true,
            isVIP: true
          }
        },
        sourcePromotion: {
          select: {
            id: true,
            name: true
          }
        },
        involvementType: {
          select: {
            id: true,
            name: true
          }
        },
        referredByMember: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    return NextResponse.json(member)
  } catch (error) {
    console.error("Error fetching member:", error)
    return NextResponse.json(
      { error: "Failed to fetch member", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// PATCH - Update a member
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    const {
      // Details
      firstName,
      lastName,
      dateOfBirth,
      gender,
      keyFoBOrToken,
      portraitPhoto,
      // Contact
      email,
      cellPhone,
      workPhone,
      club,
      tags,
      // Address
      street,
      city,
      postalCode,
      suburb,
      // Marketing
      sourcePromotionId,
      referredByMemberId,
      // Additional Details
      trainerName,
      joiningDate,
      occupation,
      organization,
      involvementTypeId,
      // Emergency Contact
      emergencyContactName,
      emergencyContactRelationship,
      emergencyContactPhone,
      emergencyContactEmail,
      medicalConditions,
      notes,
      // Membership
      membershipId,
      // Status
      isActive,
      hasPortalAccess
    } = body

    // Validate image size (limit to 5MB base64 encoded)
    if (portraitPhoto && portraitPhoto.length > 5000000) {
      return NextResponse.json(
        { error: 'Image size too large. Maximum size is 5MB.' },
        { status: 400 }
      )
    }

    // Convert empty strings to undefined for ObjectId fields
    const cleanSourcePromotionId = sourcePromotionId || undefined
    const cleanInvolvementTypeId = involvementTypeId || undefined
    const cleanReferredByMemberId = referredByMemberId || undefined

    // Check if email is being changed and if it already exists
    if (email) {
      const existingMember = await prisma.member.findFirst({
        where: {
          email,
          id: { not: id }
        }
      })

      if (existingMember) {
        return NextResponse.json(
          { error: `The email "${email}" is already registered as a member` },
          { status: 400 }
        )
      }

      const existingUser = await prisma.user.findUnique({
        where: { email }
      })

      if (existingUser && (existingUser.role === 'ADMIN' || existingUser.role === 'FRONT_DESK')) {
        return NextResponse.json(
          { error: `The email "${email}" is already registered as a staff account` },
          { status: 400 }
        )
      }
    }

    // Recalculate end date if membership or joining date is changed
    let endDate: Date | undefined = undefined
    if (membershipId && joiningDate) {
      const membership = await prisma.membership.findUnique({
        where: { id: membershipId }
      })

      if (!membership) {
        return NextResponse.json(
          { error: 'Membership not found' },
          { status: 404 }
        )
      }

      const startDate = new Date(joiningDate)
      endDate = new Date(startDate)
      endDate.setDate(endDate.getDate() + membership.durationDays)
    }

    // Update member
    const member = await prisma.member.update({
      where: { id },
      data: {
        // Details
        firstName,
        lastName,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
        gender,
        keyFoBOrToken,
        portraitPhoto,
        // Contact
        email,
        cellPhone,
        workPhone,
        club,
        tags,
        // Address
        street,
        city,
        postalCode,
        suburb,
        // Marketing
        sourcePromotionId: cleanSourcePromotionId,
        referredByMemberId: cleanReferredByMemberId,
        // Additional Details
        trainerName,
        joiningDate: joiningDate ? new Date(joiningDate) : undefined,
        occupation,
        organization,
        involvementTypeId: cleanInvolvementTypeId,
        // Emergency Contact
        emergencyContactName,
        emergencyContactRelationship,
        emergencyContactPhone,
        emergencyContactEmail,
        medicalConditions,
        notes,
        // Membership
        membershipId,
        endDate,
        isActive,
        hasPortalAccess
      },
      include: {
        membership: {
          select: {
            id: true,
            membershipType: true,
            membershipSubtype: true,
            price: true,
            durationDays: true,
            isVIP: true
          }
        },
        sourcePromotion: {
          select: {
            id: true,
            name: true
          }
        },
        involvementType: {
          select: {
            id: true,
            name: true
          }
        },
        referredByMember: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json(member)
  } catch (error) {
    console.error("Error updating member:", error)
    return NextResponse.json(
      { error: "Failed to update member", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// DELETE - Delete a member
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if member exists
    const member = await prisma.member.findUnique({
      where: { id }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Delete related records first
    await prisma.checkIn.deleteMany({
      where: { memberId: id }
    })

    await prisma.smoothieOrder.deleteMany({
      where: { memberId: id }
    })

    // Delete associated user account if exists
    if (member.userId) {
      await prisma.user.delete({
        where: { id: member.userId }
      })
    }

    // Delete member
    await prisma.member.delete({
      where: { id }
    })

    return NextResponse.json({ message: 'Member deleted successfully' })
  } catch (error) {
    console.error("Error deleting member:", error)
    return NextResponse.json(
      { error: "Failed to delete member", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// PUT - Member updating their own profile (limited fields)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find the member for the logged-in user
    const member = await prisma.member.findFirst({
      where: { userId: session.user.id }
    })

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Verify the member is updating their own profile
    if (member.id !== id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // Only allow updating these fields for member self-service
    const {
      cellPhone,
      workPhone,
      trainerName,
      occupation,
      organization,
      emergencyContactName,
      emergencyContactRelationship,
      emergencyContactPhone,
      emergencyContactEmail,
      medicalConditions
    } = body

    // Update member
    const updatedMember = await prisma.member.update({
      where: { id },
      data: {
        cellPhone,
        workPhone,
        trainerName,
        occupation,
        organization,
        emergencyContactName,
        emergencyContactRelationship,
        emergencyContactPhone,
        emergencyContactEmail,
        medicalConditions
      }
    })

    return NextResponse.json(updatedMember)
  } catch (error) {
    console.error("Error updating member profile:", error)
    return NextResponse.json(
      { error: "Failed to update profile", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
