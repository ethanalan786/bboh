import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

export async function POST(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  // Verify JWT token and get user ID
  const userId = verifyMobileToken(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Verify user is admin
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();

    // Extract form fields
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;
    const email = formData.get('email') as string;
    const membershipType = formData.get('membershipType') as string;
    const portalAccess = formData.get('portalAccess') === 'true';

    // Optional fields
    const dateOfBirth = formData.get('dateOfBirth') as string | null;
    const gender = formData.get('gender') as string | null;
    const phone = formData.get('phone') as string | null;
    const address = formData.get('address') as string | null;
    const emergencyContactName = formData.get('emergencyContactName') as string | null;
    const emergencyContactPhone = formData.get('emergencyContactPhone') as string | null;
    const healthNotes = formData.get('healthNotes') as string | null;
    const occupation = formData.get('occupation') as string | null;
    const referralSource = formData.get('referralSource') as string | null;

    // Validate required fields
    if (!firstName || !lastName || !email || !membershipType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format' }, { status: 400 });
    }

    // Find the membership by type
    const membership = await prisma.membership.findFirst({
      where: {
        membershipType: membershipType as any,
        isActive: true
      }
    });

    if (!membership) {
      return NextResponse.json({ error: 'Membership type not found' }, { status: 404 });
    }

    // Calculate start and end dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + membership.durationDays);

    // Check if email already exists
    const existingMember = await prisma.member.findFirst({
      where: { email }
    });

    if (existingMember) {
      return NextResponse.json({ error: 'A member with this email already exists' }, { status: 409 });
    }

    // Create the member
    const member = await prisma.member.create({
      data: {
        membershipId: membership.id,
        startDate,
        endDate,
        isActive: true,
        hasPortalAccess: portalAccess,
        firstName,
        lastName,
        email,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        cellPhone: phone,
        street: address,
        emergencyContactName,
        emergencyContactPhone,
        medicalConditions: healthNotes,
        occupation,
        joiningDate: new Date(),
        // Photo handling - if provided, store the URL
        portraitPhoto: null, // TODO: Handle photo upload when ready
      }
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId,
        actionType: 'MEMBERSHIP_CREATED',
        entityType: 'Member',
        entityId: member.id,
        description: `Created new member: ${firstName} ${lastName} (${email}) with ${membershipType} membership`
      }
    });

    return NextResponse.json({
      success: true,
      member: {
        id: member.id,
        firstName: member.firstName,
        lastName: member.lastName,
        email: member.email,
        membership: {
          membershipType: membership.membershipType
        },
        startDate: member.startDate.toISOString(),
        endDate: member.endDate.toISOString()
      }
    });

  } catch (error) {
    console.error('Error creating member:', error);
    return NextResponse.json({ error: 'Failed to create member' }, { status: 500 });
  }
}
