import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get all source promotions
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const sourcePromotions = await prisma.sourcePromotion.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(sourcePromotions)
  } catch (error) {
    console.error('Error fetching source promotions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch source promotions', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST - Create a new source promotion
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, description } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const sourcePromotion = await prisma.sourcePromotion.create({
      data: {
        name,
        description,
        isActive: true
      }
    })

    return NextResponse.json(sourcePromotion, { status: 201 })
  } catch (error) {
    console.error('Error creating source promotion:', error)
    return NextResponse.json(
      { error: 'Failed to create source promotion', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
