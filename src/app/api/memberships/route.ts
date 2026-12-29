import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { MembershipType, MembershipSubtype } from '@prisma/client'
import { createAuditLog } from '@/lib/audit'
import { AuditAction } from '@prisma/client'

// GET /api/memberships - Get all memberships
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !['ADMIN', 'FRONT_DESK', 'INVENTORY'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const memberships = await prisma.membership.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: {
        members: true,
        _count: {
          select: { members: true }
        }
      }
    })

    return NextResponse.json(memberships)
  } catch (error) {
    console.error('Error fetching memberships:', error)
    return NextResponse.json({ error: 'Failed to fetch memberships' }, { status: 500 })
  }
}

// POST /api/memberships - Create a new membership
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || !['ADMIN', 'FRONT_DESK'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const {
      membershipType,
      membershipSubtype,
      groupSize = 1,
      includesTrainerWaiver = false,
      notes
    } = body

    // Calculate pricing based on membership type
    let price = 0
    let registrationFee = 200
    let durationDays = 30
    let isVIP = false
    let includesElectro = false

    switch (membershipType) {
      case 'DAY_PASS':
        price = isVIP ? 40 : 20
        registrationFee = 0
        durationDays = 1
        break
      case 'WEEK_PASS':
        price = isVIP ? 120 : 50
        registrationFee = 0
        durationDays = 7
        break
      case 'TWO_WEEKS_PASS':
        price = 100
        registrationFee = 0
        durationDays = 14
        break
      case 'ONE_MONTH':
        price = 120
        durationDays = 30
        break
      case 'THREE_MONTHS':
        price = 360
        registrationFee = 550
        durationDays = 90
        break
      case 'ELECTRO':
        price = 135
        registrationFee = 200
        durationDays = 30
        includesElectro = true
        break
      case 'VIP':
        price = 250
        registrationFee = 200
        durationDays = 30
        isVIP = true
        break
      default:
        return NextResponse.json({ error: 'Invalid membership type' }, { status: 400 })
    }

    // Apply group discounts
    let groupDiscount = 0
    if (groupSize >= 2 && groupSize <= 3) {
      groupDiscount = 100
    } else if (groupSize >= 4) {
      groupDiscount = 150
    }

    // Trainer waiver
    if (includesTrainerWaiver) {
      registrationFee = 0
    }

    const finalPrice = price + registrationFee - groupDiscount

    const membership = await prisma.membership.create({
      data: {
        membershipType: membershipType as MembershipType,
        membershipSubtype: membershipSubtype as MembershipSubtype,
        price,
        registrationFee,
        groupSize,
        groupDiscount,
        finalPrice,
        durationDays,
        isVIP,
        includesElectro,
        includesTrainerWaiver,
        notes
      }
    })

    // Create audit log
    await createAuditLog({
      userId: session.user.id,
      actionType: AuditAction.MEMBERSHIP_CREATED,
      entityType: 'Membership',
      entityId: membership.id,
      description: `Membership created: ${membershipType} - ${membershipSubtype}`,
      newValue: JSON.stringify({
        membershipType,
        membershipSubtype,
        finalPrice,
        groupSize
      })
    })

    return NextResponse.json(membership, { status: 201 })
  } catch (error) {
    console.error('Error creating membership:', error)
    return NextResponse.json({ error: 'Failed to create membership' }, { status: 500 })
  }
}
