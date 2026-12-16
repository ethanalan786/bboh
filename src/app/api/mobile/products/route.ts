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
    const products = await prisma.product.findMany({
      include: {
        category: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    // Transform to mobile format
    const mobileProducts = products.map((p: any) => {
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

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        variant: p.variant || null,
        price: sellingPrice,
        stock: p.stock,
        marginPercent: profitMargin,
        category,
        color: p.color || null,
      };
    });

    return NextResponse.json({
      products: mobileProducts,
    });
  } catch (error) {
    console.error('Mobile products error:', error);
    return NextResponse.json(
      { message: 'Server error fetching products data' },
      { status: 500 }
    );
  }
}
