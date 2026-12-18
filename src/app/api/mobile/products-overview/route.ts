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

    // Get all products with category
    const allProducts = await prisma.product.findMany({
      include: {
        category: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Calculate stats
    const totalProducts = allProducts.length;
    const totalStockValue = allProducts.reduce((sum, p) => {
      const price = p.sellingPrice || 0;
      return sum + (price * p.stock);
    }, 0);

    const totalCostValue = allProducts.reduce((sum, p) => {
      const cost = p.costPrice || 0;
      return sum + (cost * p.stock);
    }, 0);

    const totalProfitValue = allProducts.reduce((sum, p) => {
      const price = p.sellingPrice || 0;
      const cost = p.costPrice || 0;
      return sum + ((price - cost) * p.stock);
    }, 0);

    // Fetch settings to get low stock threshold
    const settings = await (prisma as any).settings.findFirst();
    const lowStockThreshold = settings?.lowStockThreshold || 10;
    const lowStockItems = allProducts.filter(p => p.stock < lowStockThreshold).length;

    // Get total sales for current month
    let totalSales = 0;
    try {
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const sales = await prisma.sale.findMany({
        where: {
          saleDate: { gte: firstDayOfMonth } as any,
          paymentMethodId: { not: null } as any
        }
      }) as any[];
      totalSales = sales.reduce((sum, s) => sum + (s.totalPrice || 0), 0);
    } catch (error) {
      console.error("Error fetching sales data:", error);
    }

    // Get sales data for all products (needed for top 5 details)
    const allSales = await prisma.sale.findMany({
      where: {
        paymentMethodId: { not: null } as any,
      },
    }) as any[];

    // Group sales by product ID
    const salesByProduct = new Map<string, { soldQty: number; soldAmount: number; returned: number }>();
    allSales.forEach((sale) => {
      const productId = sale.productId;
      const quantity = sale.quantity || 0;
      const returnedQuantity = sale.returnedQuantity || 0;
      const totalPrice = sale.totalPrice || 0;

      if (!salesByProduct.has(productId)) {
        salesByProduct.set(productId, { soldQty: 0, soldAmount: 0, returned: 0 });
      }
      const stats = salesByProduct.get(productId)!;
      stats.soldQty += quantity;
      stats.soldAmount += totalPrice;
      stats.returned += returnedQuantity;
    });

    // Transform products to mobile format with full details for top 5
    const top5Ids = allProducts.slice(0, 5).map(p => p.id);
    const mobileProducts = allProducts.map((p: any) => {
      const costPrice = p.costPrice || 0;
      const sellingPrice = p.sellingPrice || 0;
      const profitPerUnit = sellingPrice - costPrice;
      const profitMargin = sellingPrice > 0 ? (profitPerUnit / sellingPrice) * 100 : 0;

      // Map category name to expected category type
      let category: 'Burn Box' | 'Apparel' | 'Drinks' = 'Burn Box';
      const categoryName = p.category?.name?.toUpperCase() || '';
      if (categoryName.includes('APPAREL') || categoryName.includes('SHIRT') || categoryName.includes('HOODIE')) {
        category = 'Apparel';
      } else if (categoryName.includes('DRINK') || categoryName.includes('BEVERAGE')) {
        category = 'Drinks';
      }

      const isTop5 = top5Ids.includes(p.id);
      const salesStats = salesByProduct.get(p.id) || { soldQty: 0, soldAmount: 0, returned: 0 };

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        subtitle: p.variant || p.category?.name || null,
        price: sellingPrice,
        stock: p.stock,
        color: p.color || null,
        category,
        // Include full details for top 5 products
        ...(isTop5 && {
          cost: costPrice,
          soldQty: salesStats.soldQty,
          soldAmount: salesStats.soldAmount,
          returned: salesStats.returned,
        }),
      };
    });

    return NextResponse.json({
      stockValue: totalStockValue,
      productCount: totalProducts,
      cost: totalCostValue,
      profit: totalProfitValue,
      lowStock: lowStockItems,
      month: totalSales,
      products: mobileProducts,
    });
  } catch (error) {
    console.error('Mobile products overview error:', error);
    return NextResponse.json(
      { message: 'Server error fetching products overview data' },
      { status: 500 }
    );
  }
}
