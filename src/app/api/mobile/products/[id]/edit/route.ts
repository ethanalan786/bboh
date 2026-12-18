import { PrismaClient } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';

const prisma = new PrismaClient();

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Verify API key
    const apiKey = request.headers.get('x-api-key');
    const mobileApiKey = process.env.MOBILE_API_KEY;

    if (!apiKey || apiKey !== mobileApiKey) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, sku, categoryId, categoryName, size, color, variant, sellingPrice, costPrice, stock } = body;

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Check if SKU is being changed and if it already exists
    if (sku && sku !== existingProduct.sku) {
      const skuExists = await prisma.product.findFirst({
        where: {
          sku,
          NOT: { id },
        },
      });

      if (skuExists) {
        return NextResponse.json({ error: 'Product with this SKU already exists' }, { status: 400 });
      }
    }

    // Find category by ID or name
    let finalCategoryId = categoryId || existingProduct.categoryId;
    if (!finalCategoryId && categoryName) {
      const category = await prisma.productCategory.findFirst({
        where: { name: categoryName },
      });
      if (category) {
        finalCategoryId = category.id;
      }
    }

    // Auto-calculate variant if not provided
    const finalVariant = variant || ((size || color) ? `${size || ""} / ${color || ""}`.trim() : null);

    // Calculate total cost
    const totalCost = costPrice || 0;

    // Update product (stock is optional - if not provided, keep existing)
    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        name,
        sku,
        categoryId: finalCategoryId,
        size: size || null,
        color: color || null,
        variant: finalVariant,
        sellingPrice: parseFloat(sellingPrice),
        costPrice: totalCost,
        ...(stock !== undefined && { stock: parseInt(stock) }),
      },
    });

    return NextResponse.json({
      id: updatedProduct.id,
      name: updatedProduct.name,
      sku: updatedProduct.sku,
      price: updatedProduct.sellingPrice,
      cost: updatedProduct.costPrice,
      category: updatedProduct.categoryId,
      variant: updatedProduct.variant,
      stock: updatedProduct.stock,
      success: true,
    });
  } catch (error) {
    console.error('Mobile edit product error:', error);
    return NextResponse.json(
      { message: 'Server error updating product' },
      { status: 500 }
    );
  }
}
