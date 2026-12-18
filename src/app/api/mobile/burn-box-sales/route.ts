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

    // Fetch Burn Box sales
    const salesResults = await prisma.$runCommandRaw({
      find: 'BurnBoxSale',
      filter: {},
      sort: { saleDate: -1 },
      limit: 100
    }) as any;

    const sales = salesResults.cursor?.firstBatch || [];

    // Transform sales data
    const transformedSales = sales.map((sale: any) => {
      const id = sale._id?.$oid || sale._id;
      const totalPrice = sale.totalPrice || 0;
      const profit = sale.profit || 0;
      const quantity = sale.quantity || 0;

      return {
        id,
        productName: sale.recipeName,
        date: sale.saleDate?.$date ? new Date(sale.saleDate.$date).toISOString() : new Date().toISOString(),
        qty: quantity,
        total: totalPrice,
        profit,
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
      .filter((s: any) => new Date(s.date) >= today)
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
