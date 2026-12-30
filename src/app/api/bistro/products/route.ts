import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.bistroProduct.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Calculate stats
    const totalProducts = products.length;
    const totalStockValue = products.reduce((sum, p) => sum + (p.stock * p.sellingPrice), 0);
    const totalCostValue = products.reduce((sum, p) => sum + (p.stock * p.costPrice), 0);
    const totalProfitValue = totalStockValue - totalCostValue;
    const lowStockItems = products.filter(p => p.stock <= p.minStockLevel).length;

    // Get total sales count
    const totalSales = await prisma.bistroSale.count();

    const stats = {
      totalProducts,
      totalStockValue,
      totalCostValue,
      totalProfitValue,
      lowStockItems,
      totalSales,
    };

    return NextResponse.json({ products, stats });
  } catch (error) {
    console.error("Error fetching bistro products:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, sku, description, category, costPrice, sellingPrice, stock, minStockLevel, userId, userName } = body;

    const product = await prisma.bistroProduct.create({
      data: {
        name,
        sku,
        description,
        category,
        costPrice: parseFloat(costPrice) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        stock: parseInt(stock) || 0,
        minStockLevel: parseInt(minStockLevel) || 10,
      },
    });

    // Create initial inventory record
    await prisma.bistroInventory.create({
      data: {
        productId: product.id,
        quantity: product.stock,
      },
    });

    // Create opening stock transaction
    if (product.stock > 0) {
      await prisma.$runCommandRaw({
        insert: 'BistroStockTransaction',
        documents: [{
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          stockLevel: product.stock,
          date: new Date(),
          userId: userId || null,
          userName: userName || "System",
          reason: "Opening stock",
          transactionType: "OPENING_STOCK",
          previousStock: 0,
          newStock: product.stock,
          createdAt: new Date(),
        }],
      });
    }

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Error creating bistro product:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
