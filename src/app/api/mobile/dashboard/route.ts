import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

// Format number with commas
const formatNumber = (num: number): string => {
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

// Format as currency
const formatCurrency = (num: number): string => {
  return `$${formatNumber(num)}`;
};

export async function GET(request: NextRequest) {
  try {
    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const days = parseInt(searchParams.get('days') || '30');

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days);

    // Get sales within the date range
    const sales = await prisma.sale.findMany({
      where: {
        saleDate: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        product: true,
      },
    });

    // Calculate earnings (total revenue)
    const earnings = sales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);

    // Calculate profit
    const profit = sales.reduce((sum, sale) => {
      const product = sale.product;
      if (product) {
        const cost = product.costPrice * sale.quantity;
        const revenue = sale.totalAmount || 0;
        return sum + (revenue - cost);
      }
      return sum;
    }, 0);

    // Calculate expense (cost of goods sold)
    const expense = sales.reduce((sum, sale) => {
      const product = sale.product;
      if (product) {
        return sum + (product.costPrice * sale.quantity);
      }
      return sum;
    }, 0);

    // Calculate change vs previous period
    const prevStartDate = new Date(startDate);
    prevStartDate.setDate(startDate.getDate() - days);
    const prevEndDate = new Date(startDate);

    const prevSales = await prisma.sale.findMany({
      where: {
        saleDate: {
          gte: prevStartDate,
          lt: prevEndDate,
        },
      },
    });

    const prevEarnings = prevSales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
    const change = prevEarnings > 0 ? ((earnings - prevEarnings) / prevEarnings) * 100 : 0;

    // Get daily data for the chart (last 7 days)
    const dailyData = [];
    for (let i = 6; i >= 0; i--) {
      const dayDate = new Date();
      dayDate.setDate(dayDate.getDate() - i);
      const dayStart = new Date(dayDate.setHours(0, 0, 0, 0));
      const dayEnd = new Date(dayDate.setHours(23, 59, 59, 999));

      const daySales = await prisma.sale.findMany({
        where: {
          saleDate: {
            gte: dayStart,
            lte: dayEnd,
          },
        },
      });

      const dayEarnings = daySales.reduce((sum, sale) => sum + (sale.totalAmount || 0), 0);
      const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
      dailyData.push({
        day: dayLabels[dayDate.getDay()],
        value: Math.round(dayEarnings / 10) // Scale down for chart
      });
    }

    // Get orders by business (using products to determine business)
    const burnBoxSales = sales.filter(s => s.product?.name?.toLowerCase().includes('burn')).length;
    const apparelSales = sales.filter(s => s.product?.name?.toLowerCase().includes('apparel') || s.product?.name?.toLowerCase().includes('shirt') || s.product?.name?.toLowerCase().includes('hoodie')).length;

    // Get latest sales (orders)
    const latestSales = await prisma.sale.findMany({
      where: {
        saleDate: {
          gte: startDate,
        },
      },
      include: {
        product: true,
        customer: true,
      },
      orderBy: {
        saleDate: 'desc',
      },
      take: 5,
    });

    const formattedLatestOrders = latestSales.map(sale => ({
      id: sale.id,
      name: sale.product?.name || 'Unknown Product',
      date: new Date(sale.saleDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      price: formatCurrency(sale.unitPrice || 0),
      qty: sale.quantity,
      color: sale.product?.color || '#EE8A3C'
    }));

    // Find popular product
    const productCounts: Record<string, number> = {};
    sales.forEach(sale => {
      const key = sale.product?.name || 'Unknown';
      productCounts[key] = (productCounts[key] || 0) + sale.quantity;
    });

    let popularProduct = null;
    let maxCount = 0;
    for (const [product, count] of Object.entries(productCounts)) {
      if (count > maxCount) {
        maxCount = count;
        popularProduct = product;
      }
    }

    // Calculate average order value
    const averageOrder = sales.length > 0 ? earnings / sales.length : 0;

    return NextResponse.json({
      earnings: formatCurrency(earnings),
      change: `${Math.round(change * 10) / 10}%`,
      week: dailyData,
      orders: sales.length.toLocaleString(),
      profit: formatCurrency(profit),
      expense: formatCurrency(expense),
      averageOrder: formatCurrency(averageOrder),
      shops: [
        { name: 'BurnBox', orders: burnBoxSales.toLocaleString(), color: '#EE8A3C' },
        { name: 'Apparel', orders: apparelSales.toLocaleString(), color: '#668E2C' }
      ],
      latestOrders: formattedLatestOrders,
      popularProduct
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { message: 'Server error fetching dashboard data' },
      { status: 500 }
    );
  }
}
