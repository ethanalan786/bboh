import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey } from '@/lib/mobile-auth';

// GET - List all users (mobile API)
export async function GET(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role');

    const where: any = {};
    if (role) {
      // Validate role against allowed values
      const validRoles = ['ADMIN', 'FRONT_DESK', 'INVENTORY', 'MEMBER'];
      if (!validRoles.includes(role)) {
        return NextResponse.json(
          { message: 'Invalid role. Must be one of: ADMIN, FRONT_DESK, INVENTORY, MEMBER' },
          { status: 400 }
        );
      }
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' }
    });

    // Format status based on isActive
    const formattedUsers = users.map(user => ({
      id: user.id,
      name: user.name || user.email,
      email: user.email,
      role: user.role,
      status: user.isActive ? 'Active' : 'Inactive',
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { message: "Failed to fetch users", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
