import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey, verifyMobileToken } from '@/lib/mobile-auth';

// GET /api/mobile/member-smoothie-orders - Get member's smoothie orders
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

    // Get smoothie orders
    const orders = await prisma.smoothieOrder.findMany({
      where: { memberId: member.id },
      orderBy: {
        orderDate: 'desc'
      },
      take: 50,
      include: {
        recipe: {
          select: {
            name: true
          }
        }
      }
    });

    return NextResponse.json(orders.map(order => ({
      id: order.id,
      recipeName: order.recipe.name,
      quantity: order.quantity,
      price: order.price,
      orderDate: order.orderDate.toISOString(),
      status: order.status,
      notes: order.notes
    })));
  } catch (error) {
    console.error('Error fetching smoothie orders:', error);
    return NextResponse.json({ error: 'Failed to fetch smoothie orders' }, { status: 500 });
  }
}

// POST /api/mobile/member-smoothie-orders - Create smoothie order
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
    const { recipeId, recipeName, quantity, price, notes } = body;

    if (!recipeId || !quantity || !price) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Find member record for the user
    const member = await prisma.member.findFirst({
      where: { userId },
      select: { id: true }
    });

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    // Create smoothie order
    const order = await prisma.smoothieOrder.create({
      data: {
        memberId: member.id,
        recipeId,
        quantity,
        price,
        notes: notes || null,
        status: 'PENDING'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Order placed successfully',
      order: {
        id: order.id,
        recipeName,
        quantity: order.quantity,
        price: order.price,
        orderDate: order.orderDate.toISOString(),
        status: order.status,
        notes: order.notes
      }
    });
  } catch (error) {
    console.error('Error creating smoothie order:', error);
    return NextResponse.json({ error: 'Failed to create smoothie order' }, { status: 500 });
  }
}
