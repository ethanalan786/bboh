import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Get all scheduled shifts
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const scheduledShifts = await prisma.scheduledShift.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      scheduledShifts
    })
  } catch (error) {
    console.error("Error fetching scheduled shifts:", error)
    return NextResponse.json(
      { error: "Failed to fetch scheduled shifts", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// POST - Create a new scheduled shift
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { userId, shiftName, startTime, endTime, daysOfWeek, effectiveFrom, effectiveTo } = body

    if (!userId || !startTime || !endTime || !daysOfWeek || !Array.isArray(daysOfWeek)) {
      return NextResponse.json(
        { error: 'Missing required fields: userId, startTime, endTime, daysOfWeek' },
        { status: 400 }
      )
    }

    // Deactivate existing shifts for this user
    await prisma.scheduledShift.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false }
    })

    const scheduledShift = await prisma.scheduledShift.create({
      data: {
        userId,
        shiftName: shiftName || 'Default Shift',
        startTime,
        endTime,
        daysOfWeek,
        effectiveFrom: effectiveFrom ? new Date(effectiveFrom) : new Date(),
        effectiveTo: effectiveTo ? new Date(effectiveTo) : null,
        isActive: true
      }
    })

    return NextResponse.json({
      message: 'Scheduled shift created successfully',
      scheduledShift
    })
  } catch (error) {
    console.error("Error creating scheduled shift:", error)
    return NextResponse.json(
      { error: "Failed to create scheduled shift", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// PATCH - Update a scheduled shift
export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { shiftId, ...updateData } = body

    if (!shiftId) {
      return NextResponse.json({ error: 'Shift ID is required' }, { status: 400 })
    }

    const scheduledShift = await prisma.scheduledShift.update({
      where: { id: shiftId },
      data: {
        ...updateData,
        effectiveFrom: updateData.effectiveFrom ? new Date(updateData.effectiveFrom) : undefined,
        effectiveTo: updateData.effectiveTo ? new Date(updateData.effectiveTo) : undefined
      }
    })

    return NextResponse.json({
      message: 'Scheduled shift updated successfully',
      scheduledShift
    })
  } catch (error) {
    console.error("Error updating scheduled shift:", error)
    return NextResponse.json(
      { error: "Failed to update scheduled shift", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}

// DELETE - Delete a scheduled shift
export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const shiftId = searchParams.get("shiftId")

    if (!shiftId) {
      return NextResponse.json({ error: 'Shift ID is required' }, { status: 400 })
    }

    await prisma.scheduledShift.delete({
      where: { id: shiftId }
    })

    return NextResponse.json({
      message: 'Scheduled shift deleted successfully'
    })
  } catch (error) {
    console.error("Error deleting scheduled shift:", error)
    return NextResponse.json(
      { error: "Failed to delete scheduled shift", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
