import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get all sales representatives
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const salesRepresentatives = await prisma.salesRepresentative.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(salesRepresentatives)
  } catch (error) {
    console.error('Error fetching sales representatives:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sales representatives', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST - Create a new sales representative
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, email, phone } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const salesRepresentative = await prisma.salesRepresentative.create({
      data: {
        name,
        email,
        phone,
        isActive: true
      }
    })

    return NextResponse.json(salesRepresentative, { status: 201 })
  } catch (error) {
    console.error('Error creating sales representative:', error)
    return NextResponse.json(
      { error: 'Failed to create sales representative', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
