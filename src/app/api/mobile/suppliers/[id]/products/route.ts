import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateMobileApiKey } from '@/lib/mobile-auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // Validate API key first
  const authError = validateMobileApiKey(request);
  if (authError) return authError;

  try {
    const { id } = await params;

    // Get supplier info
    const supplier = await prisma.supplier.findUnique({
      where: { id }
    });

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 });
    }

    // Get products linked to this supplier
    const products = await prisma.product.findMany({
      where: {
        supplierId: id
      },
      orderBy: { name: 'asc' }
    });

    const transformedProducts = products.map((product: any) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      stock: product.stock || 0
    }));

    return NextResponse.json({
      products: transformedProducts,
      supplierName: supplier.name
    });
  } catch (error) {
    console.error("Error fetching supplier products:", error);
    return NextResponse.json(
      { error: "Failed to fetch supplier products", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
