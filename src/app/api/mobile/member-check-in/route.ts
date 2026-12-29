import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-check-in - Get current member's check-in status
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
    const member = await prisma.member.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Find active check-in
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      },
      orderBy: {
        checkInTime: 'desc'
      }
    });

    return NextResponse.json({
      checkedIn: !!activeCheckIn,
      checkIn: activeCheckIn ? {
        id: activeCheckIn.id,
        checkInTime: activeCheckIn.checkInTime.toISOString(),
        checkOutTime: activeCheckIn.checkOutTime?.toISOString() || null,
        location: activeCheckIn.location
      } : null
    });
  } catch (error) {
    console.error('Error fetching check-in status:', error);
    return NextResponse.json({ error: 'Failed to fetch check-in status' }, { status: 500 });
  }
}

// POST /api/mobile/member-check-in - Check in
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
    const body = await req.json();
    const { location } = body;

    if (!location) {
      return NextResponse.json({ error: 'Location is required' }, { status: 400 });
    }

    // Find member record for the user
    const member = await prisma.member.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Check if already checked in
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      }
    });

    if (activeCheckIn) {
      return NextResponse.json({ error: 'Already checked in' }, { status: 400 });
    }

    // Create check-in
    const checkIn = await prisma.checkIn.create({
      data: {
        memberId: member.id,
        location
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Checked in successfully',
      checkIn: {
        id: checkIn.id,
        checkInTime: checkIn.checkInTime.toISOString(),
        checkOutTime: checkIn.checkOutTime?.toISOString() || null,
        location: checkIn.location
      }
    });
  } catch (error) {
    console.error('Error checking in:', error);
    return NextResponse.json({ error: 'Failed to check in' }, { status: 500 });
  }
}

// PUT /api/mobile/member-check-in - Check out
export async function PUT(req: NextRequest) {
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
    const member = await prisma.member.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Find active check-in
    const activeCheckIn = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkOutTime: null
      }
    });

    if (!activeCheckIn) {
      return NextResponse.json({ error: 'No active check-in found' }, { status: 400 });
    }

    // Update check-out time
    const checkIn = await prisma.checkIn.update({
      where: { id: activeCheckIn.id },
      data: {
        checkOutTime: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Checked out successfully',
      checkIn: {
        id: checkIn.id,
        checkInTime: checkIn.checkInTime.toISOString(),
        checkOutTime: checkIn.checkOutTime?.toISOString() || null,
        location: checkIn.location
      }
    });
  } catch (error) {
    console.error('Error checking out:', error);
    return NextResponse.json({ error: 'Failed to check out' }, { status: 500 });
  }
}
