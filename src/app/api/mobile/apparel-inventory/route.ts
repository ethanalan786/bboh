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

    // Get the Apparel category
    const apparelCategory = await prisma.productCategory.findFirst({
      where: {
        name: {
          contains: 'apparel',
          mode: 'insensitive'
        }
      }
    });

    if (!apparelCategory) {
      return NextResponse.json({
        totalChanges: 0,
        today: 0,
        created: 0,
        adjusted: 0,
        returns: 0,
        transactions: []
      });
    }

    // Fetch stock history records for apparel products
    const stockHistoryRecords = await prisma.stockHistory.findMany({
      where: {
        itemType: 'PRODUCT',
        productId: { not: null }
      },
      orderBy: {
        date: 'desc'
      },
      take: 100
    }) as any;

    // Transform and filter apparel transactions
    const apparelTransactions = await Promise.all(
      stockHistoryRecords.map(async (record: any) => {
        const productId = typeof record.productId === 'object' && record.productId?.$oid 
          ? record.productId.$oid 
          : record.productId;
        
        const userId = typeof record.userId === 'object' && record.userId?.$oid 
          ? record.userId.$oid 
          : record.userId;

        // Fetch product data
        let product = null;
        let user = null;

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

        // Check if this is an apparel product
        if (!product || product.categoryId !== apparelCategory.id) {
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

        // Map transaction type
        const transactionType = record.transactionType;
        let type: 'created' | 'adjusted' | 'returned' = 'adjusted';
        let label: string | null = null;

        if (transactionType === 'STOCK_ADDED' || transactionType === 'OPENING_STOCK') {
          type = 'created';
          label = 'Stock added';
        } else if (transactionType === 'STOCK_ADJUSTED') {
          type = 'adjusted';
          label = 'Stock adjusted';
        } else if (transactionType === 'STOCK_RETURN') {
          type = 'returned';
          label = 'Return processed';
        } else if (transactionType === 'SALE') {
          type = 'created';
          label = 'Sale';
        } else {
          type = 'adjusted';
          label = record.reason || null;
        }

        // Calculate quantity change
        const previousStock = record.previousStock || 0;
        const newStock = record.newStock || 0;
        const quantity = newStock - previousStock;

        // Ensure id is always a string
        const id = record._id
          ? (typeof record._id === 'object' && record._id.toString ? record._id.toString() : String(record._id))
          : '';

        return {
          id,
          productName: product?.name || record.itemName || 'Unknown Product',
          type,
          label,
          date: record.date.toISOString(),
          quantity,
          by: user?.name || user?.email || 'System',
          color: product?.color || null,
        };
      })
    );

    // Filter out null values (non-apparel products)
    const filteredTransactions = apparelTransactions.filter((t): t is NonNullable<typeof t> => t !== null);

    // Calculate summary stats
    const totalChanges = filteredTransactions.length;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = filteredTransactions.filter(t => new Date(t.date) >= today).length;
    
    const createdCount = filteredTransactions.filter(t => t.type === 'created').length;
    const adjustedCount = filteredTransactions.filter(t => t.type === 'adjusted').length;
    const returnedCount = filteredTransactions.filter(t => t.type === 'returned').length;

    return NextResponse.json({
      totalChanges,
      today: todayCount,
      created: createdCount,
      adjusted: adjustedCount,
      returns: returnedCount,
      transactions: filteredTransactions,
    });
  } catch (error) {
    console.error('Mobile apparel inventory error:', error);
    return NextResponse.json(
      { message: 'Server error fetching apparel inventory data' },
      { status: 500 }
    );
  }
}
