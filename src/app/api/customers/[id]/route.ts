import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Members should be updated through the /api/members/[id] endpoint
  return NextResponse.json(
    { error: 'Use /api/members/[id] to update members' },
    { status: 400 }
  )
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Members should be deleted through the /api/members/[id] endpoint
  return NextResponse.json(
    { error: 'Use /api/members/[id] to delete members' },
    { status: 400 }
  )
}