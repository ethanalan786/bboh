import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET - Check if email already exists
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')

    if (!email) {
      return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 })
    }

    // Check in User collection
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    // Check in Member collection
    const existingMember = await prisma.member.findFirst({
      where: { email }
    })

    // Only block if:
    // 1. User exists with staff role (ADMIN or FRONT_DESK), OR
    // 2. Member already exists (they're already a member)
    // Allow if User has no role or is INVENTORY (these are for member records)
    const isStaffUser = existingUser && (existingUser.role === 'ADMIN' || existingUser.role === 'FRONT_DESK')
    const isMemberUser = existingUser && !existingUser.role && !existingMember

    return NextResponse.json({
      exists: !!(isStaffUser || existingMember),
      userType: isStaffUser ? 'staff' : existingMember ? 'member' : null,
      isMemberUser
    })
  } catch (error) {
    console.error("Error checking email:", error)
    return NextResponse.json(
      { error: "Failed to check email", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
