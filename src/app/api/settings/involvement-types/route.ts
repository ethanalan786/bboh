import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get all involvement types
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const involvementTypes = await prisma.involvementType.findMany({
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(involvementTypes)
  } catch (error) {
    console.error('Error fetching involvement types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch involvement types', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST - Create a new involvement type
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

    const involvementType = await prisma.involvementType.create({
      data: {
        name,
        description,
        isActive: true
      }
    })

    return NextResponse.json(involvementType, { status: 201 })
  } catch (error) {
    console.error('Error creating involvement type:', error)
    return NextResponse.json(
      { error: 'Failed to create involvement type', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
