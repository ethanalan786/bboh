import { prisma } from '@/lib/prisma';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get days parameter for filtering
    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get('days');
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    // Calculate date filter
    const filterDate = new Date();
    filterDate.setDate(filterDate.getDate() - days);

    // Fetch Burn Box sales using Prisma
    const sales = await prisma.burnBoxSale.findMany({
      where: {
        saleDate: {
          gte: filterDate
        }
      },
      orderBy: {
        saleDate: 'desc'
      },
      take: 100
    });

    // Transform sales data
    const transformedSales = sales.map((sale) => {
      return {
        id: sale.id,
        productName: sale.recipeName,
        date: sale.saleDate.toISOString(),
        qty: sale.quantity,
        total: sale.totalPrice,
        profit: sale.profit,
        color: null,
      };
    });

    // Calculate statistics
    const totalRevenue = transformedSales.reduce((sum: number, s: any) => sum + (typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0')), 0);
    const salesCount = transformedSales.length;
    const totalProfit = transformedSales.reduce((sum: number, s: any) => sum + (typeof s.profit === 'number' ? s.profit : parseFloat(String(s.profit) || '0')), 0);
    const margin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    // Calculate today's revenue
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRevenue = transformedSales
      .filter((s: any) => {
        const saleDate = new Date(s.date);
        return saleDate >= today && saleDate < new Date(today.getTime() + 24 * 60 * 60 * 1000);
      })
      .reduce((sum: number, s: any) => sum + (typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0')), 0);

    // Find top seller
    const salesByProduct = transformedSales.reduce((acc: Record<string, number>, s: any) => {
      acc[s.productName] = (acc[s.productName] || 0) + (typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0'));
      return acc;
    }, {});
    const topSeller = Object.entries(salesByProduct).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    return NextResponse.json({
      totalRevenue,
      salesCount,
      profit: totalProfit,
      margin,
      today: todayRevenue,
      topSeller,
      sales: transformedSales,
    });
  } catch (error) {
    console.error('Mobile burn box sales error:', error);
    return NextResponse.json(
      { message: 'Server error fetching burn box sales data' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('[Create Burn Box Sale] API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('[Create Burn Box Sale] Unauthorized');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Support both old single-item format and new cart-based format
    const isCartFormat = body.items && Array.isArray(body.items);

    if (isCartFormat) {
      // New cart-based format (multiple items, customer, payment method, tax)
      return await createCartSale(body);
    } else {
      // Legacy single-item format (for backward compatibility)
      return await createSingleItemSale(body);
    }
  } catch (error) {
    console.error('[Create Burn Box Sale] Error:', error);
    console.error('[Create Burn Box Sale] Error stack:', error instanceof Error ? error.stack : 'No stack');
    return NextResponse.json(
      { message: 'Server error creating burn box sale', error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

async function createSingleItemSale(body: any) {
  const { recipeId, quantity, unitPrice, cost, discountPercent } = body;

  console.log('[Create Burn Box Sale] Single-item Request:', { recipeId, quantity, unitPrice, cost, discountPercent });

  if (!recipeId) {
    return NextResponse.json({ error: 'Product ID is required' }, { status: 400 });
  }

  if (!quantity || quantity <= 0) {
    return NextResponse.json({ error: 'Quantity must be greater than 0' }, { status: 400 });
  }

  if (!unitPrice || unitPrice <= 0) {
    return NextResponse.json({ error: 'Unit price must be greater than 0' }, { status: 400 });
  }

  if (cost === undefined || cost === null || cost < 0) {
    return NextResponse.json({ error: 'Cost must be a non-negative number' }, { status: 400 });
  }

  if (discountPercent !== undefined && (discountPercent < 0 || discountPercent > 100)) {
    return NextResponse.json({ error: 'Discount must be between 0 and 100' }, { status: 400 });
  }

  // Find the product
  const product = await prisma.product.findUnique({
    where: { id: recipeId },
  });

  console.log('[Create Burn Box Sale] Product found:', !!product);

  if (!product) {
    console.error('[Create Burn Box Sale] Product not found:', recipeId);
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  console.log('[Create Burn Box Sale] Product:', JSON.stringify(product, null, 2));

  // Get a default admin user for mobile sales
  const defaultUser = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    select: { id: true, name: true }
  });

  if (!defaultUser) {
    console.error('[Create Burn Box Sale] No admin user found');
    return NextResponse.json({ error: 'System configuration error: no admin user' }, { status: 500 });
  }

  // Calculate values
  const baseTotal = quantity * unitPrice;
  const discountAmount = baseTotal * ((discountPercent || 0) / 100);
  const totalPrice = baseTotal - discountAmount;
  const totalCost = quantity * cost;
  const profit = totalPrice - totalCost;
  const profitMargin = totalPrice > 0 ? (profit / totalPrice) * 100 : 0;

  console.log('[Create Burn Box Sale] Calculated values:', { baseTotal, discountAmount, totalPrice, totalCost, profit, profitMargin });

  console.log('[Create Burn Box Sale] Creating sale...');

  // Create the burn box sale
  const newSale = await prisma.burnBoxSale.create({
    data: {
      recipeId: product.id,
      recipeName: product.name,
      recipeSku: product.sku,
      quantity,
      unitPrice,
      totalPrice,
      ingredientCost: totalCost,
      profit,
      profitMargin,
      discountPercent: discountPercent || 0,
      ingredientsDeducted: [], // Empty array for product sales (no ingredients to deduct)
      saleDate: new Date(),
      userId: defaultUser.id,
      userName: defaultUser.name || 'Mobile App',
      customerId: null,
      customerName: null,
      paymentMethodId: null,
      paymentMethod: null,
      notes: null,
    },
  });

  console.log('[Create Burn Box Sale] Created successfully:', JSON.stringify(newSale, null, 2));

  return NextResponse.json({
    success: true,
    sale: {
      id: newSale.id,
      productName: newSale.recipeName,
      quantity: newSale.quantity,
      unitPrice: newSale.unitPrice,
      totalPrice: newSale.totalPrice,
      profit: newSale.profit,
      profitMargin: newSale.profitMargin,
    },
  });
}

async function createCartSale(body: any) {
  const { items, paymentMethodId, customerId, discountPercentage = 0, subtotal, discountAmount, taxAmount, totalAmount } = body;

  console.log('[Create Burn Box Sale] Cart Request:', { items, paymentMethodId, customerId, discountPercentage, subtotal, discountAmount, taxAmount, totalAmount });

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'Invalid items data' }, { status: 400 });
  }

  // Validate customerId if provided
  if (customerId) {
    const customer = await prisma.user.findUnique({
      where: { id: customerId }
    });
    if (!customer) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }
  }

  // Validate payment method if provided
  if (paymentMethodId) {
    const paymentMethod = await prisma.paymentMethod.findUnique({
      where: { id: paymentMethodId }
    });

    if (!paymentMethod) {
      return NextResponse.json({ error: 'Payment method not found' }, { status: 404 });
    }

    if (!paymentMethod.isActive) {
      return NextResponse.json({ error: 'Payment method is not active' }, { status: 400 });
    }
  }

  // Get a default admin user for mobile sales
  const defaultUser = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    select: { id: true, name: true }
  });

  if (!defaultUser) {
    console.error('[Create Burn Box Sale] No admin user found');
    return NextResponse.json({ error: 'System configuration error: no admin user' }, { status: 500 });
  }

  // Generate a unique order ID for this transaction
  const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  // Create burn box sale records for each item
  const sales = [];

  for (const item of items) {
    // Get product details
    const product = await prisma.product.findUnique({
      where: { id: item.productId }
    });

    if (!product) {
      console.error('[Create Burn Box Sale] Product not found:', item.productId);
      return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 404 });
    }

    const quantity = item.quantity || 1;
    const unitPrice = item.unitPrice || product.sellingPrice || 0;
    const costPrice = product.costPrice || 0;

    // Calculate values
    const baseTotal = quantity * unitPrice;
    const itemDiscountAmount = baseTotal * (discountPercentage / 100);
    const itemTotalPrice = baseTotal - itemDiscountAmount;
    const totalCost = quantity * costPrice;
    const profit = itemTotalPrice - totalCost;
    const profitMargin = itemTotalPrice > 0 ? (profit / itemTotalPrice) * 100 : 0;

    // Create the burn box sale
    const newSale = await prisma.burnBoxSale.create({
      data: {
        recipeId: product.id,
        recipeName: product.name,
        recipeSku: product.sku,
        quantity,
        unitPrice,
        totalPrice: itemTotalPrice,
        ingredientCost: totalCost,
        profit,
        profitMargin,
        discountPercent: discountPercentage,
        ingredientsDeducted: [], // Empty array for product sales (no ingredients to deduct)
        saleDate: new Date(),
        userId: defaultUser.id,
        userName: defaultUser.name || 'Mobile App',
        customerId: customerId || null,
        customerName: customerId ? (await prisma.user.findUnique({ where: { id: customerId }, select: { name: true } }))?.name || null : null,
        paymentMethodId: paymentMethodId || null,
        paymentMethod: paymentMethodId ? (await prisma.paymentMethod.findUnique({ where: { id: paymentMethodId }, select: { name: true } }))?.name || null : null,
        notes: `Order ID: ${orderId}`,
      },
    });

    sales.push({
      id: newSale.id,
      productName: newSale.recipeName,
      quantity: newSale.quantity,
      unitPrice: newSale.unitPrice,
      totalPrice: newSale.totalPrice,
      profit: newSale.profit,
      profitMargin: newSale.profitMargin,
    });
  }

  console.log('[Create Burn Box Sale] Cart sales created successfully:', sales.length);

  return NextResponse.json({
    success: true,
    orderId,
    sales,
    subtotal,
    discountAmount,
    taxAmount,
    totalAmount,
  });
}
