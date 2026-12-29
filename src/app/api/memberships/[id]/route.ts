import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'
import { AuditAction } from '@prisma/client'

// GET /api/memberships/[id] - Get a single membership
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || !['ADMIN', 'FRONT_DESK', 'INVENTORY'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const membership = await prisma.membership.findUnique({
      where: { id },
      include: {
        members: true
      }
    })

    if (!membership) {
      return NextResponse.json({ error: 'Membership not found' }, { status: 404 })
    }

    return NextResponse.json(membership)
  } catch (error) {
    console.error('Error fetching membership:', error)
    return NextResponse.json({ error: 'Failed to fetch membership' }, { status: 500 })
  }
}

// PUT /api/memberships/[id] - Update a membership
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || !['ADMIN', 'FRONT_DESK'].includes(session.user.role as string)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { notes, isActive } = body

    // Get previous state for audit log
    const previousMembership = await prisma.membership.findUnique({
      where: { id }
    })

    const membership = await prisma.membership.update({
      where: { id },
      data: {
        ...(notes !== undefined && { notes }),
        ...(isActive !== undefined && { isActive })
      }
    })

    // Create audit log
    await createAuditLog({
      userId: session.user.id,
      actionType: AuditAction.MEMBERSHIP_UPDATED,
      entityType: 'Membership',
      entityId: id,
      description: `Membership updated: ${membership.membershipType}`,
      previousValue: JSON.stringify({ notes: previousMembership?.notes, isActive: previousMembership?.isActive }),
      newValue: JSON.stringify({ notes, isActive })
    })

    return NextResponse.json(membership)
  } catch (error) {
    console.error('Error updating membership:', error)
    return NextResponse.json({ error: 'Failed to update membership' }, { status: 500 })
  }
}

// DELETE /api/memberships/[id] - Delete a membership
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    const { id } = await params

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if membership has active members
    const memberCount = await prisma.member.count({
      where: { membershipId: id, isActive: true }
    })

    if (memberCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete membership with active members' },
        { status: 400 }
      )
    }

    await prisma.membership.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting membership:', error)
    return NextResponse.json({ error: 'Failed to delete membership' }, { status: 500 })
  }
}
