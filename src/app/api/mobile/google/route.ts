import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey } from '@/lib/mobile-auth';

// Generate JWT Token
const generateToken = (userId: string) => {
  const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

export async function POST(req: NextRequest) {
  // Validate API key first
  const authError = validateMobileApiKey(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { idToken } = body;

    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
    if (!GOOGLE_CLIENT_ID) {
      return NextResponse.json({ message: 'Google client ID not configured' }, { status: 500 });
    }

    const client = new OAuth2Client(GOOGLE_CLIENT_ID);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload) {
      return NextResponse.json({ message: 'Invalid Google token' }, { status: 400 });
    }

    const { email, name, picture, sub: googleId } = payload;

    if (!email) {
      return NextResponse.json({ message: 'Invalid Google token: missing email' }, { status: 400 });
    }

    // Check if user exists with this email
    let user = await prisma.user.findUnique({
      where: { email }
    });

    if (user) {
      // If user exists but doesn't have googleId, update it
      if (!user.googleId) {
        user = await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId,
            image: user.image || picture
          }
        });
      }
    } else {
      // Create new user with Google info
      user = await prisma.user.create({
        data: {
          email,
          name: name || email.split('@')[0],
          image: picture,
          googleId,
          role: 'CUSTOMER'
        }
      });
    }

    // Generate token
    const token = generateToken(user.id);

    return NextResponse.json({
      message: 'Google sign in successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        image: user.image
      }
    });
  } catch (error) {
    console.error('Google sign in error:', error);
    return NextResponse.json({ message: 'Google authentication failed' }, { status: 500 });
  }
}
