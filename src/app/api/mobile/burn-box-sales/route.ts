import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    console.log('Burn box sales API Key check:', { hasKey: !!apiKey, envKey: !!mobileApiKey, keyMatch: apiKey === mobileApiKey });

    if (!apiKey || apiKey !== mobileApiKey) {
      console.error('Unauthorized: API key missing or invalid');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get days parameter for filtering
    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get('days');
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    console.log('Fetching burn box sales for days:', days);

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

    console.log('Found', sales.length, 'burn box sales');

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
