import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey } from '@/lib/mobile-auth';

export async function POST(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { email } = body;

    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    // For now, just return a message that email was found
    // In production, you would send a reset email with a token
    return NextResponse.json({
      message: 'If a user exists with this email, a password reset link will be sent',
      // For demo purposes, include the user info
      demoMode: true,
      userId: user.id
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ message: 'Server error' }, { status: 500 });
  }
}
