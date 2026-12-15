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
            phone: true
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
