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
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          }
        },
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
    const customers = members.map(member => ({
      id: member.id,
      name: `${member.firstName} ${member.lastName}`,
      email: member.email,
      phone: member.cellPhone,
      userId: member.userId,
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