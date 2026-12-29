import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// PUT /api/mobile/member-profile/[id] - Update member profile
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  // Verify JWT token and get user ID
  const userId = verifyMobileToken(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    // Verify the member belongs to the user
    const member = await prisma.member.findFirst({
      where: {
        id,
        userId
      }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found or unauthorized' }, { status: 404 });
    }

    // Update member profile
    const updatedMember = await prisma.member.update({
      where: { id },
      data: {
        cellPhone: body.cellPhone,
        workPhone: body.workPhone,
        trainerName: body.trainerName,
        occupation: body.occupation,
        organization: body.organization,
        emergencyContactName: body.emergencyContactName,
        emergencyContactRelationship: body.emergencyContactRelationship,
        emergencyContactPhone: body.emergencyContactPhone,
        emergencyContactEmail: body.emergencyContactEmail,
        medicalConditions: body.medicalConditions
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      member: updatedMember
    });
  } catch (error) {
    console.error('Error updating member profile:', error);
    return NextResponse.json({ error: 'Failed to update member profile' }, { status: 500 });
  }
}
