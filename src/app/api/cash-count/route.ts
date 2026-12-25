import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { sendCashCountSubmittedEmail } from '@/lib/email'

// GET - Get cash count for a specific date
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')

    if (!date) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 })
    }

    // Parse the date and set time to start of day
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    const cashCount = await prisma.cashCount.findFirst({
      where: {
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    return NextResponse.json(cashCount)
  } catch (error) {
    console.error('Error fetching cash count:', error)
    return NextResponse.json(
      { error: 'Failed to fetch cash count', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST - Create or update cash count
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'FRONT_DESK')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { date, counts, total, isCashCounted } = body

    if (!date || !counts || total === undefined) {
      return NextResponse.json({ error: 'Date, counts, and total are required' }, { status: 400 })
    }

    // Parse the date and set time to start of day
    const startDate = new Date(date)
    startDate.setHours(0, 0, 0, 0)
    const endDate = new Date(date)
    endDate.setHours(23, 59, 59, 999)

    // Check if date is before today and user is not admin
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const isPastDate = startDate < today

    if (isPastDate && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Cannot edit cash counts for past dates. Admin permission required.' },
        { status: 403 }
      )
    }

    // Check if cash count already exists for this date
    const existingCount = await prisma.cashCount.findFirst({
      where: {
        date: {
          gte: startDate,
          lte: endDate
        }
      }
    })

    let cashCount

    if (existingCount) {
      // Update existing count
      cashCount = await prisma.cashCount.update({
        where: { id: existingCount.id },
        data: {
          counts,
          total,
          isCashCounted,
          userId: session.user.id,
          updatedAt: new Date()
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      })
    } else {
      // Create new count
      cashCount = await prisma.cashCount.create({
        data: {
          date: startDate,
          counts,
          total,
          isCashCounted,
          userId: session.user.id
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      })
    }

    // Send email notification to admin
    try {
      const adminEmail = process.env.ADMIN_EMAIL
      if (adminEmail && cashCount.user) {
        await sendCashCountSubmittedEmail(
          adminEmail,
          cashCount.user.name || 'Front Desk Staff',
          date,
          total,
          isCashCounted
        )
      }
    } catch (emailError) {
      console.error('Error sending cash count email:', emailError)
      // Don't fail the request if email fails
    }

    return NextResponse.json(cashCount)
  } catch (error) {
    console.error('Error saving cash count:', error)
    return NextResponse.json(
      { error: 'Failed to save cash count', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
