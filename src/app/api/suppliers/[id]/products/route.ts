import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const supplier = await prisma.supplier.findUnique({
      where: { id }
    })

    if (!supplier) {
      return NextResponse.json({ error: 'Supplier not found' }, { status: 404 })
    }

    const products = await prisma.product.findMany({
      where: { supplierId: id },
      include: {
        category: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    const transformedProducts = products.map((product: any) => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      size: product.size,
      color: product.color,
      variant: product.variant,
      categoryId: product.categoryId,
      category: product.category?.name || null,
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      stock: product.stock,
      imageUrl: product.imageUrl
    }))

    return NextResponse.json({
      supplier: {
        id: supplier.id,
        name: supplier.name
      },
      products: transformedProducts,
      totalProducts: transformedProducts.length
    })
  } catch (error) {
    console.error("Error fetching supplier products:", error)
    return NextResponse.json(
      { error: "Failed to fetch supplier products", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    )
  }
}
