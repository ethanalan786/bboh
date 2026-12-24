import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Fetch members (formerly customers) for selection
    const members = await prisma.member.findMany({
      where: {
        isActive: true
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        cellPhone: true,
        userId: true,
        membershipId: true,
        membership: {
          select: {
            id: true,
            membershipType: true,
            membershipSubtype: true,
            isVIP: true
          }
        }
      },
      orderBy: {
        firstName: 'asc'
      }
    })

    // Transform to match expected format
    // Use userId as the customer ID for sales API compatibility if available
    // Otherwise use member_id
    const customers = members.map(member => ({
      id: member.userId || member.id, // Use userId if available, otherwise member id
      member_id: member.id, // Always keep member id for reference
      has_user_account: !!member.userId, // Flag to indicate if member has user account
      name: `${member.firstName} ${member.lastName}`,
      email: member.email,
      phone: member.cellPhone,
      membershipId: member.membershipId,
      membershipType: member.membership?.membershipType,
      isVIP: member.membership?.isVIP
    }))

    return NextResponse.json({ customers }, { status: 200 })
  } catch (error) {
    console.error('Error fetching members:', error)
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  // Members should be created through the /api/members endpoint
  return NextResponse.json(
    { error: 'Use /api/members to create new members' },
    { status: 400 }
  )
}