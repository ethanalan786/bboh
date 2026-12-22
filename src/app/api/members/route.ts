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
      membershipId
    } = body

    // Validate required fields
    if (!firstName || !lastName || !email || !joiningDate || !membershipId) {
      return NextResponse.json(
        { error: 'Missing required fields: firstName, lastName, email, joiningDate, membershipId' },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 400 }
      )
    }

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

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        name: `${firstName} ${lastName}`,
        phone: cellPhone,
        image: portraitPhoto,
        role: 'CUSTOMER',
        isActive: true
      }
    })

    // Create member
    const member = await prisma.member.create({
      data: {
        userId: user.id,
        membershipId,
        startDate,
        endDate,
        isActive: true,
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
        sourcePromotionId,
        referredByMemberId,
        // Additional Details
        trainerName,
        joiningDate: new Date(joiningDate),
        occupation,
        organization,
        involvementTypeId,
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
