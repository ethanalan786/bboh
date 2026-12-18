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

    // Get the Apparel and Burn Box categories
    const apparelCategory = await prisma.productCategory.findFirst({
      where: {
        name: {
          contains: 'apparel',
          mode: 'insensitive'
        }
      }
    });

    const burnBoxCategory = await prisma.productCategory.findFirst({
      where: {
        name: {
          contains: 'burn box',
          mode: 'insensitive'
        }
      }
    });

    if (!apparelCategory && !burnBoxCategory) {
      return NextResponse.json({
        totalRevenue: 0,
        orders: 0,
        profit: 0,
        averageOrder: 0,
        products: 0,
        discount: 0,
        sales: []
      });
    }

    const validCategoryIds = [
      ...(apparelCategory ? [apparelCategory.id] : []),
      ...(burnBoxCategory ? [burnBoxCategory.id] : []),
    ];

    // Use raw MongoDB to fetch sales for apparel products
    const salesResults = await prisma.$runCommandRaw({
      find: 'Sale',
      filter: {},
      sort: { saleDate: -1 },
      limit: 100
    }) as any;

    const sales = salesResults.cursor?.firstBatch || [];

    // Transform and filter apparel sales
    const apparelSales = await Promise.all(
      sales.map(async (sale: any) => {
        const productId = typeof sale.productId === 'object' && sale.productId?.$oid 
          ? sale.productId.$oid 
          : sale.productId;
        
        const userId = typeof sale.userId === 'object' && sale.userId?.$oid 
          ? sale.userId.$oid 
          : sale.userId;

        const customerId = sale.customerId && typeof sale.customerId === 'object' && sale.customerId?.$oid 
          ? sale.customerId.$oid 
          : sale.customerId;

        // Fetch product data
        let product = null;
        let user = null;
        let customer = null;

        if (productId) {
          try {
            product = await prisma.product.findUnique({
              where: { id: productId },
              include: {
                category: true
              }
            });
          } catch (e) {
            console.error('Error fetching product:', e);
          }
        }

        // Check if this is an apparel or burn box product
        if (!product || (product.categoryId && validCategoryIds.length > 0 && !validCategoryIds.includes(product.categoryId))) {
          return null;
        }

        if (userId) {
          try {
            user = await prisma.user.findUnique({
              where: { id: userId },
              select: { name: true, email: true }
            });
          } catch (e) {
            console.error('Error fetching user:', e);
          }
        }

        if (customerId) {
          try {
            customer = await prisma.user.findUnique({
              where: { id: customerId },
              select: { name: true, email: true }
            });
          } catch (e) {
            console.error('Error fetching customer:', e);
          }
        }

        // Parse MongoDB date
        const parseMongoDate = (date: any): Date => {
          if (!date) return new Date();
          if (typeof date === 'object' && date.$date) {
            return new Date(date.$date);
          }
          return new Date(date);
        };

        // Calculate values
        const quantity = sale.quantity || 0;
        const totalPrice = sale.totalPrice || 0;
        const discountPercentage = sale.discountPercentage || 0;
        const discountAmount = sale.discountAmount || (totalPrice * (discountPercentage / 100));
        const finalPrice = totalPrice - discountAmount;
        const taxAmount = sale.taxAmount || 0;
        const costPrice = product?.costPrice || 0;
        const totalCost = costPrice * quantity;
        const grossProfit = finalPrice - totalCost;
        const returnedQuantity = sale.returnedQuantity || 0;
        const isReturned = returnedQuantity > 0;

        return {
          id: sale._id?.$oid || sale._id,
          productName: product?.name || "Unknown Product",
          date: parseMongoDate(sale.saleDate).toISOString(),
          qty: quantity,
          customer: customer?.name || customer?.email || user?.name || 'Guest',
          total: finalPrice,
          tax: taxAmount,
          discountPercent: discountPercentage,
          frontDesk: user?.name || null,
          color: product?.color || null,
          isReturned,
        };
      })
    );

    // Filter out null values (non-apparel products)
    const filteredSales = apparelSales.filter((s): s is NonNullable<typeof s> => s !== null);

    // Calculate statistics
    const totalRevenue = filteredSales.reduce((sum, s) => sum + (typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0')), 0);
    const orders = filteredSales.length;
    const totalProfit = filteredSales.reduce((sum, s) => {
      const finalPrice = typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0');
      const costPrice = 0; // We would need to calculate this properly
      return sum + (finalPrice - costPrice);
    }, 0);
    const averageOrder = orders > 0 ? totalRevenue / orders : 0;
    const uniqueProducts = new Set(filteredSales.map(s => s.productName)).size;
    const totalDiscount = filteredSales.reduce((sum, s) => {
      const total = typeof s.total === 'number' ? s.total : parseFloat(String(s.total) || '0');
      const discountPercent = s.discountPercent || 0;
      return sum + (total * (discountPercent / 100));
    }, 0);

    return NextResponse.json({
      totalRevenue,
      orders,
      profit: totalProfit,
      averageOrder,
      products: uniqueProducts,
      discount: totalDiscount,
      sales: filteredSales,
    });
  } catch (error) {
    console.error('Mobile apparel sales error:', error);
    return NextResponse.json(
      { message: 'Server error fetching apparel sales data' },
      { status: 500 }
    );
  }
}
