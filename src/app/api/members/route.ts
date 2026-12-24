import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get all members with their details
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const members = await prisma.member.findMany({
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
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
            image: true
          }
        },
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
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        },
        checkIns: {
          orderBy: {
            checkInTime: 'desc'
          },
          take: 10 // Limit to last 10 check-ins
        },
        smoothieOrders: {
          orderBy: {
            orderDate: 'desc'
          },
          take: 10 // Limit to last 10 orders
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return NextResponse.json(members)
  } catch (error) {
    console.error("Error fetching members:", error)
    return NextResponse.json(
      { error: "Failed to fetch members", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// POST - Create a new member
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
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
      // Portal access
      hasPortalAccess
    } = body

    // Validate required fields
    if (!firstName || !lastName || !email || !joiningDate || !membershipId) {
      return NextResponse.json(
        { error: 'Missing required fields: firstName, lastName, email, joiningDate, membershipId' },
        { status: 400 }
      )
    }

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

    // Check if email already exists in User or Member collection
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    const existingMember = await prisma.member.findFirst({
      where: { email }
    })

    // Block if staff user (ADMIN or FRONT_DESK)
    if (existingUser && (existingUser.role === 'ADMIN' || existingUser.role === 'FRONT_DESK')) {
      return NextResponse.json(
        { error: `The email "${email}" is already registered as a staff account` },
        { status: 400 }
      )
    }

    // Block if member already exists
    if (existingMember) {
      return NextResponse.json(
        { error: `The email "${email}" is already registered as a member` },
        { status: 400 }
      )
    }

    // Handle user account creation based on hasPortalAccess
    let userId: string | undefined = undefined

    if (hasPortalAccess) {
      // Create user account with MEMBER role for portal access
      if (existingUser) {
        // Update existing user to have MEMBER role
        const user = await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            name: `${firstName} ${lastName}`,
            phone: cellPhone,
            image: portraitPhoto,
            role: 'MEMBER',
            isActive: true
          }
        })
        userId = user.id
      } else {
        // Create new user with MEMBER role
        const user = await prisma.user.create({
          data: {
            email,
            name: `${firstName} ${lastName}`,
            phone: cellPhone,
            image: portraitPhoto,
            role: 'MEMBER',
            isActive: true
          }
        })
        userId = user.id
      }
    }
    // If hasPortalAccess is false, userId remains undefined (no user account)

    // Get membership details to calculate end date
    const membership = await prisma.membership.findUnique({
      where: { id: membershipId }
    })

    if (!membership) {
      return NextResponse.json(
        { error: 'Membership not found' },
        { status: 404 }
      )
    }

    // Calculate end date based on membership duration
    const startDate = new Date(joiningDate)
    const endDate = new Date(startDate)
    endDate.setDate(endDate.getDate() + membership.durationDays)

    // Create member
    const member = await prisma.member.create({
      data: {
        userId,
        membershipId,
        startDate,
        endDate,
        isActive: true,
        hasPortalAccess: hasPortalAccess || false,
        // Details
        firstName,
        lastName,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        keyFoBOrToken,
        portraitPhoto,
        // Contact
        email,
        cellPhone,
        workPhone,
        club,
        tags: tags || [],
        // Address
        street,
        city,
        postalCode,
        suburb,
        // Marketing
        sourcePromotionId: cleanSourcePromotionId,
        // Additional Details
        trainerName,
        joiningDate: new Date(joiningDate),
        occupation,
        organization,
        involvementTypeId: cleanInvolvementTypeId,
        // Emergency Contact
        emergencyContactName,
        emergencyContactRelationship,
        emergencyContactPhone,
        emergencyContactEmail,
        medicalConditions,
        notes
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            phone: true,
            image: true
          }
        },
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
          include: {
            user: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      }
    })

    return NextResponse.json(member, { status: 201 })
  } catch (error) {
    console.error("Error creating member:", error)
    return NextResponse.json(
      { error: "Failed to create member", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
