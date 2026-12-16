import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey } from '@/lib/mobile-auth';
import { sendEmployeeInviteEmail } from '@/lib/email';
import crypto from 'crypto';

// Helper function to generate a random token
function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

// POST - Send employee invite (mobile API)
export async function POST(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { email, role, name } = body;

    if (!email) {
      return NextResponse.json({ message: 'Email is required' }, { status: 400 });
    }

    // Validate role if provided
    const validRoles = ['ADMIN', 'FRONT_DESK', 'INVENTORY', 'CUSTOMER'];
    if (role && !validRoles.includes(role)) {
      return NextResponse.json(
        { message: 'Invalid role. Must be one of: ADMIN, FRONT_DESK, INVENTORY, CUSTOMER' },
        { status: 400 }
      );
    }

    // Default role to FRONT_DESK if not provided
    const userRole = role || 'FRONT_DESK';

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json(
        { message: 'A user with this email already exists' },
        { status: 400 }
      );
    }

    // Check if there's already an invite for this email
    const existingInvite = await prisma.employeeInvite.findUnique({
      where: { email }
    });

    if (existingInvite) {
      // Delete old invite (regardless of status) before creating a new one
      await prisma.employeeInvite.delete({
        where: { id: existingInvite.id }
      });
    }

    // Find an admin user to use as the inviter (required by schema)
    const adminUser = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });

    if (!adminUser) {
      return NextResponse.json(
        { message: 'No admin user found to send the invite. Please create an admin user first.' },
        { status: 400 }
      );
    }

    // Generate invite token
    const token = generateToken();

    // Set expiry to 5 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 5);

    // Create employee invite
    const invite = await prisma.employeeInvite.create({
      data: {
        email,
        token,
        invitedBy: adminUser.id,
        role: userRole,
        name: name || null,
        status: 'PENDING',
        expiresAt
      }
    });

    // Generate invite link
    const inviteLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/employee-setup?token=${token}`;

    // Send email with invite link
    try {
      await sendEmployeeInviteEmail(email, inviteLink, adminUser.name || 'Operations Hub', userRole, name || undefined);
    } catch (emailError) {
      console.error('Failed to send invite email:', emailError);
      // Continue with the response even if email fails - invite is still created
    }

    return NextResponse.json({
      message: 'Employee invite sent successfully',
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        expiresAt: invite.expiresAt
      }
    });
  } catch (error) {
    console.error("Error sending employee invite:", error);
    return NextResponse.json(
      { message: "Failed to send employee invite", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}

// GET - List all employee invites (mobile API)
export async function GET(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const where: any = {};
    if (status) {
      where.status = status;
    }

    const invites = await prisma.employeeInvite.findMany({
      where,
      include: {
        invitedByUser: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ invites });
  } catch (error) {
    console.error("Error fetching employee invites:", error);
    return NextResponse.json(
      { message: "Failed to fetch employee invites", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
