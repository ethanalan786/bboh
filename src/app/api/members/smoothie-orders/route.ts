import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/members/smoothie-orders - Get smoothie orders for a member
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Find member record for the user
    let member = await prisma.member.findFirst({
      where: { userId: session.user.id }
    })

    // If not found by userId, try by email (fallback for members without userId)
    if (!member && session.user.email) {
      member = await prisma.member.findFirst({
        where: { email: session.user.email }
      })

      // If found by email, update the member to set the userId for future lookups
      if (member) {
        await prisma.member.update({
          where: { id: member.id },
          data: { userId: session.user.id }
        })
      }
    }

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Get smoothie orders
    const orders = await prisma.smoothieOrder.findMany({
      where: { memberId: member.id },
      orderBy: { orderDate: 'desc' },
      take: 50
    })

    return NextResponse.json(orders)
  } catch (error) {
    console.error('Error fetching smoothie orders:', error)
    return NextResponse.json({ error: 'Failed to fetch smoothie orders' }, { status: 500 })
  }
}

// POST /api/members/smoothie-orders - Create a smoothie order
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { recipeId, recipeName, quantity = 1, price, notes, memberId } = body

    if (!recipeId || !recipeName || !price) {
      return NextResponse.json({ error: 'Recipe ID, name, and price are required' }, { status: 400 })
    }

    let member

    // If memberId is provided (admin recording for member), use that
    if (memberId && session.user.role === 'ADMIN') {
      member = await prisma.member.findUnique({
        where: { id: memberId }
      })
    } else {
      // Otherwise, find member record for the logged-in user
      // First try by userId
      member = await prisma.member.findFirst({
        where: { userId: session.user.id }
      })

      // If not found by userId, try by email (fallback for members without userId)
      if (!member && session.user.email) {
        member = await prisma.member.findFirst({
          where: { email: session.user.email }
        })

        // If found by email, update the member to set the userId for future lookups
        if (member) {
          await prisma.member.update({
            where: { id: member.id },
            data: { userId: session.user.id }
          })
        }
      }
    }

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Check if membership is active
    if (!member.isActive) {
      return NextResponse.json({ error: 'Membership is not active' }, { status: 400 })
    }

    // Create smoothie order
    const order = await prisma.smoothieOrder.create({
      data: {
        memberId: member.id,
        recipeId,
        recipeName,
        quantity,
        price,
        notes
      }
    })

    return NextResponse.json({ success: true, order }, { status: 201 })
  } catch (error) {
    console.error('Error creating smoothie order:', error)
    return NextResponse.json({ error: 'Failed to create smoothie order' }, { status: 500 })
  }
}
