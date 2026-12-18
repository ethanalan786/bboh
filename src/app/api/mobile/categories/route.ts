import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const categories = await prisma.productCategory.findMany({
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
      })),
    });
  } catch (error) {
    console.error('Mobile categories error:', error);
    return NextResponse.json(
      { message: 'Server error fetching categories' },
      { status: 500 }
    );
  }
}
