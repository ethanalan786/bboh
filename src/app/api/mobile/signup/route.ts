import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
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
    const { email, password, name, phone, address, city, state, zipCode } = body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json({ message: 'User already exists with this email' }, { status: 400 });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone,
        address,
        city,
        state,
        zipCode,
        role: 'CUSTOMER'
      }
    });

    // Generate token
    const token = generateToken(user.id);

    return NextResponse.json({
      message: 'User created successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    }, { status: 201 });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ message: 'Server error during signup' }, { status: 500 });
  }
}
