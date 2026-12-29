import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-profile - Get current member's complete profile
export async function GET(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  // Verify JWT token and get user ID
  const userId = verifyMobileToken(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Find member record for the user
    let member = await prisma.member.findFirst({
      where: { userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        gender: true,
        keyFoBOrToken: true,
        portraitPhoto: true,
        email: true,
        cellPhone: true,
        workPhone: true,
        trainerName: true,
        joiningDate: true,
        occupation: true,
        organization: true,
        startDate: true,
        endDate: true,
        isActive: true,
        emergencyContactName: true,
        emergencyContactRelationship: true,
        emergencyContactPhone: true,
        emergencyContactEmail: true,
        medicalConditions: true,
        membership: {
          select: {
            id: true,
            membershipType: true,
            membershipSubtype: true,
            price: true,
            registrationFee: true,
            finalPrice: true,
            durationDays: true,
            isVIP: true,
            includesElectro: true,
            includesTrainerWaiver: true
          }
        },
        sourcePromotion: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        involvementType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        referredByMember: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        userId: true
      }
    });

    // If not found by userId, try by email (fallback for members without userId)
    if (!member) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true }
      });

      if (user?.email) {
        member = await prisma.member.findFirst({
          where: { email: user.email },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            keyFoBOrToken: true,
            portraitPhoto: true,
            email: true,
            cellPhone: true,
            workPhone: true,
            trainerName: true,
            joiningDate: true,
            occupation: true,
            organization: true,
            startDate: true,
            endDate: true,
            isActive: true,
            emergencyContactName: true,
            emergencyContactRelationship: true,
            emergencyContactPhone: true,
            emergencyContactEmail: true,
            medicalConditions: true,
            membership: {
              select: {
                id: true,
                membershipType: true,
                membershipSubtype: true,
                price: true,
                registrationFee: true,
                finalPrice: true,
                durationDays: true,
                isVIP: true,
                includesElectro: true,
                includesTrainerWaiver: true
              }
            },
            sourcePromotion: {
              select: {
                id: true,
                name: true,
                description: true
              }
            },
            involvementType: {
              select: {
                id: true,
                name: true,
                description: true
              }
            },
            referredByMember: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            },
            userId: true
          }
        });

        // If found by email, update the member to set the userId for future lookups
        if (member) {
          await prisma.member.update({
            where: { id: member.id },
            data: { userId }
          });
        }
      }
    }

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    return NextResponse.json(member);
  } catch (error) {
    console.error('Error fetching member profile:', error);
    return NextResponse.json({ error: 'Failed to fetch member profile' }, { status: 500 });
  }
}
